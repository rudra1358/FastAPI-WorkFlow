# %% [markdown]
# # Workshop: From Jupyter Notebook to Deployed ML App
# Loan-approval model on a SYNTHETIC dataset (data/generate_data.py, seed 2024).
# Open this file in VS Code: every cell marker line starts a cell -> click "Run Cell".
# Steps 1-8 happen here (training). Steps 9-26 happen in ../api (serving).

# %% Step 1 - Load the dataset
import json
import os
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

try:
    HERE = Path(__file__).resolve().parent      # running as a script
except NameError:
    HERE = Path.cwd()                           # running inside Jupyter
ROOT = HERE.parent
API_DIR = ROOT / "api"
DATA_PATH = Path(os.getenv("WORKSHOP_DATA_PATH", ROOT / "data" / "loan_applications.csv"))
MODEL_ROOT = Path(os.getenv("WORKSHOP_MODEL_ROOT", API_DIR / "models"))

if not DATA_PATH.exists():                      # create the synthetic CSV on first run
    sys.path.insert(0, str(ROOT / "data"))
    from generate_data import generate
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    generate().to_csv(DATA_PATH, index=False)

df = pd.read_csv(DATA_PATH)
pd.set_option("display.width", 120, "display.max_columns", 20)
print(df.shape)
print(df.head())

# %% Step 2 - Exploratory data analysis (EDA)
print(df.dtypes, "\n")
print("Missing values per column:\n", df.isna().sum()[df.isna().sum() > 0], "\n")
print("Duplicated rows:", df.duplicated().sum(), "\n")
print("Target balance:\n", df["approved"].value_counts(normalize=True).round(3), "\n")
print(df[["age", "annual_income", "credit_score", "loan_amount", "monthly_debt"]].describe().round(1), "\n")
print("employment_type values:\n", df["employment_type"].value_counts().head(8), "\n")
print("Approval rate by previous_defaults:\n", df.groupby("previous_defaults")["approved"].mean().round(3))

# %% Step 3 - Clean and preprocess the data
clean = df.drop_duplicates().copy()
# Text: " Salaried", "SALARIED" -> "salaried"
clean["employment_type"] = clean["employment_type"].str.strip().str.lower()
# Impossible values become missing (NaN) - the pipeline will impute them later
clean.loc[~clean["age"].between(18, 100), "age"] = np.nan
clean.loc[clean["annual_income"] <= 0, "annual_income"] = np.nan
# Without income we cannot judge a loan -> drop those few rows
clean = clean.dropna(subset=["annual_income"])
print("rows before:", len(df), " after:", len(clean))
print("employment_type now:", sorted(clean["employment_type"].unique()))
print("Missing values left (imputed inside the pipeline):\n", clean.isna().sum()[clean.isna().sum() > 0])

# %% Step 4 - Feature engineering
sys.path.insert(0, str(API_DIR))                 # import the SHARED feature code
from app.features import ENGINEERED, add_loan_features

NUMERIC = ["age", "annual_income", "employment_years", "credit_score", "loan_amount",
           "loan_term_months", "monthly_debt", "previous_defaults"]
CATEGORICAL = ["employment_type", "loan_purpose", "home_ownership"]
FEATURES = NUMERIC + CATEGORICAL
TARGET = "approved"

featured = add_loan_features(clean)
print(featured[ENGINEERED].describe().round(3))
print("\nCorrelation with approval:")
print(featured[ENGINEERED + ["credit_score", "previous_defaults"]].corrwith(featured[TARGET]).round(3))

# %% Step 5 - Train multiple ML algorithms
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_validate, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

X, y = clean[FEATURES], clean[TARGET]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)


def make_pipeline(model) -> Pipeline:
    numeric = Pipeline([("impute", SimpleImputer(strategy="median", add_indicator=True)),
                        ("scale", StandardScaler())])
    categorical = Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                            ("onehot", OneHotEncoder(handle_unknown="ignore"))])
    preprocess = ColumnTransformer([("num", numeric, NUMERIC + ENGINEERED),
                                    ("cat", categorical, CATEGORICAL)])
    return Pipeline([("features", FunctionTransformer(add_loan_features)),
                     ("preprocess", preprocess),
                     ("model", model)])


