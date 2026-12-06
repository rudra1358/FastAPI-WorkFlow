"""TRAINING code. Run once (offline):  python train.py

Produces:
    models/student_score/<version>/model.joblib   - the fitted sklearn Pipeline
    models/student_score/<version>/metadata.json  - features, metrics, library versions

The API (app/) never trains anything. It only LOADS these two files.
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
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from data import FEATURES, TARGET, make_student_data

MODEL_NAME = "student_score"


def evaluate(model, X_test, y_test) -> dict:
    pred = model.predict(X_test)
    return {
        "mae": round(float(mean_absolute_error(y_test, pred)), 3),
        "rmse": round(float(root_mean_squared_error(y_test, pred)), 3),
        "r2": round(float(r2_score(y_test, pred)), 3),
    }


def train(out_root: Path = Path("models"), version: str = "1.0.0",
          n_rows: int = 1000, seed: int = 42, verbose: bool = True) -> Path:
    df = make_student_data(n_rows=n_rows, seed=seed)
    X = df[FEATURES].astype(float)          # bool -> 0.0 / 1.0
    y = df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=seed
    )

    # Every candidate is a Pipeline, so preprocessing is saved WITH the model.
    candidates = {
        "baseline_mean": DummyRegressor(strategy="mean"),
        "linear_regression": Pipeline(
            [("scale", StandardScaler()), ("model", LinearRegression())]
        ),
        "random_forest": RandomForestRegressor(
            n_estimators=200, min_samples_leaf=3, random_state=seed, n_jobs=-1
        ),
    }
    results = {}
    for name, model in candidates.items():
        model.fit(X_train, y_train)
        results[name] = evaluate(model, X_test, y_test)
        if verbose:
            print(f"{name:<18} {results[name]}")

    # Pick the real model (not the baseline) with the lowest test MAE.
    best_name = min(
        (n for n in results if n != "baseline_mean"), key=lambda n: results[n]["mae"]
    )
    best_model = candidates[best_name]

    out_dir = out_root / MODEL_NAME / version
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_model, out_dir / "model.joblib")

    metadata = {
        "model_name": MODEL_NAME,
        "model_version": version,
        "algorithm": best_name,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": FEATURES,             # ORDER matters: the API builds columns in this order
        "target": TARGET,
        "target_range": [0, 100],
        "metrics_test": results[best_name],
        "all_candidates": results,
        "n_train": len(X_train),
        "n_test": len(X_test),
        "random_seed": seed,
        "data": "synthetic (data.py, fixed seed)",
        "versions": {
            "python": platform.python_version(),
            "scikit-learn": sklearn.__version__,
            "pandas": pd.__version__,
            "numpy": np.__version__,
        },
    }
    (out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2))
    if verbose:
        print(f"Best model: {best_name} -> saved to {out_dir}")
    return out_dir


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the student score model")
    parser.add_argument("--version", default="1.0.0")
    parser.add_argument("--out-root", type=Path, default=Path("models"))
    args = parser.parse_args()
    train(out_root=args.out_root, version=args.version)
