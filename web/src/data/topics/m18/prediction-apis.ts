import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'ml-prediction-endpoint',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Building a Complete Prediction Endpoint (Loan Approval)',
    summary: 'Train a loan model, save it, load it at startup, validate input with Pydantic, predict, return label + probability + version, and test it — every line explained.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    prerequisites: [
      'saving-preprocessing-pipelines',
      'pydantic-basemodel',
      'request-body',
      'response-model',
    ],
    related: [
      'ml-input-schemas',
      'loading-models-lifespan',
      'ml-response-schemas',
      'ml-error-handling-status-codes',
      'testclient',
      'batch-prediction',
    ],
    keywords: [
      'predict endpoint',
      'POST /predict',
      'loan approval',
      'ml api',
      'fastapi sklearn',
      'TestClient',
    ],
    learningObjectives: [
      'Build the full flow: synthetic data → train.py → artifact → FastAPI → TestClient tests',
      'Load the model once with lifespan and use it in the endpoint',
      'Convert validated input into a correctly ordered DataFrame',
      'Return a typed response with label, probability and model version',
    ],
    what: `A **prediction endpoint** is a route — here \`POST /predict\` — that receives the features of one case, runs the model and returns the prediction. Input:

\`\`\`json
{"age": 30, "income": 50000, "experience": 5}
\`\`\`

Output:

\`\`\`json
{"prediction": 1, "prediction_label": "Approved", "probability": 0.622, "model_version": "1.0"}
\`\`\``,
    why: 'This is the core deliverable of ML serving. Everything else in this module (batch, versions, health checks, monitoring) builds on this one endpoint, so it pays to build it correctly: validated input, consistent preprocessing, explicit feature order, typed output, tests.',
    how: `The project:

\`\`\`text
loan_api/
├── make_data.py          # synthetic data (from 18.2)
├── train.py              # offline: trains + writes models/loan_model/1.0/
├── models/loan_model/1.0/
│   ├── model.joblib      # Pipeline(StandardScaler, LogisticRegression)
│   └── metadata.json     # version, features, labels, metrics
├── app/
│   ├── __init__.py
│   └── main.py           # the FastAPI service
└── test_main.py          # pytest + TestClient
\`\`\`

Steps:

1. \`python train.py\` — see *Offline training vs online inference* for its full code. Output: \`Rows used: 949 | test accuracy: 0.932\`.
2. Write \`app/main.py\` (below): lifespan loads the artifact, Pydantic validates, the endpoint predicts.
3. Test with \`TestClient\` (below) and run \`uvicorn app.main:app\` to try it in Swagger UI at \`/docs\`.`,
    when: 'Any real-time ML use case: one case in, one prediction out, someone waiting.',
    whenNot: 'Scoring whole tables (use batch endpoints or batch jobs) or very slow models (use background jobs/queues, 18.7).',
    where: 'Loan pre-checks, fraud scores, churn risk in a CRM, price estimates, medical risk calculators — all follow this exact shape.',
    analogy: 'A ticket machine: you press buttons in a fixed format (validated input), it computes inside (inference), and prints a ticket with the answer and the machine\'s serial number (prediction + model version).',
    explanation: [
      {
        heading: 'Request flow in plain words',
        body: `1. **Startup:** lifespan loads \`model.joblib\` and \`metadata.json\` into the \`ml\` dict once.
2. **Request arrives:** FastAPI parses JSON and validates it with \`LoanApplication\` (types, ranges, no extra fields). Failure → 422, the endpoint never runs.
3. **Endpoint:** checks the model is loaded (503 if not), builds a one-row DataFrame with columns in the metadata order, calls \`predict\` and \`predict_proba\`.
4. **Response:** a \`LoanPrediction\` object, serialised to JSON and checked against the response model.`,
      },
      {
        heading: 'Why `def` and not `async def`?',
        body: '`predict_proba` is ordinary CPU work that blocks. In a plain `def` endpoint FastAPI runs it in a thread pool, so the event loop stays free for other requests. In an `async def` endpoint it would block the whole server while computing. See *CPU-bound inference* (18.7) and *def vs async def*.',
      },
      {
        heading: 'Why `probability` is P(approved)',
        body: '`predict_proba(row)` returns `[[P(class 0), P(class 1)]]`; `[0, 1]` takes P(class 1) = P(approved). It is the model\'s estimate, not a guarantee — see *Confidence scores and their limits*.',
      },
      {
        heading: 'Where the module global `ml` comes from',
        body: 'This is the pattern from the FastAPI documentation: a dict filled by the lifespan. Alternatives (`app.state`, a dependency) are compared in *Sharing the model: app.state vs global vs dependency* (18.4).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'One prediction request, end to end',
      caption: 'The model was loaded once at startup; each request only validates and infers.',
      actors: [
        {
          id: 'client',
          label: 'Client',
          icon: 'Globe',
          color: 'sky',
        },
        {
          id: 'fastapi',
          label: 'FastAPI',
          icon: 'Zap',
          color: 'emerald',
        },
        {
          id: 'pydantic',
          label: 'LoanApplication',
          icon: 'ShieldCheck',
          color: 'violet',
        },
        {
          id: 'model',
          label: 'Pipeline (in memory)',
          icon: 'Cpu',
          color: 'amber',
        },
      ],
      steps: [
        {
          from: 'client',
          to: 'fastapi',
          label: 'POST /predict',
          detail: 'JSON body with three features.',
          payload: '{"age": 30, "income": 50000, "experience": 5}',
        },
        {
          from: 'fastapi',
          to: 'pydantic',
          label: 'validate',
          detail: 'Types and ranges are checked; extra fields are forbidden.',
        },
        {
          from: 'pydantic',
          to: 'client',
          label: '422 if invalid',
          detail: 'e.g. age 15 → \'Input should be greater than or equal to 18\'. The model is never called.',
          error: true,
        },
        {
          from: 'pydantic',
          to: 'fastapi',
          label: 'LoanApplication(age=30, ...)',
          detail: 'A validated Python object reaches the endpoint function.',
        },
        {
          from: 'fastapi',
          to: 'model',
          label: 'predict_proba(DataFrame)',
          detail: 'One-row DataFrame with columns in metadata order: age, income, experience. The pipeline scales and predicts.',
          payload: '[[0.378, 0.622]]',
        },
        {
          from: 'model',
          to: 'fastapi',
          label: 'P(approved)=0.622',
          detail: 'Class 1 → label \'Approved\' from metadata.',
        },
        {
          from: 'fastapi',
          to: 'client',
          label: '200 OK',
          detail: 'Typed response with model version.',
          payload: '{"prediction": 1, "prediction_label": "Approved", "probability": 0.622, "model_version": "1.0"}',
        },
      ],
    },
    examples: [
      {
        id: 'loan-api-main',
        title: 'app/main.py — the complete loan prediction API',
        language: 'python',
        filename: 'app/main.py',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

MODEL_DIR = Path("models/loan_model/1.0")
ml: dict = {}  # filled once at startup, shared by every request


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(title="Loan Approval API", lifespan=lifespan)


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid")

    age: Annotated[int, Field(ge=18, le=100, description="Applicant age in years")]
    income: Annotated[float, Field(ge=0, le=10_000_000, description="Yearly income")]
    experience: Annotated[int, Field(ge=0, le=80, description="Years of work experience")]


class LoanPrediction(BaseModel):
    prediction: int
    prediction_label: str
    probability: float
    model_version: str


@app.post("/predict", response_model=LoanPrediction)
def predict(application: LoanApplication) -> LoanPrediction:
    model, meta = ml.get("model"), ml.get("meta")
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    row = pd.DataFrame([application.model_dump()], columns=meta["features"])
    prediction = int(model.predict(row)[0])
    probability = float(model.predict_proba(row)[0, 1])

    return LoanPrediction(
        prediction=prediction,
        prediction_label=meta["labels"][str(prediction)],
        probability=round(probability, 3),
        model_version=meta["version"],
    )`,
        lineByLine: [
          {
            lines: '1-9',
            text: 'Imports: json/Path to read metadata, joblib to load the artifact, pandas to build the input row, FastAPI + Pydantic for the API.',
          },
          {
            lines: '11',
            text: 'Which artifact version this service serves (in production this comes from configuration).',
          },
          {
            lines: '12',
            text: 'A module-level dict that will hold the loaded model and metadata, shared by all requests.',
          },
          {
            lines: '15-20',
            text: 'Lifespan: code before `yield` runs once at startup (load model + metadata); code after `yield` runs at shutdown (release them).',
          },
          {
            lines: '23',
            text: 'Create the app and register the lifespan.',
          },
          {
            lines: '26-27',
            text: 'The input schema. `extra="forbid"` rejects unknown fields like `credit_score` instead of silently ignoring them.',
          },
          {
            lines: '29-31',
            text: 'One field per model feature with type and realistic range. Descriptions appear in /docs.',
          },
          {
            lines: '34-38',
            text: 'The output schema: class number, human label, probability, model version.',
          },
          {
            lines: '41-42',
            text: 'POST /predict. FastAPI reads the JSON body into a validated LoanApplication; `response_model` documents and validates the output.',
          },
          {
            lines: '43-45',
            text: 'If the model isn\'t loaded (startup failed / not run), answer 503 Service Unavailable instead of crashing.',
          },
          {
            lines: '47',
            text: 'One-row DataFrame with columns in the exact training order from metadata — never rely on dict order.',
          },
          {
            lines: '48-49',
            text: 'Inference: the class (0/1) and P(class 1). Cast NumPy types to plain int/float for JSON.',
          },
          {
            lines: '51-56',
            text: 'Build the response: label from metadata, probability rounded for readability, version from metadata.',
          },
        ],
        executionSteps: [
          'Uvicorn starts the app; the lifespan loads model.joblib and metadata.json into `ml`.',
          'A client POSTs {"age": 30, "income": 50000, "experience": 5} to /predict.',
          'FastAPI parses the JSON and Pydantic validates it against LoanApplication.',
          'predict() builds a DataFrame [age, income, experience] and calls the pipeline: StandardScaler → LogisticRegression.',
          'The pipeline returns class 1 and P(approved) = 0.622.',
          'FastAPI serialises LoanPrediction to JSON and responds 200.',
        ],
        run: 'python train.py  &&  uvicorn app.main:app --reload   (open http://127.0.0.1:8000/docs)',
        request: `POST http://127.0.0.1:8000/predict
Content-Type: application/json

{"age": 30, "income": 50000, "experience": 5}`,
        output: `POST /predict {"age": 30, "income": 50000, "experience": 5}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.622, "model_version": "1.0"}

POST /predict {"age": 25, "income": 30000, "experience": 2}
-> 200 {"prediction": 0, "prediction_label": "Rejected", "probability": 0.076, "model_version": "1.0"}

POST /predict {"age": 15, "income": "lots", "experience": 5}
-> 422 {"detail": [{"type": "greater_than_equal", "loc": ["body", "age"], "msg": "Input should be greater than or equal to 18", "input": 15, "ctx": {"ge": 18}}, {"type": "float_parsing", "loc": ["body", "income"], "msg": "Input should be a valid number, unable to parse string as a number", "input": "lots"}]}

POST /predict {"age": 30, "income": 50000, "experience": 5, "credit_score": 700}
-> 422 {"detail": [{"type": "extra_forbidden", "loc": ["body", "credit_score"], "msg": "Extra inputs are not permitted", "input": 700}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient (script: post the four bodies and print status + JSON).',
      },
      {
        id: 'loan-api-tests',
        title: 'test_main.py — testing the endpoint with TestClient',
        language: 'python',
        filename: 'test_main.py',
        description: 'Using `with TestClient(app)` matters: entering the `with` block runs the lifespan, so the model is loaded. Without it you would get 503s.',
        code: `from fastapi.testclient import TestClient

from app.main import app


def test_approved_applicant():
    with TestClient(app) as client:  # "with" runs lifespan -> model is loaded
        response = client.post("/predict", json={"age": 30, "income": 50000, "experience": 5})
    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == 1
    assert body["prediction_label"] == "Approved"
    assert body["model_version"] == "1.0"
    assert 0.0 <= body["probability"] <= 1.0


def test_rejected_applicant():
    with TestClient(app) as client:
        response = client.post("/predict", json={"age": 25, "income": 30000, "experience": 2})
    assert response.json()["prediction_label"] == "Rejected"


def test_invalid_input_returns_422():
    with TestClient(app) as client:
        response = client.post("/predict", json={"age": 15, "income": "lots", "experience": 5})
    assert response.status_code == 422`,
        lineByLine: [
          {
            lines: '1-3',
            text: 'Import TestClient and the app.',
          },
          {
            lines: '6-8',
            text: 'Start the app (lifespan runs) and send a known good applicant.',
          },
          {
            lines: '9-14',
            text: 'Check status, class, label, version and that the probability is a valid probability.',
          },
          {
            lines: '17-20',
            text: 'A weak applicant must be rejected.',
          },
          {
            lines: '23-26',
            text: 'Invalid input must be rejected with 422 before reaching the model.',
          },
        ],
        run: 'pytest -q test_main.py',
        output: `...                                                                      [100%]
3 passed in 1.75s`,
        outputNote: 'Real pytest 9.2 output (an unrelated pytest-asyncio deprecation warning line omitted).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Loading the model inside the endpoint.',
        why: 'Disk I/O + unpickling on every request — slow and memory-hungry.',
        fix: 'Load once in lifespan (18.4).',
      },
      {
        mistake: '`pd.DataFrame([application.model_dump()])` without `columns=`.',
        why: 'Column order follows the schema class, which may differ from training order.',
        fix: 'Pass `columns=meta[\'features\']`.',
      },
      {
        mistake: 'Returning NumPy types (`np.int64`, `np.float64`).',
        why: 'Can fail JSON serialisation or response validation.',
        fix: 'Cast with int() / float().',
      },
      {
        mistake: 'Testing without `with TestClient(app)`.',
        why: 'Lifespan doesn\'t run, model isn\'t loaded, tests see 503.',
        fix: 'Use the context manager.',
      },
    ],
    bestPractices: [
      'Input schema with ranges + `extra=\'forbid\'`; typed response model.',
      'Feature order and labels from metadata, not hard-coded twice.',
      '503 when not ready, 422 for bad input.',
      'Tests for a positive case, a negative case and invalid input.',
    ],
    realWorld: 'A neobank\'s pre-qualification widget calls an endpoint shaped exactly like this one. The response\'s `model_version` is stored with each application, so when risk analysts retrain (1.0 → 1.1) they can compare approval rates per version.',
    quiz: [
      {
        question: 'Why does the test use `with TestClient(app) as client:`?',
        options: [
          'It\'s faster',
          'Entering the block runs the lifespan, which loads the model',
          'It enables HTTPS',
          'It\'s required for POST',
        ],
        answer: 1,
        explanation: 'Without the context manager the startup code doesn\'t run.',
      },
      {
        question: 'What does `model.predict_proba(row)[0, 1]` return here?',
        options: [
          'P(rejected)',
          'P(approved) for the first (only) row',
          'The class label',
          'The accuracy',
        ],
        answer: 1,
        explanation: 'Row 0, column 1 = probability of class 1 (Approved).',
      },
      {
        question: 'Request contains an extra field `credit_score`. Result?',
        options: ['Ignored, 200', '422 extra_forbidden', '500', 'Used by the model'],
        answer: 1,
        explanation: '`extra=\'forbid\'` rejects unknown fields.',
      },
      {
        question: 'Why is the endpoint a plain `def`?',
        options: [
          'async is not allowed with Pydantic',
          'CPU-bound predict runs in FastAPI\'s thread pool instead of blocking the event loop',
          'def is faster at math',
          'To disable validation',
        ],
        answer: 1,
        explanation: 'Sync endpoints run in a worker thread.',
      },
    ],
    challenge: {
      title: 'Add a /health endpoint and a probability threshold',
      description: 'Extend app/main.py with `GET /health` returning 200 `{"status": "ok", "model_version": ...}` when the model is loaded and 503 otherwise. Then make the decision threshold configurable: approve only if P(approved) >= 0.6, and return the threshold in the response.',
      hints: [
        '`if "model" not in ml: raise HTTPException(503, ...)`',
        'Compute the class yourself: `prediction = int(probability >= THRESHOLD)` instead of `model.predict`.',
        'Add `threshold: float` to LoanPrediction.',
      ],
      solution: `THRESHOLD = 0.6


@app.get("/health")
def health():
    if "model" not in ml:
        raise HTTPException(status_code=503, detail="Model not loaded")
    return {"status": "ok", "model_version": ml["meta"]["version"]}


# inside predict():
probability = float(model.predict_proba(row)[0, 1])
prediction = int(probability >= THRESHOLD)`,
      solutionExplanation: '`model.predict` always uses 0.5. Thresholding the probability yourself lets the business choose the trade-off between false approvals and false rejections.',
    },
  },
  {
    id: 'ml-input-schemas',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Designing Pydantic Input Schemas for ML',
    summary: 'One field per model feature, with the right type, realistic ranges, allowed categories, descriptions and an example — the schema is the model\'s contract.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['pydantic-basemodel', 'pydantic-field', 'ml-prediction-endpoint'],
    related: [
      'ml-feature-validation',
      'ml-categorical-features',
      'ml-missing-values',
      'ml-incorrect-input',
      'feature-names-order',
    ],
    keywords: [
      'pydantic schema',
      'input schema',
      'Field',
      'Literal',
      'extra forbid',
      'json_schema_extra',
      'feature contract',
    ],
    learningObjectives: [
      'Translate a model\'s feature list into a Pydantic model',
      'Choose types and constraints from EDA (min/max, categories)',
      'Add docs and examples that appear in Swagger UI',
    ],
    what: 'An **ML input schema** is a Pydantic `BaseModel` describing exactly the features a model needs: names, types, valid ranges, allowed categories, which are optional. FastAPI uses it to validate requests and to generate documentation.',
    why: 'Models don\'t validate anything — they multiply whatever numbers they get. The schema is the guard that stops impossible or mistyped inputs from becoming confident nonsense, and it documents the contract for every client team.',
    how: `Build it from your training data and metadata:

1. **Names:** exactly the raw feature names in \`metadata["features"]\`.
2. **Types:** \`int\` for counts (age, years), \`float\` for amounts, \`Literal[...]\` for categories, \`bool\` for flags.
3. **Ranges:** from EDA and domain sense — \`Field(ge=18, le=100)\`. Slightly wider than training data is fine; absurd values are not.
4. **Optional features:** \`float | None = None\` only if the pipeline can impute them.
5. **Strictness:** \`extra="forbid"\`; \`allow_inf_nan=False\` for numeric features.
6. **Documentation:** \`description=\` per field and an example via \`json_schema_extra\`.`,
    when: 'For every prediction endpoint (single and batch — batch reuses the same item schema).',
    where: '`app/schemas.py` in larger projects, imported by the routes.',
    analogy: 'A bank\'s paper application form with labelled boxes, \'digits only\' hints and tick-boxes for allowed options — the clerk rejects a form that doesn\'t fit before it reaches the loan officer (the model).',
    explanation: [
      {
        heading: 'Ranges: training range vs valid range',
        body: `Training data had ages 21–59. Should the API reject 65?

- **Valid range** (what is possible/legal): 18–100 → reject outside with 422.
- **Training range** (what the model has seen): values outside are *extrapolation* — the model may be unreliable. Many teams accept them but log/flag them for monitoring (drift, 18.8).`,
      },
      {
        heading: 'Schema evolution',
        body: 'Adding an *optional* field is backward compatible; adding a *required* field or removing one breaks clients → new model MAJOR version and possibly a new API version (`/v2/predict`).',
      },
      {
        heading: 'Reuse for batch',
        body: '`class BatchRequest(BaseModel): applications: list[LoanApplication]` — one item schema, validated per item.',
      },
    ],
    examples: [
      {
        id: 'schema-pure-pydantic',
        title: 'A complete feature schema (runs in the browser)',
        language: 'python',
        filename: 'schema_demo.py',
        description: 'Pure Pydantic — no FastAPI needed to see what will be accepted or rejected. In an API the same errors become a 422 response.',
        code: `from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError


class LoanApplication(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={"examples": [
            {"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"}
        ]},
    )

    age: Annotated[int, Field(ge=18, le=100, description="Age in years")]
    income: Annotated[float, Field(ge=0, description="Yearly income in USD")]
    experience: Annotated[int, Field(ge=0, le=80, description="Years of work experience")]
    employment_type: Literal["salaried", "self_employed", "unemployed"]


ok = LoanApplication(age=30, income=50000, experience=5, employment_type="salaried")
print("valid  :", ok.model_dump())

try:
    LoanApplication(age=17, income=-5, experience=5, employment_type="student")
except ValidationError as e:
    for err in e.errors():
        print("error  :", err["loc"][0], "->", err["msg"])`,
        lineByLine: [
          {
            lines: '7-12',
            text: 'Forbid unknown fields and attach an example payload (shown in Swagger UI\'s \'Try it out\').',
          },
          {
            lines: '14-16',
            text: 'Numeric features with types, ranges and descriptions.',
          },
          {
            lines: '17',
            text: 'A categorical feature restricted to the categories the model knows.',
          },
          {
            lines: '20-21',
            text: 'A valid applicant; note income was converted to float.',
          },
          {
            lines: '23-27',
            text: 'Three problems at once — Pydantic reports all of them, not just the first.',
          },
        ],
        run: 'python schema_demo.py',
        output: `valid  : {'age': 30, 'income': 50000.0, 'experience': 5, 'employment_type': 'salaried'}
error  : age -> Input should be greater than or equal to 18
error  : income -> Input should be greater than or equal to 0
error  : employment_type -> Input should be 'salaried', 'self_employed' or 'unemployed'`,
        outputNote: 'Real output (Pydantic 2.14).',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `dict` or `Any` as the body type.',
        why: 'No validation, no docs.',
        fix: 'A BaseModel with one typed field per feature.',
      },
      {
        mistake: '`str` for categorical features.',
        why: 'Any typo reaches the model.',
        fix: '`Literal[...]` (or an Enum) with the trained categories.',
      },
      {
        mistake: 'Field names that differ from training column names.',
        why: 'You need a fragile renaming step.',
        fix: 'Same names, or explicit `alias=` mapping.',
      },
    ],
    bestPractices: [
      'Generate allowed categories and ranges from training artefacts, not memory.',
      'Descriptions with units (USD per year, years).',
      '`extra=\'forbid\'` and `allow_inf_nan=False`.',
    ],
    realWorld: 'A hospital risk API\'s schema lists units for every lab value (mg/dL vs mmol/L). After a partner sent mmol/L values that were silently accepted, the team tightened ranges so such values now fail with 422 and a clear message.',
    quiz: [
      {
        question: 'Best type for `employment_type` with three known values?',
        options: ['str', 'Any', 'Literal[\'salaried\', \'self_employed\', \'unemployed\']', 'int'],
        answer: 2,
        explanation: 'Literal restricts values and documents them.',
      },
      {
        question: 'What does `extra=\'forbid\'` do?',
        options: [
          'Forbids missing fields',
          'Rejects unknown fields with 422',
          'Forbids floats',
          'Hides docs',
        ],
        answer: 1,
        explanation: 'Unknown fields cause a validation error instead of being ignored.',
      },
      {
        question: 'Adding a new required feature to the schema is…',
        options: [
          'Backward compatible',
          'A breaking change for clients',
          'Invisible',
          'Only a docs change',
        ],
        answer: 1,
        explanation: 'Old clients don\'t send it → 422. Version accordingly.',
      },
    ],
  },
  {
    id: 'ml-feature-validation',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Validating Numerical Input Features',
    summary: 'Use ranges, integer vs float types and allow_inf_nan=False — and know Pydantic\'s lax conversions and the NaN-in-JSON trap that can turn a 422 into a 500.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-input-schemas'],
    related: [
      'ml-incorrect-input',
      'validation-errors',
      'custom-exception-handlers',
      'ml-missing-values',
    ],
    keywords: ['numeric validation', 'ge le', 'NaN', 'Infinity', 'allow_inf_nan', 'lax mode', 'strict', 'coercion'],
    learningObjectives: [
      'Constrain numeric features with ge/le/gt/lt',
      'Predict how Pydantic\'s lax mode converts \'30\', 30.0, True',
      'Block NaN/Infinity and avoid the 500 caused by NaN in validation errors',
    ],
    what: 'Numeric features (age, income, experience) are the most common model inputs. Validating them means checking **type** (int vs float), **range**, and **finiteness** (no NaN, no Infinity) before inference.',
    why: `- Out-of-range numbers produce extrapolated, unreliable predictions.
- \`NaN\` (Not a Number) breaks many models (\`Input X contains NaN\`) or silently propagates.
- \`Infinity\` makes weighted sums infinite → probabilities of exactly 0 or 1.
- Python's JSON parser **accepts** the non-standard tokens \`NaN\` and \`Infinity\`, so clients *can* send them.`,
    how: `- \`Annotated[int, Field(ge=18, le=100)]\` — inclusive bounds (\`gt\`/\`lt\` for exclusive).
- \`model_config = ConfigDict(allow_inf_nan=False)\` — reject NaN/±Infinity for all float fields.
- Know **lax mode** (Pydantic's default): \`"30"\` → 30, \`30.0\` → 30, \`True\` → 1 for an int field; \`30.5\` → error.
- If you need no conversions at all, use \`ConfigDict(strict=True)\` (or \`Field(strict=True)\` per field).`,
    when: 'Every numeric feature, every endpoint.',
    where: 'Input schemas for ML APIs; also in batch CSV validation (pandas checks).',
    analogy: 'A thermometer that shows 9999 °C is broken; a nurse doesn\'t feed that number into a dosage formula.',
    explanation: [
      {
        heading: 'The NaN trap (real behaviour, FastAPI 0.165)',
        body: `Send \`{"income": NaN}\` to a field with \`Field(ge=0)\`:

1. Python's JSON parser accepts \`NaN\`.
2. \`ge=0\` fails (NaN is not ≥ 0) → FastAPI builds a 422 response containing \`"input": NaN\`.
3. Starlette's JSON encoder refuses NaN (\`Out of range float values are not JSON compliant\`) → the error handler itself crashes → **500 Internal Server Error**.

Fix: \`allow_inf_nan=False\` **plus** a custom \`RequestValidationError\` handler that leaves out the raw \`input\` (which also avoids echoing private data back).`,
      },
      {
        heading: 'Lax vs strict',
        body: 'Lax conversion of `"30"` is usually harmless (some clients send numbers as strings). `True` becoming age 1 is surprising — range constraints catch it here. Choose strict mode when inputs come from other services that should send exact types.',
      },
    ],
    examples: [
      {
        id: 'lax-vs-safe',
        title: 'What Pydantic accepts: lax model vs safe model',
        language: 'python',
        filename: 'lax_demo.py',
        code: `import math
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationError


class Lax(BaseModel):
    age: int
    income: float


class Safe(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0, le=10_000_000)]


for data in [
    {"age": "30", "income": "50000"},
    {"age": 30.0, "income": 50000},
    {"age": 30.5, "income": 50000},
    {"age": True, "income": 50000},
    {"age": 30, "income": math.nan},
    {"age": 30, "income": math.inf},
]:
    for cls in (Lax, Safe):
        try:
            print(f"{cls.__name__:4} {str(data):38} -> {cls(**data).model_dump()}")
        except ValidationError as e:
            print(f"{cls.__name__:4} {str(data):38} -> ERROR: {e.errors()[0]['msg']}")`,
        lineByLine: [
          {
            lines: '7-9',
            text: 'No constraints — only types.',
          },
          {
            lines: '12-15',
            text: 'Ranges plus allow_inf_nan=False.',
          },
          {
            lines: '18-25',
            text: 'Tricky inputs: numeric strings, a float age, a fractional age, a boolean, NaN and Infinity.',
          },
          {
            lines: '26-30',
            text: 'Validate each with both models and print the result or the first error.',
          },
        ],
        run: 'python lax_demo.py',
        output: `Lax  {'age': '30', 'income': '50000'}       -> {'age': 30, 'income': 50000.0}
Safe {'age': '30', 'income': '50000'}       -> {'age': 30, 'income': 50000.0}
Lax  {'age': 30.0, 'income': 50000}         -> {'age': 30, 'income': 50000.0}
Safe {'age': 30.0, 'income': 50000}         -> {'age': 30, 'income': 50000.0}
Lax  {'age': 30.5, 'income': 50000}         -> ERROR: Input should be a valid integer, got a number with a fractional part
Safe {'age': 30.5, 'income': 50000}         -> ERROR: Input should be a valid integer, got a number with a fractional part
Lax  {'age': True, 'income': 50000}         -> {'age': 1, 'income': 50000.0}
Safe {'age': True, 'income': 50000}         -> ERROR: Input should be greater than or equal to 18
Lax  {'age': 30, 'income': nan}             -> {'age': 30, 'income': nan}
Safe {'age': 30, 'income': nan}             -> ERROR: Input should be a finite number
Lax  {'age': 30, 'income': inf}             -> {'age': 30, 'income': inf}
Safe {'age': 30, 'income': inf}             -> ERROR: Input should be a finite number`,
        outputNote: 'Real output (Pydantic 2.14). Note: True → 1 in lax mode; NaN/inf pass without allow_inf_nan=False.',
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'nan-bug',
        title: 'The bug: NaN in the body turns a 422 into a 500',
        language: 'python',
        filename: 'nan_bug.py',
        code: `from typing import Annotated

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

app = FastAPI()


class Features(BaseModel):
    income: Annotated[float, Field(ge=0)]


@app.post("/predict")
def predict(features: Features):
    return {"income": features.income}


client = TestClient(app, raise_server_exceptions=False)
for raw in ['{"income": 50000}', '{"income": NaN}', '{"income": -1}']:
    r = client.post("/predict", content=raw, headers={"content-type": "application/json"})
    print(f"{raw:20} -> {r.status_code} {r.text[:60]}")`,
        lineByLine: [
          {
            lines: '10-11',
            text: 'Only a range constraint, NaN allowed by default.',
          },
          {
            lines: '19',
            text: 'raise_server_exceptions=False lets us see the 500 response instead of a Python exception.',
          },
          {
            lines: '20-22',
            text: 'Send raw JSON text including the non-standard NaN token.',
          },
        ],
        run: 'python nan_bug.py',
        output: `{"income": 50000}    -> 200 {"income":50000.0}
{"income": NaN}      -> 500 Internal Server Error
{"income": -1}       -> 422 {"detail":[{"type":"greater_than_equal","loc":["body","incom`,
        outputNote: 'Real output (FastAPI 0.165, Starlette 1.10); the server log shows `ValueError: Out of range float values are not JSON compliant: nan` raised while rendering the 422.',
      },
      {
        id: 'nan-fix',
        title: 'The fix: allow_inf_nan=False + a safe validation error handler',
        language: 'python',
        filename: 'nan_fix.py',
        code: `from typing import Annotated

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI()


class Features(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    income: Annotated[float, Field(ge=0, le=10_000_000)]


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    # Drop the raw "input" (it may be NaN, huge, or private) and keep the useful parts
    errors = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": errors})


@app.post("/predict")
def predict(features: Features):
    return {"income": features.income}


client = TestClient(app)
for raw in ['{"income": 50000}', '{"income": NaN}', '{"income": Infinity}', '{"income": -1}']:
    r = client.post("/predict", content=raw, headers={"content-type": "application/json"})
    print(f"{raw:22} -> {r.status_code} {r.text}")`,
        lineByLine: [
          {
            lines: '12-14',
            text: 'Reject NaN/Infinity and constrain the range.',
          },
          {
            lines: '17-21',
            text: 'Replace FastAPI\'s default 422 handler with one that keeps loc/msg/type but drops the raw input value.',
          },
          {
            lines: '30-32',
            text: 'Valid, NaN, Infinity and negative inputs.',
          },
        ],
        run: 'python nan_fix.py',
        output: `{"income": 50000}      -> 200 {"income":50000.0}
{"income": NaN}        -> 422 {"detail":[{"loc":["body","income"],"msg":"Input should be a finite number","type":"finite_number"}]}
{"income": Infinity}   -> 422 {"detail":[{"loc":["body","income"],"msg":"Input should be a finite number","type":"finite_number"}]}
{"income": -1}         -> 422 {"detail":[{"loc":["body","income"],"msg":"Input should be greater than or equal to 0","type":"greater_than_equal"}]}`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'No upper bounds (`income: float`).',
        why: '1e300 is a valid float and wrecks predictions.',
        fix: 'Realistic `le=` limits.',
      },
      {
        mistake: 'Leaving allow_inf_nan at its default for model inputs.',
        why: 'NaN/Infinity reach the model or crash error rendering.',
        fix: '`ConfigDict(allow_inf_nan=False)`.',
      },
      {
        mistake: 'Using float for integer features.',
        why: 'Ages like 30.7 slip through.',
        fix: '`int` for counts.',
      },
    ],
    bestPractices: [
      'Every numeric feature: type + lower and upper bound.',
      '`allow_inf_nan=False` on ML input models.',
      'A validation error handler that never echoes raw inputs.',
    ],
    realWorld: 'A pricing API received `Infinity` from a buggy partner integration and returned probability 1.0 for hours. Adding `allow_inf_nan=False` turned those calls into clear 422s the partner fixed the same day.',
    quiz: [
      {
        question: 'In Pydantic\'s default (lax) mode, what does `age: int` do with "30"?',
        options: ['Error', 'Converts to 30', 'Keeps the string', 'Converts to 30.0'],
        answer: 1,
        explanation: 'Numeric strings are coerced in lax mode.',
      },
      {
        question: 'Which setting rejects NaN and Infinity for float fields?',
        options: ['extra=\'forbid\'', 'allow_inf_nan=False', 'strict=False', 'validate_default=True'],
        answer: 1,
        explanation: 'allow_inf_nan=False → \'Input should be a finite number\'.',
      },
      {
        question: 'Why did `{"income": NaN}` return 500 in the bug demo?',
        options: [
          'The model crashed',
          'The 422 error body contained NaN, which the JSON encoder can\'t serialise',
          'FastAPI doesn\'t parse NaN',
          'Network error',
        ],
        answer: 1,
        explanation: 'The default handler echoes the input; NaN isn\'t valid JSON output.',
      },
    ],
  },
  {
    id: 'ml-categorical-features',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Handling Categorical Features',
    summary: 'Restrict categories with Literal at the API, normalise spelling with a validator, and keep OneHotEncoder(handle_unknown=\'ignore\') as a safety net inside the pipeline.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-input-schemas', 'saving-preprocessing-pipelines'],
    related: ['saving-encoders-scalers', 'ml-missing-values', 'pydantic-field-validators'],
    keywords: [
      'categorical',
      'OneHotEncoder',
      'handle_unknown',
      'Literal',
      'unknown category',
      'normalise',
      'field_validator',
    ],
    learningObjectives: [
      'Decide between rejecting and tolerating unknown categories',
      'Normalise category spelling before validation',
      'See exactly what the encoder does with an unseen category',
    ],
    what: 'A **categorical feature** takes one value from a set of labels (salaried / self_employed / unemployed). The model never sees the text — the fitted `OneHotEncoder` turns it into 0/1 columns in a fixed order.',
    why: 'The model only learned weights for categories that existed in training. An unknown value ("student"), a different spelling ("Self-Employed") or a typo must be handled deliberately, or you get crashes (`handle_unknown=\'error\'`) or silent guesses.',
    how: `Two layers of defence:

1. **API layer — \`Literal[...]\`:** unknown values → 422 with the list of allowed values. Clear contract; the client fixes its input.
2. **Model layer — \`OneHotEncoder(handle_unknown="ignore")\`:** if an unknown value ever reaches the pipeline (batch files, other callers), it's encoded as all zeros instead of crashing.

Plus a \`field_validator(mode="before")\` to normalise harmless differences (case, spaces, hyphens) *before* the Literal check.`,
    when: 'Reject unknowns (Literal) when categories are a fixed, known list — the usual case. Tolerate them (plain `str` + encoder ignore) only if new categories legitimately appear often and the model degrades gracefully — and then log them.',
    where: 'Employment type, country, device type, product category, payment method…',
    analogy: 'A vending machine accepts only coins it knows. You could let it accept unknown coins and treat them as \'nothing\' — but then customers lose money without knowing why. Better to reject with a message.',
    explanation: [
      {
        heading: 'What \'ignore\' really means (real numbers)',
        body: `With the version 2.0 pipeline, same applicant, different employment type:

- salaried \`[1, 0, 0]\` → P = 0.709
- self_employed \`[0, 1, 0]\` → P = 0.632
- unemployed \`[0, 0, 1]\` → P = 0.038
- **student** \`[0, 0, 0]\` → P = 0.354 — a prediction for a category the model never saw, roughly "none of the above". It doesn't crash, but it is a guess.`,
      },
      {
        heading: 'High-cardinality categories',
        body: 'For features with hundreds of values (city, product id), `OneHotEncoder(min_frequency=..., handle_unknown=\'infrequent_if_exist\')` groups rare/unknown values into an \'infrequent\' bucket; the schema then usually accepts `str` with a max length.',
      },
    ],
    examples: [
      {
        id: 'loan-api-v2',
        title: 'Loan API v2: Literal category + optional income',
        language: 'python',
        filename: 'app/main_v2.py',
        description: 'Serves model version 2.0 — the 4-feature ColumnTransformer pipeline from *Saving the full preprocessing + model pipeline* (median imputer + scaler for numbers, one-hot encoder for `employment_type`), retrained and saved as `models/loan_model/2.0/`.',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

MODEL_DIR = Path("models/loan_model/2.0")
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(title="Loan Approval API v2", lifespan=lifespan)


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float | None, Field(ge=0, le=10_000_000)] = None   # optional
    experience: Annotated[int, Field(ge=0, le=80)]
    employment_type: Literal["salaried", "self_employed", "unemployed"]


@app.post("/predict")
def predict(application: LoanApplication):
    if "model" not in ml:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    row = pd.DataFrame([application.model_dump()], columns=ml["meta"]["features"])
    proba = float(ml["model"].predict_proba(row)[0, 1])
    prediction = int(proba >= 0.5)
    return {
        "prediction": prediction,
        "prediction_label": ml["meta"]["labels"][str(prediction)],
        "probability": round(proba, 3),
        "income_was_missing": application.income is None,
        "model_version": ml["meta"]["version"],
    }`,
        lineByLine: [
          {
            lines: '11',
            text: 'Version 2.0 artifact (adds the employment_type feature — a MAJOR version bump).',
          },
          {
            lines: '27',
            text: 'Reject unknown fields and NaN/Infinity.',
          },
          {
            lines: '30',
            text: 'Optional income: `float | None` with default None. Constraints still apply when a number is sent.',
          },
          {
            lines: '32',
            text: 'Only the three categories the model was trained on are accepted.',
          },
          {
            lines: '39',
            text: 'None becomes a missing value in the DataFrame; the pipeline\'s SimpleImputer fills it with the training median.',
          },
          {
            lines: '46',
            text: 'Tell the caller the prediction was made with an imputed value.',
          },
        ],
        executionSteps: [
          'Pydantic checks age/experience ranges, income (number or null) and that employment_type is one of the three allowed strings.',
          'The validated object is dumped to a dict; missing income becomes None.',
          'A one-row DataFrame is built in the metadata feature order.',
          'The pipeline imputes, scales, one-hot encodes and predicts.',
          'The response includes the label, probability, whether income was imputed, and the model version.',
        ],
        run: 'python try_v2.py   (TestClient script posting the five bodies shown)',
        output: `{"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.709, "income_was_missing": false, "model_version": "2.0"}
{"age": 30, "income": null, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.86, "income_was_missing": true, "model_version": "2.0"}
{"age": 30, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.86, "income_was_missing": true, "model_version": "2.0"}
{"age": 30, "income": 50000, "experience": 5, "employment_type": "student"}
-> 422 {"detail": [{"type": "literal_error", "loc": ["body", "employment_type"], "msg": "Input should be 'salaried', 'self_employed' or 'unemployed'", "input": "student", "ctx": {"expected": "'salaried', 'self_employed' or 'unemployed'"}}]}
{"age": 30, "income": 50000, "experience": 5, "employment_type": "Salaried"}
-> 422 {"detail": [{"type": "literal_error", "loc": ["body", "employment_type"], "msg": "Input should be 'salaried', 'self_employed' or 'unemployed'", "input": "Salaried", "ctx": {"expected": "'salaried', 'self_employed' or 'unemployed'"}}]}`,
        outputNote: 'Real responses (FastAPI 0.165, scikit-learn 1.9).',
      },
      {
        id: 'unknown-category-encoding',
        title: 'Inside the pipeline: an unknown category becomes all zeros',
        language: 'python',
        filename: 'cat_unknown.py',
        code: `import warnings
import joblib
import pandas as pd

pipeline = joblib.load("models/loan_model/2.0/model.joblib")
encoder = pipeline.named_steps["preprocess"].named_transformers_["cat"]
print("Categories learned:", list(encoder.categories_[0]))

rows = pd.DataFrame([
    {"age": 30, "income": 50000, "experience": 5, "employment_type": t}
    for t in ["salaried", "self_employed", "unemployed", "student"]
])
with warnings.catch_warnings(record=True) as w:
    warnings.simplefilter("always")
    encoded = pipeline.named_steps["preprocess"].transform(rows)
    probs = pipeline.predict_proba(rows)[:, 1]
for t, vec, p in zip(rows["employment_type"], encoded[:, 3:], probs):
    print(f"{t:14} one-hot={vec.tolist()}  P(approved)={p:.3f}")
for x in w[:1]:
    print("Warning:", x.message)
imp = pipeline.named_steps["preprocess"].named_transformers_["num"].named_steps["impute"]
print("Median used for missing values:", dict(zip(["age", "income", "experience"], imp.statistics_.tolist())))`,
        lineByLine: [
          {
            lines: '5-7',
            text: 'Load version 2.0 and read the categories its fitted encoder learned.',
          },
          {
            lines: '9-12',
            text: 'Same numbers, four employment types — one of them unseen.',
          },
          {
            lines: '15-16',
            text: 'Look at the encoded columns and the probabilities.',
          },
          {
            lines: '17-18',
            text: 'Columns 3–5 are the one-hot part.',
          },
          {
            lines: '21-22',
            text: 'Bonus: the medians the numeric imputer will use for missing values (next topic).',
          },
        ],
        run: 'python cat_unknown.py',
        output: `Categories learned: ['salaried', 'self_employed', 'unemployed']
salaried       one-hot=[1.0, 0.0, 0.0]  P(approved)=0.709
self_employed  one-hot=[0.0, 1.0, 0.0]  P(approved)=0.632
unemployed     one-hot=[0.0, 0.0, 1.0]  P(approved)=0.038
student        one-hot=[0.0, 0.0, 0.0]  P(approved)=0.354
Median used for missing values: {'age': 40.0, 'income': 56900.0, 'experience': 15.0}`,
        outputNote: 'Real output (scikit-learn 1.9.1 emitted no warning for the unknown category in this run).',
      },
      {
        id: 'normalise-category',
        title: 'Normalise spelling before the Literal check',
        language: 'python',
        filename: 'cat_normalize.py',
        code: `from typing import Literal

from pydantic import BaseModel, ValidationError, field_validator

EmploymentType = Literal["salaried", "self_employed", "unemployed"]


class LoanApplication(BaseModel):
    employment_type: EmploymentType

    @field_validator("employment_type", mode="before")
    @classmethod
    def normalise(cls, value):
        # " Self-Employed " -> "self_employed"  (runs BEFORE the Literal check)
        if isinstance(value, str):
            return value.strip().lower().replace("-", "_").replace(" ", "_")
        return value


for raw in ["salaried", " Self-Employed ", "UNEMPLOYED", "student"]:
    try:
        print(f"{raw!r:18} -> {LoanApplication(employment_type=raw).employment_type!r}")
    except ValidationError as e:
        print(f"{raw!r:18} -> rejected: {e.errors()[0]['msg']}")`,
        lineByLine: [
          {
            lines: '5',
            text: 'A reusable type alias for the allowed categories.',
          },
          {
            lines: '11-17',
            text: 'A \'before\' validator runs on the raw input: trim, lowercase, hyphens/spaces → underscores.',
          },
          {
            lines: '20-24',
            text: 'Harmless variations are accepted; a genuinely unknown category is still rejected.',
          },
        ],
        run: 'python cat_normalize.py',
        output: `'salaried'         -> 'salaried'
' Self-Employed '  -> 'self_employed'
'UNEMPLOYED'       -> 'unemployed'
'student'          -> rejected: Input should be 'salaried', 'self_employed' or 'unemployed'`,
        outputNote: 'Real output (Pydantic 2.14).',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      {
        mistake: '`OneHotEncoder()` with default handle_unknown=\'error\'.',
        why: 'First unseen value → exception → 500.',
        fix: '`handle_unknown=\'ignore\'` in the pipeline and Literal in the schema.',
      },
      {
        mistake: 'Accepting any string and trusting \'ignore\'.',
        why: 'Typos silently become \'none of the above\' predictions.',
        fix: 'Reject unknowns at the API unless you have a reason.',
      },
      {
        mistake: 'Hard-coding the allowed list in the schema by hand.',
        why: 'It drifts from the trained encoder.',
        fix: 'Generate it from `encoder.categories_` / metadata, and test they match.',
      },
    ],
    bestPractices: [
      'Literal for known categories + normalisation validator.',
      'handle_unknown=\'ignore\' as a pipeline safety net.',
      'Log tolerated unknown categories — they signal drift.',
    ],
    realWorld: 'A marketplace added a new payment method \'BNPL\'. Because the fraud API used Literal, the checkout team got immediate 422s in staging, and the data team retrained with the new category before launch instead of scoring BNPL payments as \'unknown\'.',
    quiz: [
      {
        question: 'What does OneHotEncoder(handle_unknown=\'ignore\') output for an unseen category?',
        options: ['An error', 'All zeros for that feature', 'The most frequent category', 'NaN'],
        answer: 1,
        explanation: 'No column is set to 1.',
      },
      {
        question: 'Why use a `mode=\'before\'` validator for categories?',
        options: [
          'To run after Literal',
          'To normalise raw input (case/spaces) before the Literal check',
          'To speed up',
          'Required by FastAPI',
        ],
        answer: 1,
        explanation: 'Before-validators transform the raw value first.',
      },
      {
        question: 'Client sends \'student\' to a Literal field. Status?',
        options: ['200', '400', '422', '500'],
        answer: 2,
        explanation: 'Literal validation fails → 422 with allowed values.',
      },
    ],
  },
  {
    id: 'ml-missing-values',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Handling Missing Values',
    summary: 'Make a feature Optional only if the pipeline can impute it, let SimpleImputer fill it with the training statistic, and tell the caller the value was imputed.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-input-schemas', 'saving-preprocessing-pipelines'],
    related: [
      'ml-categorical-features',
      'python-optional-union',
      'confidence-scores-limitations',
    ],
    keywords: ['missing values', 'None', 'null', 'Optional', 'SimpleImputer', 'NaN', 'imputation'],
    learningObjectives: [
      'Declare optional features correctly in Pydantic',
      'Let the saved imputer handle None at inference',
      'Understand the modelling consequences of imputation',
    ],
    what: 'A **missing value** is a feature the client doesn\'t know (income not provided). In JSON it\'s `null` or an absent key; in Python `None`; in pandas/scikit-learn `NaN`. **Imputation** replaces it with a stand-in value learned in training (median, most frequent).',
    why: 'Real-world forms have gaps. Without a plan, `None` reaches a model that can\'t handle it: `ValueError: Input X contains NaN. LogisticRegression does not accept missing values encoded as NaN natively` (real message, from the version 1.0 pipeline without an imputer) → 500.',
    how: `1. **Training:** include \`SimpleImputer\` in the pipeline (or use a model that handles NaN natively, like \`HistGradientBoostingClassifier\`).
2. **Schema:** \`income: Annotated[float | None, Field(ge=0, le=...)] = None\` — constraints apply when a number is given; \`null\` or absence means missing.
3. **Endpoint:** \`model_dump()\` yields \`None\`; the DataFrame cell becomes missing; the imputer fills it with the **training** median.
4. **Response:** add a flag like \`income_was_missing: true\` so clients know.

Required features that the model cannot impute stay required (no default) → 422 when missing.`,
    when: 'For features that are genuinely often unknown *and* were handled in training.',
    whenNot: 'Don\'t make everything optional \'to be flexible\' — a prediction made mostly from imputed values is close to meaningless.',
    where: 'Optional form fields, sensor dropouts, partially filled customer profiles.',
    analogy: 'When a student skips a question, the teacher may give the class-average mark for it — reasonable, but the report card should say it was estimated.',
    explanation: [
      {
        heading: 'Imputation changes predictions — sometimes surprisingly',
        body: `In the v2 example, the same applicant with income **50,000** gets P = 0.709, but with income **missing** P = 0.86 — because the imputer uses the training median **56,900**, higher than 50,000.

So leaving income blank *improved* the outcome. That's an incentive problem! Options: a \`missing_indicator\` (\`SimpleImputer(add_indicator=True)\`) so the model learns that missing is informative, a conservative fill value, or make the field required.`,
      },
      {
        heading: 'Absent key vs explicit null',
        body: 'With a default of `None`, both `{"income": null}` and omitting `income` give `None` (real output below shows identical results). If you need to distinguish them, inspect `application.model_fields_set`.',
      },
    ],
    examples: [
      {
        id: 'loan-api-v2-missing',
        title: 'Optional income handled by the pipeline\'s imputer',
        language: 'python',
        filename: 'app/main_v2.py',
        description: 'Serves model version 2.0 — the 4-feature ColumnTransformer pipeline from *Saving the full preprocessing + model pipeline* (median imputer + scaler for numbers, one-hot encoder for `employment_type`), retrained and saved as `models/loan_model/2.0/`.',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

MODEL_DIR = Path("models/loan_model/2.0")
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(title="Loan Approval API v2", lifespan=lifespan)


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float | None, Field(ge=0, le=10_000_000)] = None   # optional
    experience: Annotated[int, Field(ge=0, le=80)]
    employment_type: Literal["salaried", "self_employed", "unemployed"]


@app.post("/predict")
def predict(application: LoanApplication):
    if "model" not in ml:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    row = pd.DataFrame([application.model_dump()], columns=ml["meta"]["features"])
    proba = float(ml["model"].predict_proba(row)[0, 1])
    prediction = int(proba >= 0.5)
    return {
        "prediction": prediction,
        "prediction_label": ml["meta"]["labels"][str(prediction)],
        "probability": round(proba, 3),
        "income_was_missing": application.income is None,
        "model_version": ml["meta"]["version"],
    }`,
        lineByLine: [
          {
            lines: '11',
            text: 'Version 2.0 artifact (adds the employment_type feature — a MAJOR version bump).',
          },
          {
            lines: '27',
            text: 'Reject unknown fields and NaN/Infinity.',
          },
          {
            lines: '30',
            text: 'Optional income: `float | None` with default None. Constraints still apply when a number is sent.',
          },
          {
            lines: '32',
            text: 'Only the three categories the model was trained on are accepted.',
          },
          {
            lines: '39',
            text: 'None becomes a missing value in the DataFrame; the pipeline\'s SimpleImputer fills it with the training median.',
          },
          {
            lines: '46',
            text: 'Tell the caller the prediction was made with an imputed value.',
          },
        ],
        executionSteps: [
          'Pydantic checks age/experience ranges, income (number or null) and that employment_type is one of the three allowed strings.',
          'The validated object is dumped to a dict; missing income becomes None.',
          'A one-row DataFrame is built in the metadata feature order.',
          'The pipeline imputes, scales, one-hot encodes and predicts.',
          'The response includes the label, probability, whether income was imputed, and the model version.',
        ],
        run: 'python try_v2.py   (TestClient script posting the five bodies shown)',
        output: `{"age": 30, "income": 50000, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.709, "income_was_missing": false, "model_version": "2.0"}
{"age": 30, "income": null, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.86, "income_was_missing": true, "model_version": "2.0"}
{"age": 30, "experience": 5, "employment_type": "salaried"}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.86, "income_was_missing": true, "model_version": "2.0"}
{"age": 30, "income": 50000, "experience": 5, "employment_type": "student"}
-> 422 {"detail": [{"type": "literal_error", "loc": ["body", "employment_type"], "msg": "Input should be 'salaried', 'self_employed' or 'unemployed'", "input": "student", "ctx": {"expected": "'salaried', 'self_employed' or 'unemployed'"}}]}
{"age": 30, "income": 50000, "experience": 5, "employment_type": "Salaried"}
-> 422 {"detail": [{"type": "literal_error", "loc": ["body", "employment_type"], "msg": "Input should be 'salaried', 'self_employed' or 'unemployed'", "input": "Salaried", "ctx": {"expected": "'salaried', 'self_employed' or 'unemployed'"}}]}`,
        outputNote: 'Real responses (FastAPI 0.165, scikit-learn 1.9).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Optional field in the schema but no imputer in the pipeline.',
        why: 'None/NaN reaches the estimator → ValueError → 500.',
        fix: 'Imputer in the pipeline, or keep the field required.',
      },
      {
        mistake: 'Filling missing values in the endpoint with 0.',
        why: '0 income is a real, very different value; and it differs from training\'s imputation.',
        fix: 'Let the saved imputer do it.',
      },
      {
        mistake: 'Hiding that a value was imputed.',
        why: 'Users trust a prediction based on a guess.',
        fix: 'Return a flag / reduced-confidence note.',
      },
    ],
    bestPractices: [
      'Optional only for features imputed in training.',
      'Consider `add_indicator=True` so missingness is a signal.',
      'Report imputed fields in the response and logs.',
    ],
    realWorld: 'An insurance quote API allows \'annual mileage\' to be blank. The pipeline imputes the median and adds a missing-indicator; the response marks the quote as \'estimated\' and the UI asks the user to confirm mileage before purchase.',
    quiz: [
      {
        question: 'How do you declare an optional numeric feature?',
        options: [
          'income: float',
          'income: Annotated[float | None, Field(ge=0)] = None',
          'income: Optional',
          'income: str = \'\'',
        ],
        answer: 1,
        explanation: 'Union with None and a default of None.',
      },
      {
        question: 'What value does SimpleImputer(strategy=\'median\') use at inference?',
        options: [
          'Median of the request',
          '0',
          'Median learned from training data',
          'Previous request\'s value',
        ],
        answer: 2,
        explanation: 'It stores training statistics during fit.',
      },
      {
        question: 'Why did the missing-income applicant get a higher probability?',
        options: [
          'Bug in FastAPI',
          'The imputed training median (56,900) is higher than 50,000',
          'Missing values always increase probability',
          'Random noise',
        ],
        answer: 1,
        explanation: 'Imputation inserted a larger income than the real one.',
      },
    ],
  },
  {
    id: 'ml-incorrect-input',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Handling Incorrect Input',
    summary: 'Missing fields, wrong types, broken JSON, lists instead of objects and empty bodies are all rejected with 422 automatically — know each error type and when you need stricter rules.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-input-schemas'],
    related: [
      'ml-feature-validation',
      'validation-errors',
      'ml-error-handling-status-codes',
      'pydantic-model-validators',
    ],
    keywords: [
      'invalid input',
      '422',
      'json_invalid',
      'missing',
      'int_parsing',
      'extra_forbidden',
      'cross-field validation',
    ],
    learningObjectives: [
      'Recognise the 422 error types for common bad requests',
      'Know what FastAPI rejects automatically vs what needs your code',
      'Add cross-field checks for impossible combinations',
    ],
    what: '**Incorrect input** is anything that doesn\'t match the schema: missing or extra fields, wrong types, malformed JSON, wrong JSON shape — and also individually valid values that are impossible *together* (experience 15 years at age 20).',
    why: 'Clients make mistakes constantly. Clear, structured errors let them fix calls themselves; silent acceptance produces garbage predictions; crashes produce 500s and pager alerts.',
    how: `FastAPI + Pydantic handle the structural cases automatically, each with a \`type\` in \`detail[]\`:

- missing field → \`missing\`
- wrong type → \`int_parsing\`, \`float_parsing\`…
- malformed JSON → \`json_invalid\`
- array instead of object → \`model_attributes_type\`
- empty body → \`missing\` at \`loc: ["body"]\`
- unknown field (with \`extra="forbid"\`) → \`extra_forbidden\`

Cross-field rules need your code: a \`@model_validator(mode="after")\` in the schema (→ 422), or a check in the endpoint raising \`HTTPException(400)\` (see the error-handling topic).`,
    when: 'Always — this is built in. Add model validators for domain rules.',
    where: 'Every public or partner-facing ML API.',
    analogy: 'Airport security: obviously wrong bags (no ticket, wrong format) are stopped automatically at the door; a trained officer checks combinations that only look odd together.',
    explanation: [
      {
        heading: 'Reading the error',
        body: '`loc` tells where (`["body", "age"]`, or `["body", 44]` = character position for broken JSON), `msg` says what, `type` is machine-readable for client code.',
      },
      {
        heading: 'Cross-field validation in the schema',
        body: `\`\`\`python
from pydantic import model_validator

class LoanApplication(BaseModel):
    ...
    @model_validator(mode="after")
    def experience_fits_age(self):
        if self.experience > self.age - 14:
            raise ValueError("experience cannot exceed age - 14")
        return self
\`\`\`

This produces a 422 like any other validation error.`,
      },
    ],
    examples: [
      {
        id: 'bad-requests',
        title: 'Six kinds of bad request against the loan API',
        language: 'python',
        filename: 'try_bad.py',
        description: 'Sends raw bodies (not Python dicts) so we can also send broken JSON and an empty body.',
        code: `from fastapi.testclient import TestClient
from app.main import app

H = {"content-type": "application/json"}
cases = {
    "missing field":   '{"age": 30, "income": 50000}',
    "wrong type":      '{"age": "thirty", "income": 50000, "experience": 5}',
    "string number":   '{"age": "30", "income": "50000", "experience": "5"}',
    "broken JSON":     '{"age": 30, "income": 50000, "experience": 5',
    "list not object": '[30, 50000, 5]',
    "empty body":      '',
}
with TestClient(app) as client:
    for name, raw in cases.items():
        r = client.post("/predict", content=raw, headers=H)
        d = r.json()
        if r.status_code == 200:
            print(f"{name:16} -> 200 prediction_label={d['prediction_label']}")
        else:
            e = d["detail"][0]
            print(f"{name:16} -> {r.status_code} type={e['type']} loc={e['loc']} msg={e['msg']!r}")`,
        lineByLine: [
          {
            lines: '5-12',
            text: 'Raw request bodies: missing field, word instead of number, numbers as strings, unterminated JSON, a list, nothing.',
          },
          {
            lines: '15',
            text: '`content=` sends the text exactly as given.',
          },
          {
            lines: '17-21',
            text: 'Print the label on success, or the first error\'s type, location and message.',
          },
        ],
        run: 'python try_bad.py',
        output: `missing field    -> 422 type=missing loc=['body', 'experience'] msg='Field required'
wrong type       -> 422 type=int_parsing loc=['body', 'age'] msg='Input should be a valid integer, unable to parse string as an integer'
string number    -> 200 prediction_label=Approved
broken JSON      -> 422 type=json_invalid loc=['body', 44] msg='JSON decode error'
list not object  -> 422 type=model_attributes_type loc=['body'] msg='Input should be a valid dictionary or object to extract fields from'
empty body       -> 422 type=missing loc=['body'] msg='Field required'`,
        outputNote: 'Real output. Numbers sent as strings are accepted in lax mode — use strict mode if that\'s not what you want.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Catching ValidationError yourself and returning 200 with an error message.',
        why: 'Clients treat 200 as success.',
        fix: 'Let FastAPI return 422.',
      },
      {
        mistake: 'Checking impossible combinations nowhere.',
        why: 'Each value is valid, the combination is nonsense → garbage prediction.',
        fix: 'model_validator or explicit 400.',
      },
      {
        mistake: 'Returning error messages that include raw sensitive input.',
        why: 'Leaks personal data into logs/clients.',
        fix: 'Custom handler without `input` (see numeric validation).',
      },
    ],
    bestPractices: [
      'Rely on automatic 422s; don\'t hand-roll type checks.',
      'Domain rules in model validators.',
      'Document error formats for client teams.',
    ],
    realWorld: 'A partner integration kept sending `"income": "50,000"` (with a comma). The 422 `float_parsing` error with `loc: ["body", "income"]` let them find and fix it in minutes without contacting support.',
    quiz: [
      {
        question: 'Unterminated JSON body. Error type?',
        options: ['missing', 'json_invalid', 'int_parsing', '500'],
        answer: 1,
        explanation: 'The body can\'t be parsed → json_invalid.',
      },
      {
        question: 'How do you validate that experience <= age - 14 inside the schema?',
        options: ['Field(le=\'age\')', '@model_validator(mode=\'after\')', 'extra=\'forbid\'', 'Literal'],
        answer: 1,
        explanation: 'Model validators see all fields.',
      },
      {
        question: 'Body `[30, 50000, 5]` sent to a model expecting an object. Result?',
        options: ['Positional mapping, 200', '422 model_attributes_type', '500', '404'],
        answer: 1,
        explanation: 'A list isn\'t an object with named fields.',
      },
    ],
  },
  {
    id: 'ml-feature-ordering',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Feature Ordering in the API',
    summary: 'Always build the model input as pd.DataFrame(rows, columns=FEATURES) from the saved feature list — never from dict or schema order.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['feature-names-order', 'ml-prediction-endpoint'],
    related: ['model-metadata', 'batch-prediction', 'onnx-model-export'],
    keywords: ['feature order', 'columns', 'DataFrame', 'model_dump', 'metadata features'],
    learningObjectives: [
      'Build correctly ordered inputs for single and batch requests',
      'Know which model types protect you and which don\'t',
      'Add a startup check that the schema matches the model',
    ],
    what: 'Feature ordering in the API means converting validated Pydantic objects into exactly the column layout the model was trained on — names *and* order.',
    why: '`application.model_dump()` returns fields in the **schema class order**. If someone reorders the schema fields (for readability, alphabetically…), a NumPy/ONNX input would silently swap features. A DataFrame without explicit `columns=` passed to a plain DataFrame-trained estimator would raise a ValueError → 500.',
    how: `\`\`\`python
FEATURES = meta["features"]                       # from metadata.json
X = pd.DataFrame([a.model_dump() for a in apps], columns=FEATURES)   # single or batch

# for NumPy / ONNX models:
X = np.array([[a.model_dump()[f] for f in FEATURES] for a in apps], dtype=np.float32)
\`\`\`

And at startup:

\`\`\`python
assert set(LoanApplication.model_fields) == set(meta["features"])
assert list(model.feature_names_in_) == meta["features"]
\`\`\``,
    when: 'In every endpoint that calls a model.',
    where: 'The `to_frame()` helper in the batch example; `columns=meta["features"]` in the main endpoint.',
    analogy: 'Loading a spreadsheet into a template: you map columns by header name, not by hoping both sheets happen to have the same order.',
    explanation: [
      {
        heading: 'Behaviour by model type (verified in 18.2)',
        body: `- Pipeline with ColumnTransformer selecting by name: reorder-safe.
- Estimator fitted on a DataFrame: wrong order/missing → ValueError (500 in an API).
- Estimator fitted on NumPy, ONNX, PyTorch: **silently wrong**.

The explicit \`columns=\` pattern is correct for all of them.`,
      },
    ],
    examples: [
      {
        id: 'to-frame-helper',
        title: 'One helper for single and batch inputs',
        language: 'python',
        filename: 'app/batch.py (excerpt)',
        description: 'From the batch API in the next topics. Both `/predict` and `/predict/batch` build their DataFrame through this one function.',
        code: `def to_frame(apps: list[LoanApplication]) -> pd.DataFrame:
    return pd.DataFrame([a.model_dump() for a in apps], columns=ml["meta"]["features"])`,
        lineByLine: [
          {
            lines: '1-2',
            text: 'Each validated application becomes a dict; `columns=` fixes names and order from metadata. Works for 1 row or 1000.',
          },
        ],
        outputNote: 'Part of app/batch.py, whose real outputs are shown in *Batch prediction endpoints*.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`np.array([list(data.values())])`.',
        why: 'Order depends on the schema/dict, not training.',
        fix: 'Iterate over the saved FEATURES list.',
      },
      {
        mistake: 'Duplicating the feature list in code and metadata.',
        why: 'They drift.',
        fix: 'Read it from metadata at startup.',
      },
    ],
    bestPractices: [
      'Single helper to build model input.',
      'Feature list from metadata.',
      'Startup assertions comparing schema, metadata and model.',
    ],
    realWorld: 'A team switched a model from scikit-learn to ONNX for speed. Because the endpoint already built inputs from `meta[\'features\']`, the switch didn\'t introduce a single ordering bug.',
    quiz: [
      {
        question: 'What order does `model_dump()` use?',
        options: ['Training order', 'Alphabetical', 'The schema class\'s field order', 'Random'],
        answer: 2,
        explanation: 'It follows the model\'s field definition order.',
      },
      {
        question: 'Which model type silently mispredicts with swapped columns?',
        options: [
          'Pipeline with ColumnTransformer by name',
          'Estimator fitted on a DataFrame',
          'Estimator fitted on NumPy / ONNX model',
          'None',
        ],
        answer: 2,
        explanation: 'Positional inputs have no names to check.',
      },
      {
        question: 'Correct way to build a batch input?',
        options: [
          'pd.DataFrame(dicts)',
          'pd.DataFrame(dicts, columns=FEATURES)',
          'np.array(dicts)',
          'json.dumps(dicts)',
        ],
        answer: 1,
        explanation: 'Explicit columns from the saved list.',
      },
    ],
  },
  {
    id: 'single-vs-multiple-predictions',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Single and Multiple Predictions',
    summary: 'One case per request is simplest for interactive apps; many cases per request avoids per-request overhead — 200 single calls took ~868 ms vs ~6 ms as one batch.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['ml-prediction-endpoint'],
    related: ['batch-prediction', 'batch-vs-realtime-prediction', 'ml-feature-ordering'],
    keywords: ['single prediction', 'multiple predictions', 'bulk', 'overhead', 'vectorised'],
    learningObjectives: [
      'Compare single-item and multi-item endpoints',
      'Measure per-request overhead',
      'Pick the right shape per client',
    ],
    what: `- **Single prediction:** body = one object → response = one prediction (\`POST /predict\`).
- **Multiple predictions:** body = a list of objects → response = a list of predictions (\`POST /predict/batch\`). Same model, same item schema.`,
    why: 'Every HTTP request has fixed costs: network round trip, JSON parsing, validation, routing, DataFrame creation, a model call. With many cases, paying that cost once instead of N times — and letting NumPy compute all rows in one vectorised call — is dramatically faster.',
    how: `- Interactive UI (one form): single endpoint.
- A CRM page showing 50 customers, a spreadsheet upload, an internal service scoring a list: multiple-prediction endpoint.
- Millions of rows nightly: offline batch job (see *Batch vs real-time prediction*).`,
    when: 'Offer both when you have both kinds of clients; they share the item schema and inference helper.',
    where: '`/predict` and `/predict/batch` side by side in most production ML APIs.',
    analogy: 'Posting 200 letters one at a time vs putting them in one parcel: the contents are the same, the trips are not.',
    explanation: [
      {
        heading: 'Measured (TestClient, in-process)',
        body: `- 200 separate \`POST /predict\` calls: **868.3 ms** total.
- One \`POST /predict/batch\` with 200 items: **5.9 ms**.

And that's *without* real network latency. Over the internet each single call adds tens of milliseconds more.`,
      },
    ],
    examples: [
      {
        id: 'single-vs-batch-timing',
        title: 'Timing: 200 single requests vs 1 batch request',
        language: 'python',
        filename: 'try_batch.py (timing part)',
        description: 'Uses the app from *Batch prediction endpoints* (app/batch.py), which has both endpoints.',
        code: `many = [{"age": 20 + i % 40, "income": 20000 + 400 * i, "experience": i % 20} for i in range(200)]
t0 = time.perf_counter()
for a in many:
    client.post("/predict", json=a)
t1 = time.perf_counter()
client.post("/predict/batch", json={"applications": many})
t2 = time.perf_counter()
print(f"200 single requests: {(t1 - t0) * 1000:7.1f} ms")
print(f"1 batch of 200     : {(t2 - t1) * 1000:7.1f} ms")`,
        lineByLine: [
          {
            lines: '1',
            text: '200 synthetic applicants.',
          },
          {
            lines: '2-5',
            text: 'One request per applicant.',
          },
          {
            lines: '6',
            text: 'All 200 in a single request.',
          },
          {
            lines: '8-9',
            text: 'Report both timings.',
          },
        ],
        run: 'python try_batch.py',
        output: `200 single requests:   868.3 ms
1 batch of 200     :     5.9 ms`,
        outputNote: 'Real numbers on a 4-core Linux container; yours will differ, the ratio is what matters.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Clients looping over the single endpoint for big lists.',
        why: 'Hundreds of times slower; loads the server.',
        fix: 'Provide and document a batch endpoint.',
      },
      {
        mistake: 'Separate code paths for single and batch inference.',
        why: 'Subtle differences (rounding, order) creep in.',
        fix: 'One shared helper; single = batch of one.',
      },
    ],
    bestPractices: [
      'Share the item schema and inference helper.',
      'Limit list size.',
      'Keep single responses tiny for interactive clients.',
    ],
    realWorld: 'A sales CRM originally called the lead-scoring API once per lead when opening a list of 100 leads (~4 s). Switching to the batch endpoint brought the page load under 100 ms.',
    quiz: [
      {
        question: 'Main reason batch requests are faster per item?',
        options: [
          'Different model',
          'Fixed per-request overhead paid once + vectorised inference',
          'They skip validation',
          'They use GPUs',
        ],
        answer: 1,
        explanation: 'Overhead amortised and NumPy computes all rows together.',
      },
      {
        question: 'Which client fits the single endpoint best?',
        options: [
          'Nightly scoring of 5M rows',
          'A web form for one applicant',
          'A spreadsheet of 2,000 rows',
          'Monthly report',
        ],
        answer: 1,
        explanation: 'One case, user waiting.',
      },
      {
        question: 'Best way to keep single and batch consistent?',
        options: [
          'Two separate implementations',
          'One shared inference helper',
          'Different models',
          'Copy-paste',
        ],
        answer: 1,
        explanation: 'Same code path guarantees same results.',
      },
    ],
  },
  {
    id: 'batch-prediction',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Batch Prediction Endpoints',
    summary: 'Accept a bounded list of validated items (or a CSV upload), predict them in one vectorised call, and return per-item results with indexes and the model version.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['single-vs-multiple-predictions', 'ml-input-schemas'],
    related: [
      'batch-vs-realtime-prediction',
      'ml-feature-ordering',
      'file-uploads',
      'celery-task-queues',
      'background-tasks',
    ],
    keywords: [
      'batch endpoint',
      'bulk prediction',
      'list body',
      'max_length',
      'csv upload',
      'UploadFile',
      '413',
    ],
    learningObjectives: [
      'Build a batch endpoint with a size-limited list of items',
      'Return per-item predictions with indexes',
      'Accept a CSV upload and validate its columns',
      'Know when to move to async jobs or offline batch',
    ],
    what: 'A **batch prediction endpoint** scores many cases in one HTTP request. Two common inputs: a JSON list of items (each validated by the item schema), or a file upload (CSV) validated with pandas.',
    why: 'Clients with lists (CRMs, back-office tools, data pipelines) get results fast without hammering the single endpoint, and the server computes efficiently with one vectorised model call.',
    how: `1. \`BatchRequest\` wraps \`list[LoanApplication]\` with \`Field(min_length=1, max_length=1000)\`.
2. Any invalid item → 422 whose \`loc\` contains the **index** of the bad item (\`["body", "applications", 1, "age"]\`).
3. Build one DataFrame (\`to_frame\`) → one \`predict_proba\` → per-item results with \`index\` so clients can match them.
4. CSV variant: \`UploadFile\` → \`pd.read_csv\` → check required columns (400), row limit (413), empty cells (400) → predict → records.
5. Bigger than a few thousand rows or slower than a few seconds → return a job id and process asynchronously (18.7), or use an offline batch job.`,
    when: 'Dozens to a few thousand items that someone wants back within seconds.',
    whenNot: 'Millions of rows (offline batch job), or long-running models (task queue + polling/webhook).',
    where: 'Lead scoring of a list, bulk risk checks, uploading a spreadsheet of applicants.',
    analogy: 'A supermarket checkout belt: put all your items down at once and pay once, instead of queueing again for each item.',
    explanation: [
      {
        heading: 'All-or-nothing vs partial results',
        body: 'With `list[LoanApplication]`, one invalid item rejects the whole batch (422). That\'s simple and safe. Some APIs prefer partial success: accept `list[dict]`, validate each item yourself with `LoanApplication.model_validate`, and return per-item `error` fields. Choose deliberately and document it.',
      },
      {
        heading: 'Limits protect the server',
        body: 'Without `max_length`, a client can send 10 million items and exhaust memory. Limit items, request body size and CSV rows (413 Content Too Large is the right status for too-big uploads).',
      },
      {
        heading: 'Why 400 for the CSV problems?',
        body: 'File contents aren\'t validated by Pydantic, so your code detects the problem; 400 Bad Request = \'your request is malformed for this operation\'. See *ML API error handling and status codes*.',
      },
    ],
    examples: [
      {
        id: 'batch-json',
        title: 'app/batch.py — single + batch endpoints sharing one helper',
        language: 'python',
        filename: 'app/batch.py',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

MODEL_DIR = Path("models/loan_model/1.0")
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(lifespan=lifespan)


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid")
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0, le=10_000_000)]
    experience: Annotated[int, Field(ge=0, le=80)]


class BatchRequest(BaseModel):
    applications: Annotated[list[LoanApplication], Field(min_length=1, max_length=1000)]


class BatchItem(BaseModel):
    index: int
    prediction: int
    prediction_label: str
    probability: float


class BatchResponse(BaseModel):
    model_version: str
    count: int
    predictions: list[BatchItem]


def to_frame(apps: list[LoanApplication]) -> pd.DataFrame:
    return pd.DataFrame([a.model_dump() for a in apps], columns=ml["meta"]["features"])


@app.post("/predict")
def predict_one(application: LoanApplication):
    proba = float(ml["model"].predict_proba(to_frame([application]))[0, 1])
    pred = int(proba >= 0.5)
    return {"prediction": pred, "prediction_label": ml["meta"]["labels"][str(pred)],
            "probability": round(proba, 3), "model_version": ml["meta"]["version"]}


@app.post("/predict/batch", response_model=BatchResponse)
def predict_batch(batch: BatchRequest) -> BatchResponse:
    if "model" not in ml:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    X = to_frame(batch.applications)                      # one DataFrame, N rows
    probas = ml["model"].predict_proba(X)[:, 1]           # ONE vectorised call
    labels = ml["meta"]["labels"]
    items = [
        BatchItem(index=i, prediction=int(p >= 0.5),
                  prediction_label=labels[str(int(p >= 0.5))], probability=round(float(p), 3))
        for i, p in enumerate(probas)
    ]
    return BatchResponse(model_version=ml["meta"]["version"], count=len(items), predictions=items)`,
        lineByLine: [
          {
            lines: '26-30',
            text: 'The item schema (same as the single endpoint).',
          },
          {
            lines: '33-34',
            text: 'The batch body: 1 to 1000 validated applications.',
          },
          {
            lines: '37-47',
            text: 'Typed response: version, count and per-item results with their index.',
          },
          {
            lines: '50-51',
            text: 'One helper builds an ordered DataFrame for 1 or N items.',
          },
          {
            lines: '54-59',
            text: 'Single endpoint reuses the helper.',
          },
          {
            lines: '62-74',
            text: 'Batch endpoint: 503 if not ready, one vectorised predict_proba, then per-item labels.',
          },
        ],
        executionSteps: [
          'FastAPI validates the whole body: list length 1–1000 and every item\'s fields.',
          'If any item is invalid, a 422 points to its index; nothing is predicted.',
          'to_frame() builds an N-row DataFrame in training column order.',
          'One predict_proba call returns N probabilities.',
          'The endpoint builds N BatchItems and returns them with the model version.',
        ],
        run: 'python try_batch.py',
        request: `POST /predict/batch
{"applications": [{"age": 30, "income": 50000, "experience": 5}, {"age": 25, "income": 30000, "experience": 2}, {"age": 52, "income": 95000, "experience": 28}]}`,
        output: `200 {
  "model_version": "1.0",
  "count": 3,
  "predictions": [
    {
      "index": 0,
      "prediction": 1,
      "prediction_label": "Approved",
      "probability": 0.622
    },
    {
      "index": 1,
      "prediction": 0,
      "prediction_label": "Rejected",
      "probability": 0.076
    },
    {
      "index": 2,
      "prediction": 1,
      "prediction_label": "Approved",
      "probability": 1.0
    }
  ]
}
422 List should have at least 1 item after validation, not 0
422 ['body', 'applications', 1, 'age'] Input should be greater than or equal to 18`,
        outputNote: 'Real output (first part of try_batch.py: a valid batch, an empty list, and a batch whose second item is invalid). 1.0 is a rounded 0.9996…',
      },
      {
        id: 'batch-csv',
        title: 'app/csv_batch.py — batch prediction from an uploaded CSV',
        language: 'python',
        filename: 'app/csv_batch.py',
        description: 'File uploads need `python-multipart` installed. The test sends one good and one bad file.',
        code: `import io
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile

FEATURES = ["age", "income", "experience"]
MAX_ROWS = 10_000
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load("models/loan_model/1.0/model.joblib")
    yield
    ml.clear()


app = FastAPI(lifespan=lifespan)


@app.post("/predict/csv")
def predict_csv(file: UploadFile):
    try:
        df = pd.read_csv(io.BytesIO(file.file.read()))
    except Exception:
        raise HTTPException(status_code=400, detail="File is not a readable CSV")

    missing = [c for c in FEATURES if c not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing columns: {missing}")
    if len(df) > MAX_ROWS:
        raise HTTPException(status_code=413, detail=f"At most {MAX_ROWS} rows per file")
    if df[FEATURES].isna().any().any():
        raise HTTPException(status_code=400, detail="CSV contains empty cells")

    df["probability"] = ml["model"].predict_proba(df[FEATURES])[:, 1].round(3)
    df["prediction"] = (df["probability"] >= 0.5).astype(int)
    return {"rows": len(df), "predictions": df.to_dict(orient="records")}


# ---- try_csv.py ----
from fastapi.testclient import TestClient
from app.csv_batch import app

good = "applicant_id,age,income,experience\\nA1,30,50000,5\\nA2,25,30000,2\\n"
bad = "age,salary,experience\\n30,50000,5\\n"

with TestClient(app) as client:
    r = client.post("/predict/csv", files={"file": ("applicants.csv", good, "text/csv")})
    print(r.status_code, r.json())
    r = client.post("/predict/csv", files={"file": ("applicants.csv", bad, "text/csv")})
    print(r.status_code, r.json())`,
        lineByLine: [
          {
            lines: '23-24',
            text: 'UploadFile receives the uploaded file (multipart/form-data).',
          },
          {
            lines: '25-28',
            text: 'Unparseable file → 400.',
          },
          {
            lines: '30-32',
            text: 'Required columns checked by name → 400 listing what\'s missing. Extra columns (like applicant_id) are kept.',
          },
          {
            lines: '33-36',
            text: 'Row limit → 413; empty cells → 400 (this model has no imputer).',
          },
          {
            lines: '38-40',
            text: 'Vectorised prediction on the feature columns; results returned as records.',
          },
          {
            lines: '44-54',
            text: 'Test: a valid CSV and one with `salary` instead of `income`.',
          },
        ],
        run: 'pip install python-multipart && python try_csv.py',
        output: `200 {'rows': 2, 'predictions': [{'applicant_id': 'A1', 'age': 30, 'income': 50000, 'experience': 5, 'probability': 0.622, 'prediction': 1}, {'applicant_id': 'A2', 'age': 25, 'income': 30000, 'experience': 2, 'probability': 0.076, 'prediction': 0}]}
400 {'detail': "Missing columns: ['income']"}`,
        outputNote: 'Real output. In production also validate value ranges per column (or validate each row with the Pydantic item schema).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'No `max_length` on the list.',
        why: 'Huge payloads exhaust memory/CPU.',
        fix: 'Limit items and body size.',
      },
      {
        mistake: 'Looping `model.predict` per item inside the batch endpoint.',
        why: 'Throws away the vectorisation benefit.',
        fix: 'One DataFrame, one call.',
      },
      {
        mistake: 'Returning results without indexes/ids.',
        why: 'Clients can\'t reliably match outputs to inputs.',
        fix: 'Include `index` or echo a client-provided id.',
      },
    ],
    bestPractices: [
      'Reuse the single-item schema.',
      'Size limits + clear 413/422 errors.',
      'Per-item index or id in results.',
      'Move very large/slow batches to async jobs or offline scoring.',
    ],
    realWorld: 'A collections team uploads a daily CSV of 3,000 overdue accounts to `/predict/csv`; the API returns repayment probabilities in under a second, and the CSV keeps their own account ids so results join back to their system.',
    quiz: [
      {
        question: 'Item #1 in a batch has age 12. Response?',
        options: [
          '200 with an error for that item',
          '422 with loc [\'body\', \'applications\', 1, \'age\']',
          '500',
          'Only item #0 is predicted',
        ],
        answer: 1,
        explanation: 'With list[LoanApplication], validation fails for the whole request and points to the index.',
      },
      {
        question: 'Why `Field(max_length=1000)` on the list?',
        options: [
          'Pydantic requires it',
          'To protect the server from huge payloads',
          'To make it faster',
          'For docs only',
        ],
        answer: 1,
        explanation: 'Bounded work per request.',
      },
      {
        question: 'Correct status for an uploaded CSV with too many rows?',
        options: ['404', '413 Content Too Large', '201', '503'],
        answer: 1,
        explanation: 'The request entity is too large for this operation.',
      },
    ],
  },
  {
    id: 'prediction-probabilities',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Prediction Probabilities and Class Labels',
    summary: 'predict_proba gives one probability per class in the order of model.classes_; map class ids to human labels from metadata, and choose the decision threshold deliberately.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-prediction-endpoint'],
    related: [
      'confidence-scores-limitations',
      'ml-response-schemas',
      'regression-prediction-outputs',
    ],
    keywords: ['predict_proba', 'classes_', 'threshold', 'class labels', 'multi-class', 'probability'],
    learningObjectives: [
      'Read predict_proba output using classes_',
      'Turn class ids into labels with metadata',
      'Apply a custom threshold and return multi-class probabilities',
    ],
    what: `- \`predict(X)\` → the predicted **class** per row (for binary models: probability ≥ 0.5 → class 1).
- \`predict_proba(X)\` → a matrix with one column per class; each row sums to 1.
- \`model.classes_\` → which class each column belongs to (e.g. \`[0 1]\`).
- A **label** is the human name of a class ("Approved"); store the mapping in metadata.`,
    why: 'Probabilities let the business choose a threshold, rank cases, show nuance (\'62% likely\') and route borderline cases to humans. Labels make responses understandable.',
    how: `1. \`proba = model.predict_proba(X)\` → shape \`(rows, classes)\`.
2. Column \`j\` corresponds to \`model.classes_[j]\`.
3. Binary: \`p = proba[:, 1]\`; decide \`prediction = int(p >= threshold)\`.
4. Label: \`meta["labels"][str(prediction)]\`.
5. Multi-class: return a dict \`{label: probability}\` for all classes, plus the argmax label.`,
    when: 'Any classifier API. Return probabilities whenever clients might threshold, rank or display confidence.',
    whenNot: 'Don\'t present probabilities as guarantees, and don\'t expose them if they could be misused or reverse-engineered in sensitive contexts — sometimes the label alone is appropriate.',
    where: 'Fraud scores (threshold tuned to analyst capacity), medical triage (low threshold to avoid missing cases), spam filters (high threshold to avoid false positives).',
    analogy: 'A weather forecast: \'70% chance of rain\' (probability) vs \'take an umbrella\' (decision at your personal threshold).',
    explanation: [
      {
        heading: 'The threshold is a business decision',
        body: `0.5 is just a default. In the example, applicant 1 has P = 0.622: approved at 0.5, **rejected at 0.7**.

- Higher threshold → fewer false approvals, more false rejections.
- Lower threshold → the opposite.

Pick it from validation data and the cost of each error type; store it in metadata and return it in responses.`,
      },
      {
        heading: 'Multi-class output',
        body: 'For 3+ classes, return all class probabilities. The iris example\'s second flower is truly versicolor, but the model gives versicolor 0.441 vs virginica 0.557 — showing both lets the client see it\'s a close call.',
      },
    ],
    examples: [
      {
        id: 'proba-demo',
        title: 'classes_, predict vs predict_proba, thresholds, multi-class',
        language: 'python',
        filename: 'proba_demo.py',
        code: `import joblib
import pandas as pd
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression

model = joblib.load("models/loan_model/1.0/model.joblib")
X = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5},
                  {"age": 35, "income": 58000, "experience": 9}])

print("classes_       :", model.classes_)           # column order of predict_proba
print("predict        :", model.predict(X))
print("predict_proba  :\\n", model.predict_proba(X).round(3))

p_approved = model.predict_proba(X)[:, 1]
print("threshold 0.5  :", (p_approved >= 0.5).astype(int))
print("threshold 0.7  :", (p_approved >= 0.7).astype(int), "(stricter bank)")

# multi-class: 3 iris species
iris = load_iris()
clf = LogisticRegression(max_iter=1000).fit(iris.data, iris.target)
proba = clf.predict_proba(iris.data[[0, 70]])
for row in proba:
    print({str(name): round(float(p), 3) for name, p in zip(iris.target_names, row)})`,
        lineByLine: [
          {
            lines: '6-8',
            text: 'Load the loan pipeline; two applicants.',
          },
          {
            lines: '10-12',
            text: 'Column order, hard predictions and probabilities.',
          },
          {
            lines: '14-16',
            text: 'Same probabilities, two thresholds — a stricter bank rejects applicant 1.',
          },
          {
            lines: '19-23',
            text: 'Multi-class: a probability per species, keyed by human-readable label.',
          },
        ],
        run: 'python proba_demo.py',
        output: `classes_       : [0 1]
predict        : [1 1]
predict_proba  :
 [[0.378 0.622]
 [0.109 0.891]]
threshold 0.5  : [1 1]
threshold 0.7  : [0 1] (stricter bank)
{'setosa': 0.982, 'versicolor': 0.018, 'virginica': 0.0}
{'setosa': 0.002, 'versicolor': 0.441, 'virginica': 0.557}`,
        outputNote: 'Real output (scikit-learn 1.9).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Assuming column 1 is the \'positive\' class without checking classes_.',
        why: 'With string labels, columns follow sorted class order.',
        fix: 'Look up the index via `list(model.classes_).index(...)`.',
      },
      {
        mistake: 'Using `predict` and a custom threshold inconsistently.',
        why: 'predict always uses 0.5.',
        fix: 'Threshold the probability yourself everywhere.',
      },
      {
        mistake: 'Returning raw NumPy arrays.',
        why: 'Not JSON-friendly.',
        fix: 'Convert with float() / dict comprehension.',
      },
    ],
    bestPractices: [
      'Store labels and threshold in metadata; return both.',
      'Return all class probabilities for multi-class models.',
      'Round only for display; log the full precision.',
    ],
    realWorld: 'A fraud team receives a probability per transaction; their queue tool reviews anything above 0.35 manually and auto-blocks above 0.9 — two thresholds on one score.',
    quiz: [
      {
        question: 'What tells you which class each predict_proba column is?',
        options: ['feature_names_in_', 'model.classes_', 'metadata metrics', 'The first row'],
        answer: 1,
        explanation: 'Columns follow classes_.',
      },
      {
        question: 'P(approved)=0.622, threshold 0.7. Decision?',
        options: ['Approved', 'Rejected', 'Error', 'Undefined'],
        answer: 1,
        explanation: '0.622 < 0.7.',
      },
      {
        question: 'Best response for a 3-class model?',
        options: [
          'Only the argmax index',
          'Label plus probabilities for all classes',
          'Only probabilities without labels',
          'Nothing',
        ],
        answer: 1,
        explanation: 'Clients can see close calls.',
      },
    ],
  },
  {
    id: 'regression-prediction-outputs',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Regression Outputs',
    summary: 'Regression APIs return a number with units, sensible rounding and — ideally — an uncertainty range (e.g. from quantile models), plus the model version.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-prediction-endpoint'],
    related: [
      'prediction-probabilities',
      'confidence-scores-limitations',
      'ml-response-schemas',
    ],
    keywords: [
      'regression',
      'continuous output',
      'prediction interval',
      'quantile regression',
      'units',
      'GradientBoostingRegressor',
    ],
    learningObjectives: [
      'Design a response for a numeric prediction',
      'Add an 80% prediction range with quantile models',
      'Avoid false precision',
    ],
    what: 'A **regression** model predicts a continuous number (price, amount, time). The API returns that number — but a bare number hides how uncertain it is.',
    why: 'Users act differently on \'24,400 USD\' vs \'24,400 USD, likely between 15,900 and 32,600\'. Units prevent misinterpretation; rounding prevents false precision (`24387.1294` looks more certain than it is).',
    how: `1. Point prediction: \`model.predict(row)[0]\`.
2. Uncertainty: train two extra models with \`GradientBoostingRegressor(loss="quantile", alpha=0.1)\` and \`alpha=0.9\` → an approximate 80% range.
3. Response: \`predicted_amount\`, \`lower_80\`, \`upper_80\`, \`currency\`, \`model_version\`; round to a meaningful unit (nearest 100).
4. Guard: make sure lower ≤ point ≤ upper (separately trained quantile models can cross).`,
    when: 'Any numeric prediction shown to people or used for decisions.',
    where: 'Max loan amount, house price estimates, delivery time (ETA), demand forecasts.',
    analogy: 'A taxi app showing \'12–15 min\' instead of \'13.274 min\'.',
    explanation: [
      {
        heading: 'Other ways to get ranges',
        body: 'Conformal prediction (e.g. the MAPIE library), quantile versions of LightGBM/XGBoost, or residual-based intervals from validation errors. Whatever the method, check on held-out data that ~80% of true values fall inside the 80% range.',
      },
    ],
    examples: [
      {
        id: 'regression-api',
        title: 'Max loan amount with an 80% range',
        language: 'python',
        filename: 'regression_api.py',
        description: 'Training and serving in one file to keep the demo short; in a real project the three models would be saved by train.py and loaded in lifespan.',
        code: `from typing import Annotated

import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

# ---- training (normally in train.py) ----
rng = np.random.default_rng(0)
n = 2000
X = pd.DataFrame({"income": rng.uniform(15000, 150000, n), "experience": rng.integers(0, 35, n)})
y = 0.4 * X["income"] + 800 * X["experience"] + rng.normal(0, 6000, n)   # max loan amount

FEATURES = ["income", "experience"]
models = {
    "point": GradientBoostingRegressor(random_state=0).fit(X, y),
    "low": GradientBoostingRegressor(loss="quantile", alpha=0.1, random_state=0).fit(X, y),
    "high": GradientBoostingRegressor(loss="quantile", alpha=0.9, random_state=0).fit(X, y),
}
print("MAE on training data:", round(mean_absolute_error(y, models["point"].predict(X))))

# ---- serving ----
app = FastAPI()


class AmountRequest(BaseModel):
    income: Annotated[float, Field(ge=0, le=10_000_000)]
    experience: Annotated[int, Field(ge=0, le=80)]


class AmountResponse(BaseModel):
    predicted_amount: float
    lower_80: float
    upper_80: float
    currency: str = "USD"
    model_version: str = "amount-1.0"


@app.post("/predict/amount", response_model=AmountResponse)
def predict_amount(req: AmountRequest) -> AmountResponse:
    row = pd.DataFrame([req.model_dump()], columns=FEATURES)
    point, low, high = (float(models[k].predict(row)[0]) for k in ("point", "low", "high"))
    return AmountResponse(
        predicted_amount=round(point, -2),       # round to the nearest 100
        lower_80=round(min(low, point), -2),
        upper_80=round(max(high, point), -2),
    )


client = TestClient(app)
print(client.post("/predict/amount", json={"income": 50000, "experience": 5}).json())
print(client.post("/predict/amount", json={"income": 120000, "experience": 20}).json())`,
        lineByLine: [
          {
            lines: '12-15',
            text: 'Synthetic data: the true maximum amount grows with income and experience, plus noise.',
          },
          {
            lines: '18-22',
            text: 'A normal regressor (point estimate) and two quantile regressors for the 10th and 90th percentiles.',
          },
          {
            lines: '29-39',
            text: 'Request and response schemas — the response carries units and the version.',
          },
          {
            lines: '44-45',
            text: 'Ordered input row; three predictions.',
          },
          {
            lines: '46-50',
            text: 'Round to the nearest 100 and make sure the range contains the point estimate.',
          },
        ],
        run: 'python regression_api.py',
        output: `MAE on training data: 4323
{'predicted_amount': 24400.0, 'lower_80': 15900.0, 'upper_80': 32600.0, 'currency': 'USD', 'model_version': 'amount-1.0'}
{'predicted_amount': 62400.0, 'lower_80': 53200.0, 'upper_80': 71500.0, 'currency': 'USD', 'model_version': 'amount-1.0'}`,
        outputNote: 'Real output (scikit-learn 1.9). MAE on training data is optimistic — report test-set error in metadata.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning many decimals.',
        why: 'Implies precision the model doesn\'t have.',
        fix: 'Round to a meaningful unit.',
      },
      {
        mistake: 'No units in the response.',
        why: 'Clients guess (monthly? yearly? which currency?).',
        fix: 'Explicit unit/currency fields or documented field names.',
      },
      {
        mistake: 'Unvalidated quantile ranges.',
        why: 'An \'80%\' range may cover 50% in reality.',
        fix: 'Measure coverage on test data.',
      },
    ],
    bestPractices: [
      'Point + range + unit + version.',
      'Validate interval coverage offline.',
      'Clip outputs to valid domain values (no negative amounts).',
    ],
    realWorld: 'A property portal shows \'Estimated value: €340k (€310k–€365k)\'. The range comes from quantile models; the data team checks monthly that ~80% of sold prices fall inside it.',
    quiz: [
      {
        question: 'Why add lower/upper bounds to a regression response?',
        options: [
          'Required by FastAPI',
          'To communicate uncertainty',
          'To increase accuracy',
          'For caching',
        ],
        answer: 1,
        explanation: 'A range tells users how much to trust the number.',
      },
      {
        question: '`GradientBoostingRegressor(loss=\'quantile\', alpha=0.9)` predicts…',
        options: ['The mean', 'The 90th percentile', 'A probability', 'The variance'],
        answer: 1,
        explanation: 'Quantile loss estimates that percentile.',
      },
      {
        question: 'Why guard `lower <= point <= upper`?',
        options: [
          'Separately trained models can cross',
          'JSON requires order',
          'To round',
          'No reason',
        ],
        answer: 0,
        explanation: 'Independent models aren\'t guaranteed consistent.',
      },
    ],
  },
  {
    id: 'confidence-scores-limitations',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Confidence Scores and Their Limits',
    summary: 'A model\'s probability is not guaranteed certainty: it can be badly calibrated and is meaningless far from the training data. Measure calibration and communicate carefully.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['prediction-probabilities'],
    related: ['regression-prediction-outputs', 'data-drift', 'ml-response-schemas'],
    keywords: [
      'calibration',
      'confidence',
      'CalibratedClassifierCV',
      'Brier score',
      'calibration curve',
      'overconfident',
    ],
    learningObjectives: [
      'Explain calibration with a real reliability table',
      'Calibrate a classifier with CalibratedClassifierCV',
      'Word probabilities responsibly in API responses',
    ],
    what: `A **confidence score** is the number a model attaches to its prediction (e.g. P = 0.95). A model is **well calibrated** if, among all cases where it says ~95%, about 95% are actually positive.

Many models are **not** calibrated: Naive Bayes, SVMs, boosted trees and deep networks are often over- or under-confident.`,
    why: 'Clients use probabilities to make decisions (auto-approve above 0.9). If 0.9 really means 0.7, those decisions are wrong. And no probability is trustworthy for inputs unlike the training data (extrapolation, drift).',
    how: `1. **Measure:** \`calibration_curve(y_test, p, n_bins=...)\` compares predicted vs actual rates per bin; the **Brier score** summarises (mean squared error of probabilities, lower is better).
2. **Fix:** wrap the model in \`CalibratedClassifierCV(model, method="isotonic" or "sigmoid", cv=5)\`; save the calibrated model as the artifact.
3. **Communicate:** name the field \`probability\` or \`score\`, describe it as a model estimate, and never call it certainty.`,
    when: 'Whenever probabilities drive decisions or are shown to users.',
    where: 'Credit scoring, medical risk, fraud thresholds, ad click predictions.',
    analogy: 'A friend who says \'I\'m 100% sure\' about everything isn\'t more reliable — their confidence just isn\'t calibrated.',
    explanation: [
      {
        heading: 'Reading the real numbers',
        body: `Raw Gaussian Naive Bayes: when it said **~6%**, the true rate was **25%**; when it said ~70%, reality was 58%. After isotonic calibration: 12% → 17%, 63% → 66%, and the Brier score improved from 0.185 to 0.158.

Logistic regression (our loan model) is usually reasonably calibrated — but check, don't assume.`,
      },
      {
        heading: 'Out-of-distribution inputs',
        body: 'Probabilities are only meaningful near the data the model learned from. A 95-year-old applicant (training ages 21–59) still gets a precise-looking probability. Flag inputs outside training ranges and monitor drift (18.8).',
      },
    ],
    examples: [
      {
        id: 'calibration-demo',
        title: 'Measure and fix calibration',
        language: 'python',
        filename: 'calibration_demo.py',
        code: `from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.datasets import make_classification
from sklearn.metrics import brier_score_loss
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB

X, y = make_classification(n_samples=20000, n_features=20, n_informative=4,
                           n_redundant=10, random_state=0)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.5, random_state=0)

raw = GaussianNB().fit(X_train, y_train)
calibrated = CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5).fit(X_train, y_train)

for name, model in [("raw GaussianNB", raw), ("calibrated", calibrated)]:
    p = model.predict_proba(X_test)[:, 1]
    frac_true, mean_pred = calibration_curve(y_test, p, n_bins=5)
    print(f"{name}  (Brier score {brier_score_loss(y_test, p):.3f}, lower is better)")
    for said, actual in zip(mean_pred, frac_true):
        print(f"   model said ~{said:4.0%} -> actually class 1: {actual:4.0%}")`,
        lineByLine: [
          {
            lines: '7-9',
            text: 'A synthetic classification problem with correlated features (where Naive Bayes is overconfident).',
          },
          {
            lines: '11-12',
            text: 'Raw model vs the same model wrapped in isotonic calibration with 5-fold CV.',
          },
          {
            lines: '15-16',
            text: 'Bin test predictions into 5 groups; compare mean predicted vs actual positive rate.',
          },
          {
            lines: '17-19',
            text: 'Print the Brier score and the reliability table.',
          },
        ],
        run: 'python calibration_demo.py',
        output: `raw GaussianNB  (Brier score 0.185, lower is better)
   model said ~  6% -> actually class 1:  25%
   model said ~ 29% -> actually class 1:  49%
   model said ~ 49% -> actually class 1:  55%
   model said ~ 70% -> actually class 1:  58%
   model said ~ 98% -> actually class 1:  93%
calibrated  (Brier score 0.158, lower is better)
   model said ~ 12% -> actually class 1:  17%
   model said ~ 26% -> actually class 1:  25%
   model said ~ 49% -> actually class 1:  53%
   model said ~ 63% -> actually class 1:  66%
   model said ~ 98% -> actually class 1:  97%`,
        outputNote: 'Real output (scikit-learn 1.9).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Showing \'Approved with 99.9% certainty\'.',
        why: 'Overstates reliability, may be misleading (and legally risky).',
        fix: '\'Model estimate: high likelihood\'.',
      },
      {
        mistake: 'Assuming every model\'s predict_proba is calibrated.',
        why: 'Many aren\'t.',
        fix: 'Check calibration curves; calibrate if needed.',
      },
      {
        mistake: 'Calibrating on the training data.',
        why: 'Overfits the calibration.',
        fix: 'Use CV (CalibratedClassifierCV) or a held-out set.',
      },
    ],
    bestPractices: [
      'Report calibration (Brier score) in metadata.',
      'Calibrate before using probabilities as thresholds.',
      'Flag out-of-range inputs.',
    ],
    realWorld: 'A hospital readmission model claimed 30% risk for a group whose actual rate was 12%. After calibration, nurses\' follow-up lists became much more accurate — same model ranking, honest numbers.',
    quiz: [
      {
        question: 'A calibrated model says 0.8 for 100 cases. About how many are positive?',
        options: ['8', '50', '80', '100'],
        answer: 2,
        explanation: 'Calibration means stated probability ≈ observed frequency.',
      },
      {
        question: 'Which tool calibrates a classifier in scikit-learn?',
        options: ['StandardScaler', 'CalibratedClassifierCV', 'GridSearchCV', 'SimpleImputer'],
        answer: 1,
        explanation: 'Isotonic or sigmoid calibration.',
      },
      {
        question: 'Lower Brier score means…',
        options: [
          'Worse probabilities',
          'Better probability estimates',
          'Faster model',
          'More classes',
        ],
        answer: 1,
        explanation: 'It\'s the mean squared error of predicted probabilities.',
      },
    ],
  },
  {
    id: 'ml-response-schemas',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'Custom Response Schemas and Model Metadata in Responses',
    summary: 'Define typed response models (Literal labels, bounded probabilities, nested model info) and a /model/info endpoint that exposes a safe subset of metadata.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['response-model', 'ml-prediction-endpoint'],
    related: [
      'model-metadata',
      'model-versioning',
      'prediction-probabilities',
      'pydantic-nested-models',
    ],
    keywords: [
      'response_model',
      'response schema',
      'model info',
      'model card endpoint',
      'nested model',
      'Literal',
    ],
    learningObjectives: [
      'Design an output schema that documents and validates predictions',
      'Include model identity in responses',
      'Expose model information safely',
    ],
    what: 'A **response schema** is a Pydantic model describing what the endpoint returns. With `response_model=...` FastAPI validates the output, filters unknown fields and documents the shape in OpenAPI.',
    why: `- Clients get a stable, documented contract (generated clients, typed frontends).
- Output validation catches your own bugs (a probability of 1.3, a label that doesn't exist).
- Filtering stops accidental leaks (internal paths, raw metadata).
- Including model name/version/trained_at makes every response traceable.`,
    how: `- \`prediction: Literal[0, 1]\`, \`prediction_label: Literal["Approved", "Rejected"]\`.
- \`probability: Annotated[float, Field(ge=0, le=1, description="P(approved), not a guarantee")]\`.
- Nested \`model: ModelInfo\` with name, version, trained_at.
- \`GET /model/info\` with \`response_model=ModelCard\`: returning the full metadata dict is safe because fields not in ModelCard (e.g. \`sklearn_version\`) are filtered out.`,
    when: 'Every ML endpoint. Prefer response models over returning raw dicts.',
    where: '`app/schemas.py` next to the input schemas.',
    analogy: 'A lab report printed on a standard form: fixed fields, units, valid ranges, and the lab\'s name and date at the top.',
    explanation: [
      {
        heading: 'Field naming tip',
        body: 'Field names starting with `model_` used to clash with Pydantic\'s protected namespace and produce warnings in older Pydantic 2 versions; with Pydantic 2.14 `model_version` and `model` work without warnings (as the examples show). If you ever see such a warning, set `model_config = ConfigDict(protected_namespaces=())`.',
      },
      {
        heading: 'Don\'t over-share',
        body: '`/model/info` can be useful to clients (version, features, labels) but think twice before exposing detailed metrics, training data info or internal paths publicly; protect it if needed.',
      },
    ],
    examples: [
      {
        id: 'response-schemas',
        title: 'Typed prediction response + /model/info',
        language: 'python',
        filename: 'app/schemas_demo.py',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

MODEL_DIR = Path("models/loan_model/1.0")
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(lifespan=lifespan)


class LoanApplication(BaseModel):
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0)]
    experience: Annotated[int, Field(ge=0, le=80)]


class ModelInfo(BaseModel):
    name: str = "loan_model"
    version: str
    trained_at: str


class LoanPrediction(BaseModel):
    prediction: Literal[0, 1]
    prediction_label: Literal["Approved", "Rejected"]
    probability: Annotated[float, Field(ge=0, le=1, description="P(approved), not a guarantee")]
    threshold: float
    model: ModelInfo


class ModelCard(BaseModel):
    version: str
    trained_at: str
    features: list[str]
    labels: dict[str, str]
    metrics: dict[str, float]


@app.post("/predict", response_model=LoanPrediction)
def predict(application: LoanApplication) -> LoanPrediction:
    meta = ml["meta"]
    row = pd.DataFrame([application.model_dump()], columns=meta["features"])
    proba = float(ml["model"].predict_proba(row)[0, 1])
    pred = int(proba >= 0.5)
    return LoanPrediction(
        prediction=pred,
        prediction_label=meta["labels"][str(pred)],
        probability=round(proba, 3),
        threshold=0.5,
        model=ModelInfo(version=meta["version"], trained_at=meta["trained_at"]),
    )


@app.get("/model/info", response_model=ModelCard)
def model_info() -> dict:
    return ml["meta"]          # extra keys (e.g. sklearn_version) are filtered out`,
        lineByLine: [
          {
            lines: '32-35',
            text: 'Nested model identity block.',
          },
          {
            lines: '38-43',
            text: 'The prediction contract: allowed values are explicit and the probability is bounded and described.',
          },
          {
            lines: '46-51',
            text: 'A filtered \'model card\' — only these keys leave the server.',
          },
          {
            lines: '54-66',
            text: 'Build the typed response, including the threshold and model identity.',
          },
          {
            lines: '69-71',
            text: 'Return the whole metadata dict; response_model filters out sklearn_version and anything else not declared.',
          },
        ],
        run: 'python try_schemas.py   (TestClient: POST /predict, GET /model/info)',
        output: `POST /predict -> 200
{
  "prediction": 1,
  "prediction_label": "Approved",
  "probability": 0.622,
  "threshold": 0.5,
  "model": {
    "name": "loan_model",
    "version": "1.0",
    "trained_at": "2026-12-05T19:56:02+00:00"
  }
}
GET /model/info -> 200
{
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
  }
}`,
        outputNote: 'Real output. Note `sklearn_version` from metadata.json is not in the /model/info response.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning raw dicts with NumPy values.',
        why: 'Serialisation errors and undocumented shape.',
        fix: 'Response models with plain Python types.',
      },
      {
        mistake: 'Returning the whole metadata dict without a response model.',
        why: 'Leaks internal fields.',
        fix: 'response_model filters it.',
      },
      {
        mistake: 'Omitting the model version.',
        why: 'Responses can\'t be traced to a model.',
        fix: 'Always include it.',
      },
    ],
    bestPractices: [
      'Literal for labels/classes, bounded floats for probabilities.',
      'Model identity in every response.',
      'A filtered /model/info endpoint.',
    ],
    realWorld: 'A mobile team generated Kotlin classes from the API\'s OpenAPI schema; because `prediction_label` is a Literal, the generated code is an enum, and the UI handles every possible label at compile time.',
    quiz: [
      {
        question: 'What happens to dict keys not declared in the response_model?',
        options: ['Error', 'They\'re filtered out', 'They\'re renamed', 'They cause 422'],
        answer: 1,
        explanation: 'FastAPI serialises only declared fields.',
      },
      {
        question: 'Best type for `probability`?',
        options: ['str', 'Annotated[float, Field(ge=0, le=1)]', 'int', 'Any'],
        answer: 1,
        explanation: 'Bounded float documents and validates it.',
      },
      {
        question: 'Why include model version/trained_at in responses?',
        options: ['Decoration', 'Traceability of each prediction', 'Speed', 'Required by HTTP'],
        answer: 1,
        explanation: 'You can link any decision to an artifact.',
      },
    ],
  },
  {
    id: 'ml-error-handling-status-codes',
    moduleId: 'm18',
    groupId: 'm18-prediction-apis',
    title: 'ML API Error Handling and Status Codes (422/400/503)',
    summary: '422 = schema validation failed, 400 = valid shape but unacceptable request, 503 = model not loaded/ready, 500 = your bug (logged, hidden). Health checks report readiness.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['http-status-codes', 'http-exception', 'ml-prediction-endpoint'],
    related: [
      'model-loading-errors',
      'validation-errors',
      'custom-exception-handlers',
      'health-checks',
      'ml-incorrect-input',
    ],
    keywords: ['status codes', '422', '400', '503', '500', '413', 'health check', 'error handling', 'logging'],
    learningObjectives: [
      'Choose the correct status code for each ML failure',
      'Return 503 when the model isn\'t loaded',
      'Log inference failures with details while returning a safe message',
    ],
    what: `Status codes tell clients *whose fault* an error is and *whether retrying helps*:

- **200** — prediction made.
- **422 Unprocessable Content** — the body doesn't match the schema (automatic). Client must fix input.
- **400 Bad Request** — your code rejects a request that passed the schema: impossible combinations checked in the endpoint, unreadable/invalid uploaded files.
- **404** — unknown model or version (\`/models/loan/versions/9.9\`).
- **413** — upload/batch too large.
- **503 Service Unavailable** — the model isn't loaded / service not ready. Retrying later may work.
- **500** — unexpected failure inside your code or the model. Your bug; log it.`,
    why: 'Correct codes let clients react automatically (fix input vs retry vs alert), let load balancers route away from unready instances (503), and keep dashboards meaningful (a spike of 500s means you broke something).',
    how: `- Let FastAPI produce 422s.
- \`raise HTTPException(400, ...)\` for request-level rules your code checks.
- Check model presence → \`HTTPException(503)\`; add \`/health\` returning 503 until ready.
- Wrap inference in \`try/except Exception\`: \`logger.exception(...)\` (full traceback in logs) and \`HTTPException(500, "Prediction failed")\` (no internals to the client).`,
    when: 'Every ML endpoint.',
    where: 'Endpoints, health checks used by Docker/Kubernetes, client retry logic.',
    analogy: 'A restaurant: \'that\'s not on the menu\' (422), \'we can\'t make that combination\' (400), \'kitchen not open yet\' (503), \'the chef dropped your dish\' (500 — the restaurant\'s fault).',
    explanation: [
      {
        heading: '422 vs 400 — a practical rule',
        body: 'If the rule can live in the Pydantic schema (types, ranges, Literal, model_validator), it does, and the result is 422. Use 400 for checks that happen in your code outside schema validation — e.g. the contents of an uploaded CSV, or a rule you deliberately check in the endpoint. Either way, be consistent and document it.',
      },
      {
        heading: '503 and readiness',
        body: 'During startup, after a failed model load (degraded mode), or during a model reload, return 503. Orchestrators call `/health` (readiness) and only send traffic when it returns 200. Details in *Model loading errors* (18.4).',
      },
    ],
    examples: [
      {
        id: 'errors-app',
        title: 'app/errors_demo.py — 503, 400, 422 and 500 in one endpoint',
        language: 'python',
        filename: 'app/errors_demo.py',
        code: `import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

logger = logging.getLogger("loan_api")
MODEL_DIR = Path("models/loan_model/1.0")
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_DIR / "model.joblib")
    ml["meta"] = json.loads((MODEL_DIR / "metadata.json").read_text())
    yield
    ml.clear()


app = FastAPI(lifespan=lifespan)


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0, le=10_000_000)]
    experience: Annotated[int, Field(ge=0, le=80)]


@app.get("/health")
def health():
    if "model" not in ml:
        raise HTTPException(status_code=503, detail="Model not loaded")
    return {"status": "ok", "model_version": ml["meta"]["version"]}


@app.post("/predict")
def predict(application: LoanApplication):
    if "model" not in ml:                                   # 503: we are not ready
        raise HTTPException(status_code=503, detail="Model is not loaded, try again later")

    if application.experience > application.age - 14:      # 400: valid types, impossible combination
        raise HTTPException(status_code=400, detail="experience cannot exceed age - 14")

    row = pd.DataFrame([application.model_dump()], columns=ml["meta"]["features"])
    try:
        proba = float(ml["model"].predict_proba(row)[0, 1])
    except Exception:                                       # 500: OUR bug, log details, hide them
        logger.exception("Inference failed for input %s", application.model_dump())
        raise HTTPException(status_code=500, detail="Prediction failed")

    pred = int(proba >= 0.5)
    return {"prediction": pred, "prediction_label": ml["meta"]["labels"][str(pred)],
            "probability": round(proba, 3), "model_version": ml["meta"]["version"]}`,
        lineByLine: [
          {
            lines: '12',
            text: 'A logger for server-side details.',
          },
          {
            lines: '35-39',
            text: 'Health/readiness: 503 until the model is loaded.',
          },
          {
            lines: '44-45',
            text: '503: not ready — clients may retry later.',
          },
          {
            lines: '47-48',
            text: '400: types and ranges are fine, but the combination is impossible (checked in code).',
          },
          {
            lines: '51-55',
            text: '500: unexpected inference failure. Log the traceback and input; return a generic message.',
          },
        ],
        executionSteps: [
          'Pydantic validation runs first (422 on schema violations).',
          'The endpoint checks readiness (503).',
          'It checks the business rule (400).',
          'Inference runs inside try/except; any crash is logged and becomes a safe 500.',
          'Otherwise a 200 prediction is returned.',
        ],
        run: 'python try_errors.py',
        output: `no model  /health  -> 503 {'detail': 'Model not loaded'}
no model  /predict -> 503
ready     /health  -> {'status': 'ok', 'model_version': '1.0'}
impossible combo   -> 400 {'detail': 'experience cannot exceed age - 14'}
schema violation   -> 422 Input should be greater than or equal to 0
inference crash    -> 500 {'detail': 'Prediction failed'}

# server log (stderr)
Inference failed for input {'age': 30, 'income': 50000.0, 'experience': 5}
Traceback (most recent call last):
  ...`,
        outputNote: 'Real output. The first two calls use TestClient without `with`, so the lifespan never ran; the 500 case replaces the model with a string to simulate a broken artifact.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Letting inference exceptions propagate.',
        why: 'Generic 500 without your logging context; possibly leaks details in debug setups.',
        fix: 'try/except + logger.exception + safe HTTPException(500).',
      },
      {
        mistake: 'Returning 500 when the model isn\'t loaded.',
        why: 'Looks like a bug, and load balancers can\'t distinguish \'not ready\'.',
        fix: '503 + readiness endpoint.',
      },
      {
        mistake: 'Returning 200 with {"error": ...}.',
        why: 'Clients and monitoring treat it as success.',
        fix: 'Use proper status codes.',
      },
    ],
    bestPractices: [
      '422 automatic, 400 explicit, 503 readiness, 500 logged-and-hidden.',
      'Health endpoint reflecting model state.',
      'Consistent error body format documented for clients.',
    ],
    realWorld: 'During a rollout, new pods take 20 s to load a large model. Their readiness endpoint returns 503 until loaded, so Kubernetes keeps traffic on old pods — users never see an error.',
    quiz: [
      {
        question: 'Model failed to load at startup; a request arrives. Best status?',
        options: ['200', '422', '503', '404'],
        answer: 2,
        explanation: 'Service unavailable / not ready.',
      },
      {
        question: 'An uploaded CSV lacks the `income` column. Status?',
        options: ['400', '201', '503', '302'],
        answer: 0,
        explanation: 'Your code found the request content unacceptable.',
      },
      {
        question: 'Why hide exception details in the 500 response?',
        options: [
          'To save bandwidth',
          'Internals can leak sensitive information; details belong in server logs',
          'HTTP forbids messages',
          'To make debugging harder',
        ],
        answer: 1,
        explanation: 'Log details server-side, return a generic message.',
      },
    ],
  },
];
