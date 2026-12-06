"""Training code (separate from the platform): produce versioned artifacts the platform can serve.

    python train_models.py            # writes models/<name>/<version>/{model.joblib, metadata.json}

Trains on scikit-learn's bundled datasets (no download):
  iris-classifier v1  LogisticRegression     (iris flowers, 3 classes)
  iris-classifier v2  RandomForest            (a "newer" version to promote / roll back)
  diabetes-regressor v1  Ridge regression     (disease progression one year later)
"""
import json
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.datasets import load_diabetes, load_iris
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import accuracy_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

IRIS_FEATURES = ["sepal_length", "sepal_width", "petal_length", "petal_width"]
DIABETES_FEATURES = ["age", "sex", "bmi", "bp", "s1", "s2", "s3", "s4", "s5", "s6"]


def save(models_dir: Path, name: str, version: int, model, metadata: dict) -> None:
    folder = models_dir / name / str(version)
    folder.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, folder / "model.joblib")
    (folder / "metadata.json").write_text(json.dumps({"name": name, **metadata}, indent=2))
    print(f"saved {name} v{version}: {metadata['metrics']}")


def train_iris(models_dir: Path) -> None:
    iris = load_iris()
    X = pd.DataFrame(iris.data, columns=IRIS_FEATURES)
    y = pd.Series(iris.target_names[iris.target])  # string labels -> predictions are readable
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
    features = [
        {"name": n, "type": "float", "ge": 0, "le": 10, "description": f"{n.replace('_', ' ')} in cm"} for n in IRIS_FEATURES
    ]
    candidates = {
        1: ("LogisticRegression", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))),
        2: ("RandomForestClassifier", RandomForestClassifier(n_estimators=200, random_state=0)),
    }
    for version, (algo, model) in candidates.items():
        model.fit(X_tr, y_tr)
        save(models_dir, "iris-classifier", version, model, {
            "task": "classification",
            "description": f"Iris species from flower measurements ({algo})",
            "features": features,
            "target": "species",
            "classes": list(iris.target_names),
            "metrics": {"test_accuracy": round(accuracy_score(y_te, model.predict(X_te)), 4)},
            "training_data": "sklearn.datasets.load_iris (150 rows), 70/30 split, random_state=0",
        })


def train_diabetes(models_dir: Path) -> None:
    data = load_diabetes(scaled=False)  # raw units: age in years, bmi, blood pressure...
    X = pd.DataFrame(data.data, columns=DIABETES_FEATURES)
    X_tr, X_te, y_tr, y_te = train_test_split(X, data.target, test_size=0.25, random_state=0)
    model = make_pipeline(StandardScaler(), Ridge(alpha=1.0)).fit(X_tr, y_tr)
    pred = model.predict(X_te)
    ranges = {"age": (18, 100), "sex": (1, 2), "bmi": (10, 60), "bp": (40, 200)}
    features = [
        {"name": n, "type": "float", "ge": ranges.get(n, (0, 400))[0], "le": ranges.get(n, (0, 400))[1]}
        for n in DIABETES_FEATURES
    ]
    save(models_dir, "diabetes-regressor", 1, model, {
        "task": "regression",
        "description": "Disease progression one year after baseline (Ridge regression)",
        "features": features,
        "target": "progression",
        "metrics": {"test_mae": round(mean_absolute_error(y_te, pred), 2), "test_r2": round(r2_score(y_te, pred), 4)},
        "training_data": "sklearn.datasets.load_diabetes(scaled=False) (442 rows), 75/25 split",
    })


def main(models_dir: Path = Path("models")) -> None:
    train_iris(models_dir)
    train_diabetes(models_dir)


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("models"))