models = {
    "logistic_regression": LogisticRegression(max_iter=1000),
    "decision_tree": DecisionTreeClassifier(max_depth=6, random_state=42),
    "random_forest": RandomForestClassifier(n_estimators=200, min_samples_leaf=5, random_state=42),
    "gradient_boosting": GradientBoostingClassifier(random_state=42),
    "knn": KNeighborsClassifier(n_neighbors=25),
}
cv_results = {}
for name, model in models.items():
    scores = cross_validate(make_pipeline(model), X_train, y_train, cv=5, scoring=["roc_auc", "f1", "accuracy"])
    cv_results[name] = {m: round(scores[f"test_{m}"].mean(), 4) for m in ["roc_auc", "f1", "accuracy"]}
print(pd.DataFrame(cv_results).T.sort_values("roc_auc", ascending=False))

# %% Step 6 - Evaluate and select the best model
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import GridSearchCV

best_name = max(cv_results, key=lambda n: cv_results[n]["roc_auc"])
print("Best by CV ROC-AUC:", best_name)
grids = {
    "logistic_regression": {"model__C": [0.1, 1.0, 10.0]},
    "gradient_boosting": {"model__n_estimators": [100, 200], "model__max_depth": [2, 3]},
    "random_forest": {"model__min_samples_leaf": [2, 5, 10]},
    "decision_tree": {"model__max_depth": [4, 6, 8]},
    "knn": {"model__n_neighbors": [15, 25, 50]},
}
search = GridSearchCV(make_pipeline(models[best_name]), grids[best_name], cv=5, scoring="roc_auc")
search.fit(X_train, y_train)
print("Best params:", search.best_params_, " CV ROC-AUC:", round(search.best_score_, 4))

final_model = search.best_estimator_
proba_test = final_model.predict_proba(X_test)[:, 1]
pred_test = (proba_test >= 0.5).astype(int)
test_metrics = {"roc_auc": round(roc_auc_score(y_test, proba_test), 4),
                "accuracy": round(float((pred_test == y_test).mean()), 4)}
print("Test metrics:", test_metrics)
print(confusion_matrix(y_test, pred_test))
print(classification_report(y_test, pred_test, target_names=["rejected", "approved"], digits=3))

# %% Step 7 - A reusable preprocessing + prediction pipeline
# final_model already IS the whole recipe: raw columns in -> probability out.
new_applicant = pd.DataFrame([{
    "age": 34, "annual_income": 52000, "employment_type": "salaried", "employment_years": 6,
    "credit_score": None, "loan_amount": 15000, "loan_term_months": 36,
    "loan_purpose": "car", "home_ownership": "rent", "monthly_debt": 300, "previous_defaults": 0,
}])[FEATURES]
print(final_model)
print("P(approved) for a new applicant with NO credit score:",
      round(final_model.predict_proba(new_applicant)[0, 1], 4))

# %% Step 8 - Save the complete trained pipeline
version = "1.0.0"
out_dir = MODEL_ROOT / "loan_approval" / version
out_dir.mkdir(parents=True, exist_ok=True)
joblib.dump(final_model, out_dir / "model.joblib")
metadata = {
    "model_name": "loan_approval",
    "model_version": version,
    "algorithm": best_name,
    "best_params": search.best_params_,
    "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "features": FEATURES,
    "engineered_features": ENGINEERED,
    "categories": {c: sorted(clean[c].dropna().unique().tolist()) for c in CATEGORICAL},
    "decision_threshold": 0.5,
    "cv_results": cv_results,
    "metrics_test": test_metrics,
    "training_approval_rate": round(float(y.mean()), 4),
    "n_train": len(X_train), "n_test": len(X_test),
    "data": "synthetic (data/generate_data.py, seed 2024)",
    "versions": {"python": platform.python_version(), "scikit-learn": sklearn.__version__,
                 "pandas": pd.__version__, "numpy": np.__version__},
}
(out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2))
reloaded = joblib.load(out_dir / "model.joblib")            # sanity check: reload and compare
assert np.allclose(reloaded.predict_proba(X_test), final_model.predict_proba(X_test))
print("Saved:", sorted(p.name for p in out_dir.iterdir()))
print("Reloaded pipeline gives identical predictions")
