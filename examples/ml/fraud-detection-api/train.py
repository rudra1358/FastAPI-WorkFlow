"""TRAINING code:  python train.py

Steps:
  1. train / validation / test split (stratified: each part keeps ~1.6% fraud)
  2. show why accuracy is misleading (always-"not fraud" baseline)
  3. compare models by average precision (area under the precision-recall curve)
  4. choose a decision THRESHOLD on validation data (precision-recall trade-off)
  5. report final numbers on the untouched test set and save the artifact
"""
import argparse
import json
import platform
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, average_precision_score, confusion_matrix,
                             precision_recall_curve, precision_score, recall_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from data import BOOLEAN, CATEGORICAL, CATEGORIES, FEATURES, NUMERIC, TARGET, make_transactions

MODEL_NAME = "fraud_detector"
TARGET_RECALL = 0.80  # business rule: catch at least 80% of fraud on validation data


def build_pipeline(model) -> Pipeline:
    preprocess = ColumnTransformer([
        ("num", StandardScaler(), NUMERIC),
        ("bool", "passthrough", BOOLEAN),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ])
    return Pipeline([("preprocess", preprocess), ("model", model)])


def choose_threshold(y_true, proba, target_recall: float) -> float:
    """Highest threshold whose recall is still >= target_recall.
    Higher threshold = fewer alerts = higher precision, so this is the most
    precise threshold that still meets the recall requirement."""
    precision, recall, thresholds = precision_recall_curve(y_true, proba)
    ok = recall[:-1] >= target_recall  # recall[i] belongs to thresholds[i]
    return float(thresholds[ok].max())


def report(y_true, proba, threshold) -> dict:
    pred = (proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, pred, labels=[0, 1]).ravel()
    return {
        "threshold": round(threshold, 4),
        "accuracy": round(float(accuracy_score(y_true, pred)), 4),
        "precision": round(float(precision_score(y_true, pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, pred)), 4),
        "true_positives": int(tp), "false_positives": int(fp),
        "false_negatives": int(fn), "true_negatives": int(tn),
    }


def train(out_root: Path = Path("models"), version: str = "1.0.0", n_rows: int = 50_000,
          seed: int = 11, verbose: bool = True) -> Path:
    log = print if verbose else (lambda *a, **k: None)
    df = make_transactions(n_rows=n_rows, seed=seed)
    X, y = df[FEATURES], df[TARGET]
    # 60% train, 20% validation (choose model + threshold), 20% test (final report)
    X_train, X_tmp, y_train, y_tmp = train_test_split(X, y, test_size=0.4, stratify=y, random_state=seed)
    X_val, X_test, y_val, y_test = train_test_split(X_tmp, y_tmp, test_size=0.5, stratify=y_tmp, random_state=seed)
    log(f"rows: train={len(X_train)} val={len(X_val)} test={len(X_test)}  fraud rate={y.mean():.4f}")

    baseline_acc = accuracy_score(y_test, np.zeros(len(y_test)))
    log(f"Baseline 'never fraud' on test: accuracy={baseline_acc:.4f}, "
        f"fraud caught=0 of {int(y_test.sum())}  <- accuracy is misleading!")

    candidates = {
        "logreg": LogisticRegression(max_iter=1000),
        "logreg_balanced": LogisticRegression(max_iter=1000, class_weight="balanced"),
        "random_forest_balanced": RandomForestClassifier(
            n_estimators=300, min_samples_leaf=5, class_weight="balanced_subsample",
            random_state=seed, n_jobs=-1),
    }
    log("Validation results (PR-AUC = average precision; recall/precision at 0.5):")
    scores, fitted = {}, {}
    for name, model in candidates.items():
        pipe = build_pipeline(model).fit(X_train, y_train)
        proba = pipe.predict_proba(X_val)[:, 1]
        at_half = report(y_val, proba, 0.5)
        scores[name] = round(float(average_precision_score(y_val, proba)), 4)
        fitted[name] = pipe
        log(f"  {name:<24} PR-AUC={scores[name]:.4f}  recall@0.5={at_half['recall']:.2f}  "
            f"precision@0.5={at_half['precision']:.2f}")
    best_name = max(scores, key=scores.get)
    best = fitted[best_name]
    log(f"Best model: {best_name}")

    val_proba = best.predict_proba(X_val)[:, 1]
    log("Threshold trade-off on validation data:")
    for t in [0.1, 0.3, 0.5, 0.7, 0.9]:
        r = report(y_val, val_proba, t)
        log(f"  t={t:.1f}  precision={r['precision']:.2f} recall={r['recall']:.2f} "
            f"FP={r['false_positives']:>4} FN={r['false_negatives']:>3}")
    threshold = choose_threshold(y_val, val_proba, TARGET_RECALL)
    log(f"Chosen threshold (highest with recall >= {TARGET_RECALL}): {threshold:.4f}")

    test_metrics = report(y_test, best.predict_proba(X_test)[:, 1], threshold)
    test_metrics["pr_auc"] = round(float(average_precision_score(y_test, best.predict_proba(X_test)[:, 1])), 4)
    log(f"Test metrics at chosen threshold: {test_metrics}")

    out_dir = out_root / MODEL_NAME / version
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best, out_dir / "model.joblib")
    metadata = {
        "model_name": MODEL_NAME,
        "model_version": version,
        "algorithm": best_name,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": FEATURES,
        "categories": {"merchant_category": CATEGORIES},
        "decision_threshold": round(threshold, 4),
        "threshold_rule": f"highest threshold with validation recall >= {TARGET_RECALL}",
        "training_fraud_rate": round(float(y.mean()), 4),
        "validation_pr_auc": scores,
        "baseline_accuracy_test": round(float(baseline_acc), 4),
        "metrics_test": test_metrics,
        "data": "synthetic (data.py, fixed seed)",
        "versions": {"python": platform.python_version(), "scikit-learn": sklearn.__version__,
                     "pandas": pd.__version__, "numpy": np.__version__},
    }
    (out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2))
    log(f"Saved to {out_dir}")
    return out_dir


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--version", default="1.0.0")
    parser.add_argument("--out-root", type=Path, default=Path("models"))
    args = parser.parse_args()
    train(out_root=args.out_root, version=args.version)
