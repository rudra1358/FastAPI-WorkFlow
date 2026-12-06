import type { Topic } from '../../../types/content';

/*
 * m18 — 18.11 Practice exercises (group m18-exercises).
 * Every solution was executed (Python 3.13, FastAPI 0.165, sklearn 1.9.1); outputs are real.
 * The HTML page itself was not opened in a browser; its fetch/response logic was run in Node
 * against a real Uvicorn server.
 */

const TRAIN_IRIS = `# ===== TRAINING CODE (run once): python train_iris.py =====
import joblib
from sklearn.datasets import load_iris
from sklearn.ensemble import RandomForestClassifier

iris = load_iris()
model = RandomForestClassifier(n_estimators=100, random_state=0).fit(iris.data, iris.target)
joblib.dump({"model": model, "class_names": list(iris.target_names)}, "iris_model.joblib")
print("saved iris_model.joblib")`;

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'ex-ml-load-joblib',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 1: Load a Saved Model and Make a Prediction',
    summary: 'Train a small iris classifier once, then write INFERENCE CODE that loads the joblib artifact and turns a raw numpy prediction into a readable class name.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['loading-saved-model', 'pickle-for-models'],
    related: ['ex-ml-prediction-endpoint', 'model-artifacts'],
    keywords: ['joblib', 'load', 'predict', 'numpy', 'exercise', 'iris'],
    learningObjectives: [
      'Separate training code from inference code',
      'Load a joblib artifact safely (clear error if missing)',
      'Convert numpy outputs to Python types and class names',
    ],
    what: 'Your first step in serving any model: a stand-alone script that loads the saved artifact and predicts — no FastAPI yet. The artifact is a dict `{"model": RandomForestClassifier, "class_names": [...]}` produced by the training script.',
    why: 'If loading or predicting fails here, it will fail inside the API too — but with more confusing errors. Testing the inference step in isolation is a habit that saves hours.',
    how: '1. Run the TRAINING CODE once (`python train_iris.py`).\n2. Write `load_model()` that raises a clear `FileNotFoundError` if the file is missing.\n3. Predict for one flower: input must be 2-D (`[[...]]`).\n4. Print the raw type, then the class id as `int` and the species name.',
    when: 'Before wrapping any model in an API.',
    where: 'The `predict.py` helper module most ML APIs have.',
    explanation: [
      {
        heading: 'Which code is which?',
        body: '- **TRAINING CODE** — `train_iris.py`: runs once, offline, creates `iris_model.joblib`.\n- **INFERENCE CODE** — your `predict.py`: runs every time you need a prediction, never trains.',
      },
    ],
    examples: [
      {
        id: 'ex1-training',
        title: 'TRAINING CODE (given) — train_iris.py',
        language: 'python',
        filename: 'train_iris.py',
        code: TRAIN_IRIS,
        run: 'pip install scikit-learn joblib\npython train_iris.py',
        output: 'saved iris_model.joblib',
        outputNote: 'Real output. This file is reused by exercises 1–6, 8 and 9.',
      },
    ],
    commonMistakes: [
      { mistake: '`model.predict([5.1, 3.5, 1.4, 0.2])` (1-D).', why: 'sklearn expects 2-D input: rows × features.', fix: 'Wrap in another list: `[[...]]`.' },
      { mistake: 'Returning `numpy.int64` to JSON later.', why: 'Not JSON-serialisable in many places.', fix: '`int(pred)`.' },
    ],
    bestPractices: ['Build paths relative to the script (`Path(__file__).parent`).', 'Fail fast with a helpful message when the artifact is missing.'],
    realWorld: 'Most production ML services keep a small `predict.py`/`model.py` module with `load_model()` and `predict()` functions that are unit-tested without starting the web server.',
    quiz: [
      { question: 'Why is the input `[[5.1, 3.5, 1.4, 0.2]]` and not `[5.1, 3.5, 1.4, 0.2]`?', options: ['Style', 'sklearn expects a 2-D array: one row with four features', 'joblib requires it', 'For speed'], answer: 1, explanation: 'Rows × columns.' },
    ],
    challenge: {
      title: 'Write predict.py',
      description: 'Create `predict.py` with a `load_model(path)` function and a `__main__` block that predicts the species of the flower `[5.1, 3.5, 1.4, 0.2]`. Print the type of the raw prediction and the readable species name.',
      starterCode: '# ===== INFERENCE CODE: predict.py =====\nfrom pathlib import Path\n\nimport joblib\n\nMODEL_PATH = Path(__file__).parent / "iris_model.joblib"\n\n\ndef load_model(path: Path = MODEL_PATH) -> dict:\n    # TODO: raise FileNotFoundError with a helpful message if path does not exist\n    # TODO: return the loaded artifact\n    ...\n\n\nif __name__ == "__main__":\n    # TODO: load, predict for [5.1, 3.5, 1.4, 0.2], print type and species\n    ...\n',
      hints: [
        '`path.exists()` tells you whether the file is there.',
        'The artifact is a dict: `artifact["model"]` and `artifact["class_names"]`.',
        '`model.predict(sample)[0]` is a numpy integer — use `type(x).__name__` to see it, `int(x)` to convert.',
      ],
      solution: `# ===== INFERENCE CODE: predict.py =====
from pathlib import Path

import joblib

MODEL_PATH = Path(__file__).parent / "iris_model.joblib"


def load_model(path: Path = MODEL_PATH) -> dict:
    if not path.exists():
        raise FileNotFoundError(f"{path} not found - run train_iris.py first")
    return joblib.load(path)


if __name__ == "__main__":
    artifact = load_model()
    model, names = artifact["model"], artifact["class_names"]
    sample = [[5.1, 3.5, 1.4, 0.2]]               # 2-D: one row, four columns
    pred = model.predict(sample)[0]               # numpy.int64
    print("type of raw prediction:", type(pred).__name__)
    print("predicted class:", int(pred), "->", names[int(pred)])`,
      solutionExplanation: 'Real output:\n```text\ntype of raw prediction: int64\npredicted class: 0 -> setosa\n```\nThe raw prediction is `numpy.int64`; converting with `int()` lets you index `class_names` and later return it as JSON.',
    },
  },

  {
    id: 'ex-ml-pydantic-schema',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 2: A Pydantic Input Schema for Model Features',
    summary: 'Write the IrisFeatures schema with realistic ranges, forbid unknown fields, add a cross-field rule, and convert the object into the model\'s row format.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['ml-input-schemas', 'ml-feature-validation', 'pydantic-model-validators'],
    related: ['ex-ml-prediction-endpoint', 'feature-names-order'],
    keywords: ['Pydantic', 'Field', 'extra forbid', 'model_validator', 'Annotated', 'exercise'],
    learningObjectives: [
      'Express feature constraints with Field and Annotated',
      'Reject unexpected fields with extra="forbid"',
      'Add a cross-field validation rule',
    ],
    what: 'An input schema describes exactly what the model accepts: four positive measurements in centimetres (≤ 30), no extra fields, and a sanity rule that petals are not wider than long.',
    why: 'The model will happily predict nonsense for `sepal_length = -1` or a typo like `petal_widht`. The schema turns those into clear 422 errors before the model runs.',
    how: '1. A reusable `Measurement = Annotated[float, Field(gt=0, le=30)]`.\n2. `model_config = ConfigDict(extra="forbid")`.\n3. `@model_validator(mode="after")` for the cross-field rule.\n4. A `to_row()` method returning features **in training order**.',
    when: 'Every ML endpoint.',
    where: 'The `schemas.py` module of an ML API.',
    explanation: [
      {
        heading: 'Which code is which?',
        body: 'This is **INFERENCE CODE** (request validation). It must mirror what the **TRAINING CODE** used: same features, same order (`load_iris().feature_names` order: sepal length, sepal width, petal length, petal width).',
      },
    ],
    examples: [
      {
        id: 'ex2-expected',
        title: 'What your schema should do',
        language: 'text',
        code: `valid flower                         -> [5.1, 3.5, 1.4, 0.2]
sepal_length = -1                    -> error type greater_than
petal_width (2.0) > petal_length     -> error type value_error
unknown field "colour"               -> error type extra_forbidden`,
      },
    ],
    commonMistakes: [
      { mistake: 'Allowing extra fields.', why: 'Typos like `petal_widht` are silently ignored and a default is used elsewhere.', fix: '`extra="forbid"`.' },
      { mistake: '`to_row()` in a different order from training.', why: 'The model receives features in the wrong columns.', fix: 'Follow the training feature order.' },
    ],
    bestPractices: ['Use realistic ranges from the training data.', 'Keep one shared `Annotated` type for repeated constraints.'],
    realWorld: 'A medical-device API rejects physiologically impossible measurements at the schema level, which is also documented automatically in its OpenAPI spec.',
    quiz: [
      { question: 'Which setting rejects unknown JSON fields?', options: ['strict=True', 'extra="forbid"', 'frozen=True', 'validate_default'], answer: 1, explanation: 'extra="forbid".' },
    ],
    challenge: {
      title: 'Write IrisFeatures',
      description: 'Write `IrisFeatures` with four measurements (gt 0, le 30), `extra="forbid"`, a validator that rejects `petal_width > petal_length`, and `to_row()`. Test it with one valid and three invalid inputs, printing each error\'s type, location and message.',
      starterCode: 'from typing import Annotated\n\nfrom pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator\n\nMeasurement = ...  # TODO: Annotated float, > 0 and <= 30\n\n\nclass IrisFeatures(BaseModel):\n    # TODO: forbid extra fields\n    # TODO: four Measurement fields\n    # TODO: model_validator(mode="after") for petal width vs length\n    # TODO: to_row() -> list[float]\n    ...\n',
      hints: [
        '`Annotated[float, Field(gt=0, le=30, description="centimetres")]`.',
        'A model validator with `mode="after"` receives `self` with all fields already validated; raise `ValueError` to fail.',
        '`e.errors()[0]` is a dict with `type`, `loc` and `msg`.',
      ],
      solution: `from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

Measurement = Annotated[float, Field(gt=0, le=30, description="centimetres")]


class IrisFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sepal_length: Measurement
    sepal_width: Measurement
    petal_length: Measurement
    petal_width: Measurement

    @model_validator(mode="after")
    def petal_not_wider_than_long(self):
        if self.petal_width > self.petal_length:
            raise ValueError("petal_width cannot be larger than petal_length")
        return self

    def to_row(self) -> list[float]:
        return [self.sepal_length, self.sepal_width, self.petal_length, self.petal_width]


print(IrisFeatures(sepal_length=5.1, sepal_width=3.5, petal_length=1.4, petal_width=0.2).to_row())
for bad in [
    {"sepal_length": -1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2},
    {"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 2.0},
    {"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2, "colour": "blue"},
]:
    try:
        IrisFeatures(**bad)
    except ValidationError as e:
        err = e.errors()[0]
        print(err["type"], "|", err["loc"], "|", err["msg"])`,
      solutionExplanation: 'Real output:\n```text\n[5.1, 3.5, 1.4, 0.2]\ngreater_than | (\'sepal_length\',) | Input should be greater than 0\nvalue_error | () | Value error, petal_width cannot be larger than petal_length\nextra_forbidden | (\'colour\',) | Extra inputs are not permitted\n```\nThe model-level error has an empty location `()` because it concerns several fields. In FastAPI these become 422 responses with the same messages.',
    },
  },

  {
    id: 'ex-ml-prediction-endpoint',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 3: Build a /predict Endpoint',
    summary: 'Combine the model and the schema into a FastAPI POST /predict endpoint with a response model, and test it with TestClient.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['ex-ml-load-joblib', 'ex-ml-pydantic-schema', 'ml-prediction-endpoint'],
    related: ['ex-ml-multiple-rows', 'ml-response-schemas', 'testclient'],
    keywords: ['POST', '/predict', 'response_model', 'TestClient', 'exercise'],
    learningObjectives: [
      'Write a POST endpoint that validates input and returns a typed response',
      'Convert numpy outputs before returning',
      'Test success and a 422 error with TestClient',
    ],
    what: 'A minimal ML API: `POST /predict` receives `IrisFeatures`, calls the model and returns `IrisPrediction(class_id, species)`.',
    why: 'This is the core pattern of every ML API in this module. Everything else (batches, probabilities, lifespan, uploads) builds on it.',
    how: '1. Load the artifact (at import time for now — exercise 6 improves this).\n2. Define request and response models.\n3. `@app.post("/predict", response_model=IrisPrediction)` with a plain `def` (CPU work).\n4. Build the 2-D row, predict, convert to `int`, look up the name.',
    when: 'Any single-record prediction service.',
    where: '`main.py` of the API.',
    explanation: [
      { heading: 'Which code is which?', body: '`train_iris.py` is the **TRAINING CODE** (from exercise 1). `main.py` here is pure **INFERENCE CODE** — it never calls `fit()`.' },
    ],
    examples: [
      {
        id: 'ex3-request',
        title: 'Expected behaviour',
        language: 'http',
        code: `POST /predict
Content-Type: application/json

{"sepal_length": 6.7, "sepal_width": 3.0, "petal_length": 5.2, "petal_width": 2.3}

HTTP/1.1 200 OK
{"class_id": 2, "species": "virginica"}`,
      },
    ],
    commonMistakes: [
      { mistake: '`async def predict` calling `model.predict`.', why: 'Blocks the event loop (see `cpu-bound-inference`).', fix: 'Use `def`.' },
      { mistake: 'Returning `model.predict(row)[0]` directly.', why: 'numpy types; response validation may fail.', fix: '`int(...)`.' },
    ],
    bestPractices: ['Declare `response_model` so the response is validated and documented.', 'Test with TestClient before using a browser.'],
    realWorld: 'This exact shape — features in, class and label out — is how many internal classification services start before growing probabilities, batching and monitoring.',
    quiz: [
      { question: 'A required field is missing. What does FastAPI return?', options: ['500', '422 with the field location', '200 with null', '400 always'], answer: 1, explanation: 'Validation error with loc ["body", field].' },
    ],
    challenge: {
      title: 'Build main.py with POST /predict',
      description: 'Load `iris_model.joblib`, define `IrisFeatures` and `IrisPrediction(class_id: int, species: str)`, and implement `POST /predict`. In a `__main__` block, use TestClient to send one valid flower and one request missing `petal_width`.',
      starterCode: '# ===== INFERENCE CODE: main.py =====\nimport joblib\nfrom fastapi import FastAPI\nfrom pydantic import BaseModel, Field\n\nartifact = joblib.load("iris_model.joblib")\nmodel, class_names = artifact["model"], artifact["class_names"]\n\napp = FastAPI(title="Iris API")\n\n# TODO: IrisFeatures, IrisPrediction\n# TODO: @app.post("/predict", response_model=IrisPrediction)\n',
      hints: [
        'Use `def`, not `async def` — prediction is CPU work.',
        '`row = [[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]]`.',
        '`TestClient(app).post("/predict", json={...})` and inspect `.status_code` and `.json()`.',
      ],
      solution: `# ===== INFERENCE CODE: main.py =====
import joblib
from fastapi import FastAPI
from pydantic import BaseModel, Field

artifact = joblib.load("iris_model.joblib")      # simple version: load at import time
model, class_names = artifact["model"], artifact["class_names"]

app = FastAPI(title="Iris API")


class IrisFeatures(BaseModel):
    sepal_length: float = Field(gt=0, le=30)
    sepal_width: float = Field(gt=0, le=30)
    petal_length: float = Field(gt=0, le=30)
    petal_width: float = Field(gt=0, le=30)


class IrisPrediction(BaseModel):
    class_id: int
    species: str


@app.post("/predict", response_model=IrisPrediction)
def predict(features: IrisFeatures):
    row = [[features.sepal_length, features.sepal_width, features.petal_length, features.petal_width]]
    class_id = int(model.predict(row)[0])        # numpy.int64 -> int
    return IrisPrediction(class_id=class_id, species=class_names[class_id])


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    r = c.post("/predict", json={"sepal_length": 6.7, "sepal_width": 3.0, "petal_length": 5.2, "petal_width": 2.3})
    print(r.status_code, r.json())
    r = c.post("/predict", json={"sepal_length": 6.7, "sepal_width": 3.0, "petal_length": 5.2})
    print(r.status_code, r.json()["detail"][0]["msg"], r.json()["detail"][0]["loc"])`,
      solutionExplanation: 'Real output:\n```text\n200 {\'class_id\': 2, \'species\': \'virginica\'}\n422 Field required [\'body\', \'petal_width\']\n```\nRun the API for real with `fastapi dev main.py` and try it at http://127.0.0.1:8000/docs.',
    },
  },

  {
    id: 'ex-ml-multiple-rows',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 4: Predict Multiple Rows in One Request',
    summary: 'Add POST /predict/batch that accepts 1–1000 flowers, predicts them with ONE model call, and reports which row failed validation.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ex-ml-prediction-endpoint', 'batch-prediction'],
    related: ['csv-batch-inference', 'serving-sklearn-regressors-classifiers'],
    keywords: ['batch', 'list', 'min_length', 'max_length', 'numpy', 'exercise'],
    learningObjectives: [
      'Validate a list of records with size limits',
      'Predict all rows with one vectorised call',
      'Read nested validation error locations',
    ],
    what: 'A batch endpoint receives `{"rows": [ {...}, {...} ]}` and returns one prediction per row, in order.',
    why: 'Clients that score many records should not send hundreds of requests. One call is faster for them and much cheaper for the server.',
    how: '1. `BatchRequest(rows: Annotated[list[IrisFeatures], Field(min_length=1, max_length=1000)])`.\n2. Build a 2-D numpy array from all rows.\n3. `model.predict(X)` once → shape `(n,)`.\n4. Return `[{"row": i, "species": ...}]`.',
    when: 'Scoring lists, back-office jobs, frontends that show several results.',
    where: 'Alongside the single `/predict` endpoint.',
    explanation: [
      { heading: 'Which code is which?', body: 'All **INFERENCE CODE**; the model from the **TRAINING CODE** (`train_iris.py`) is unchanged — sklearn models accept any number of rows.' },
    ],
    examples: [
      {
        id: 'ex4-expected',
        title: 'Expected behaviour',
        language: 'text',
        code: `3 valid rows            -> 200, setosa / versicolor / virginica (in order)
"rows": []              -> 422 "List should have at least 1 item..."
row 1 petal_width = -3  -> 422 with loc ['body', 'rows', 1, 'petal_width']`,
      },
    ],
    commonMistakes: [
      { mistake: 'Looping over rows calling predict each time.', why: 'Much slower.', fix: 'One call with a 2-D array.' },
      { mistake: 'No max_length.', why: 'A client can send a million rows and exhaust memory.', fix: 'Limit the batch size.' },
    ],
    bestPractices: ['Keep output order equal to input order and include the row index.', 'Document the batch limit.'],
    realWorld: 'A CRM sends 500 customers per call to a scoring API every night instead of 500 separate requests, finishing in seconds.',
    quiz: [
      { question: 'What does loc ["body", "rows", 1, "petal_width"] tell the client?', options: ['Row 0 failed', 'The second row\'s petal_width is invalid', 'The whole body is invalid', 'Server error'], answer: 1, explanation: 'Index 1 = second row.' },
    ],
    challenge: {
      title: 'Add POST /predict/batch',
      description: 'Implement the batch endpoint with 1–1000 rows and a single `model.predict` call. Test it with three valid rows, an empty list, and a list where the second row has a negative petal width.',
      starterCode: '# ===== INFERENCE CODE: main.py =====\nfrom typing import Annotated\n\nimport joblib\nimport numpy as np\nfrom fastapi import FastAPI\nfrom pydantic import BaseModel, Field\n\nartifact = joblib.load("iris_model.joblib")\nmodel, class_names = artifact["model"], artifact["class_names"]\napp = FastAPI()\n\n# TODO: IrisFeatures (as before)\n# TODO: BatchRequest with rows: list[IrisFeatures], 1..1000 items\n# TODO: @app.post("/predict/batch")\n',
      hints: [
        '`Annotated[list[IrisFeatures], Field(min_length=1, max_length=1000)]`.',
        '`np.array([[r.sepal_length, ...] for r in body.rows])` has shape (n, 4).',
        '`enumerate(preds)` gives the row index for each prediction.',
      ],
      solution: `# ===== INFERENCE CODE: main.py =====
from typing import Annotated

import joblib
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field

artifact = joblib.load("iris_model.joblib")
model, class_names = artifact["model"], artifact["class_names"]
app = FastAPI()


class IrisFeatures(BaseModel):
    sepal_length: float = Field(gt=0, le=30)
    sepal_width: float = Field(gt=0, le=30)
    petal_length: float = Field(gt=0, le=30)
    petal_width: float = Field(gt=0, le=30)


class BatchRequest(BaseModel):
    rows: Annotated[list[IrisFeatures], Field(min_length=1, max_length=1000)]


@app.post("/predict/batch")
def predict_batch(body: BatchRequest):
    X = np.array([[r.sepal_length, r.sepal_width, r.petal_length, r.petal_width] for r in body.rows])
    preds = model.predict(X)                     # ONE call for all rows, shape (n,)
    return {"count": len(preds),
            "predictions": [{"row": i, "species": class_names[int(p)]} for i, p in enumerate(preds)]}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    rows = [{"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2},
            {"sepal_length": 6.0, "sepal_width": 2.7, "petal_length": 5.1, "petal_width": 1.6},
            {"sepal_length": 6.7, "sepal_width": 3.0, "petal_length": 5.2, "petal_width": 2.3}]
    print(c.post("/predict/batch", json={"rows": rows}).json())
    r = c.post("/predict/batch", json={"rows": []}); print(r.status_code, r.json()["detail"][0]["msg"])
    r = c.post("/predict/batch", json={"rows": [rows[0], {**rows[1], "petal_width": -3}]})
    print(r.status_code, r.json()["detail"][0]["loc"])`,
      solutionExplanation: 'Real output:\n```text\n{\'count\': 3, \'predictions\': [{\'row\': 0, \'species\': \'setosa\'}, {\'row\': 1, \'species\': \'versicolor\'}, {\'row\': 2, \'species\': \'virginica\'}]}\n422 List should have at least 1 item after validation, not 0\n422 [\'body\', \'rows\', 1, \'petal_width\']\n```',
    },
  },

  {
    id: 'ex-ml-probabilities',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 5: Return Prediction Probabilities',
    summary: 'Return the predicted species, its confidence and a probability per class — mapping predict_proba columns to names through model.classes_.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ex-ml-prediction-endpoint', 'prediction-probabilities'],
    related: ['confidence-scores-limitations', 'ml-response-schemas'],
    keywords: ['predict_proba', 'classes_', 'confidence', 'probabilities', 'exercise'],
    learningObjectives: [
      'Use predict_proba and classes_ correctly',
      'Return a dict of class → probability',
      'Design a response schema for probabilities',
    ],
    what: 'Instead of only "versicolor", the API returns `{"species": "versicolor", "confidence": 0.73, "probabilities": {"setosa": 0.0, "versicolor": 0.73, "virginica": 0.27}}`.',
    why: 'Probabilities let clients apply their own thresholds, show uncertainty, or route unsure cases to a human. (Remember: a random forest\'s "probability" is not perfectly calibrated — see `confidence-scores-limitations`.)',
    how: '1. `proba = model.predict_proba(row)[0]`.\n2. Pair columns with `model.classes_` (never assume the order).\n3. Convert to Python `float`, round.\n4. Pick the max as `species`.',
    when: 'Classification APIs whose clients make decisions.',
    where: 'Fraud scores, churn risk, document classification.',
    explanation: [
      { heading: 'Which code is which?', body: '**INFERENCE CODE** only. The class order in `predict_proba` was fixed by the **TRAINING CODE** (`model.classes_` = labels seen in `fit`).' },
    ],
    examples: [
      {
        id: 'ex5-expected',
        title: 'Expected behaviour',
        language: 'text',
        code: `POST /predict/proba  setosa-like flower     -> confidence 1.0
POST /predict/proba  borderline flower      -> versicolor 0.73, virginica 0.27`,
      },
    ],
    commonMistakes: [
      { mistake: 'Assuming column 0 is "setosa".', why: 'Order follows `classes_`, which depends on training labels.', fix: 'Zip with `classes_`.' },
      { mistake: 'Returning numpy float64 values.', why: 'Serialization issues.', fix: '`float(p)`.' },
    ],
    bestPractices: ['Round probabilities for readability (3 decimals).', 'Document that scores are model estimates, not guarantees.'],
    realWorld: 'A support-ticket classifier returns the top category plus probabilities; tickets with confidence below 0.6 go to a human triage queue.',
    quiz: [
      { question: 'Which attribute tells you the column order of predict_proba?', options: ['model.n_features_in_', 'model.classes_', 'model.feature_names_in_', 'model.coef_'], answer: 1, explanation: 'classes_.' },
    ],
    challenge: {
      title: 'Add POST /predict/proba',
      description: 'Return `ProbaResponse(species, confidence, probabilities: dict[str, float])`. Test with `[5.1, 3.5, 1.4, 0.2]` and the borderline `[6.0, 2.7, 5.1, 1.6]`.',
      starterCode: '# ===== INFERENCE CODE: main.py =====\n# (load artifact and define IrisFeatures as in exercise 3)\n\nclass ProbaResponse(BaseModel):\n    species: str\n    confidence: float\n    probabilities: dict[str, float]\n\n\n@app.post("/predict/proba", response_model=ProbaResponse)\ndef predict_proba(f: IrisFeatures):\n    # TODO\n    ...\n',
      hints: [
        '`model.predict_proba(row)[0]` is one row of probabilities.',
        '`zip(model.classes_, proba)` pairs each class id with its probability.',
        '`max(probs, key=probs.get)` returns the key with the largest value.',
      ],
      solution: `# ===== INFERENCE CODE: main.py =====
import joblib
from fastapi import FastAPI
from pydantic import BaseModel, Field

artifact = joblib.load("iris_model.joblib")
model, class_names = artifact["model"], artifact["class_names"]
app = FastAPI()


class IrisFeatures(BaseModel):
    sepal_length: float = Field(gt=0, le=30)
    sepal_width: float = Field(gt=0, le=30)
    petal_length: float = Field(gt=0, le=30)
    petal_width: float = Field(gt=0, le=30)


class ProbaResponse(BaseModel):
    species: str
    confidence: float
    probabilities: dict[str, float]


@app.post("/predict/proba", response_model=ProbaResponse)
def predict_proba(f: IrisFeatures):
    row = [[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]]
    proba = model.predict_proba(row)[0]                   # e.g. array([0.0, 0.83, 0.17])
    # model.classes_ tells you which column is which class - never assume the order
    probs = {class_names[int(c)]: round(float(p), 3) for c, p in zip(model.classes_, proba)}
    best = max(probs, key=probs.get)
    return ProbaResponse(species=best, confidence=probs[best], probabilities=probs)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    for body in [{"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2},
                 {"sepal_length": 6.0, "sepal_width": 2.7, "petal_length": 5.1, "petal_width": 1.6}]:
        print(c.post("/predict/proba", json=body).json())`,
      solutionExplanation: 'Real output:\n```text\n{\'species\': \'setosa\', \'confidence\': 1.0, \'probabilities\': {\'setosa\': 1.0, \'versicolor\': 0.0, \'virginica\': 0.0}}\n{\'species\': \'versicolor\', \'confidence\': 0.73, \'probabilities\': {\'setosa\': 0.0, \'versicolor\': 0.73, \'virginica\': 0.27}}\n```\nThe second flower is a genuine borderline case — exactly when probabilities are more useful than a bare label.',
    },
  },

  {
    id: 'ex-ml-lifespan',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 6: Load the Model with a Lifespan Handler',
    summary: 'Move model loading into the lifespan, expose /health, and inject the model with a dependency that returns 503 when it is not loaded.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-model-app-state', 'lifespan-events', 'why-not-load-per-request'],
    related: ['ex-ml-pytest', 'health-checks', 'depends'],
    keywords: ['lifespan', 'app.state', 'startup', 'shutdown', '503', 'dependency', 'health', 'exercise'],
    learningObjectives: [
      'Load a model once at startup with a lifespan context manager',
      'Expose model status on /health',
      'Return 503 from a dependency when the model is missing',
    ],
    what: 'The production-grade way to load a model: an `@asynccontextmanager` lifespan loads it once before the first request, stores it in `app.state`, and releases it at shutdown. A `get_model` dependency gives endpoints the model or a clean **503 Service Unavailable**.',
    why: 'Loading at import time makes testing and configuration awkward and hides load failures; loading per request is far too slow. The lifespan is explicit, testable and runs exactly once per worker.',
    how: '1. `@asynccontextmanager async def lifespan(app)`: load → `app.state.model = ...` → `yield` → cleanup.\n2. `app = FastAPI(lifespan=lifespan)`.\n3. `get_model(request)` raises `HTTPException(503)` if `app.state.model` is missing.\n4. `/health` reports `model_loaded`.\n5. In tests, `with TestClient(app)` runs the lifespan.',
    when: 'Every ML API that serves a model.',
    where: 'The application factory / main module.',
    explanation: [
      { heading: 'Which code is which?', body: '**INFERENCE CODE** (service start-up). The **TRAINING CODE** is still `train_iris.py`; the API only reads its output.' },
      { heading: 'Why 503 and not 500?', body: '503 means "temporarily unable to serve" — load balancers and orchestrators understand it and can route traffic elsewhere or wait for readiness. A 500 suggests a bug.' },
    ],
    examples: [
      {
        id: 'ex6-expected',
        title: 'Expected behaviour',
        language: 'text',
        code: `with TestClient(app):   startup message, /health -> model_loaded true, /predict works, shutdown message
TestClient(app) without 'with':  lifespan does not run -> /predict returns 503`,
      },
    ],
    commonMistakes: [
      { mistake: 'Using TestClient without `with` and wondering why the model is missing.', why: 'The lifespan only runs inside the context manager.', fix: '`with TestClient(app) as c:`.' },
      { mistake: 'Returning 500 or crashing when the model is missing.', why: 'Hard to distinguish from bugs.', fix: '503 from a dependency.' },
    ],
    bestPractices: ['Keep `/health` cheap; use it for readiness checks.', 'Log model version at startup.'],
    realWorld: 'Kubernetes readiness probes call `/health`; pods only receive traffic after the lifespan has loaded the model, so users never hit a half-started container.',
    quiz: [
      { question: 'When does code before `yield` in the lifespan run?', options: ['On every request', 'Once at startup, before serving requests', 'At shutdown', 'Never in tests'], answer: 1, explanation: 'Once per process at startup.' },
    ],
    challenge: {
      title: 'Refactor to lifespan + dependency',
      description: 'Rewrite the API so the model is loaded in a lifespan, add `GET /health` and a `get_model` dependency that raises 503 if the model is not loaded. Demonstrate both a normal run (`with TestClient`) and a run where the lifespan did not execute.',
      starterCode: '# ===== INFERENCE CODE: main.py =====\nfrom contextlib import asynccontextmanager\nfrom typing import Annotated\n\nimport joblib\nfrom fastapi import Depends, FastAPI, HTTPException, Request\n\nMODEL_PATH = "iris_model.joblib"\n\n\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    # TODO: load the artifact into app.state, yield, clean up\n    ...\n\n\napp = FastAPI(lifespan=lifespan)\n\n\ndef get_model(request: Request):\n    # TODO: return the model or raise 503\n    ...\n',
      hints: [
        '`getattr(request.app.state, "model", None)` avoids an AttributeError when the lifespan never ran.',
        'Endpoint parameter: `model: Annotated[object, Depends(get_model)]`.',
        'Print messages before and after `yield` to see when they run.',
      ],
      solution: `# ===== INFERENCE CODE: main.py =====
from contextlib import asynccontextmanager
from typing import Annotated

import joblib
from fastapi import Depends, FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

MODEL_PATH = "iris_model.joblib"


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("startup: loading model...")
    artifact = joblib.load(MODEL_PATH)                    # runs ONCE, before the first request
    app.state.model = artifact["model"]
    app.state.class_names = artifact["class_names"]
    yield                                                 # the app serves requests here
    print("shutdown: releasing model")
    app.state.model = None


app = FastAPI(lifespan=lifespan)


def get_model(request: Request):
    model = getattr(request.app.state, "model", None)
    if model is None:
        raise HTTPException(503, "Model not loaded")
    return model


class IrisFeatures(BaseModel):
    sepal_length: float = Field(gt=0, le=30)
    sepal_width: float = Field(gt=0, le=30)
    petal_length: float = Field(gt=0, le=30)
    petal_width: float = Field(gt=0, le=30)


@app.get("/health")
def health(request: Request):
    return {"model_loaded": getattr(request.app.state, "model", None) is not None}


@app.post("/predict")
def predict(f: IrisFeatures, request: Request, model: Annotated[object, Depends(get_model)]):
    class_id = int(model.predict([[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]])[0])
    return {"species": request.app.state.class_names[class_id]}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:                            # 'with' triggers startup + shutdown
        print(c.get("/health").json())
        print(c.post("/predict", json={"sepal_length": 6.7, "sepal_width": 3.0,
                                       "petal_length": 5.2, "petal_width": 2.3}).json())
    c2 = TestClient(app)                                  # no 'with' -> lifespan never ran
    print(c2.post("/predict", json={"sepal_length": 6.7, "sepal_width": 3.0,
                                    "petal_length": 5.2, "petal_width": 2.3}).status_code)`,
      solutionExplanation: 'Real output:\n```text\nstartup: loading model...\n{\'model_loaded\': True}\n{\'species\': \'virginica\'}\nshutdown: releasing model\n503\n```\nSave this file as `main.py` — exercise 9 tests it.',
    },
  },

  {
    id: 'ex-ml-upload-image',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 7: Upload an Image for Prediction',
    summary: 'Accept a PNG/JPEG upload, preprocess it exactly like the training images (grayscale, 8×8, inverted, scaled 0–16) and return the predicted digit.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['cv-image-classification-upload', 'file-uploads'],
    related: ['ml-multiple-image-uploads', 'opencv-integration', 'training-serving-skew'],
    keywords: ['UploadFile', 'Pillow', 'image', 'digits', 'preprocessing', '415', 'exercise'],
    learningObjectives: [
      'Validate the uploaded file type',
      'Reproduce training preprocessing on an uploaded image',
      'Return useful metadata with the prediction',
    ],
    what: 'An endpoint that receives an image file and predicts which digit it shows, using the sklearn digits model (8×8 grayscale images, pixel values 0–16).',
    why: 'Image APIs fail most often because the uploaded image is preprocessed differently from training images (size, colour, inversion, scale). This exercise makes the preprocessing explicit.',
    how: '1. Check `file.content_type` → 415 for non-images.\n2. Read bytes (`file.file.read()` in a `def` endpoint).\n3. Pillow: open → grayscale `L` → resize to 8×8.\n4. Dark digit on white paper → invert: `(255 - pixels) / 255 * 16`.\n5. Reshape to `(1, 64)` and predict.',
    when: 'Any image-classification API.',
    where: 'Document processing, quality inspection, handwriting recognition.',
    explanation: [
      { heading: 'Which code is which?', body: '**TRAINING CODE:** `train_digits.py` from `cv-image-classification-upload` trains on `load_digits()` (8×8, values 0–16, white digit on black). **INFERENCE CODE:** your endpoint must convert real photos/scans into that same format.' },
    ],
    examples: [
      {
        id: 'ex7-expected',
        title: 'Expected behaviour',
        language: 'text',
        code: `upload digit_3.png (64x64 PNG)   -> {"filename": "digit_3.png", "original_size": [64, 64], "digit": 3}
upload a.txt (text/plain)        -> 415 {"detail": "Only PNG or JPEG images"}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Forgetting to invert colours.', why: 'Training digits are light on dark; scans are dark on light.', fix: '`255 - pixels`.' },
      { mistake: 'Scaling to 0–1 instead of 0–16.', why: 'Different range from training data.', fix: 'Match the training scale.' },
      { mistake: '`async def` with heavy image processing.', why: 'Blocks the event loop.', fix: '`def` + `file.file.read()`.' },
    ],
    bestPractices: ['Limit upload size.', 'Return the original image size to help debugging.'],
    realWorld: 'A school app photographs answer boxes; the API normalises each crop exactly like the training data before recognising the digit.',
    quiz: [
      { question: 'Why invert the image?', options: ['Smaller files', 'Training digits are white on black; scans are black on white', 'Pillow requires it', 'For colour images only'], answer: 1, explanation: 'Match the training representation.' },
    ],
    challenge: {
      title: 'Write POST /upload-digit',
      description: 'Implement the upload endpoint with type checking (415), invalid-image handling (400) and preprocessing to 64 features. Test with a digit PNG and a text file. (`digits_model.joblib` comes from `train_digits.py` in `cv-image-classification-upload`.)',
      starterCode: '# ===== INFERENCE CODE: main.py =====\nimport io\nfrom contextlib import asynccontextmanager\n\nimport joblib\nimport numpy as np\nfrom fastapi import FastAPI, HTTPException, Request, UploadFile\nfrom PIL import Image, UnidentifiedImageError\n\n\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    app.state.model = joblib.load("digits_model.joblib")\n    yield\n\n\napp = FastAPI(lifespan=lifespan)\n\n\n@app.post("/upload-digit")\ndef upload_digit(file: UploadFile, request: Request):\n    # TODO: 415 for non PNG/JPEG, read bytes, open with Pillow (400 if invalid)\n    # TODO: grayscale, resize to 8x8, invert and scale to 0..16, shape (1, 64)\n    # TODO: predict and return filename, original_size, digit\n    ...\n',
      hints: [
        '`file.content_type` holds the MIME type sent by the client.',
        '`Image.open(io.BytesIO(raw)).convert("L")` gives grayscale.',
        '`((255 - pixels) / 255 * 16).reshape(1, -1)` produces the training format.',
      ],
      solution: `# ===== INFERENCE CODE: main.py  (model trained by train_digits.py) =====
import io
from contextlib import asynccontextmanager

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load("digits_model.joblib")
    yield


app = FastAPI(lifespan=lifespan)


@app.post("/upload-digit")
def upload_digit(file: UploadFile, request: Request):     # def -> threadpool
    if file.content_type not in {"image/png", "image/jpeg"}:
        raise HTTPException(415, "Only PNG or JPEG images")
    raw = file.file.read()
    try:
        img = Image.open(io.BytesIO(raw)).convert("L")       # grayscale
    except UnidentifiedImageError:
        raise HTTPException(400, "Not a valid image")
    original_size = img.size
    img = img.resize((8, 8))                                 # training images were 8x8
    pixels = np.asarray(img, dtype=np.float32)
    X = ((255 - pixels) / 255 * 16).reshape(1, -1)           # invert + scale to 0..16, shape (1, 64)
    digit = int(request.app.state.model.predict(X)[0])
    return {"filename": file.filename, "original_size": list(original_size), "digit": digit}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        with open("digit_3.png", "rb") as f:
            print(c.post("/upload-digit", files={"file": ("digit_3.png", f, "image/png")}).json())
        print(c.post("/upload-digit", files={"file": ("a.txt", b"hi", "text/plain")}).json())`,
      solutionExplanation: 'Real output:\n```text\n{\'filename\': \'digit_3.png\', \'original_size\': [64, 64], \'digit\': 3}\n{\'detail\': \'Only PNG or JPEG images\'}\n```',
    },
  },

  {
    id: 'ex-ml-connect-frontend',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 8: Connect a Frontend Form to the ML API',
    summary: 'Build an HTML form that calls the prediction API with fetch(), shows the result or FastAPI\'s validation message, and configure CORS so the browser allows it.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['frontend-ml-communication', 'cors', 'ex-ml-probabilities'],
    related: ['ml-arch-frontend-client', 'ex-ml-prediction-endpoint'],
    keywords: ['frontend', 'fetch', 'CORS', 'CORSMiddleware', 'HTML form', 'JavaScript', 'exercise'],
    learningObjectives: [
      'Send JSON from a browser form with fetch',
      'Handle 422 errors and network/CORS failures in JavaScript',
      'Allow exactly your frontend origin with CORSMiddleware',
    ],
    what: 'A static `index.html` (served on port 5500) with four number inputs. On submit, JavaScript converts the inputs to numbers, POSTs JSON to `http://127.0.0.1:8000/predict/proba`, and shows "virginica (99.0% confidence)" — or the error message.',
    why: 'Browsers block requests from one origin (`localhost:5500`) to another (`127.0.0.1:8000`) unless the API sends CORS headers. This is the most common "it works in /docs but not in my app" problem.',
    how: '1. API: `app.add_middleware(CORSMiddleware, allow_origins=[...5500], allow_methods=["POST"], allow_headers=["Content-Type"])`.\n2. Frontend: `new FormData(form)` → object → `Number(...)` for each field.\n3. `fetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(data)})`.\n4. `if (!response.ok)` → show `body.detail[0].msg`.\n5. `catch` → API down or blocked by CORS.',
    when: 'Any browser frontend talking to your API on another port/domain.',
    where: 'Demo UIs, internal tools, React/Vue apps.',
    explanation: [
      { heading: 'Which code is which?', body: '**TRAINING CODE:** `train_iris.py`. **INFERENCE CODE:** `main.py` (FastAPI + CORS). **FRONTEND CODE:** `index.html` — runs in the user\'s browser and never sees the model, only JSON.' },
      { heading: 'Run it', body: '```text\n# terminal 1 (API)\nfastapi dev main.py            # http://127.0.0.1:8000\n\n# terminal 2 (frontend, same folder as index.html)\npython -m http.server 5500     # open http://localhost:5500\n```' },
    ],
    examples: [
      {
        id: 'ex8-cors-check',
        title: 'What the browser checks (preflight)',
        language: 'text',
        code: `OPTIONS /predict/proba  Origin: http://localhost:5500  -> 200, Access-Control-Allow-Origin: http://localhost:5500
OPTIONS /predict/proba  Origin: http://evil.example     -> 400, no allow-origin header (browser blocks)`,
      },
    ],
    commonMistakes: [
      { mistake: 'Sending input values as strings.', why: 'Works thanks to Pydantic coercion, but hides bugs and breaks strict models.', fix: 'Convert with `Number()`.' },
      { mistake: '`allow_origins=["*"]` with credentials.', why: 'Insecure and not allowed together with cookies.', fix: 'List exact origins.' },
      { mistake: 'Opening index.html via file://.', why: 'Origin is "null"; CORS rules get confusing.', fix: 'Serve it with `python -m http.server`.' },
      { mistake: 'Ignoring `response.ok`.', why: '422 bodies get treated as predictions.', fix: 'Check status before reading the result.' },
    ],
    bestPractices: ['Keep the API URL in one constant/config.', 'Show validation messages to users; log technical errors in the console.'],
    realWorld: 'Most ML demos (Streamlit aside) are a small HTML/React page talking to a FastAPI backend; CORS configuration is part of every such deployment checklist.',
    quiz: [
      { question: 'Who enforces CORS?', options: ['FastAPI blocks requests', 'The browser, based on response headers', 'The model', 'Uvicorn'], answer: 1, explanation: 'Servers send headers; browsers enforce.' },
    ],
    challenge: {
      title: 'Wire index.html to the API',
      description: 'Add CORS for `http://localhost:5500` and `http://127.0.0.1:5500` to the probability API, then write `index.html` with a form and a script that displays "species (xx.x% confidence)" or "Error 422: <message>".',
      starterCode: '<!-- index.html -->\n<form id="iris-form">\n  <!-- TODO: four number inputs named like the API fields + a submit button -->\n</form>\n<p id="result"></p>\n<script>\n  const API_URL = "http://127.0.0.1:8000/predict/proba";\n  // TODO: on submit -> preventDefault, collect FormData, convert to numbers,\n  //       fetch POST JSON, show result or error\n</script>\n',
      hints: [
        '`Object.fromEntries(new FormData(form))` turns the form into an object (values are strings).',
        'Use template literals for messages, e.g. `` `Error ${response.status}: ${msg}` ``.',
        'FastAPI 422 bodies look like `{"detail": [{"msg": "...", "loc": [...]}]}`.',
      ],
      solution: `# ===== INFERENCE CODE: main.py =====
import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

artifact = joblib.load("iris_model.joblib")
model, class_names = artifact["model"], artifact["class_names"]

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500", "http://127.0.0.1:5500"],  # where index.html is served
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)


class IrisFeatures(BaseModel):
    sepal_length: float = Field(gt=0, le=30)
    sepal_width: float = Field(gt=0, le=30)
    petal_length: float = Field(gt=0, le=30)
    petal_width: float = Field(gt=0, le=30)


@app.post("/predict/proba")
def predict_proba(f: IrisFeatures):
    proba = model.predict_proba([[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]])[0]
    best = int(proba.argmax())
    return {"species": class_names[best], "confidence": round(float(proba[best]), 3)}


<!-- ===== FRONTEND CODE: index.html  (serve with: python -m http.server 5500) ===== -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Iris predictor</title>
</head>
<body>
  <h1>Iris species predictor</h1>
  <form id="iris-form">
    <label>Sepal length <input name="sepal_length" type="number" step="0.1" value="6.7" required></label>
    <label>Sepal width  <input name="sepal_width"  type="number" step="0.1" value="3.0" required></label>
    <label>Petal length <input name="petal_length" type="number" step="0.1" value="5.2" required></label>
    <label>Petal width  <input name="petal_width"  type="number" step="0.1" value="2.3" required></label>
    <button type="submit">Predict</button>
  </form>
  <p id="result"></p>

  <script>
    const API_URL = "http://127.0.0.1:8000/predict/proba";
    const form = document.getElementById("iris-form");
    const result = document.getElementById("result");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();                         // stop the page from reloading
      const data = Object.fromEntries(new FormData(form));
      for (const key in data) data[key] = Number(data[key]);   // inputs are strings -> numbers

      result.textContent = "Predicting...";
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const body = await response.json();
        if (!response.ok) {                           // 422 -> show FastAPI's validation message
          const msg = body.detail?.[0]?.msg ?? response.statusText;
          result.textContent = \`Error \${response.status}: \${msg}\`;
          return;
        }
        const pct = (body.confidence * 100).toFixed(1);
        result.textContent = \`\${body.species} (\${pct}% confidence)\`;
      } catch (err) {                                 // API not running or blocked by CORS
        result.textContent = \`Could not reach the API: \${err.message}\`;
      }
    });
  </script>
</body>
</html>`,
      solutionExplanation: 'Verified parts (real output):\n```text\n# TestClient checks of the API (ex8.py)\npreflight: 200 http://localhost:5500\nPOST: 200 {\'species\': \'virginica\', \'confidence\': 0.99} | allow-origin: http://localhost:5500\nother origin preflight: 400 None\n\n# the page\'s fetch/response logic run in Node against a real Uvicorn server\nvirginica (99.0% confidence) | allow-origin: http://localhost:5500\nError 422: Input should be greater than 0\n```\nThe HTML page itself was not opened in a browser in this course environment; its script passed a JavaScript syntax check.',
    },
  },

  {
    id: 'ex-ml-pytest',
    moduleId: 'm18',
    groupId: 'm18-exercises',
    title: 'Exercise 9: Test the ML API with pytest',
    summary: 'Write a pytest suite for the lifespan-based API: a module-scoped TestClient fixture, a known-flower test, parametrized 422 tests and a 503 test that restores state.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['ex-ml-lifespan', 'testclient', 'pytest-fixtures'],
    related: ['ml-cicd', 'testing-post-endpoints', 'pytest-basics'],
    keywords: ['pytest', 'TestClient', 'fixture', 'parametrize', '422', '503', 'exercise'],
    learningObjectives: [
      'Create a TestClient fixture that runs the lifespan once',
      'Use parametrize for many invalid inputs',
      'Simulate failure states safely',
    ],
    what: 'An automated test file (`test_main.py`) for the API from exercise 6 that checks health, a correct prediction, validation errors and the "model not loaded" path.',
    why: 'Tests catch regressions when you retrain the model, upgrade libraries or refactor — and they are the first step of CI/CD (`ml-cicd`).',
    how: '1. `@pytest.fixture(scope="module")` yielding `TestClient(app)` inside `with` → lifespan runs once.\n2. Known-answer test: a classic setosa flower.\n3. `@pytest.mark.parametrize` over (field, bad value) → 422 and the right `loc`.\n4. 503 test: set `app.state.model = None`, assert, **restore in `finally`**.',
    when: 'Every API you plan to keep.',
    where: '`tests/` folder, run by `pytest -q` locally and in CI.',
    explanation: [
      { heading: 'Which code is which?', body: '**TEST CODE** exercises the **INFERENCE CODE** (`main.py` from exercise 6). The **TRAINING CODE** must have produced `iris_model.joblib` first — in CI that is a pipeline step.' },
    ],
    examples: [
      {
        id: 'ex9-run',
        title: 'How to run',
        language: 'bash',
        code: `pip install pytest
python train_iris.py      # TRAINING CODE: creates iris_model.joblib
pytest -q                 # finds test_main.py and runs it`,
      },
    ],
    commonMistakes: [
      { mistake: 'Creating a new TestClient (and loading the model) in every test.', why: 'Slow test suite.', fix: 'Module-scoped fixture.' },
      { mistake: 'Changing app.state in a test without restoring it.', why: 'Later tests fail mysteriously.', fix: '`try/finally` restore.' },
      { mistake: 'Asserting exact probabilities of a retrained model.', why: 'Breaks on every retrain.', fix: 'Assert labels for clear cases, ranges or behaviour.' },
    ],
    bestPractices: ['Test the contract (status codes, fields), not implementation details.', 'Keep known-answer cases obvious (classic setosa).'],
    realWorld: 'A team\'s nightly retraining job runs this kind of test suite against the new artifact; a failing known-answer test blocked a model trained on a corrupted label column.',
    quiz: [
      { question: 'Why scope="module" for the client fixture?', options: ['Required by FastAPI', 'Run the lifespan (model load) once for all tests in the file', 'To use async', 'Security'], answer: 1, explanation: 'Faster tests.' },
    ],
    challenge: {
      title: 'Write test_main.py',
      description: 'Write at least five tests for the exercise-6 API: health, a known flower, three parametrized invalid inputs (negative, non-numeric, too large), a missing field, and a 503 when the model is unset.',
      starterCode: '# ===== TEST CODE: test_main.py  ->  pytest -q =====\nimport pytest\nfrom fastapi.testclient import TestClient\n\nfrom main import app\n\nSETOSA = {"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2}\n\n\n@pytest.fixture(scope="module")\ndef client():\n    # TODO: yield a TestClient inside "with" so the lifespan runs\n    ...\n\n# TODO: tests\n',
      hints: [
        '`with TestClient(app) as c: yield c`.',
        '`@pytest.mark.parametrize("field, bad_value", [("sepal_length", -1), ...])`.',
        'Save `app.state.model`, set it to None, assert 503 inside `try`, restore in `finally`.',
      ],
      solution: `# ===== TEST CODE: test_main.py  ->  pytest -q =====
import pytest
from fastapi.testclient import TestClient

from main import app

SETOSA = {"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:          # runs the lifespan -> model is loaded once for all tests
        yield c


def test_health_reports_model_loaded(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"model_loaded": True}


def test_predict_known_flower(client):
    r = client.post("/predict", json=SETOSA)
    assert r.status_code == 200
    assert r.json()["species"] == "setosa"


@pytest.mark.parametrize("field, bad_value", [
    ("sepal_length", -1),          # violates gt=0
    ("petal_width", "wide"),       # not a number
    ("petal_length", 100),         # violates le=30
])
def test_invalid_input_returns_422(client, field, bad_value):
    r = client.post("/predict", json={**SETOSA, field: bad_value})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", field]


def test_missing_field_returns_422(client):
    body = {k: v for k, v in SETOSA.items() if k != "petal_width"}
    assert client.post("/predict", json=body).status_code == 422


def test_model_not_loaded_returns_503(client):
    saved = app.state.model
    app.state.model = None              # simulate a failed / missing model
    try:
        assert client.post("/predict", json=SETOSA).status_code == 503
    finally:
        app.state.model = saved         # restore for any later tests`,
      solutionExplanation: 'Real output:\n```text\n.......                                                                  [100%]\n7 passed in 1.13s\n```\n(5 test functions; the parametrized one counts three times.)',
    },
  },
];
