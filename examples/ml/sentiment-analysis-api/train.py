"""Train the TF-IDF + LogisticRegression sentiment model: `python train.py`.

Training code only - the API never imports this file. Output:
artifacts/sentiment_model.joblib (+ .json with metrics you can read).

Dataset: data/reviews.csv - 327 short, hand-written review sentences
(positive / negative / neutral). It is a SMALL DEMO dataset, so the metrics below
are rough estimates with wide error bars, not production numbers.
"""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

from app.preprocessing import clean_text

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "reviews.csv"


def build_pipeline() -> Pipeline:
    # Two kinds of features, glued side by side with FeatureUnion:
    #  - word features: single words AND word pairs, so "not good" becomes its own feature
    #  - character features: 2-5 letter pieces, so "disappointing" and "disappointed" share
    #    features. This helps a lot when the dataset is small.
    # NOTE: no stop_words="english" - that list removes "not", "no", "never"!
    words = TfidfVectorizer(preprocessor=clean_text, ngram_range=(1, 2), sublinear_tf=True)
    chars = TfidfVectorizer(preprocessor=clean_text, analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)
    return Pipeline(
        [
            ("features", FeatureUnion([("words", words), ("chars", chars)])),
            ("clf", LogisticRegression(C=1.0, max_iter=2000)),
        ]
    )


def train(output_path: Path = ROOT / "artifacts" / "sentiment_model.joblib", verbose: bool = True) -> dict:
    df = pd.read_csv(DATA)
    X, y = df["text"], df["label"]

    # 1) Honest evaluation: hold out 20% the model never sees during training.
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    pipe = build_pipeline().fit(X_train, y_train)
    y_pred = pipe.predict(X_test)

    # 2) Cross-validation on the training part: 5 different splits -> a less noisy estimate.
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(build_pipeline(), X_train, y_train, cv=cv, scoring="accuracy")

    metrics = {
        "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "test_macro_f1": round(float(f1_score(y_test, y_pred, average="macro")), 4),
        "cv_accuracy_mean": round(float(cv_scores.mean()), 4),
        "cv_accuracy_std": round(float(cv_scores.std()), 4),
        "n_samples": len(df),
        "n_test": len(X_test),
    }
    if verbose:
        print(classification_report(y_test, y_pred, digits=3))

    # 3) Final model: refit on ALL data (more examples = better model). The metrics above
    #    are our best estimate of how this final model performs on new text.
    final = build_pipeline().fit(X, y)
    bundle = {
        "pipeline": final,
        "version": datetime.now(timezone.utc).strftime("tfidf-logreg-%Y%m%d%H%M%S"),
        "metrics": metrics,
        "sklearn_version": sklearn.__version__,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, output_path)
    meta = {k: v for k, v in bundle.items() if k != "pipeline"}
    output_path.with_suffix(".json").write_text(json.dumps(meta, indent=2))
    return meta


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "artifacts" / "sentiment_model.joblib"
    print(json.dumps(train(out), indent=2))
