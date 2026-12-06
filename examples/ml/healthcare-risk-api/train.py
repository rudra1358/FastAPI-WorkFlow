"""TRAINING code:  python train.py  (synthetic data - educational only)"""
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
from sklearn.metrics import brier_score_loss, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from data import BOOLEAN, CATEGORICAL, FEATURES, NUMERIC, TARGET, make_patients
from risk import DEFAULT_THRESHOLDS, risk_category

MODEL_NAME = "heart_risk"


def build_pipeline(model) -> Pipeline:
    preprocess = ColumnTransformer([
        ("num", StandardScaler(), NUMERIC),
        ("bool", "passthrough", BOOLEAN),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ])
    return Pipeline([("preprocess", preprocess), ("model", model)])


def train(out_root: Path = Path("models"), version: str = "1.0.0", n_rows: int = 8000,
          seed: int = 21, verbose: bool = True) -> Path:
    log = print if verbose else (lambda *a, **k: None)
    df = make_patients(n_rows=n_rows, seed=seed)
    X, y = df[FEATURES], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, stratify=y, random_state=seed)
    log(f"patients={len(df)}  10-year event rate={y.mean():.3f}")

    candidates = {
        "logistic_regression": build_pipeline(LogisticRegression(max_iter=1000)),
        "random_forest": build_pipeline(RandomForestClassifier(
            n_estimators=300, min_samples_leaf=20, random_state=seed, n_jobs=-1)),
    }
    results = {}
    for name, pipe in candidates.items():
        proba = pipe.fit(X_train, y_train).predict_proba(X_test)[:, 1]
        # ROC-AUC: ranking quality. Brier score: are the probabilities themselves accurate?
        # (lower Brier = better calibrated probabilities - important when we SHOW a percentage)
        results[name] = {"roc_auc": round(float(roc_auc_score(y_test, proba)), 4),
                         "brier": round(float(brier_score_loss(y_test, proba)), 4)}
        log(f"{name:<20} {results[name]}")
    best_name = max(results, key=lambda n: results[n]["roc_auc"])
    best = candidates[best_name]
    proba = best.predict_proba(X_test)[:, 1]

    cats = pd.DataFrame({"category": [risk_category(p) for p in proba], "event": y_test.to_numpy()})
    table = (cats.groupby("category")["event"].agg(patients="count", observed_event_rate="mean")
             .reindex(["low", "moderate", "high"]).round(3))
    sens = recall_score(y_test, (proba >= DEFAULT_THRESHOLDS["moderate"]).astype(int))
    log(f"Best: {best_name}")
    log("Risk categories on the test set:")
    log(table.to_string())
    log(f"Sensitivity of 'moderate or high' for real events: {sens:.3f}")

    out_dir = out_root / MODEL_NAME / version
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best, out_dir / "model.joblib")
    metadata = {
        "model_name": MODEL_NAME,
        "model_version": version,
        "algorithm": best_name,
        "intended_use": "Educational demo of an ML API. Not a medical device.",
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": FEATURES,
        "risk_thresholds": DEFAULT_THRESHOLDS,
        "metrics_test": {**results[best_name],
                         "sensitivity_moderate_or_high": round(float(sens), 4)},
        "all_candidates": results,
        "risk_categories_test": {c: {"patients": int(r.patients),
                                     "observed_event_rate": float(r.observed_event_rate)}
                                 for c, r in table.iterrows()},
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
