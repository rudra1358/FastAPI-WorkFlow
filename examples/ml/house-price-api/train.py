"""TRAINING code:  python train.py

1. generates the synthetic data
2. shows WHY StandardScaler belongs inside the pipeline (KNN with vs. without scaling)
3. compares models with 5-fold cross-validation and picks the best
4. saves models/house_price/<version>/model.joblib + metadata.json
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
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, StandardScaler

from data import TARGET, make_house_data
from features import (ENGINEERED, NEIGHBORHOODS, RAW_CATEGORICAL, RAW_FEATURES,
                      RAW_NUMERIC, REFERENCE_YEAR, add_engineered_features)

MODEL_NAME = "house_price"


def build_pipeline(model, scale: bool = True) -> Pipeline:
    numeric = RAW_NUMERIC + ENGINEERED  # raw year columns are replaced by the ages
    preprocess = ColumnTransformer([
        ("num", StandardScaler() if scale else "passthrough", numeric),
        ("cat", OneHotEncoder(handle_unknown="ignore"), RAW_CATEGORICAL),
    ])
    return Pipeline([
        ("features", FunctionTransformer(add_engineered_features)),  # step 1: engineer
        ("preprocess", preprocess),                                  # step 2: scale + encode
        ("model", model),                                            # step 3: predict
    ])


def cv_mae(pipeline, X, y) -> float:
    # The scaler is re-fitted inside each fold -> no information leaks from the
    # validation fold into training. This only works because it is IN the pipeline.
    scores = cross_val_score(pipeline, X, y, cv=5, scoring="neg_mean_absolute_error")
    return round(float(-scores.mean()), 0)


def train(out_root: Path = Path("models"), version: str = "1.0.0", n_rows: int = 2000,
          seed: int = 7, verbose: bool = True) -> Path:
    log = print if verbose else (lambda *a, **k: None)
    df = make_house_data(n_rows=n_rows, seed=seed)
    X, y = df[RAW_FEATURES], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=seed)

    log("== Why scaling matters (5-fold CV MAE, lower is better) ==")
    for name, model in [("knn", KNeighborsRegressor(n_neighbors=10)), ("ridge", Ridge(alpha=1.0))]:
        unscaled = cv_mae(build_pipeline(model, scale=False), X_train, y_train)
        scaled = cv_mae(build_pipeline(model, scale=True), X_train, y_train)
        log(f"{name:<6} without scaler: {unscaled:>9,.0f}   with scaler: {scaled:>9,.0f}")

    log("== Model comparison (5-fold CV MAE) ==")
    candidates = {
        "ridge": build_pipeline(Ridge(alpha=1.0)),
        "knn": build_pipeline(KNeighborsRegressor(n_neighbors=10)),
        "gradient_boosting": build_pipeline(
            GradientBoostingRegressor(n_estimators=300, max_depth=3, random_state=seed)
        ),
    }
    cv_scores = {name: cv_mae(p, X_train, y_train) for name, p in candidates.items()}
    for name, score in cv_scores.items():
        log(f"{name:<18} {score:>9,.0f}")
    best_name = min(cv_scores, key=cv_scores.get)

    best = candidates[best_name].fit(X_train, y_train)  # refit on the full training set
    pred = best.predict(X_test)
    metrics = {
        "mae": round(float(mean_absolute_error(y_test, pred)), 0),
        "mape": round(float(mean_absolute_percentage_error(y_test, pred)), 4),
        "r2": round(float(r2_score(y_test, pred)), 3),
    }
    log(f"Best: {best_name} -> test metrics {metrics}")

    out_dir = out_root / MODEL_NAME / version
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best, out_dir / "model.joblib")
    metadata = {
        "model_name": MODEL_NAME,
        "model_version": version,
        "algorithm": best_name,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "raw_features": RAW_FEATURES,
        "engineered_features": ENGINEERED,
        "categories": {"neighborhood": NEIGHBORHOODS},
        "reference_year": REFERENCE_YEAR,
        "target": TARGET,
        "cv_mae": cv_scores,
        "metrics_test": metrics,
        "n_train": len(X_train),
        "n_test": len(X_test),
        "data": "synthetic (data.py, fixed seed)",
        "versions": {
            "python": platform.python_version(),
            "scikit-learn": sklearn.__version__,
            "pandas": pd.__version__,
            "numpy": np.__version__,
        },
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
