import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'training-in-notebook',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Training a Model in a Jupyter Notebook',
    summary: 'Use the notebook to explore and pick a model — with fixed seeds, a full Pipeline and a clean re-run — so the result can be turned into a reproducible training script.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['ml-notebook-not-enough'],
    related: [
      'separating-training-inference-code',
      'saving-preprocessing-pipelines',
      'model-artifacts',
    ],
    keywords: ['jupyter', 'notebook', 'training', 'random seed', 'reproducible', 'synthetic data'],
    learningObjectives: [
      'Train in a notebook in a way that is easy to move into a script later',
      'Generate the synthetic loan dataset used throughout this module',
      'Know the notebook habits that prevent deployment problems',
    ],
    what: 'Notebook training is the experimentation phase: load data, explore it, try preprocessing and models, compare cross-validation scores, and choose a final approach. The output is a *decision* (which pipeline, which hyper-parameters) — not yet a production artifact.',
    why: 'Most deployment bugs are born in the notebook: preprocessing done \'by hand\' outside the pipeline, columns dropped in a cell nobody re-runs, random splits that change every run. A few habits make the jump to `train.py` and FastAPI painless.',
    how: `Good notebook habits for models that will be deployed:

1. **Fix randomness:** pass \`random_state=42\` (or a \`seed\`) to splits, models and data generation.
2. **Put every preprocessing step inside a \`Pipeline\`/\`ColumnTransformer\`** — never \`df["income"] = scaler.fit_transform(...)\` in a separate cell.
3. **Write the feature list down explicitly** (\`FEATURES = [...]\`) and select columns with it.
4. **Evaluate on a held-out test set** after choosing hyper-parameters with cross-validation.
5. **Restart & Run All** before trusting the result.
6. Move the final code into \`train.py\` (next topic).`,
    when: 'During exploration and model selection — before you have decided what to deploy.',
    whenNot: 'Don\'t produce the production artifact from an interactive notebook session; produce it from a script that anyone can re-run.',
    where: '`notebooks/01-eda.ipynb`, `notebooks/02-model-selection.ipynb` in a typical ML repository.',
    analogy: 'The notebook is your rough-draft notebook at school: scribbles allowed. The final essay (train.py) is clean and can be read top to bottom.',
    explanation: [
      {
        heading: 'The dataset used in this module',
        body: `All examples in 18.2–18.4 use a **synthetic** (computer-generated) loan dataset so you can reproduce every number:

- \`age\` (21–59), \`experience\` (years, derived from age), \`income\` (grows with experience, ~5% missing), \`employment_type\` (salaried / self_employed / unemployed)
- \`approved\` (1/0) — mostly driven by income, a bit by experience, strongly reduced for unemployed applicants.

With \`seed=42\` you get exactly the same 1000 rows as shown in the outputs.`,
      },
      {
        heading: 'Notebook → script checklist',
        body: `- All imports at the top.
- No cell depends on a cell *below* it.
- Feature list and target name are constants.
- Preprocessing + model = one Pipeline object.
- Metrics printed at the end.

If these are true, copying the cells into \`train.py\` is mechanical.`,
      },
    ],
    examples: [
      {
        id: 'make-loan-data',
        title: 'make_data.py — the reproducible synthetic dataset',
        language: 'python',
        filename: 'make_data.py',
        description: 'Save this next to your notebook/scripts. Every later example imports `make_loan_data` from it.',
        code: `import numpy as np
import pandas as pd


def make_loan_data(n: int = 1000, seed: int = 42) -> pd.DataFrame:
    """Synthetic loan applications. Same seed -> exactly the same rows every time."""
    rng = np.random.default_rng(seed)
    age = rng.integers(21, 60, size=n)
    experience = np.clip(age - 22 - rng.integers(0, 8, size=n), 0, None)
    income = rng.normal(28000 + 2000 * experience, 12000).clip(8000, 200000).round(-2)
    employment = rng.choice(["salaried", "self_employed", "unemployed"], size=n, p=[0.6, 0.3, 0.1])
    bonus = np.select([employment == "salaried", employment == "self_employed"], [0.3, 0.0], -2.0)
    score = (income - 45000) / 12000 + 0.08 * (experience - 5) + bonus + rng.normal(0, 0.7, size=n)
    df = pd.DataFrame({
        "age": age,
        "income": income,
        "experience": experience,
        "employment_type": employment,
        "approved": (score > 0).astype(int),
    })
    df.loc[rng.random(n) < 0.05, "income"] = np.nan   # ~5% missing incomes, like real data
    return df


if __name__ == "__main__":
    df = make_loan_data()
    print(df.head())
    print(df.shape)
    print(df["approved"].value_counts(normalize=True).round(2))
    print(df.isna().sum()["income"], "missing incomes")`,
        lineByLine: [
          {
            lines: '7',
            text: 'A NumPy random generator with a fixed seed — same seed, same data, every run.',
          },
          {
            lines: '8-11',
            text: 'Generate age, experience (age minus education years), income (grows with experience) and employment type.',
          },
          {
            lines: '12-13',
            text: 'A hidden \'true\' scoring rule plus noise decides approval — the model will try to learn it.',
          },
          {
            lines: '14-20',
            text: 'Assemble a pandas DataFrame with the four features and the target.',
          },
          {
            lines: '21',
            text: 'Blank out ~5% of incomes to mimic real messy data (handled later by SimpleImputer).',
          },
          {
            lines: '25-30',
            text: 'Running the file directly prints a preview.',
          },
        ],
        run: 'python make_data.py',
        output: `   age   income  experience employment_type  approved
0   24  19100.0           0        salaried         0
1   51  87100.0          24        salaried         1
2   46  68400.0          20        salaried         1
3   38  42600.0           9        salaried         1
4   37  54700.0          14        salaried         1
(1000, 5)
approved
1    0.68
0    0.32
Name: proportion, dtype: float64
51 missing incomes`,
        outputNote: 'Real output (NumPy 2.5, pandas 3.1). The data is synthetic — invented for teaching, not real lending data.',
      },
      {
        id: 'notebook-model-selection',
        title: 'Model selection cells: Pipeline + GridSearchCV',
        language: 'python',
        filename: 'explore.ipynb (cells as one script)',
        description: 'The experimentation you already know — but with everything inside one Pipeline, so the winner can be saved as a single object.',
        code: `# %% [cell 1] load data
import pandas as pd
from make_data import make_loan_data

df = make_loan_data(n=1000, seed=42)
print(df.shape)

# %% [cell 2] quick EDA
print(df.describe().round(1).loc[["mean", "min", "max"]])
print(df.isna().sum().to_dict())
print(df.groupby("employment_type")["approved"].mean().round(2).to_dict())

# %% [cell 3] try a model with cross-validation
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

pre = ColumnTransformer([
    ("num", Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]),
     ["age", "income", "experience"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["employment_type"]),
])
pipe = Pipeline([("preprocess", pre), ("model", LogisticRegression(max_iter=1000))])
search = GridSearchCV(pipe, {"model__C": [0.01, 0.1, 1, 10]}, cv=5, scoring="roc_auc")
search.fit(df.drop(columns="approved"), df["approved"])
print("best:", search.best_params_, "cv roc_auc:", round(search.best_score_, 3))`,
        lineByLine: [
          {
            lines: '9-11',
            text: 'EDA: summary stats, missing values, approval rate by employment type (unemployed: only 33%).',
          },
          {
            lines: '21-25',
            text: 'Preprocessing lives INSIDE the pipeline: imputer + scaler for numbers, one-hot for the category.',
          },
          {
            lines: '26',
            text: 'The full pipeline: preprocessing + model, a single estimator object.',
          },
          {
            lines: '27-28',
            text: 'Tune C with 5-fold CV on ROC AUC; `model__C` addresses the C parameter of the step named \'model\'.',
          },
        ],
        run: 'python notebook_cells.py',
        output: `(1000, 5)
       age    income  experience  approved
mean  40.1   57646.7        15.1       0.7
min   21.0    8000.0         0.0       0.0
max   59.0  121500.0        37.0       1.0
{'age': 0, 'income': 51, 'experience': 0, 'employment_type': 0, 'approved': 0}
{'salaried': 0.72, 'self_employed': 0.71, 'unemployed': 0.33}
best: {'model__C': 1} cv roc_auc: 0.983`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Scaling or encoding columns in separate cells before the train/test split.',
        why: 'Leaks test information into training and the fitted transformers are not saved with the model.',
        fix: 'Put transformers inside the Pipeline and split first.',
      },
      {
        mistake: 'No random_state anywhere.',
        why: 'Every run produces different splits/models; you can\'t reproduce the deployed model.',
        fix: 'Fix seeds in data generation, splits and models.',
      },
      {
        mistake: 'Selecting features with a list that only exists in a deleted cell.',
        why: 'Hidden state; the script version will break.',
        fix: 'Define FEATURES as a constant at the top.',
      },
    ],
    bestPractices: [
      'Everything that transforms features goes inside the Pipeline.',
      'Fix all random seeds.',
      'Restart & Run All before saving anything.',
      'Keep notebooks for research; produce artifacts from scripts.',
    ],
    realWorld: 'A data scientist explores credit data in a notebook, finds that a ColumnTransformer + logistic regression with C=1 is best, then copies the final cells into `train.py`. CI runs `train.py` to produce the artifact, so anyone can reproduce the exact model months later.',
    quiz: [
      {
        question: 'Why put scaling inside the Pipeline instead of a separate notebook cell?',
        options: [
          'It looks nicer',
          'So the fitted scaler is saved with the model and applied identically at inference',
          'Pipelines train faster',
          'StandardScaler requires it',
        ],
        answer: 1,
        explanation: 'A Pipeline bundles fitted preprocessing with the model — one object to save and load.',
      },
      {
        question: 'What does `random_state=42` give you?',
        options: ['Better accuracy', 'Reproducible results', 'Faster training', 'GPU usage'],
        answer: 1,
        explanation: 'Fixed seeds make splits and models identical across runs.',
      },
      {
        question: 'In GridSearchCV over a Pipeline, how do you address C of the step named \'model\'?',
        options: ['C', 'model.C', 'model__C', 'model_C'],
        answer: 2,
        explanation: 'scikit-learn uses `<step>__<param>` (double underscore).',
      },
    ],
  },
  {
    id: 'separating-training-inference-code',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Separating Training Code from Inference Code',
    summary: 'Put training in train.py, serving in app/, and anything both need (feature lists, custom transformers) in a shared importable package — never in __main__.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['training-in-notebook', 'python-modules-packages'],
    related: [
      'training-vs-inference',
      'project-structure',
      'model-artifacts',
      'training-serving-skew',
    ],
    keywords: [
      'train.py',
      'project structure',
      '__main__',
      'pickle custom function',
      'FunctionTransformer',
      'shared module',
    ],
    learningObjectives: [
      'Lay out an ML API repository with separate training and serving code',
      'Understand why custom functions defined in a training script break unpickling',
      'Put shared code in an importable package used by both sides',
    ],
    what: `A clean ML project has **two entry points** that never import each other:

- \`train.py\` — reads data, fits, evaluates, **writes** the artifact.
- \`app/main.py\` — the FastAPI service that **reads** the artifact and predicts.

Code both need (feature list, custom feature-engineering functions, custom transformers) lives in a **shared package** (e.g. \`loan_ml/\`) that both import.`,
    why: `- The API should not depend on training libraries, data access or training time.
- Pickle (used by joblib) saves **references** to functions and classes by their module path, not their code. If you define \`add_features\` inside \`train.py\` and run it as a script, pickle records it as \`__main__.add_features\`. In the API process \`__main__\` is a different file, so loading fails — a classic, confusing error shown below.`,
    how: `\`\`\`text
loan-project/
├── loan_ml/              # shared, importable code
│   ├── __init__.py
│   └── features.py       # FEATURES list, add_features(), custom transformers
├── train.py              # offline: fit + save artifact
├── app/
│   ├── __init__.py
│   └── main.py           # online: FastAPI, loads artifact
├── models/
│   └── loan_model/1.0/   # model.joblib + metadata.json
├── tests/
└── requirements.txt
\`\`\`

Rule: \`train.py\` and \`app/\` may both import \`loan_ml\`; neither imports the other.`,
    when: 'From the very first model you intend to serve — restructuring later is harder.',
    whenNot: 'A throwaway experiment that will never be served can live in one notebook.',
    where: 'Every maintainable ML service. Larger teams split even further: a `training/` repo/pipeline and a `serving/` repo, sharing a versioned feature package.',
    analogy: 'A bakery (training) and a shop (serving) share the same recipe book (shared package). The shop doesn\'t need ovens; it needs the bread and the label that says what\'s in it.',
    explanation: [
      {
        heading: 'The __main__ pickle trap',
        body: `When you run \`python train.py\`, Python names that file's module \`__main__\`. A function defined there is pickled as \`__main__.add_features\`. When \`uvicorn app.main:app\` later unpickles the model, it looks for \`add_features\` in *its* \`__main__\` (uvicorn's entry point) — not there → \`AttributeError: Can't get attribute 'add_features' on <module '__main__'>\`.

Fix: define it in \`loan_ml/features.py\` and import it in \`train.py\`. Pickle then stores \`loan_ml.features.add_features\`, which the API can import as long as \`loan_ml\` is installed/available.`,
      },
      {
        heading: 'Lambdas can\'t be pickled',
        body: '`FunctionTransformer(lambda X: X / 1000)` cannot be saved with pickle/joblib at all. Always use a named function in a shared module.',
      },
      {
        heading: 'What the API needs to install',
        body: 'The serving environment needs the same libraries the artifact references (scikit-learn, the same version), plus your shared package — but not training-only extras (plotting, notebooks, data connectors).',
      },
    ],
    examples: [
      {
        id: 'main-pickle-bug',
        title: 'The bug: a custom function defined in the training script',
        language: 'python',
        filename: 'train_bad.py',
        description: 'Feature engineering with `FunctionTransformer` is great — but the function is defined in the script itself. Saving works. Loading in another program fails.',
        code: `import joblib
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

from make_data import make_loan_data


def add_features(X):
    X = X.copy()
    X["income_per_year_exp"] = X["income"] / (X["experience"] + 1)
    return X


df = make_loan_data().dropna()
pipe = Pipeline([("features", FunctionTransformer(add_features)),
                 ("scale", StandardScaler()), ("model", LogisticRegression())])
pipe.fit(df[["age", "income", "experience"]], df["approved"])
joblib.dump(pipe, "model.joblib")
print("saved")`,
        lineByLine: [
          {
            lines: '9-12',
            text: 'A custom feature: income divided by (experience + 1). Defined in THIS file, which runs as `__main__`.',
          },
          {
            lines: '16-17',
            text: 'The function becomes the first pipeline step.',
          },
          {
            lines: '19',
            text: 'joblib pickles a reference `__main__.add_features`, not the function\'s code.',
          },
        ],
        run: 'python train_bad.py && python serve_load.py',
        output: `saved
Traceback (most recent call last):
  ...
AttributeError: Can't get attribute 'add_features' on <module '__main__' from '.../serve_load.py'>`,
        outputNote: 'Real error (Python 3.13, middle of the traceback shortened). `serve_load.py` is the 3-line loader shown in the next example.',
      },
      {
        id: 'shared-module-fix',
        title: 'The fix: shared code in an importable package',
        language: 'python',
        filename: 'loan_ml/features.py + train.py + serve_load.py',
        description: 'Move the function to `loan_ml/features.py` (with an empty `loan_ml/__init__.py`). Training imports it; the serving side doesn\'t even need to import it explicitly — pickle imports `loan_ml.features` by itself.',
        code: `# ---- loan_ml/features.py ----
"""Code shared by training AND serving. Both import from here."""

FEATURES = ["age", "income", "experience"]


def add_features(X):
    X = X.copy()
    X["income_per_year_exp"] = X["income"] / (X["experience"] + 1)
    return X

# ---- train.py ----
import joblib
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

from loan_ml.features import FEATURES, add_features
from make_data import make_loan_data

df = make_loan_data().dropna()
pipe = Pipeline([("features", FunctionTransformer(add_features)),
                 ("scale", StandardScaler()), ("model", LogisticRegression())])
pipe.fit(df[FEATURES], df["approved"])
joblib.dump(pipe, "model.joblib")
print("saved; pickle refers to", add_features.__module__ + "." + add_features.__name__)

# ---- serve_load.py ----
import joblib
import pandas as pd

model = joblib.load("model.joblib")       # pickle imports loan_ml.features automatically
row = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5}])
print("P(approved) =", round(float(model.predict_proba(row)[0, 1]), 3))`,
        lineByLine: [
          {
            lines: '1-10',
            text: 'Shared package: the feature list and the feature function live here, importable by name.',
          },
          {
            lines: '18',
            text: 'train.py imports them — so pickle records `loan_ml.features.add_features`.',
          },
          {
            lines: '21-26',
            text: 'Same pipeline as before; the print proves the stored reference is now a real module path.',
          },
          {
            lines: '29-34',
            text: 'The loader (stand-in for the API) just loads and predicts; unpickling imports loan_ml.features automatically.',
          },
        ],
        run: 'python train.py && python serve_load.py',
        output: `saved; pickle refers to loan_ml.features.add_features
P(approved) = 0.63`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Defining custom transformers/functions in train.py or a notebook.',
        why: 'Pickle stores `__main__.<name>`, which doesn\'t exist in the API process.',
        fix: 'Put them in a shared, importable module.',
      },
      {
        mistake: 'The API importing train.py to reuse constants.',
        why: 'Importing runs the training code (or at least pulls in training dependencies).',
        fix: 'Constants go in the shared package or in metadata.json.',
      },
      {
        mistake: 'Using lambdas in FunctionTransformer.',
        why: 'Lambdas can\'t be pickled.',
        fix: 'Use named functions in a module.',
      },
    ],
    bestPractices: [
      'Two entry points (train.py, app/main.py) + one shared package.',
      'Make the shared package installable (`pip install -e .`) so both sides import it the same way.',
      'Keep serving dependencies minimal and pinned.',
    ],
    realWorld: 'A team\'s API crashed at startup after a refactor moved a custom `RatioTransformer` class from `train.py` into a notebook. They created `credit_features/transformers.py`, retrained, and added a CI test that loads the artifact in a fresh process — the bug can\'t return silently.',
    quiz: [
      {
        question: 'Why does unpickling fail when a custom function was defined in train.py run as a script?',
        options: [
          'joblib can\'t save functions',
          'Pickle stored a reference to `__main__.<function>`, which doesn\'t exist in the API process',
          'The function is too large',
          'scikit-learn forbids custom functions',
        ],
        answer: 1,
        explanation: 'Pickle stores import paths, not code. `__main__` differs between processes.',
      },
      {
        question: 'Where should a custom transformer class used in your Pipeline live?',
        options: [
          'In the notebook',
          'In train.py',
          'In a shared importable package used by both training and serving',
          'In metadata.json',
        ],
        answer: 2,
        explanation: 'Both sides must be able to import it by the same module path.',
      },
      {
        question: 'Should app/main.py import train.py?',
        options: [
          'Yes, to reuse code',
          'No — shared code goes in a separate package',
          'Only in production',
          'Only for tests',
        ],
        answer: 1,
        explanation: 'Importing train.py would run or pull in training code; keep entry points independent.',
      },
    ],
  },
  {
    id: 'model-artifacts',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Model Artifacts: What Exactly Do You Save?',
    summary: 'A model artifact is everything inference needs, frozen on disk: the fitted pipeline, the feature contract, label names, version and environment info.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['separating-training-inference-code'],
    related: [
      'saving-models-joblib',
      'saving-preprocessing-pipelines',
      'model-metadata',
      'model-versioning',
      'onnx-model-export',
    ],
    keywords: ['artifact', 'serialization', 'save model', 'model file', 'bundle'],
    learningObjectives: [
      'Define a model artifact and list what belongs in it',
      'Choose a serialization format by framework',
      'Lay out an artifact folder',
    ],
    what: `**Serialization** = converting an in-memory object into bytes you can store in a file (and **deserialization** = turning them back into the object).

A **model artifact** is the serialized output of training — the file(s) the API loads. For a scikit-learn model that is usually:

- \`model.joblib\` — the fitted **Pipeline** (preprocessing + model),
- \`metadata.json\` — version, features in order, label names, metrics, library versions,
- optionally sample input/output for smoke tests, and a model card (README) describing intended use.`,
    why: 'Saving only the bare estimator loses the preprocessing; saving without metadata loses *what the numbers mean*. The artifact must be complete enough that a different person, on a different machine, months later, can serve it correctly.',
    how: `Format by framework:

- **scikit-learn:** \`joblib\` (or \`pickle\`; \`skops\` for safer loading) — or export to **ONNX** for portability.
- **PyTorch:** \`torch.save(model.state_dict(), ...)\` (weights) + your model class code; or export to ONNX / TorchScript-style formats.
- **TensorFlow/Keras:** \`model.save("model.keras")\`; \`SavedModel\` export for TF Serving.
- **XGBoost/LightGBM:** their own \`save_model\` formats (JSON/UBJ/text) are more stable across versions than pickle.

Then one folder per version:

\`\`\`text
models/loan_model/1.0/
├── model.joblib
└── metadata.json
\`\`\``,
    when: 'At the end of every training run you might deploy.',
    where: 'Local `models/` folders, object storage (S3/GCS/Azure Blob), model registries (MLflow, SageMaker, Vertex AI), or baked into Docker images.',
    analogy: 'A packed lunch box with a label: the food (fitted pipeline) plus a sticker listing ingredients, date and who made it (metadata). Food without a label is risky to eat.',
    explanation: [
      {
        heading: 'Artifact checklist',
        body: `- Fitted preprocessing **and** model (ideally one Pipeline).
- Exact feature names **in order** and their types.
- Allowed categories / valid ranges (or the schema that enforces them).
- Mapping from class numbers to labels (\`{0: "Rejected", 1: "Approved"}\`).
- Decision threshold if not 0.5.
- Version, training date, data snapshot id, metrics.
- Library versions (Python, scikit-learn, numpy).`,
      },
      {
        heading: 'Artifacts are large and binary — don\'t commit big ones to Git',
        body: 'Small artifacts (a few MB) in a demo repo are fine. Real artifacts belong in object storage or a registry, with Git tracking only code and maybe a pointer (DVC, MLflow URIs).',
      },
    ],
    examples: [
      {
        id: 'artifact-folder',
        title: 'A real artifact folder produced by train.py',
        language: 'json',
        filename: 'models/loan_model/1.0/metadata.json',
        description: 'Written next to `model.joblib` by the `train.py` script from *Offline training vs online inference*. The API reads both files at startup.',
        code: `{
  "version": "1.0",
  "trained_at": "2026-12-05T19:56:02+00:00",
  "features": [
    "age",
    "income",
    "experience"
  ],
  "labels": {
    "0": "Rejected",
    "1": "Approved"
  },
  "metrics": {
    "accuracy": 0.932
  },
  "sklearn_version": "1.9.1"
}`,
        outputNote: 'Real file content generated by train.py (your trained_at timestamp will differ).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saving only the estimator (`model.joblib` of LogisticRegression).',
        why: 'The fitted scaler/encoder are lost; inference gets unscaled data.',
        fix: 'Save the whole Pipeline.',
      },
      {
        mistake: 'No record of the label mapping.',
        why: 'The API returns 0/1 and nobody knows which means \'Approved\'.',
        fix: 'Store labels in metadata.',
      },
      {
        mistake: 'Overwriting artifacts in place.',
        why: 'No rollback, no audit trail.',
        fix: 'One folder per version.',
      },
    ],
    bestPractices: [
      'Artifact = pipeline + metadata, versioned folder, never edited after creation.',
      'Prefer framework-native or portable formats (ONNX, XGBoost JSON) for long-lived models.',
      'Store artifacts in object storage/registries, not in Git, once they grow.',
    ],
    realWorld: 'An MLflow-based team logs each training run\'s pipeline, input example, metrics and environment; the deployment job pulls `models:/loan_model/Production`, which resolves to a specific immutable artifact version.',
    quiz: [
      {
        question: 'What is serialization?',
        options: [
          'Sorting data',
          'Converting an in-memory object to bytes that can be stored/transferred',
          'Training in series',
          'Encrypting a model',
        ],
        answer: 1,
        explanation: 'Serialization writes objects to bytes; deserialization restores them.',
      },
      {
        question: 'Which is NOT normally part of a model artifact?',
        options: [
          'Fitted pipeline',
          'Feature names in order',
          'The full raw training database',
          'Library versions',
        ],
        answer: 2,
        explanation: 'Training data is referenced (e.g. a snapshot id), not shipped with the serving artifact.',
      },
      {
        question: 'Best format to save a full scikit-learn Pipeline for a Python API?',
        options: ['CSV', 'joblib', 'JSON of coefficients only', 'PNG'],
        answer: 1,
        explanation: 'joblib (pickle-based) restores the whole fitted Pipeline object.',
      },
    ],
  },
  {
    id: 'pickle-for-models',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Pickle (and Its Security Risk)',
    summary: 'pickle can save almost any Python object, including models — but loading a pickle can run arbitrary code, so never unpickle files you don\'t trust.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['model-artifacts'],
    related: ['saving-models-joblib', 'loading-saved-model', 'onnx-model-export'],
    keywords: ['pickle', 'pkl', 'unpickle', 'security', 'arbitrary code execution', 'skops', '__reduce__'],
    learningObjectives: [
      'Save and load a model with pickle',
      'Explain why loading an untrusted pickle is dangerous — with a harmless demonstration',
      'Know safer alternatives (trusted sources only, skops, ONNX)',
    ],
    what: '`pickle` is Python\'s built-in serializer. `pickle.dump(obj, file)` writes an object; `pickle.load(file)` rebuilds it. scikit-learn models are commonly saved this way (joblib is built on top of pickle).',
    why: 'It works for nearly any Python object with zero extra code. But a pickle file is not just data — it is a small **program** of instructions for rebuilding objects, and those instructions can call any Python function. Loading a malicious `.pkl` can delete files, steal credentials or install malware.',
    how: `1. Saving: pickle walks the object and records 'create an instance of \`sklearn.linear_model.LogisticRegression\`, set \`coef_\` to …'.
2. Loading: pickle *executes* those instructions: imports the module, calls constructors/functions.
3. An object can customise this via \`__reduce__\`, returning *any callable* plus arguments — which pickle will call on load. That is the attack.`,
    when: 'Short-term storage of objects you created yourself, in an environment you control, with the same library versions.',
    whenNot: `- **Never** unpickle files from the internet, users, email attachments or untrusted model hubs.
- Not for long-term archival across library upgrades (pickles can break between versions).
- Not as an API input format (never accept pickled payloads in an endpoint).`,
    where: 'Internal training → serving hand-offs; caching Python objects. Many public model hubs now scan pickles or prefer safer formats (e.g. *safetensors* for neural-network weights).',
    analogy: 'A pickle file is like a flat-pack furniture box that comes with a robot that assembles it in your house. From a trusted shop: convenient. From a stranger: the robot can do anything in your house.',
    explanation: [
      {
        heading: 'Safer options',
        body: `- **Only load artifacts you produced**, from storage you control, ideally with a checksum (SHA-256) recorded at training time.
- **skops** (\`skops.io\`) — a scikit-learn-focused format that refuses to load unknown types unless you explicitly trust them.
- **ONNX** — a data-only graph format (no arbitrary Python execution at load time).
- For neural-network weights: PyTorch \`weights_only=True\` loading and the **safetensors** format.`,
      },
      {
        heading: 'Pickle and versions',
        body: 'A pickle stores class *names* and internal attributes. If scikit-learn changes a class\'s internals between versions, an old pickle may fail to load or behave differently. scikit-learn warns with `InconsistentVersionWarning` (see *Model metadata*).',
      },
    ],
    examples: [
      {
        id: 'pickle-basic',
        title: 'Saving and loading a model with pickle',
        language: 'python',
        filename: 'pickle_save.py',
        code: `import pickle
from sklearn.linear_model import LogisticRegression

model = LogisticRegression().fit([[1], [2], [8], [9]], [0, 0, 1, 1])

with open("model.pkl", "wb") as f:      # "wb" = write binary
    pickle.dump(model, f)

with open("model.pkl", "rb") as f:      # "rb" = read binary
    loaded = pickle.load(f)

print(type(loaded).__name__, loaded.predict([[1.5], [8.5]]))`,
        lineByLine: [
          {
            lines: '4',
            text: 'A tiny model: small x → class 0, large x → class 1.',
          },
          {
            lines: '6-7',
            text: 'Open the file in write-binary mode and dump the object.',
          },
          {
            lines: '9-10',
            text: 'Open in read-binary mode and load — the object is rebuilt.',
          },
          {
            lines: '12',
            text: 'The loaded model predicts exactly like the original.',
          },
        ],
        run: 'python pickle_save.py',
        output: 'LogisticRegression [0 1]',
        outputNote: 'Real output.',
      },
      {
        id: 'pickle-danger',
        title: 'Why untrusted pickles are dangerous (harmless demo)',
        language: 'python',
        filename: 'pickle_danger.py',
        description: 'The \'attacker\' object only calls `print`, but it could call `os.system` or anything else. Note the code runs during `pickle.loads` — before you ever use the object.',
        code: `import pickle


class Innocent:
    # __reduce__ tells pickle HOW to rebuild the object on load.
    # An attacker can make it call ANY function -- here just print().
    def __reduce__(self):
        return (print, ("!!! Arbitrary code ran while unpickling !!!",))


payload = pickle.dumps(Innocent())
print("Attacker sends", len(payload), "bytes called 'model.pkl'")
print("Victim calls pickle.loads(...)")
result = pickle.loads(payload)
print("Returned object:", result)`,
        lineByLine: [
          {
            lines: '4-8',
            text: '`__reduce__` tells pickle: \'to rebuild me, call print(<message>)\'. An attacker would return a dangerous function instead.',
          },
          {
            lines: '11',
            text: 'Serialize — this payload could be named model.pkl and uploaded anywhere.',
          },
          {
            lines: '14',
            text: 'Merely LOADING executes the function.',
          },
        ],
        run: 'python pickle_danger.py',
        output: `Attacker sends 83 bytes called 'model.pkl'
Victim calls pickle.loads(...)
!!! Arbitrary code ran while unpickling !!!
Returned object: None`,
        outputNote: 'Real output. joblib.load has the same risk because it uses pickle internally.',
      },
      {
        id: 'skops-safe',
        title: 'A safer alternative for scikit-learn: skops',
        language: 'python',
        filename: 'skops_demo.py',
        description: 'skops lists every type in the file that is not on its built-in trusted list; you must approve them explicitly. For a plain LogisticRegression nothing extra needs approval.',
        code: `import skops.io as sio
from sklearn.linear_model import LogisticRegression

model = LogisticRegression().fit([[1], [2], [8], [9]], [0, 0, 1, 1])
sio.dump(model, "model.skops")

untrusted = sio.get_untrusted_types(file="model.skops")
print("Types needing approval:", untrusted)
loaded = sio.load("model.skops", trusted=untrusted)   # only after YOU reviewed the list
print(loaded.predict([[1.5], [8.5]]))`,
        lineByLine: [
          {
            lines: '5',
            text: 'Save in the skops format.',
          },
          {
            lines: '7-8',
            text: 'Ask which types would need trusting — review this list before loading files from others.',
          },
          {
            lines: '9',
            text: 'Load, passing only types you reviewed.',
          },
        ],
        run: 'pip install skops && python skops_demo.py',
        output: `Types needing approval: []
[0 1]`,
        outputNote: 'Real output with skops 0.16.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Downloading a `model.pkl` from a forum and loading it to \'try it\'.',
        why: 'Loading executes arbitrary code with your user\'s permissions.',
        fix: 'Only load pickles you created or from verified, trusted sources; prefer safer formats.',
      },
      {
        mistake: 'Accepting pickled objects in an API request.',
        why: 'Remote code execution on your server.',
        fix: 'Accept JSON validated by Pydantic only.',
      },
      {
        mistake: 'Expecting old pickles to load after upgrading scikit-learn.',
        why: 'Internal attributes change between versions.',
        fix: 'Pin versions; retrain or re-export when upgrading.',
      },
    ],
    bestPractices: [
      'Treat pickle/joblib files like executable programs.',
      'Record a SHA-256 checksum of each artifact and verify it before loading.',
      'Prefer skops/ONNX when artifacts cross trust boundaries.',
    ],
    realWorld: 'Security researchers have repeatedly found malicious pickled \'models\' uploaded to public model hubs. Hubs now scan uploads and promote safer formats — a reminder that a model file can be malware.',
    quiz: [
      {
        question: 'When does malicious code in a pickle run?',
        options: [
          'Only when you call predict',
          'During loading (pickle.load / joblib.load)',
          'Never, pickle is safe',
          'Only on Windows',
        ],
        answer: 1,
        explanation: 'Rebuilding the object executes the instructions, including attacker-chosen callables.',
      },
      {
        question: 'Is joblib.load safe for untrusted files?',
        options: [
          'Yes, joblib is different',
          'No — joblib uses pickle internally',
          'Only with compress=3',
          'Only for numpy arrays',
        ],
        answer: 1,
        explanation: 'joblib has the same arbitrary-code risk.',
      },
      {
        question: 'Which is a safer format to exchange scikit-learn models with others?',
        options: [
          'pickle with a .txt extension',
          'skops or ONNX',
          'Python source of the notebook',
          'Zip of the pickle',
        ],
        answer: 1,
        explanation: 'skops restricts types; ONNX is a data-only graph format.',
      },
    ],
  },
  {
    id: 'saving-models-joblib',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving and Loading Models with Joblib',
    summary: 'joblib.dump / joblib.load are the standard way to save scikit-learn models and pipelines — efficient for large NumPy arrays, with optional compression.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['pickle-for-models'],
    related: [
      'saving-preprocessing-pipelines',
      'loading-saved-model',
      'why-not-load-per-request',
      'ml-memory-management',
    ],
    keywords: ['joblib', 'dump', 'load', 'compress', 'save sklearn model', '.joblib'],
    learningObjectives: [
      'Save and load a scikit-learn model with joblib',
      'Understand the compression trade-off (size vs load time)',
      'Know joblib\'s limits (same security and version rules as pickle)',
    ],
    what: '`joblib` is a library (installed with scikit-learn) whose `dump`/`load` functions serialize Python objects like pickle does, but store large NumPy arrays more efficiently. scikit-learn\'s own documentation uses it for model persistence.',
    why: 'Models such as random forests contain big arrays (tree structures). joblib saves and loads them faster and more compactly than plain pickle, and can compress them in one argument.',
    how: `\`\`\`python
import joblib
joblib.dump(pipeline, "model.joblib")            # save
joblib.dump(pipeline, "model.joblib", compress=3) # save smaller (slower to load)
pipeline = joblib.load("model.joblib")           # load
\`\`\`

- \`compress\` = 0–9 (zlib level) or a tuple like \`("lzma", 3)\`.
- The file is a pickle with arrays stored efficiently — **same security warning as pickle**.
- Load with the **same scikit-learn version** you trained with.`,
    when: 'The default for scikit-learn models and pipelines served by a Python API.',
    whenNot: 'Untrusted sources (use skops/ONNX); non-Python consumers (use ONNX); very long-term archival across many library upgrades (retrain or export).',
    where: '`train.py` ends with `joblib.dump(...)`; the FastAPI lifespan starts with `joblib.load(...)`.',
    analogy: 'pickle is a general moving box; joblib is a moving box with special padded compartments for heavy items (NumPy arrays).',
    explanation: [
      {
        heading: 'Compression trade-off',
        body: 'Compression makes files smaller (cheaper storage, faster downloads, smaller Docker images) but loading takes longer because data must be decompressed. In the example: 2.93 MB → 0.50 MB, while load time went from ~28 ms to ~53 ms. For an API that loads once at startup, either is fine; for huge models, measure.',
      },
      {
        heading: 'Load once, not per request',
        body: 'Even a 30 ms load is far more than a prediction for a small model. Load at startup (lifespan) — see 18.4.',
      },
    ],
    examples: [
      {
        id: 'joblib-compress',
        title: 'joblib dump/load with and without compression',
        language: 'python',
        filename: 'joblib_save.py',
        code: `import os
import time

import joblib
from sklearn.ensemble import RandomForestClassifier
from make_data import make_loan_data

df = make_loan_data().dropna()
X, y = df[["age", "income", "experience"]], df["approved"]
model = RandomForestClassifier(n_estimators=200, random_state=42).fit(X, y)

joblib.dump(model, "rf.joblib")                  # no compression
joblib.dump(model, "rf_c3.joblib", compress=3)   # zlib level 3
for path in ["rf.joblib", "rf_c3.joblib"]:
    t0 = time.perf_counter()
    m = joblib.load(path)
    ms = (time.perf_counter() - t0) * 1000
    print(f"{path:13} {os.path.getsize(path)/1e6:5.2f} MB  load {ms:6.1f} ms")

print(m.predict(X.head(3)), list(y.head(3)))`,
        lineByLine: [
          {
            lines: '8-10',
            text: 'Train a 200-tree random forest on the loan data (big arrays inside).',
          },
          {
            lines: '12-13',
            text: 'Save twice: plain and zlib-compressed (level 3).',
          },
          {
            lines: '14-18',
            text: 'Time loading each file and print its size.',
          },
          {
            lines: '20',
            text: 'The reloaded model predicts the first three rows — matching the true labels.',
          },
        ],
        run: 'python joblib_save.py',
        output: `rf.joblib      2.93 MB  load   28.3 ms
rf_c3.joblib   0.50 MB  load   53.3 ms
[0 1 1] [0, 1, 1]`,
        outputNote: 'Real output (joblib 1.6, scikit-learn 1.9). Times vary by machine and disk cache.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `joblib.load` inside the endpoint.',
        why: 'Disk read + unpickle on every request (tens–hundreds of ms).',
        fix: 'Load once at startup with lifespan.',
      },
      {
        mistake: 'Saving with one scikit-learn version and loading with another.',
        why: 'May warn, break or silently change behaviour.',
        fix: 'Pin versions; store sklearn_version in metadata and check it.',
      },
      {
        mistake: 'Using relative paths that depend on the current working directory.',
        why: '`uvicorn` started from another folder can\'t find `model.joblib`.',
        fix: 'Build paths from a config setting or `Path(__file__).parent`.',
      },
    ],
    bestPractices: [
      'Save the whole Pipeline, not the bare estimator.',
      'Name files clearly inside versioned folders (`models/loan_model/1.0/model.joblib`).',
      'Treat .joblib files as trusted-only.',
    ],
    realWorld: 'A churn API\'s Docker image bundles a 40 MB compressed random forest (`compress=3`) to keep the image small; at container start the lifespan function loads it in ~0.4 s, then serves predictions in ~5 ms each.',
    quiz: [
      {
        question: 'Which call saves a fitted pipeline?',
        options: [
          'joblib.save(pipeline)',
          'joblib.dump(pipeline, \'model.joblib\')',
          'pipeline.to_joblib()',
          'pickle.write(pipeline)',
        ],
        answer: 1,
        explanation: '`joblib.dump(obj, filename)`.',
      },
      {
        question: 'What does `compress=3` trade?',
        options: [
          'Accuracy for speed',
          'Smaller file for slower loading',
          'Security for size',
          'Nothing',
        ],
        answer: 1,
        explanation: 'Compressed files are smaller but must be decompressed on load.',
      },
      {
        question: 'Is joblib safe for files from strangers?',
        options: ['Yes', 'No, it uses pickle', 'Only compressed files', 'Only on Linux'],
        answer: 1,
        explanation: 'Same arbitrary-code risk as pickle.',
      },
    ],
  },
  {
    id: 'onnx-model-export',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'ONNX: A Portable Model Format',
    summary: 'Convert a scikit-learn pipeline to ONNX with skl2onnx and run it with onnxruntime — no scikit-learn, no pickle, and usable from many languages.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['saving-models-joblib'],
    related: [
      'pickle-for-models',
      'fastapi-vs-model-serving-platforms',
      'mobile-ml-predictions',
      'pytorch-model-saving',
    ],
    keywords: ['onnx', 'onnxruntime', 'skl2onnx', 'portable', 'interoperability', 'inference session'],
    learningObjectives: [
      'Convert a fitted scikit-learn Pipeline to ONNX',
      'Run inference with onnxruntime and compare with scikit-learn',
      'Judge when ONNX is worth the extra step',
    ],
    what: `**ONNX** (Open Neural Network Exchange) is an open file format that describes a model as a **graph of math operations** (scale, multiply, sigmoid…) plus the learned numbers. It is data, not Python code.

- **skl2onnx** converts scikit-learn models/pipelines to ONNX.
- **onnxruntime** is a fast inference engine (C++ core) that runs ONNX models from Python, C#, Java, JavaScript, mobile and more.`,
    why: `- **Portability:** the same file runs in Python, C#, Java, browsers (onnxruntime-web) and phones.
- **No pickle:** loading doesn't execute arbitrary Python.
- **Lighter serving image:** the API needs onnxruntime and NumPy, not scikit-learn.
- **Speed:** often faster inference, and access to GPU / specialised hardware providers.
- Deep-learning frameworks (PyTorch, TensorFlow) can export to ONNX too, and serving platforms like Triton run ONNX natively.`,
    how: `1. Train the pipeline as usual (here on a float32 NumPy array).
2. \`to_onnx(pipe, X[:1])\` — one sample row tells the converter the input type and width.
3. Save the bytes to \`loan.onnx\`.
4. \`onnxruntime.InferenceSession("loan.onnx")\` and \`sess.run(None, {"X": rows})\` → labels and probabilities.`,
    when: 'Non-Python consumers, untrusted/long-lived artifact exchange, latency-sensitive serving, mobile/edge deployment, or when a serving platform expects ONNX.',
    whenNot: 'Pipelines with custom Python functions/transformers that have no ONNX converter; quick internal projects where joblib is simpler. Not every scikit-learn estimator or option is supported — check the converter\'s documentation.',
    where: 'C#/.NET and Java backends using Python-trained models; on-device inference; Triton/KServe deployments; speeding up Python APIs.',
    analogy: 'joblib is a Word document — perfect if everyone has Word (Python + scikit-learn). ONNX is a PDF — anyone can open it, with a lightweight reader.',
    explanation: [
      {
        heading: 'Inputs are typed tensors',
        body: 'ONNX models take named, typed arrays (here: `X`, float32, shape `[None, 3]` — `None` means \'any number of rows\'). In the API you convert your validated Pydantic input to `np.array([[age, income, experience]], dtype=np.float32)` in the **training column order**.',
      },
      {
        heading: 'Categorical columns',
        body: 'Pipelines with a ColumnTransformer and string categories can be converted too, but inputs then need per-column definitions (initial types). Start with numeric-only examples, then read the skl2onnx docs for mixed types.',
      },
      {
        heading: '`zipmap: False`',
        body: 'By default classifiers output probabilities as a list of dicts (`ZipMap`). `options={"zipmap": False}` returns a plain probability matrix instead — simpler to use.',
      },
    ],
    examples: [
      {
        id: 'onnx-export-run',
        title: 'Export the loan pipeline to ONNX and run it with onnxruntime',
        language: 'python',
        filename: 'onnx_export.py',
        code: `import numpy as np
import onnxruntime as ort
from skl2onnx import to_onnx
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from make_data import make_loan_data

df = make_loan_data().dropna()
X = df[["age", "income", "experience"]].to_numpy(dtype=np.float32)
y = df["approved"].to_numpy()

pipe = Pipeline([("scale", StandardScaler()), ("model", LogisticRegression())]).fit(X, y)

# 1. Convert: give ONE example row so skl2onnx knows the input type and width
onx = to_onnx(pipe, X[:1], options={"zipmap": False})
with open("loan.onnx", "wb") as f:
    f.write(onx.SerializeToString())

# 2. Run with onnxruntime -- no scikit-learn needed at this point
sess = ort.InferenceSession("loan.onnx", providers=["CPUExecutionProvider"])
print("inputs :", [(i.name, i.shape, i.type) for i in sess.get_inputs()])
print("outputs:", [o.name for o in sess.get_outputs()])

row = np.array([[30, 50000, 5]], dtype=np.float32)
label, proba = sess.run(None, {"X": row})
print("onnx    :", label, proba.round(3))
print("sklearn :", pipe.predict(row), pipe.predict_proba(row).round(3))`,
        lineByLine: [
          {
            lines: '10-12',
            text: 'Three numeric features as a float32 NumPy array (ONNX favours float32).',
          },
          {
            lines: '14',
            text: 'A normal scikit-learn Pipeline: scaler + logistic regression.',
          },
          {
            lines: '17',
            text: 'Convert. The sample row X[:1] defines input name/type/width; zipmap False → plain probability array.',
          },
          {
            lines: '18-19',
            text: 'Write the ONNX graph to a file.',
          },
          {
            lines: '22',
            text: 'Load the file into an onnxruntime session on the CPU.',
          },
          {
            lines: '23-24',
            text: 'Inspect the model\'s declared inputs and outputs.',
          },
          {
            lines: '26-29',
            text: 'Predict the same applicant with ONNX and with scikit-learn — identical results.',
          },
        ],
        run: 'pip install skl2onnx onnxruntime && python onnx_export.py',
        output: `inputs : [('X', [None, 3], 'tensor(float)')]
outputs: ['label', 'probabilities']
onnx    : [1] [[0.363 0.637]]
sklearn : [1] [[0.363 0.637]]`,
        outputNote: 'Real output (skl2onnx 1.20, onnxruntime 1.32). The serving side would only need `import onnxruntime` + NumPy.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Passing float64 data to a model converted with float32 inputs.',
        why: 'onnxruntime raises a type error.',
        fix: 'Convert inputs with `.astype(np.float32)`.',
      },
      {
        mistake: 'Feeding columns in a different order than training.',
        why: 'ONNX uses positions, not names — silently wrong predictions.',
        fix: 'Build the array from a fixed feature list stored in metadata.',
      },
      {
        mistake: 'Assuming every pipeline converts.',
        why: 'Custom transformers and some estimators/options have no converter.',
        fix: 'Convert early in the project and test parity (ONNX vs scikit-learn) on a test set.',
      },
    ],
    bestPractices: [
      'Add a parity test: ONNX and scikit-learn predictions must match within a tolerance.',
      'Store the feature order and input name in metadata.json.',
      'Use ONNX when artifacts cross language or trust boundaries.',
    ],
    realWorld: 'A fintech trains models in Python but its core banking system is in C#. Models are exported to ONNX and run in-process with onnxruntime for .NET — no Python services needed in the payment path.',
    quiz: [
      {
        question: 'What does an ONNX file contain?',
        options: [
          'Python source code',
          'A graph of math operations plus learned weights',
          'A pickle',
          'Training data',
        ],
        answer: 1,
        explanation: 'ONNX is a data description of the computation, not executable Python.',
      },
      {
        question: 'Why pass `X[:1]` to `to_onnx`?',
        options: [
          'To train it',
          'To tell the converter the input type and number of features',
          'To test accuracy',
          'It is required to be empty',
        ],
        answer: 1,
        explanation: 'The sample defines the input signature.',
      },
      {
        question: 'Which is a key benefit of serving with onnxruntime?',
        options: [
          'No need for training',
          'Runs without scikit-learn/pickle and from many languages',
          'Automatically more accurate',
          'Works with any custom Python function',
        ],
        answer: 1,
        explanation: 'Portability and a lighter, safer runtime.',
      },
    ],
  },
  {
    id: 'pytorch-model-saving',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving PyTorch Models (state_dict)',
    summary: 'For PyTorch, save the learned weights (state_dict), and in the API rebuild the model class, load the weights with weights_only=True, and call eval().',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['model-artifacts'],
    related: [
      'keras-model-saving',
      'onnx-model-export',
      'ml-memory-management',
      'pickle-for-models',
    ],
    keywords: [
      'pytorch',
      'torch.save',
      'torch.load',
      'state_dict',
      'weights_only',
      'eval',
      'inference_mode',
      'deep learning',
    ],
    learningObjectives: [
      'Understand (gently) what a PyTorch model and its state_dict are',
      'Save and load weights the recommended way',
      'Know the inference must-dos: eval(), inference_mode(), map_location',
    ],
    what: `**PyTorch** is the most popular deep-learning library. You haven't learned deep learning yet, so here is just enough:

- A **neural network** is a stack of layers; each layer does \`output = weights × input + bias\`, often followed by a simple non-linear function (like ReLU = \`max(0, x)\`).
- In PyTorch you define a network as a Python **class** (subclass of \`nn.Module\`).
- The learned numbers (all weights and biases) are stored in a dictionary called the **state_dict**: layer name → **tensor** (a NumPy-like array).

The recommended way to save a PyTorch model is to save the **state_dict**, not the whole object.`,
    why: `- The state_dict is just named arrays — robust across code refactors.
- Loading with \`torch.load(..., weights_only=True)\` refuses to unpickle arbitrary objects, which protects you from malicious files (newer PyTorch versions use \`weights_only=True\` by default).
- Saving the whole model object (\`torch.save(model)\`) pickles your class by reference — the same \`__main__\` and refactoring problems as scikit-learn pickles.`,
    how: `1. **Training side:** \`torch.save(model.state_dict(), "loan_net.pt")\`.
2. **API side:** import the *same class* from your shared package → \`model = LoanNet()\` → \`model.load_state_dict(torch.load(path, map_location="cpu", weights_only=True))\`.
3. \`model.eval()\` — switches layers like Dropout/BatchNorm to inference behaviour.
4. Predict inside \`with torch.inference_mode():\` — turns off gradient tracking (training-only bookkeeping), saving memory and time.
5. Remember preprocessing (scaling) is NOT inside a PyTorch model unless you put it there — save your scaler too.`,
    when: 'Any PyTorch model you will serve: neural nets for tabular data, images, text.',
    whenNot: 'Don\'t install PyTorch just to serve scikit-learn models. If the serving environment shouldn\'t depend on PyTorch, export to ONNX.',
    where: 'Image classifiers, text models, recommendation embeddings — served by FastAPI (small/medium models) or by GPU-oriented servers (large models).',
    analogy: 'The class is the empty bookshelf design; the state_dict is the books. You ship the books and rebuild the same shelf at the destination, then put the books back in the right places.',
    explanation: [
      {
        heading: 'GPU or CPU? (your RTX 3050, 6 GB)',
        body: `- \`map_location="cpu"\` lets you load weights trained on a GPU onto a CPU-only server.
- To use your laptop's NVIDIA GPU: install the CUDA build of PyTorch, then \`model.to("cuda")\` and move input tensors with \`.to("cuda")\`.
- 6 GB of GPU memory comfortably holds small and medium models (most image classifiers, small text models). Large language models need quantisation or more VRAM — covered in 18.6.
- Many small models serve perfectly well on CPU; measure before needing a GPU.`,
      },
      {
        heading: 'Installing PyTorch',
        body: 'Use the install selector on pytorch.org: on Windows with an NVIDIA GPU pick the CUDA build; for a CPU-only server pick the (much smaller) CPU build, e.g. `pip install torch --index-url https://download.pytorch.org/whl/cpu`.',
      },
      {
        heading: 'Checkpoints vs inference weights',
        body: 'During training people often save a *checkpoint* dict with model weights, optimizer state and epoch number to resume training. For serving you only need the model\'s state_dict.',
      },
    ],
    examples: [
      {
        id: 'torch-state-dict',
        title: 'Save and load a tiny network\'s state_dict',
        language: 'python',
        filename: 'torch_save.py',
        description: 'The network is untrained (random weights) — the point is the save/load mechanics, which are identical for a trained model.',
        code: `import torch
from torch import nn


# A tiny neural network: 3 inputs -> 8 hidden numbers -> 1 output score
class LoanNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(nn.Linear(3, 8), nn.ReLU(), nn.Linear(8, 1))

    def forward(self, x):
        return self.layers(x)


torch.manual_seed(0)
model = LoanNet()                     # (training loop omitted -- weights are random here)

# ---- SAVE: only the learned numbers (the "state_dict") ----
torch.save(model.state_dict(), "loan_net.pt")
print("Saved tensors:", {k: tuple(v.shape) for k, v in model.state_dict().items()})

# ---- LOAD (in the API): rebuild the class, then pour the numbers in ----
loaded = LoanNet()
state = torch.load("loan_net.pt", map_location="cpu", weights_only=True)
loaded.load_state_dict(state)
loaded.eval()                         # switch off training-only behaviour

x = torch.tensor([[0.3, -0.8, 1.1]])  # already-scaled features
with torch.inference_mode():          # no gradient bookkeeping -> faster, less memory
    print("original:", model(x).item())
    print("loaded  :", loaded(x).item())`,
        lineByLine: [
          {
            lines: '6-12',
            text: 'A network class: Linear(3→8) → ReLU → Linear(8→1). `forward` describes how input flows through the layers.',
          },
          {
            lines: '15-16',
            text: 'Fixed seed, create the model (a real project would train it here).',
          },
          {
            lines: '19-20',
            text: 'Save only the state_dict and show what it contains: two weight matrices and two bias vectors.',
          },
          {
            lines: '23-25',
            text: 'API side: rebuild the class, load weights safely onto the CPU, pour them in.',
          },
          {
            lines: '26',
            text: 'eval(): inference behaviour for layers like Dropout/BatchNorm.',
          },
          {
            lines: '28-31',
            text: 'Predict with gradients off; original and loaded models give the same output.',
          },
        ],
        run: 'pip install torch --index-url https://download.pytorch.org/whl/cpu && python torch_save.py',
        output: `Saved tensors: {'layers.0.weight': (8, 3), 'layers.0.bias': (8,), 'layers.2.weight': (1, 8), 'layers.2.bias': (1,)}
original: 0.18861305713653564
loaded  : 0.18861305713653564`,
        outputNote: 'Real output with PyTorch 2.15 (CPU build). The number is a raw score (\'logit\'); a sigmoid would turn it into a probability.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `model.eval()`.',
        why: 'Dropout stays active and BatchNorm uses batch statistics → random/wrong predictions.',
        fix: 'Call eval() once after loading.',
      },
      {
        mistake: 'Loading GPU-saved weights on a CPU server without map_location.',
        why: 'Raises an error about CUDA not being available.',
        fix: '`torch.load(path, map_location=\'cpu\', weights_only=True)`.',
      },
      {
        mistake: 'Saving the whole model with `torch.save(model)`.',
        why: 'Pickles the class by reference; breaks on refactors and is less safe to load.',
        fix: 'Save the state_dict; keep the class in a shared module.',
      },
      {
        mistake: 'Not saving the input scaler.',
        why: 'Neural nets are very sensitive to unscaled inputs.',
        fix: 'Save preprocessing (e.g. a scikit-learn scaler) alongside the weights.',
      },
    ],
    bestPractices: [
      'state_dict + model class in a shared package + preprocessing artifact + metadata.',
      'Always `weights_only=True` when loading.',
      '`eval()` + `torch.inference_mode()` for serving.',
      'Load once at startup; move to GPU once, not per request.',
    ],
    realWorld: 'A medical-imaging startup trains a CNN on rented GPUs, saves `state_dict` to S3, and serves it on a GPU node via FastAPI; for a CPU-only partner deployment they export the same weights to ONNX.',
    quiz: [
      {
        question: 'What is a PyTorch state_dict?',
        options: [
          'The training data',
          'A dictionary of layer names to learned weight tensors',
          'The model\'s Python source',
          'The optimizer',
        ],
        answer: 1,
        explanation: 'It holds all learned parameters by name.',
      },
      {
        question: 'Why call `model.eval()` before serving?',
        options: [
          'To compile the model',
          'To switch layers like Dropout/BatchNorm to inference behaviour',
          'To load weights',
          'To use the GPU',
        ],
        answer: 1,
        explanation: 'Training-mode layers behave differently and would distort predictions.',
      },
      {
        question: 'What does `weights_only=True` do in torch.load?',
        options: [
          'Loads faster',
          'Only allows loading tensors/simple types, blocking arbitrary pickled objects',
          'Skips biases',
          'Loads on GPU',
        ],
        answer: 1,
        explanation: 'It is a safety restriction against malicious pickles.',
      },
    ],
  },
  {
    id: 'keras-model-saving',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving TensorFlow/Keras Models (.keras)',
    summary: 'Keras saves architecture + weights + training config in one .keras file with model.save(); load with keras.saving.load_model. Use export for TF Serving.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['model-artifacts'],
    related: [
      'pytorch-model-saving',
      'onnx-model-export',
      'fastapi-vs-model-serving-platforms',
    ],
    keywords: ['keras', 'tensorflow', '.keras', 'h5', 'savedmodel', 'load_model', 'tf serving'],
    learningObjectives: [
      'Save and load a Keras model in the modern .keras format',
      'Know the legacy formats (.h5, SavedModel) and when they appear',
      'Plan preprocessing and memory for Keras in an API',
    ],
    what: '**Keras** is a high-level deep-learning API (Keras 3 can run on TensorFlow, JAX or PyTorch backends). Unlike PyTorch\'s weights-only approach, `model.save("model.keras")` stores **everything in one zip file**: the architecture, the weights and the compile configuration.',
    why: 'One file is easy to version and load: `keras.saving.load_model("model.keras")` rebuilds the model without you re-writing the class (as long as custom layers are registered/importable).',
    how: `- **Save:** \`model.save("loan_net.keras")\`.
- **Load:** \`model = keras.saving.load_model("loan_net.keras")\`.
- **Predict:** \`model.predict(x, verbose=0)\` or call \`model(x)\` for small batches (lower overhead).
- **Legacy formats:** \`.h5\` (HDF5, old Keras 2) and TensorFlow **SavedModel** folders. For TensorFlow Serving use \`model.export("export_dir")\`, which writes a SavedModel.`,
    when: 'When your team trains with Keras/TensorFlow.',
    whenNot: 'Don\'t add TensorFlow (a large dependency) to an API just to serve a tiny model — consider ONNX export.',
    where: 'Keras-trained image and text models served by FastAPI; TF Serving deployments using exported SavedModels.',
    analogy: 'A .keras file is a ready-to-assemble kit with instructions included; PyTorch\'s state_dict is the parts only — you bring the instructions (class code).',
    explanation: [
      {
        heading: 'Custom objects',
        body: 'If the model uses custom layers or loss functions, decorate them with `@keras.saving.register_keras_serializable()` in a shared module (or pass `custom_objects=` when loading). Same lesson as pickling custom functions: the serving process must be able to import them.',
      },
      {
        heading: 'GPU memory on a 6 GB card',
        body: 'TensorFlow by default reserves most of the GPU\'s memory at startup. On a shared 6 GB GPU enable memory growth (`tf.config.experimental.set_memory_growth(gpu, True)`) so other processes can use the card too.',
      },
    ],
    examples: [
      {
        id: 'keras-save-load',
        title: 'Train, save and reload a tiny Keras model',
        language: 'python',
        filename: 'keras_save.py',
        description: 'X_train_scaled/y_train are assumed to be your scaled features and labels (e.g. from a StandardScaler you also save).',
        code: `import keras
import numpy as np

model = keras.Sequential([
    keras.Input(shape=(3,)),                     # 3 features: age, income, experience
    keras.layers.Dense(8, activation="relu"),
    keras.layers.Dense(1, activation="sigmoid"), # output = probability of approval
])
model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
model.fit(X_train_scaled, y_train, epochs=20, verbose=0)

model.save("loan_net.keras")                     # architecture + weights + config

# ---- in the API (load once at startup) ----
loaded = keras.saving.load_model("loan_net.keras")
x = np.array([[-0.908, -0.286, -0.932]], dtype="float32")   # already scaled!
print(loaded.predict(x, verbose=0))`,
        lineByLine: [
          {
            lines: '4-8',
            text: 'A small network: input of 3 numbers → 8 hidden units → 1 sigmoid output (a probability).',
          },
          {
            lines: '9-10',
            text: 'Configure and train (inputs must already be scaled).',
          },
          {
            lines: '12',
            text: 'Save everything to one .keras file.',
          },
          {
            lines: '15-17',
            text: 'Load and predict; the input must be scaled exactly like training data.',
          },
        ],
        run: 'pip install keras tensorflow && python keras_save.py',
        outputNote: 'Not executed here (TensorFlow is not installed in the verification environment). The API pattern is the same as for joblib/PyTorch: load once in lifespan, apply saved preprocessing, predict.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `.h5` for new projects.',
        why: 'Legacy format with limitations in Keras 3.',
        fix: 'Use `.keras`; use `model.export()` for TF Serving.',
      },
      {
        mistake: 'Calling `model.predict` for one row in a hot loop.',
        why: 'predict has noticeable per-call overhead.',
        fix: 'Batch rows, or call `model(x, training=False)` for tiny inputs.',
      },
      {
        mistake: 'Forgetting custom layers are needed at load time.',
        why: 'Loading fails with unknown layer errors.',
        fix: 'Register custom objects in a shared module.',
      },
    ],
    bestPractices: [
      '`.keras` for Keras-native loading; `export()` → SavedModel for TF Serving.',
      'Save the preprocessing (scaler/vocabulary) next to the model or inside it as preprocessing layers.',
      'Load once; enable GPU memory growth on shared GPUs.',
    ],
    realWorld: 'A retailer\'s demand model is trained in Keras. The data team saves `demand.keras` plus `scaler.joblib`; the FastAPI service loads both at startup and serves forecasts to the planning tool.',
    quiz: [
      {
        question: 'What does a .keras file contain?',
        options: [
          'Only weights',
          'Architecture, weights and compile config',
          'Only Python code',
          'Training data',
        ],
        answer: 1,
        explanation: 'It\'s a complete, single-file model.',
      },
      {
        question: 'How do you produce a model for TensorFlow Serving from Keras 3?',
        options: [
          'model.save(\'m.h5\')',
          'model.export(\'export_dir\')',
          'pickle.dump(model)',
          'joblib.dump(model)',
        ],
        answer: 1,
        explanation: 'export() writes a SavedModel for serving.',
      },
      {
        question: 'Why must custom layers be importable at load time?',
        options: [
          'For speed',
          'The loader must rebuild their objects by name',
          'Keras requires internet',
          'They store data',
        ],
        answer: 1,
        explanation: 'Like pickle, deserialization needs the class definitions.',
      },
    ],
  },
  {
    id: 'training-serving-skew',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Why Saving Only the Model Is Not Enough (Training-Serving Skew)',
    summary: 'If the API doesn\'t apply exactly the same fitted preprocessing as training, predictions are silently wrong — here, every single applicant gets approved.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-inference', 'saving-models-joblib'],
    related: [
      'saving-preprocessing-pipelines',
      'saving-encoders-scalers',
      'feature-names-order',
      'data-drift',
    ],
    keywords: [
      'training-serving skew',
      'scaler not saved',
      'StandardScaler',
      'preprocessing mismatch',
      'consistency',
    ],
    learningObjectives: [
      'Define training-serving skew',
      'Reproduce the bug of forgetting the fitted scaler, with real numbers',
      'List the common sources of skew and how to prevent each',
    ],
    what: `**Training-serving skew** is any difference between how features were prepared during **training** and how they are prepared during **serving**. The model still runs and still returns numbers — they are just wrong. No error, no warning.

The classic cause: the notebook fitted a \`StandardScaler\` (and a \`OneHotEncoder\`), trained the model on the *transformed* data, and saved **only the model**.`,
    why: `A model learns weights for the data it saw. Logistic regression trained on scaled income (values around -2…+3) learned that a +1 change matters a lot. Give it raw income (50000) and the weighted sum explodes → probability 1.000 for everyone.

Encoders matter just as much: if the API builds one-hot columns itself, a different category order (\`[salaried, self_employed, unemployed]\` vs alphabetical vs first-seen) silently moves the 1 to the wrong column.`,
    how: `Sources of skew and fixes:

- **Missing fitted transformers** (scaler, encoder, imputer) → save the whole Pipeline.
- **Re-fitting at serving time** (\`scaler.fit_transform(request_row)\`) → only \`transform\` with training-fitted objects.
- **Different code** for feature engineering in training (pandas) and serving (hand-written JS/Java) → one shared Python implementation inside the pipeline.
- **Different column order/names** → select columns by an explicit saved feature list.
- **Different units/encodings** (monthly vs yearly income, "Self-Employed" vs "self_employed") → strict input schema + normalisation.
- **Different library versions** → pin and record versions.`,
    when: 'Check for skew whenever you deploy a model, change preprocessing, or see production predictions that look \'too good\', \'all the same\' or very different from offline evaluation.',
    where: 'One of the most frequent root causes of \'the model worked in the notebook but is useless in production\' incidents.',
    analogy: 'A recipe that says \'add 2 cups\' was written with a US cup. In the restaurant someone uses a mug three times bigger. Same recipe, same steps — inedible result, and no alarm goes off.',
    explanation: [
      {
        heading: 'Read the demo output carefully',
        body: `- The scaler learned \`mean income = 57,646.7\` and \`std = 25,073.7\`.
- Applicant: age 25, income 30,000, experience 2 — a weak applicant.
- With proper scaling: **P(approved) = 0.064** → rejected. Correct.
- With raw values: **P(approved) = 1.000** → approved.
- Across the whole dataset: the correct pipeline approves 67.7% (close to the true 68%); the broken API approves **100%**.`,
      },
      {
        heading: 'Catch skew with tests',
        body: `- **Golden test:** store a few input rows and their expected probabilities at training time; the API test asserts the same outputs.
- **Distribution check:** compare the API's prediction rate on a sample with offline evaluation.
- **Monitoring:** watch live prediction distributions (18.8).`,
      },
    ],
    examples: [
      {
        id: 'skew-demo',
        title: 'The bug: model saved, scaler forgotten',
        language: 'python',
        filename: 'skew_demo.py',
        description: 'Training and \'API\' are simulated in one script so you can see both numbers side by side. In real life the scaler would simply not exist in the API process.',
        code: `import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

from make_data import make_loan_data

df = make_loan_data().dropna()
X = df[["age", "income", "experience"]]
y = df["approved"]

# ---------- training notebook ----------
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)            # learns mean & std of each column
model = LogisticRegression().fit(X_scaled, y)
joblib.dump(model, "model_only.joblib")       # BUG: only the model is saved, not the scaler

print("Scaler learned means:", [round(float(v), 1) for v in scaler.mean_])
print("Scaler learned stds: ", [round(float(v), 1) for v in scaler.scale_])

# ---------- API process (scaler is gone) ----------
model = joblib.load("model_only.joblib")
applicant = pd.DataFrame([{"age": 25, "income": 30000, "experience": 2}])

wrong = model.predict_proba(applicant.to_numpy())[0, 1]
right = model.predict_proba(scaler.transform(applicant))[0, 1]
print(f"Raw features (no scaler)  -> P(approved) = {wrong:.3f}")
print(f"Scaled like training      -> P(approved) = {right:.3f}")

# How bad is it across the whole dataset?
print("Approval rate, correct pipeline:", model.predict(scaler.transform(X)).mean().round(3))
print("Approval rate, unscaled input  :", model.predict(X.to_numpy()).mean().round(3))`,
        lineByLine: [
          {
            lines: '13-15',
            text: 'Training: fit the scaler on training data, train the model on SCALED features.',
          },
          {
            lines: '16',
            text: 'The bug: only the model is saved.',
          },
          {
            lines: '18-19',
            text: 'What the scaler learned — numbers the API will not have.',
          },
          {
            lines: '22-23',
            text: 'API side: load the model, receive a weak applicant.',
          },
          {
            lines: '25',
            text: 'What the buggy API does: raw features straight into the model.',
          },
          {
            lines: '26',
            text: 'What it should do: transform with the TRAINING-fitted scaler.',
          },
          {
            lines: '31-32',
            text: 'Damage across the whole dataset: approval rate with and without scaling.',
          },
        ],
        run: 'python skew_demo.py',
        output: `Scaler learned means: [40.2, 57646.7, 15.2]
Scaler learned stds:  [11.3, 25073.7, 11.0]
Raw features (no scaler)  -> P(approved) = 1.000
Scaled like training      -> P(approved) = 0.064
Approval rate, correct pipeline: 0.677
Approval rate, unscaled input  : 1.0`,
        outputNote: 'Real output. No exception, no warning — the API would happily approve every applicant.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saving only the estimator after manual preprocessing.',
        why: 'The fitted transformers are lost.',
        fix: 'Pipeline (or at least a bundle with all fitted transformers).',
      },
      {
        mistake: 'Calling fit_transform on incoming requests.',
        why: 'Statistics computed from one row are meaningless.',
        fix: 'transform only, with training-fitted objects.',
      },
      {
        mistake: 'Re-implementing feature engineering in another language for the frontend.',
        why: 'Two implementations drift apart.',
        fix: 'Clients send raw features; the server owns all preprocessing.',
      },
    ],
    bestPractices: [
      'One fitted Pipeline = one artifact = one source of truth for preprocessing.',
      'Golden-input tests comparing API output with training-time expected output.',
      'Monitor prediction distributions after every deployment.',
    ],
    realWorld: 'A ride-hailing ETA model was trained with distances in kilometres, but a new mobile client sent miles. Predictions were off by ~40% for weeks until monitoring showed the ETA error distribution shifted. The fix: explicit units in the schema and a validation range that would have rejected the values.',
    quiz: [
      {
        question: 'What is training-serving skew?',
        options: [
          'The model trained too long',
          'Differences between feature preparation in training and in serving',
          'A skewed target distribution',
          'Server CPU imbalance',
        ],
        answer: 1,
        explanation: 'Same model, differently prepared inputs → silently wrong outputs.',
      },
      {
        question: 'In the demo, what approval rate did the broken API produce?',
        options: ['67.7%', '50%', '100%', '0%'],
        answer: 2,
        explanation: 'Raw incomes made every weighted sum huge → everyone approved.',
      },
      {
        question: 'Which is the most robust fix?',
        options: [
          'Tell the frontend to scale the inputs',
          'Save and load the fitted Pipeline including the scaler',
          'Re-fit the scaler on each request',
          'Use a bigger model',
        ],
        answer: 1,
        explanation: 'The Pipeline guarantees identical preprocessing.',
      },
      {
        question: 'Why is skew dangerous compared to a crash?',
        options: [
          'It is slower',
          'It produces plausible-looking wrong answers without any error',
          'It uses more memory',
          'It only affects tests',
        ],
        answer: 1,
        explanation: 'Crashes are noticed immediately; silent wrong predictions can run for weeks.',
      },
    ],
  },
  {
    id: 'saving-preprocessing-pipelines',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving the Full Preprocessing + Model Pipeline',
    summary: 'Train one scikit-learn Pipeline (ColumnTransformer + model), save it with joblib, reload it in another process and predict from raw features — the gold-standard artifact.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    prerequisites: ['training-serving-skew', 'saving-models-joblib'],
    related: [
      'saving-encoders-scalers',
      'feature-names-order',
      'ml-categorical-features',
      'ml-missing-values',
      'model-metadata',
    ],
    keywords: [
      'Pipeline',
      'ColumnTransformer',
      'SimpleImputer',
      'OneHotEncoder',
      'StandardScaler',
      'joblib',
      'handle_unknown',
    ],
    learningObjectives: [
      'Build a Pipeline that imputes, scales, one-hot encodes and classifies',
      'Save it as one joblib artifact and reload it in a separate script',
      'Predict on raw rows including a missing value and an unseen category',
      'Inspect the fitted transformers after loading',
    ],
    what: `A scikit-learn **Pipeline** chains steps: every step except the last is a *transformer* (has \`fit\`/\`transform\`), the last is the *model*. A **ColumnTransformer** applies different transformers to different columns (numbers vs categories) and concatenates the results.

When you \`fit\` the Pipeline, every transformer learns its statistics from training data; when you \`joblib.dump\` it, **all fitted steps are saved together**. When you \`predict\`, the raw input goes through exactly the same steps.`,
    why: 'This is the single most effective way to prevent training-serving skew. The API sends raw features (as a DataFrame with named columns) and never re-implements any preprocessing.',
    how: `1. Define \`NUMERIC\` and \`CATEGORICAL\` column lists.
2. Numeric branch: \`SimpleImputer(median)\` → \`StandardScaler()\`.
3. Categorical branch: \`SimpleImputer(most_frequent)\` → \`OneHotEncoder(handle_unknown="ignore")\`.
4. \`Pipeline([("preprocess", ColumnTransformer(...)), ("model", LogisticRegression())])\`.
5. \`fit\` on the training split; evaluate on the test split.
6. \`joblib.dump(pipeline, "models/loan_model/1.0/pipeline.joblib")\`.
7. In another process: \`joblib.load(...)\` and \`predict\`/\`predict_proba\` on a DataFrame of raw rows.`,
    when: 'Always, for scikit-learn models you intend to serve.',
    whenNot: 'If parts of preprocessing can\'t live in scikit-learn (e.g. a call to an external feature store), keep them in a shared, tested module and document them in metadata.',
    where: 'This exact pattern is the artifact served by the FastAPI endpoints in 18.3 (version 2.0 of the loan API uses this 4-feature pipeline).',
    analogy: 'Instead of shipping a cake plus a separate bag of icing and hoping the shop decorates it the same way, you ship the finished, decorated cake in one box.',
    explanation: [
      {
        heading: 'What happened to the third applicant?',
        body: `\`{"age": 23, "income": None, "experience": 0, "employment_type": "student"}\`

- **income None** → the numeric imputer replaced it with the **training median**.
- **"student"** was never seen in training → \`OneHotEncoder(handle_unknown="ignore")\` encoded it as all zeros instead of crashing.
- The model still produced an answer (rejected, P = 0.281).

Whether that is *desirable* is a product decision — the API in 18.3 rejects unknown categories with a 422 before they reach the model, and reports when income was missing.`,
      },
      {
        heading: 'Inspecting the loaded pipeline',
        body: `- \`pipeline.feature_names_in_\` → the raw columns the pipeline expects.
- \`pipeline.named_steps["preprocess"].get_feature_names_out()\` → the 6 engineered columns the model actually sees.
- \`pipeline.named_steps["preprocess"].named_transformers_["cat"]\` → the fitted encoder (its \`categories_\`).

Useful for metadata, debugging and documentation.`,
      },
      {
        heading: 'GridSearchCV fits the same way',
        body: 'If you tuned with `GridSearchCV(pipeline, ...)`, save `search.best_estimator_` — it is the refitted Pipeline with the best parameters.',
      },
    ],
    examples: [
      {
        id: 'train-full-pipeline',
        title: 'Train and save the complete pipeline',
        language: 'python',
        filename: 'train_pipeline.py',
        code: `from pathlib import Path

import joblib
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from make_data import make_loan_data

NUMERIC = ["age", "income", "experience"]
CATEGORICAL = ["employment_type"]
FEATURES = NUMERIC + CATEGORICAL

df = make_loan_data()
X, y = df[FEATURES], df["approved"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

preprocess = ColumnTransformer([
    ("num", Pipeline([
        ("impute", SimpleImputer(strategy="median")),
        ("scale", StandardScaler()),
    ]), NUMERIC),
    ("cat", Pipeline([
        ("impute", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ]), CATEGORICAL),
])

pipeline = Pipeline([
    ("preprocess", preprocess),
    ("model", LogisticRegression(max_iter=1000)),
])

pipeline.fit(X_train, y_train)
print("Test accuracy:", round(accuracy_score(y_test, pipeline.predict(X_test)), 3))

out = Path("models/loan_model/1.0")
out.mkdir(parents=True, exist_ok=True)
joblib.dump(pipeline, out / "pipeline.joblib")
print("Saved to", out / "pipeline.joblib")`,
        lineByLine: [
          {
            lines: '14-16',
            text: 'Explicit feature lists — the order of FEATURES is the contract with the API.',
          },
          {
            lines: '18-22',
            text: 'Load all 1000 rows (including missing incomes) and make a stratified 80/20 split.',
          },
          {
            lines: '24-28',
            text: 'Numeric branch: median imputation, then standardisation.',
          },
          {
            lines: '29-32',
            text: 'Categorical branch: most-frequent imputation, then one-hot encoding that ignores unseen categories.',
          },
          {
            lines: '35-38',
            text: 'Preprocessing + model in one Pipeline object.',
          },
          {
            lines: '40-41',
            text: 'Fit every step on training data only; evaluate on the test split.',
          },
          {
            lines: '43-46',
            text: 'Save the whole fitted pipeline into a versioned folder.',
          },
        ],
        run: 'python train_pipeline.py',
        output: `Test accuracy: 0.895
Saved to models/loan_model/1.0/pipeline.joblib`,
        outputNote: 'Real output. The whole fitted pipeline is a ~4 KB file.',
      },
      {
        id: 'reload-full-pipeline',
        title: 'Reload in a different process and predict raw rows',
        language: 'python',
        filename: 'predict_pipeline.py',
        description: 'A separate script — exactly what the API will do. No scaler, encoder or imputer code here: they are all inside the artifact.',
        code: `import joblib
import pandas as pd

pipeline = joblib.load("models/loan_model/1.0/pipeline.joblib")

applicants = pd.DataFrame([
    {"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"},
    {"age": 45, "income": 120000, "experience": 20, "employment_type": "self_employed"},
    {"age": 23, "income": None, "experience": 0, "employment_type": "student"},
])

print(pipeline.predict(applicants))
print(pipeline.predict_proba(applicants).round(3))
print(pipeline.named_steps["preprocess"].get_feature_names_out())`,
        lineByLine: [
          {
            lines: '4',
            text: 'One line restores preprocessing + model.',
          },
          {
            lines: '6-10',
            text: 'Raw rows as a DataFrame with named columns: a typical applicant, a strong one, and a messy one (missing income, unseen category).',
          },
          {
            lines: '12-13',
            text: 'Classes and probabilities [P(rejected), P(approved)] for each row.',
          },
          {
            lines: '14',
            text: 'The 6 columns the model sees after preprocessing (3 scaled numbers + 3 one-hot columns).',
          },
        ],
        run: 'python predict_pipeline.py',
        output: `[1 1 0]
[[0.291 0.709]
 [0.    1.   ]
 [0.719 0.281]]
['num__age' 'num__income' 'num__experience'
 'cat__employment_type_salaried' 'cat__employment_type_self_employed'
 'cat__employment_type_unemployed']`,
        outputNote: 'Real output (scikit-learn 1.9). `0.` and `1.` are rounded to 3 decimals — not truly certain.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Passing a NumPy array instead of a DataFrame to a ColumnTransformer that selects columns by name.',
        why: 'Column names are gone; selection by name fails.',
        fix: 'Build a DataFrame with the training column names.',
      },
      {
        mistake: '`OneHotEncoder()` without `handle_unknown`.',
        why: 'Default is \'error\' — the first unseen category crashes the API with a 500.',
        fix: 'Use `handle_unknown=\'ignore\'` (and decide in the schema whether unknowns are allowed).',
      },
      {
        mistake: 'Saving the GridSearchCV object instead of `best_estimator_`.',
        why: 'Works but drags along CV results and is confusing.',
        fix: 'Save `search.best_estimator_`.',
      },
    ],
    bestPractices: [
      'Raw features in → Pipeline → prediction out. No preprocessing outside the pipeline.',
      'Keep FEATURES/NUMERIC/CATEGORICAL lists in metadata.json too.',
      'Test the reloaded artifact in a fresh process before shipping.',
    ],
    realWorld: 'A lender\'s credit model has 40 raw features and 300 engineered columns. Because everything lives in one Pipeline artifact, the FastAPI service is 80 lines long and never touched when the data scientists change preprocessing — they just ship a new version folder.',
    quiz: [
      {
        question: 'What does `joblib.dump(pipeline, ...)` save for a fitted Pipeline?',
        options: [
          'Only the model weights',
          'All fitted steps: imputers, scaler, encoder and model',
          'Only the parameters you passed',
          'The training data',
        ],
        answer: 1,
        explanation: 'The whole fitted object graph is serialized.',
      },
      {
        question: 'What happens to an unseen category with `OneHotEncoder(handle_unknown=\'ignore\')`?',
        options: [
          'Crash',
          'Encoded as all zeros',
          'Mapped to the most frequent category',
          'Dropped row',
        ],
        answer: 1,
        explanation: 'All one-hot columns for that feature are 0.',
      },
      {
        question: 'With median imputation, what value replaces a missing income at inference?',
        options: [
          '0',
          'The median of the request',
          'The median computed on the training data',
          'The mean of the test set',
        ],
        answer: 2,
        explanation: 'The imputer stores the training median during fit.',
      },
    ],
    challenge: {
      title: 'Add a feature without breaking serving',
      description: 'Extend `train_pipeline.py` with a new numeric feature `loan_amount` (generate it as `income * 0.3` plus noise in make_data). Make sure the saved pipeline accepts it and that `predict_pipeline.py` still works when you add the column. What happens if the API forgets to send `loan_amount`?',
      hints: [
        'Add the column to NUMERIC so it goes through the numeric branch.',
        'Missing columns in a DataFrame passed to a ColumnTransformer raise an error at predict time.',
        'This is why the schema and metadata must list every feature.',
      ],
      solution: `NUMERIC = ["age", "income", "experience", "loan_amount"]
# ... same ColumnTransformer/Pipeline, retrain, save as version 1.1
# Forgetting the column at inference raises:
# ValueError: columns are missing: {'loan_amount'}`,
      solutionExplanation: 'New features change the contract → new version, updated metadata and an updated Pydantic schema. The ColumnTransformer refuses rows without the column, which is better than silently mis-predicting.',
    },
  },
  {
    id: 'saving-encoders-scalers',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving Encoders and Scalers Separately',
    summary: 'If preprocessing isn\'t in a Pipeline, save every fitted scaler and encoder in one bundle with the model and apply them in the same order — but prefer a Pipeline.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['training-serving-skew'],
    related: [
      'saving-preprocessing-pipelines',
      'feature-names-order',
      'ml-categorical-features',
    ],
    keywords: ['StandardScaler', 'OneHotEncoder', 'LabelEncoder', 'save scaler', 'save encoder', 'bundle'],
    learningObjectives: [
      'Save fitted scalers and encoders alongside the model as one bundle',
      'Inspect what they learned (mean_, scale_, categories_)',
      'Know when this pattern is needed (e.g. neural nets) and its risks',
    ],
    what: `- A fitted **scaler** (e.g. \`StandardScaler\`) stores per-column statistics: \`mean_\`, \`scale_\`.
- A fitted **encoder** (e.g. \`OneHotEncoder\`) stores the category list per column: \`categories_\` — which fixes the column order of the one-hot output.
- A **label encoder** for the *target* stores the mapping from class names to numbers.

These are learned objects — they must be saved, exactly like the model.`,
    why: 'Sometimes preprocessing can\'t easily live in one scikit-learn Pipeline — e.g. a PyTorch/Keras model trained on features scaled by scikit-learn, or legacy code. Then the artifact must include each fitted transformer, or serving will be skewed.',
    how: `1. Fit each transformer on training data.
2. Save **one bundle** (a dict) with all transformers, the model and the column lists: \`joblib.dump({...}, "loan_bundle.joblib")\`. One file means they can't get separated or mismatched by version.
3. At inference: load the bundle, apply transformers in the **same order** with \`transform\` (never \`fit\`), concatenate in the same order, then predict.`,
    when: 'Deep-learning models with scikit-learn preprocessing; legacy projects; when different parts of the system need the same scaler.',
    whenNot: 'For pure scikit-learn models — a Pipeline does all of this automatically and is less error-prone.',
    where: 'PyTorch/Keras tabular models (scaler + weights), text models (vocabulary/tokenizer + weights), image models (normalisation constants + weights).',
    analogy: 'If you can\'t ship the decorated cake, at least ship the cake, the exact icing and the decorating instructions in the same box — never in separate parcels.',
    explanation: [
      {
        heading: 'Encoders define column order',
        body: '`OneHotEncoder.categories_` is sorted (`[\'salaried\', \'self_employed\', \'unemployed\']`). The model\'s weights correspond to those positions. Building one-hot vectors by hand in the API (e.g. in a different order) is a classic skew bug — always use the saved encoder.',
      },
      {
        heading: 'Deep-learning equivalents',
        body: 'Image models save normalisation constants (per-channel mean/std); NLP models save the tokenizer/vocabulary. Same rule: the serving process must apply the identical fitted preprocessing.',
      },
    ],
    examples: [
      {
        id: 'bundle-save',
        title: 'Bundle scaler + encoder + model + column lists',
        language: 'python',
        filename: 'separate_save.py',
        code: `import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from make_data import make_loan_data

NUMERIC = ["age", "income", "experience"]
CATEGORICAL = ["employment_type"]

df = make_loan_data().dropna()

# ---------- training: fit each transformer by hand ----------
scaler = StandardScaler().fit(df[NUMERIC])
encoder = OneHotEncoder(handle_unknown="ignore", sparse_output=False).fit(df[CATEGORICAL])
X = np.hstack([scaler.transform(df[NUMERIC]), encoder.transform(df[CATEGORICAL])])
model = LogisticRegression(max_iter=1000).fit(X, df["approved"])

# Save everything inference needs as ONE bundle (one file = they can't get separated)
joblib.dump({"scaler": scaler, "encoder": encoder, "model": model,
             "numeric": NUMERIC, "categorical": CATEGORICAL}, "loan_bundle.joblib")

# ---------- inference: load and apply in EXACTLY the same order ----------
b = joblib.load("loan_bundle.joblib")
print("scaler mean_      :", [round(float(m), 1) for m in b["scaler"].mean_])
print("encoder categories:", [list(c) for c in b["encoder"].categories_])

new = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"}])
X_new = np.hstack([b["scaler"].transform(new[b["numeric"]]),
                   b["encoder"].transform(new[b["categorical"]])])
print("features sent to model:", X_new.round(3).tolist())
print("P(approved):", round(float(b["model"].predict_proba(X_new)[0, 1]), 3))`,
        lineByLine: [
          {
            lines: '15-16',
            text: 'Fit scaler and encoder separately on training data (dense one-hot output for simplicity).',
          },
          {
            lines: '17-18',
            text: 'Concatenate scaled numbers + one-hot columns and train the model on that matrix.',
          },
          {
            lines: '21-22',
            text: 'Save EVERYTHING inference needs in one bundle file.',
          },
          {
            lines: '25-27',
            text: 'Load and inspect the learned statistics and categories.',
          },
          {
            lines: '29-31',
            text: 'Apply transform (not fit) in the same order as training.',
          },
          {
            lines: '32-33',
            text: 'Show the 6 numbers the model receives and the prediction.',
          },
        ],
        run: 'python separate_save.py',
        output: `scaler mean_      : [40.2, 57646.7, 15.2]
encoder categories: [['salaried', 'self_employed', 'unemployed']]
features sent to model: [[-0.908, -0.305, -0.928, 1.0, 0.0, 0.0]]
P(approved): 0.807`,
        outputNote: 'Real output. (Different from the Pipeline version\'s 0.709 because this model was trained on all rows without missing income and with a different setup.)',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saving the scaler and model in separate files with separate versioning.',
        why: 'Someone deploys model 1.2 with scaler 1.1 → skew.',
        fix: 'One bundle file (or one versioned folder) per artifact.',
      },
      {
        mistake: 'Hand-building one-hot vectors in the API.',
        why: 'Order or category list may differ from training.',
        fix: 'Use the saved encoder\'s transform.',
      },
      {
        mistake: 'Using LabelEncoder on input features.',
        why: 'It\'s designed for targets and imposes a fake order on categories.',
        fix: 'OneHotEncoder/OrdinalEncoder for features.',
      },
    ],
    bestPractices: [
      'Prefer a Pipeline; use bundles only when necessary.',
      'Store column lists in the bundle and in metadata.json.',
      'Unit-test that the bundle reproduces training-time transformed values for a known row.',
    ],
    realWorld: 'A PyTorch tabular model for insurance pricing ships as `weights.pt` + `preprocess.joblib` (a ColumnTransformer) + `metadata.json` in one version folder. The FastAPI lifespan loads all three; a test checks that one golden row produces the expected premium.',
    quiz: [
      {
        question: 'What does `OneHotEncoder.categories_` determine?',
        options: [
          'Model accuracy',
          'The categories and their column order in the one-hot output',
          'The scaler mean',
          'The number of trees',
        ],
        answer: 1,
        explanation: 'The model\'s weights are tied to those column positions.',
      },
      {
        question: 'Best way to keep a scaler and model in sync?',
        options: [
          'Separate files in different folders',
          'One bundle/Pipeline per version',
          'Re-fit the scaler in the API',
          'Email the mean values',
        ],
        answer: 1,
        explanation: 'Saving them together prevents version mismatches.',
      },
      {
        question: 'At inference you should call…',
        options: [
          'scaler.fit_transform(x)',
          'scaler.transform(x)',
          'scaler.fit(x)',
          'StandardScaler().transform(x)',
        ],
        answer: 1,
        explanation: 'Use the fitted scaler\'s transform only.',
      },
    ],
  },
  {
    id: 'feature-names-order',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Saving Feature Names and Order',
    summary: 'Models consume columns by position; save the exact feature list and always build inputs from it — DataFrame-trained models check names, NumPy-trained models fail silently.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['saving-preprocessing-pipelines'],
    related: ['ml-feature-ordering', 'model-metadata', 'training-serving-skew'],
    keywords: [
      'feature_names_in_',
      'column order',
      'feature order',
      'numpy vs dataframe',
      'feature names',
    ],
    learningObjectives: [
      'Explain why feature order matters',
      'Use `feature_names_in_` and metadata to record the contract',
      'Compare the behaviour of DataFrame-trained vs NumPy-trained models with wrong order',
    ],
    what: 'Internally every model works on a numeric matrix where **column 0, column 1, …** have fixed meanings learned in training. The **feature list in order** (e.g. `["age", "income", "experience", "employment_type"]`) is part of the model\'s contract and must be saved.',
    why: `Swap two columns and the model multiplies age by the experience weight — wrong predictions, no crash.

scikit-learn helps: estimators fitted on a **pandas DataFrame** remember \`feature_names_in_\` and check names at predict time. Models fitted on **NumPy arrays** have no names and cannot protect you.`,
    how: `1. Train on a DataFrame with named columns (\`df[FEATURES]\`).
2. Save \`FEATURES\` in metadata.json (and it's also in \`pipeline.feature_names_in_\`).
3. At inference, build the DataFrame with \`columns=FEATURES\` — order fixed regardless of how the request listed fields.
4. For NumPy/ONNX/PyTorch inputs, build arrays by iterating over the saved list.`,
    when: 'Every model you serve; especially when features are added/removed between versions.',
    where: 'metadata.json, the Pydantic input schema, the DataFrame construction in the endpoint, ONNX input building.',
    analogy: 'A form with unlabeled boxes: if you write your phone number in the box meant for your birth year, the clerk processes nonsense without noticing.',
    explanation: [
      {
        heading: 'What the real runs show',
        body: `- **Pipeline with ColumnTransformer, DataFrame columns shuffled:** same answer (0.709) — the ColumnTransformer selects columns **by name**.
- **Plain estimator fitted on a DataFrame, shuffled or missing columns:** \`ValueError\` with a clear message — protected.
- **Estimator fitted on NumPy, age and experience swapped:** 0.669 → 0.983, **no error** — silently wrong.

Conclusion: train on DataFrames, and still always build inputs explicitly from the saved list (not all tools check names).`,
      },
    ],
    examples: [
      {
        id: 'order-demo',
        title: 'Shuffled columns: Pipeline vs NumPy-trained model',
        language: 'python',
        filename: 'order_demo.py',
        description: 'Uses the 4-feature pipeline saved by `train_pipeline.py`.',
        code: `import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

from make_data import make_loan_data

# ---- Case 1: a Pipeline trained on a DataFrame remembers column NAMES ----
pipeline = joblib.load("models/loan_model/1.0/pipeline.joblib")   # from train_pipeline.py
print("Model expects:", list(pipeline.feature_names_in_))

good = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"}])
shuffled = good[["income", "employment_type", "experience", "age"]]   # same values, new order
print("Correct order       :", pipeline.predict_proba(good)[0, 1].round(3))
print("Shuffled DataFrame  :", pipeline.predict_proba(shuffled)[0, 1].round(3))

# ---- Case 2: a model trained on a plain numpy array only knows POSITIONS ----
df = make_loan_data().dropna()
m = LogisticRegression(max_iter=1000).fit(df[["age", "income", "experience"]].to_numpy(), df["approved"])
right = np.array([[30, 50000, 5]])
swapped = np.array([[5, 50000, 30]])   # age and experience swapped by mistake
print("numpy, right order  :", m.predict_proba(right)[0, 1].round(3))
print("numpy, swapped      :", m.predict_proba(swapped)[0, 1].round(3), "(no error!)")`,
        lineByLine: [
          {
            lines: '9-10',
            text: 'The loaded pipeline remembers the raw column names it was trained with.',
          },
          {
            lines: '12-15',
            text: 'Same applicant, columns re-ordered: the ColumnTransformer selects by name, so the result is identical.',
          },
          {
            lines: '18-19',
            text: 'A model trained on a NumPy array: columns are just positions 0, 1, 2.',
          },
          {
            lines: '20-23',
            text: 'Swap age and experience by mistake: a very different probability and no warning at all.',
          },
        ],
        run: 'python order_demo.py',
        output: `Model expects: ['age', 'income', 'experience', 'employment_type']
Correct order       : 0.709
Shuffled DataFrame  : 0.709
numpy, right order  : 0.669
numpy, swapped      : 0.983 (no error!)`,
        outputNote: 'Real output (scikit-learn 1.9).',
      },
      {
        id: 'order-demo-names',
        title: 'A DataFrame-trained estimator refuses wrong/missing names',
        language: 'python',
        filename: 'order_demo2.py',
        code: `import pandas as pd
from sklearn.linear_model import LogisticRegression
from make_data import make_loan_data

df = make_loan_data().dropna()
m = LogisticRegression(max_iter=1000).fit(df[["age", "income", "experience"]], df["approved"])
x = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5}])
print("right order:", m.predict_proba(x)[0, 1].round(3))
try:
    m.predict_proba(x[["experience", "income", "age"]])
except ValueError as e:
    print("ValueError:", e)
try:
    m.predict_proba(x.drop(columns="age"))
except ValueError as e:
    print("ValueError:", e)`,
        lineByLine: [
          {
            lines: '6',
            text: 'Fit a plain LogisticRegression directly on a DataFrame — it records feature_names_in_.',
          },
          {
            lines: '9-12',
            text: 'Re-ordered columns → ValueError (not silent!).',
          },
          {
            lines: '13-16',
            text: 'Missing column → ValueError naming the missing feature.',
          },
        ],
        run: 'python order_demo2.py',
        output: `right order: 0.669
ValueError: The feature names should match those that were passed during fit.
Feature names must be in the same order as they were in fit.

ValueError: The feature names should match those that were passed during fit.
Feature names seen at fit time, yet now missing:
- age`,
        outputNote: 'Real output. In an API these errors would become 500s — so build the DataFrame correctly from the saved feature list.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`np.array([list(request.dict().values())])`.',
        why: 'Dict order follows the request/schema, not necessarily training order.',
        fix: '`pd.DataFrame([data], columns=FEATURES)` or iterate over FEATURES.',
      },
      {
        mistake: 'Training on `df.values` / NumPy.',
        why: 'Loses names and the safety check.',
        fix: 'Fit on DataFrames.',
      },
      {
        mistake: 'Not updating metadata when adding a feature.',
        why: 'The API builds inputs from a stale list.',
        fix: 'Generate metadata from the same FEATURES constant used in training.',
      },
    ],
    bestPractices: [
      'Save the ordered feature list in metadata.json.',
      'Build inputs from that list, never from dict iteration order.',
      'Assert `list(model.feature_names_in_) == metadata[\'features\']` at startup.',
    ],
    realWorld: 'After a refactor reordered fields in a Pydantic schema, a team\'s NumPy-based model started returning odd scores. The fix was one line — building the input from `metadata[\'features\']` — plus a startup assertion that compares the model\'s expected names with the metadata.',
    quiz: [
      {
        question: 'A model trained on a NumPy array receives age and experience swapped. What happens?',
        options: ['ValueError', '422', 'A silently wrong prediction', 'The model re-orders them'],
        answer: 2,
        explanation: 'NumPy-trained models only know positions.',
      },
      {
        question: 'What does `feature_names_in_` contain?',
        options: [
          'The engineered column names',
          'The column names seen during fit, in order',
          'The target labels',
          'The metrics',
        ],
        answer: 1,
        explanation: 'Set when fitting on a DataFrame.',
      },
      {
        question: 'Safest way to build the model input in an endpoint?',
        options: [
          'np.array(list(data.values()))',
          'pd.DataFrame([data], columns=FEATURES)',
          'Let the client send an array',
          'Sort the keys alphabetically',
        ],
        answer: 1,
        explanation: 'Explicit columns from the saved list fix the order.',
      },
    ],
  },
  {
    id: 'loading-saved-model',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Loading a Saved Model Safely',
    summary: 'Load artifacts defensively: check the files exist, verify the library version, turn version warnings into errors, check the feature contract and run a smoke-test prediction.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['saving-preprocessing-pipelines', 'model-metadata'],
    related: [
      'loading-models-lifespan',
      'model-loading-errors',
      'pickle-for-models',
      'feature-names-order',
    ],
    keywords: [
      'joblib.load',
      'load model',
      'InconsistentVersionWarning',
      'smoke test',
      'validation at startup',
    ],
    learningObjectives: [
      'Write a reusable `load_model(folder)` function with safety checks',
      'Turn scikit-learn\'s version warning into a hard error',
      'Fail early and clearly when an artifact is incomplete or incompatible',
    ],
    what: 'Loading a model is the moment the serving world trusts the training world\'s output. A **safe loader** validates the artifact before the API starts serving: files present, compatible versions, expected features, and a successful test prediction.',
    why: 'A model that loads but behaves wrongly is worse than one that doesn\'t load. Catching problems at startup turns silent production bugs into an obvious, immediate failure with a clear message.',
    how: `1. Check \`model.joblib\` and \`metadata.json\` exist.
2. Read metadata; compare \`sklearn_version\` with the installed version.
3. Load with warnings-as-errors for \`InconsistentVersionWarning\`.
4. Compare \`model.feature_names_in_\` with \`metadata["features"]\`.
5. Smoke test: predict one dummy row and check the output is a valid probability.
6. Return model + metadata; the lifespan stores them for requests.`,
    when: 'In every serving process at startup, in CI tests for new artifacts, and before promoting a version.',
    whenNot: 'Don\'t run expensive full evaluations at API startup — keep checks fast (milliseconds). Full evaluation belongs to the training/promotion pipeline.',
    where: '`app/model_loader.py`, called from the FastAPI lifespan (18.4).',
    analogy: 'A pilot\'s pre-flight checklist: a few quick checks on the ground prevent a disaster in the air.',
    explanation: [
      {
        heading: 'Security reminder',
        body: '`joblib.load` executes pickle instructions. The loader assumes the folder is **trusted** (produced by your training pipeline, stored in your bucket). Add a checksum check if artifacts travel through shared storage.',
      },
      {
        heading: 'Strict vs lenient version checks',
        body: 'Exact version equality is the safest default. Some teams allow patch-level differences (1.9.0 vs 1.9.1) after testing. Never silently ignore `InconsistentVersionWarning` in production.',
      },
      {
        heading: 'Paths',
        body: 'Resolve paths from configuration (e.g. `MODEL_DIR` environment variable via pydantic-settings) rather than relying on the current working directory.',
      },
    ],
    examples: [
      {
        id: 'safe-loader',
        title: 'A defensive model loader',
        language: 'python',
        filename: 'model_loader.py',
        description: 'Version `0.9` is a copy of 1.0 whose metadata claims scikit-learn 1.5.2, simulating an incompatible artifact; `9.9` doesn\'t exist.',
        code: `import json
import warnings
from pathlib import Path

import joblib
import pandas as pd
import sklearn
from sklearn.exceptions import InconsistentVersionWarning


def load_model(folder: str | Path):
    folder = Path(folder)
    model_path, meta_path = folder / "model.joblib", folder / "metadata.json"
    if not model_path.exists() or not meta_path.exists():
        raise FileNotFoundError(f"{folder} must contain model.joblib and metadata.json")

    meta = json.loads(meta_path.read_text())
    if meta["sklearn_version"] != sklearn.__version__:
        raise RuntimeError(f"Model trained with sklearn {meta['sklearn_version']}, "
                           f"but {sklearn.__version__} is installed")

    with warnings.catch_warnings():
        warnings.simplefilter("error", InconsistentVersionWarning)  # warning -> hard error
        model = joblib.load(model_path)       # ONLY load files you created/trust!

    if list(model.feature_names_in_) != meta["features"]:
        raise RuntimeError("metadata features do not match the model")

    # smoke test: one fake row must produce a valid probability
    probe = pd.DataFrame([{f: 1 for f in meta["features"]}], columns=meta["features"])
    p = model.predict_proba(probe)[0, 1]
    assert 0.0 <= p <= 1.0
    return model, meta


model, meta = load_model("models/loan_model/1.0")
print("loaded", type(model).__name__, "version", meta["version"], "features", meta["features"])

for bad in ["models/loan_model/9.9", "models/loan_model/0.9"]:
    try:
        load_model(bad)
    except Exception as e:
        print(type(e).__name__, "->", e)`,
        lineByLine: [
          {
            lines: '11-15',
            text: 'Fail fast if either required file is missing.',
          },
          {
            lines: '17-20',
            text: 'Compare the training-time scikit-learn version (from metadata) with the installed one.',
          },
          {
            lines: '22-24',
            text: 'Promote scikit-learn\'s InconsistentVersionWarning to an exception while loading.',
          },
          {
            lines: '26-27',
            text: 'The model\'s own feature names must match the metadata contract.',
          },
          {
            lines: '30-32',
            text: 'Smoke test: one dummy row must give a probability in [0, 1].',
          },
          {
            lines: '36-43',
            text: 'Load a good version, then try two broken ones.',
          },
        ],
        run: 'python model_loader.py',
        output: `loaded Pipeline version 1.0 features ['age', 'income', 'experience']
FileNotFoundError -> models/loan_model/9.9 must contain model.joblib and metadata.json
RuntimeError -> Model trained with sklearn 1.5.2, but 1.9.1 is installed`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Catching all exceptions during loading and continuing silently.',
        why: 'The API starts \'healthy\' but every prediction fails or is wrong.',
        fix: 'Fail fast, or explicitly enter a degraded mode with a 503 readiness check (18.4).',
      },
      {
        mistake: 'Ignoring InconsistentVersionWarning in logs.',
        why: 'Results may be invalid.',
        fix: 'Make it an error; pin versions.',
      },
      {
        mistake: 'Relative paths depending on where uvicorn was started.',
        why: 'Works on your laptop, fails in Docker.',
        fix: 'Configurable absolute paths.',
      },
    ],
    bestPractices: [
      'One `load_model()` function used by the API, tests and batch jobs.',
      'Checks: files, versions, features, smoke prediction.',
      'Log the loaded version and checks at startup.',
    ],
    realWorld: 'A platform team\'s base image upgraded scikit-learn. The model loader refused to start the credit API (version mismatch), the deployment\'s readiness check failed, and Kubernetes kept the old pods serving — the bad rollout never reached customers.',
    quiz: [
      {
        question: 'Why turn InconsistentVersionWarning into an error?',
        options: [
          'Warnings are slow',
          'A model unpickled with a different scikit-learn version may give invalid results',
          'To hide logs',
          'It\'s required by FastAPI',
        ],
        answer: 1,
        explanation: 'Internals change between versions; don\'t serve possibly-invalid models.',
      },
      {
        question: 'What is a smoke test in this context?',
        options: [
          'A full test-set evaluation',
          'A quick dummy prediction to confirm the model works at all',
          'A load test',
          'A security scan',
        ],
        answer: 1,
        explanation: 'Fast sanity check at startup.',
      },
      {
        question: 'Where should the loader be called in a FastAPI app?',
        options: [
          'Inside each endpoint',
          'Once, in the lifespan startup',
          'In the frontend',
          'In train.py',
        ],
        answer: 1,
        explanation: 'Load once at startup and share (18.4).',
      },
    ],
  },
  {
    id: 'model-versioning',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Model Versioning',
    summary: 'Give every trained artifact an immutable version (folder per version, semantic numbers), never overwrite, and return the version with every prediction.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['model-artifacts'],
    related: [
      'model-metadata',
      'model-version-switching',
      'multiple-models-registry',
      'offline-training-online-inference',
      'ml-response-schemas',
    ],
    keywords: ['model version', 'semantic versioning', 'semver', 'rollback', 'model registry', 'mlflow'],
    learningObjectives: [
      'Organise artifacts in versioned folders',
      'Apply semantic versioning rules to models',
      'Sort and pick versions correctly in code',
    ],
    what: `**Model versioning** means every trained artifact gets a unique, permanent identifier, and the files for that identifier never change. A simple, effective layout:

\`\`\`text
models/
└── loan_model/
    ├── 1.0.0/   model.joblib  metadata.json
    ├── 1.1.0/   model.joblib  metadata.json
    └── 2.0.0/   model.joblib  metadata.json
\`\`\``,
    why: `- **Rollback:** 1.1 misbehaves → go back to 1.0 in minutes.
- **Traceability:** "Why was this customer rejected on 3 March?" → the logged \`model_version\` points to the exact artifact.
- **Safe evolution:** clients can see when the contract changes (major version).
- **Comparison:** run A/B tests or shadow deployments between versions (18.7/18.8).`,
    how: `**Semantic versioning (MAJOR.MINOR.PATCH)** adapted to models:

- **MAJOR** — the API contract changes: new/removed input features, different output classes. (1.x → 2.0.0: version 2 adds \`employment_type\`.)
- **MINOR** — retrained/improved model, same inputs and outputs (1.0.0 → 1.1.0).
- **PATCH** — no change in behaviour: metadata fix, re-export (1.1.0 → 1.1.1).

Other schemes are fine too (dates \`2026-12-06\`, run ids) — the essentials are uniqueness, immutability and a recorded mapping to code + data.`,
    when: 'From your first deployed model. It costs nothing at the start and is painful to retrofit.',
    where: 'Folder layouts like above; object storage prefixes (`s3://models/loan_model/1.1.0/`); model registries (MLflow Model Registry versions + aliases like \'production\'); Docker image tags (`loan-api:1.1.0`).',
    analogy: 'Software releases: you can still download an old version of an app if the new one is broken. Models deserve the same treatment.',
    explanation: [
      {
        heading: 'Which version does the API serve?',
        body: `Make it **explicit configuration**, e.g. \`MODEL_VERSION=1.1.0\` in an environment variable, not "the newest folder". Then:

- deploying a new model = changing one setting (reviewed, logged);
- rollback = changing it back.

*Model version switching* (18.4) shows hot switching inside a running API.`,
      },
      {
        heading: 'Version the code and data too',
        body: 'Record the Git commit of `train.py` and an identifier of the training data snapshot in metadata. Tools like DVC or MLflow help track data and runs.',
      },
      {
        heading: 'API versions vs model versions',
        body: '`/v1/predict` is the **API contract** version; `model_version: "1.1.0"` is the **model** version. A new model (minor) can be served behind the same `/v1/predict`; a contract change (major) may need `/v2/predict`.',
      },
    ],
    examples: [
      {
        id: 'version-sorting',
        title: 'Sorting versions correctly (and bumping them)',
        language: 'python',
        filename: 'versions.py',
        description: 'A classic bug: sorting version strings alphabetically puts 1.10.0 before 1.2.0. Compare numerically.',
        code: `versions = ["1.2.0", "1.10.0", "1.9.3", "2.0.0", "1.2.1"]

print("string sort :", sorted(versions))           # WRONG: compares character by character


def as_tuple(v: str) -> tuple[int, ...]:
    return tuple(int(part) for part in v.split("."))  # "1.10.0" -> (1, 10, 0)


print("numeric sort:", sorted(versions, key=as_tuple))
print("latest      :", max(versions, key=as_tuple))


def bump(v: str, part: str) -> str:
    major, minor, patch = as_tuple(v)
    if part == "major":    # new features / schema change -> clients may break
        return f"{major + 1}.0.0"
    if part == "minor":    # retrained, same inputs/outputs
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"   # tiny fix, e.g. metadata typo


print("bump 1.9.3  :", bump("1.9.3", "major"), bump("1.9.3", "minor"), bump("1.9.3", "patch"))`,
        lineByLine: [
          {
            lines: '3',
            text: 'String sorting compares character by character: \'1.1\' < \'1.2\', so \'1.10.0\' comes first — wrong.',
          },
          {
            lines: '6-7',
            text: 'Convert \'1.10.0\' to the tuple (1, 10, 0); tuples compare numerically, part by part.',
          },
          {
            lines: '10-11',
            text: 'Correct order and the true latest version.',
          },
          {
            lines: '14-20',
            text: 'Semantic-version bump rules applied to models.',
          },
        ],
        run: 'python versions.py',
        output: `string sort : ['1.10.0', '1.2.0', '1.2.1', '1.9.3', '2.0.0']
numeric sort: ['1.2.0', '1.2.1', '1.9.3', '1.10.0', '2.0.0']
latest      : 2.0.0
bump 1.9.3  : 2.0.0 1.10.0 1.9.4`,
        outputNote: 'Real output. In bigger projects use `packaging.version.Version`, which also understands pre-releases like 2.0.0rc1.',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Overwriting `model.joblib` on every retrain.',
        why: 'No rollback and no traceability.',
        fix: 'New immutable folder per version.',
      },
      {
        mistake: 'Serving \'the latest folder\' automatically.',
        why: 'An unreviewed training run goes live by accident.',
        fix: 'Explicitly configured version; promotion is a decision.',
      },
      {
        mistake: 'Not returning the version in responses/logs.',
        why: 'You can\'t tell which model made a decision.',
        fix: 'Include `model_version` in every response and log line.',
      },
    ],
    bestPractices: [
      'Immutable, uniquely versioned artifacts.',
      'MAJOR bump when inputs/outputs change.',
      'Explicit version in configuration; rollback = config change.',
      'Log `model_version` with every prediction.',
    ],
    realWorld: 'A credit team uses MLflow: each training run registers `loan_model` version N; the \'production\' alias points to version 14. Rolling back to 13 is one alias change, and every decision in the database stores the model version for regulators.',
    quiz: [
      {
        question: 'Model 1.4.0 is retrained on new data with the same inputs/outputs. New version?',
        options: ['2.0.0', '1.5.0', '1.4.1', '1.4.0 (overwrite)'],
        answer: 1,
        explanation: 'Same contract, new behaviour → MINOR bump.',
      },
      {
        question: 'Version 2 adds a required input feature. New version?',
        options: ['1.5.0', '1.4.1', '2.0.0', 'No change'],
        answer: 2,
        explanation: 'Contract change → MAJOR.',
      },
      {
        question: 'Why is `sorted([\'1.10.0\', \'1.2.0\'])` wrong for versions?',
        options: [
          'It sorts by length',
          'Strings compare character by character, so \'1.10.0\' < \'1.2.0\'',
          'Python can\'t sort strings',
          'It is correct',
        ],
        answer: 1,
        explanation: 'Compare numeric tuples or use packaging.version.',
      },
    ],
  },
  {
    id: 'model-metadata',
    moduleId: 'm18',
    groupId: 'm18-preparing',
    title: 'Model Metadata (metadata.json)',
    summary: 'Store version, training time, features, labels, metrics and library versions next to the model — and understand why a scikit-learn version mismatch matters.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['model-versioning', 'saving-preprocessing-pipelines'],
    related: [
      'loading-saved-model',
      'ml-response-schemas',
      'feature-names-order',
      'mlops-overview',
    ],
    keywords: [
      'metadata.json',
      'model card',
      'sklearn_version',
      'InconsistentVersionWarning',
      'trained_at',
      'metrics',
    ],
    learningObjectives: [
      'Write a complete metadata.json at the end of training',
      'Use metadata in the API (labels, features, version)',
      'Recognise and handle scikit-learn InconsistentVersionWarning',
    ],
    what: '**Model metadata** is information *about* the model stored next to it, usually as human-readable JSON: what it predicts, which features in which order, label names, how well it performed, when and with what software it was trained.',
    why: `- The API needs some of it at runtime: **feature order**, **label names**, **version** (returned in responses).
- Humans need the rest: metrics, training date, data size, library versions — for debugging, audits and promotion decisions.
- The **scikit-learn version** is critical: pickled models are only guaranteed to work with the version that created them.`,
    how: `Generate metadata **in train.py**, from the same variables used for training (never typed by hand):

- identity: \`model_name\`, \`version\`, \`trained_at\` (UTC, ISO 8601)
- contract: \`features\` (ordered), \`numeric_features\`, \`categorical_features\`, \`target\`, \`labels\`
- quality: \`metrics\` on the test set, \`training_rows\`
- environment: \`python_version\`, \`sklearn_version\` (add numpy/pandas if you like)
- optional: git commit, data snapshot id, decision threshold, intended use / limitations (a *model card*)`,
    when: 'Every training run that produces an artifact.',
    where: '`models/<name>/<version>/metadata.json`, MLflow run params/tags, model registry descriptions, `/model/info` endpoints.',
    analogy: 'The nutrition label and best-before date on food packaging: the food works without it, but nobody responsible would sell it unlabeled.',
    explanation: [
      {
        heading: 'Why the scikit-learn version matters',
        body: `A joblib/pickle file stores each estimator's internal attributes. When scikit-learn changes internals between versions, loading an old pickle can:

- fail with an error, or
- load but compute **different results** (worst case).

scikit-learn stores its version inside the pickle and, if you load it with a different version, emits **\`InconsistentVersionWarning\`** (shown in the example — simulated by pretending the model came from 1.5.2). Treat it as an error in production; the fix is to serve with the training version, or retrain/re-export with the new one.`,
      },
      {
        heading: 'Using metadata in the API',
        body: `- Build the input DataFrame with \`columns=meta["features"]\`.
- Turn class numbers into words with \`meta["labels"][str(prediction)]\`.
- Return \`meta["version"]\` in every response.
- Expose a safe subset at \`GET /model/info\` (see *Custom response schemas*).`,
      },
    ],
    examples: [
      {
        id: 'write-metadata',
        title: 'Write metadata.json at the end of training',
        language: 'python',
        filename: 'metadata_snippet.py',
        description: 'Imports the objects from `train_pipeline.py` (running it trains and saves the pipeline first — hence its two printed lines), then writes the metadata file next to the artifact. In your own project simply append this code to the end of train.py.',
        code: `import json
import platform
from datetime import datetime, timezone

import sklearn
from sklearn.metrics import accuracy_score, roc_auc_score

from train_pipeline import CATEGORICAL, FEATURES, NUMERIC, X_test, X_train, out, pipeline, y_test

metadata = {
    "model_name": "loan_model",
    "version": "1.0",
    "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "algorithm": type(pipeline.named_steps["model"]).__name__,
    "features": FEATURES,
    "numeric_features": NUMERIC,
    "categorical_features": CATEGORICAL,
    "target": "approved",
    "labels": {"0": "Rejected", "1": "Approved"},
    "metrics": {
        "accuracy": round(accuracy_score(y_test, pipeline.predict(X_test)), 3),
        "roc_auc": round(roc_auc_score(y_test, pipeline.predict_proba(X_test)[:, 1]), 3),
    },
    "training_rows": len(X_train),
    "python_version": platform.python_version(),
    "sklearn_version": sklearn.__version__,
}
(out / "metadata.json").write_text(json.dumps(metadata, indent=2))
print((out / "metadata.json").read_text())`,
        lineByLine: [
          {
            lines: '8',
            text: 'Reuse the very same feature lists, data splits and fitted pipeline from training.',
          },
          {
            lines: '11-13',
            text: 'Identity: name, version, UTC timestamp.',
          },
          {
            lines: '14-19',
            text: 'Contract: algorithm, ordered features, feature groups, target and label names.',
          },
          {
            lines: '20-24',
            text: 'Quality: test-set metrics and training size.',
          },
          {
            lines: '25-26',
            text: 'Environment: Python and scikit-learn versions.',
          },
          {
            lines: '28-29',
            text: 'Write pretty-printed JSON and show it.',
          },
        ],
        run: 'python metadata_snippet.py',
        output: `Test accuracy: 0.895
Saved to models/loan_model/1.0/pipeline.joblib
{
  "model_name": "loan_model",
  "version": "1.0",
  "trained_at": "2026-12-05T20:04:51+00:00",
  "algorithm": "LogisticRegression",
  "features": [
    "age",
    "income",
    "experience",
    "employment_type"
  ],
  "numeric_features": [
    "age",
    "income",
    "experience"
  ],
  "categorical_features": [
    "employment_type"
  ],
  "target": "approved",
  "labels": {
    "0": "Rejected",
    "1": "Approved"
  },
  "metrics": {
    "accuracy": 0.895,
    "roc_auc": 0.969
  },
  "training_rows": 800,
  "python_version": "3.13.18",
  "sklearn_version": "1.9.1"
}`,
        outputNote: 'Real output; `trained_at` will show your own time.',
      },
      {
        id: 'version-mismatch-warning',
        title: 'What a scikit-learn version mismatch looks like',
        language: 'python',
        filename: 'version_warn.py',
        description: 'We can\'t install an old scikit-learn here, so we *simulate* an old model by temporarily changing the version string scikit-learn writes into the pickle. The warning text is real.',
        code: `import warnings
import joblib
import sklearn.base
from sklearn.linear_model import LogisticRegression

m = LogisticRegression().fit([[0], [1]], [0, 1])
real = sklearn.base.__version__
sklearn.base.__version__ = "1.5.2"     # pretend the model was trained with an older sklearn
joblib.dump(m, "old_model.joblib")
sklearn.base.__version__ = real

with warnings.catch_warnings(record=True) as w:
    warnings.simplefilter("always")
    joblib.load("old_model.joblib")
for x in w:
    print(type(x.message).__name__, ":", x.message)`,
        lineByLine: [
          {
            lines: '7-10',
            text: 'Pretend the model was saved by scikit-learn 1.5.2 (simulation only — never do this in real code).',
          },
          {
            lines: '12-16',
            text: 'Load it with the installed 1.9.1 and print the warnings raised.',
          },
        ],
        run: 'python version_warn.py',
        output: `InconsistentVersionWarning : Trying to unpickle estimator LogisticRegression from version 1.5.2 when using version 1.9.1. This might lead to breaking code or invalid results. Use at your own risk. For more info please refer to:
https://scikit-learn.org/stable/model_persistence.html#security-maintainability-limitations`,
        outputNote: 'Real warning text from scikit-learn 1.9.1.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing metadata by hand.',
        why: 'It drifts from what was really trained.',
        fix: 'Generate it in train.py from the same variables.',
      },
      {
        mistake: 'Local time without timezone in `trained_at`.',
        why: 'Ambiguous across servers and countries.',
        fix: 'UTC ISO 8601 (`datetime.now(timezone.utc)`).',
      },
      {
        mistake: 'Exposing all metadata publicly.',
        why: 'May leak internal details (paths, data ids).',
        fix: 'Return a filtered response model at /model/info.',
      },
    ],
    bestPractices: [
      'metadata.json generated by training, stored beside the artifact, never edited.',
      'Include sklearn_version and check it at load time.',
      'Use metadata in the API for features, labels and version.',
    ],
    realWorld: 'Auditors ask a bank which model rejected an application in March, how accurate it was and what it was trained on. Because every decision logged `model_version` and every version folder has metadata (metrics, data snapshot, code commit), the answer takes minutes.',
    quiz: [
      {
        question: 'Why record `sklearn_version` in metadata?',
        options: [
          'For marketing',
          'Pickled models may break or behave differently with another scikit-learn version',
          'FastAPI needs it',
          'To compute accuracy',
        ],
        answer: 1,
        explanation: 'Version compatibility of pickles is not guaranteed.',
      },
      {
        question: 'Which metadata field does the API typically use at runtime?',
        options: ['roc_auc', 'features (ordered) and labels', 'python_version only', 'training_rows'],
        answer: 1,
        explanation: 'Feature order for input building and labels for responses (plus version).',
      },
      {
        question: 'Which warning signals a pickle created with another scikit-learn version?',
        options: [
          'DeprecationWarning',
          'InconsistentVersionWarning',
          'ConvergenceWarning',
          'UserWarning',
        ],
        answer: 1,
        explanation: 'scikit-learn raises InconsistentVersionWarning on unpickling.',
      },
    ],
  },
];
