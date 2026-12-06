"""TRAINING code:  python train.py

Shows how OneHotEncoder turns categories into columns, compares two classifiers,
defines LOW / MEDIUM / HIGH risk bands and checks how often each band really churned.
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
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from data import (BOOLEAN, CATEGORICAL, CONTRACTS, FEATURES, INTERNET, NUMERIC,
                  PAYMENT_METHODS, TARGET, make_customers)

from risk import DEFAULT_THRESHOLDS, risk_level

MODEL_NAME = "churn"


def build_pipeline(model) -> Pipeline:
    preprocess = ColumnTransformer([
        ("num", StandardScaler(), NUMERIC),
        ("bool", "passthrough", BOOLEAN),
        # handle_unknown="ignore": an unseen category becomes all-zeros instead of an error
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ])
    return Pipeline([("preprocess", preprocess), ("model", model)])


def train(out_root: Path = Path("models"), version: str = "1.0.0", n_rows: int = 6000,
          seed: int = 3, verbose: bool = True) -> Path:
    log = print if verbose else (lambda *a, **k: None)
    df = make_customers(n_rows=n_rows, seed=seed)
    X, y = df[FEATURES], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, stratify=y, random_state=seed)
    log(f"rows={len(df)}  churn rate={y.mean():.3f}")

    candidates = {
        "logistic_regression": build_pipeline(LogisticRegression(max_iter=1000)),
        "gradient_boosting": build_pipeline(GradientBoostingClassifier(random_state=seed)),
    }
    cv = {name: round(float(cross_val_score(p, X_train, y_train, cv=5, scoring="roc_auc").mean()), 4)
          for name, p in candidates.items()}
    log(f"5-fold CV ROC-AUC: {cv}")
    best_name = max(cv, key=cv.get)
    best = candidates[best_name].fit(X_train, y_train)

    encoded = best.named_steps["preprocess"].get_feature_names_out()
    log(f"{len(FEATURES)} input columns -> {len(encoded)} model columns after one-hot encoding:")
    log("  " + ", ".join(encoded))

    proba = best.predict_proba(X_test)[:, 1]
    auc = round(float(roc_auc_score(y_test, proba)), 4)
    log(f"Best: {best_name}  test ROC-AUC={auc}")

    # Do the risk bands mean something? Compare predicted band with what really happened.
    bands = pd.DataFrame({"band": [risk_level(p) for p in proba], "churned": y_test.to_numpy()})
    band_table = bands.groupby("band")["churned"].agg(customers="count", actual_churn_rate="mean")
    band_table = band_table.reindex(["low", "medium", "high"]).round(3)
    log("Risk bands on the test set:")
    log(band_table.to_string())

    out_dir = out_root / MODEL_NAME / version
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best, out_dir / "model.joblib")
    metadata = {
        "model_name": MODEL_NAME,
        "model_version": version,
        "algorithm": best_name,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": FEATURES,
        "categories": {"contract": CONTRACTS, "payment_method": PAYMENT_METHODS,
                       "internet_service": INTERNET},
        "encoded_features": [str(c) for c in encoded],
        "risk_thresholds": DEFAULT_THRESHOLDS,
        "risk_band_test": {band: {"customers": int(row.customers),
                                  "actual_churn_rate": float(row.actual_churn_rate)}
                           for band, row in band_table.iterrows()},
        "cv_roc_auc": cv,
        "metrics_test": {"roc_auc": auc},
        "training_churn_rate": round(float(y.mean()), 4),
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
