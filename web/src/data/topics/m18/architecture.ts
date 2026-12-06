import type { Topic } from '../../../types/content';

/*
 * m18 — 18.5 Complete ML deployment architecture (group m18-architecture).
 * All Python code below was executed with FastAPI 0.165 / scikit-learn 1.9 / pandas 3;
 * outputs are real (TestClient), unless an outputNote says otherwise.
 */

const TRAIN_PY = `"""TRAINING CODE - run once, offline: python train.py"""
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC = ["tenure_months", "monthly_charges", "support_calls"]
CATEGORICAL = ["contract"]


def make_data(n: int = 2000, seed: int = 42) -> pd.DataFrame:
    """Synthetic customer data (stands in for your real CSV)."""
    rng = np.random.default_rng(seed)
    df = pd.DataFrame({
        "tenure_months": rng.integers(1, 72, n),
        "monthly_charges": rng.uniform(20, 120, n).round(2),
        "support_calls": rng.poisson(1.5, n),
        "contract": rng.choice(["month-to-month", "one-year", "two-year"], n, p=[0.5, 0.3, 0.2]),
    })
    logit = (-0.05 * df.tenure_months + 0.03 * df.monthly_charges + 0.6 * df.support_calls
             + df.contract.map({"month-to-month": 1.0, "one-year": -0.5, "two-year": -1.5}) - 1.5)
    df["churned"] = (rng.uniform(size=n) < 1 / (1 + np.exp(-logit))).astype(int)
    return df


def main() -> None:
    df = make_data()
    X, y = df[NUMERIC + CATEGORICAL], df["churned"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)

    pipeline = Pipeline([
        ("preprocess", ColumnTransformer([
            ("num", StandardScaler(), NUMERIC),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
        ])),
        ("model", LogisticRegression(max_iter=1000)),
    ])
    pipeline.fit(X_train, y_train)
    acc = accuracy_score(y_test, pipeline.predict(X_test))

    artifact = {
        "pipeline": pipeline,
        "version": "1.0.0",
        "features": NUMERIC + CATEGORICAL,
        "metrics": {"test_accuracy": round(acc, 3)},
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    Path("models").mkdir(exist_ok=True)
    joblib.dump(artifact, "models/churn_v1.joblib")
    print(f"test accuracy: {acc:.3f}")
    print("saved models/churn_v1.joblib")


if __name__ == "__main__":
    main()`;
const SCHEMAS_PY = `"""INFERENCE CODE - request/response contracts."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class CustomerFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")  # unknown fields -> 422

    tenure_months: int = Field(ge=0, le=600, description="Months as a customer")
    monthly_charges: float = Field(gt=0, le=10_000, description="Bill per month")
    support_calls: int = Field(ge=0, le=100)
    contract: Literal["month-to-month", "one-year", "two-year"]


class ChurnPrediction(BaseModel):
    will_churn: bool
    churn_probability: float
    risk_level: Literal["low", "medium", "high"]
    model_version: str`;
const POST_PY = `"""INFERENCE CODE - turn raw model output into a business answer."""
import numpy as np

THRESHOLD = 0.5  # decision threshold chosen by the business, not by sklearn


def risk_level(probability: float) -> str:
    if probability >= 0.7:
        return "high"
    if probability >= 0.4:
        return "medium"
    return "low"


def postprocess(proba_row: np.ndarray, version: str) -> dict:
    p_churn = float(proba_row[1])          # numpy.float64 -> plain float
    return {
        "will_churn": p_churn >= THRESHOLD,
        "churn_probability": round(p_churn, 3),
        "risk_level": risk_level(p_churn),
        "model_version": version,
    }`;
const MAIN_PY = `"""INFERENCE CODE - the FastAPI app: fastapi dev app/main.py"""
from contextlib import asynccontextmanager
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request

from app.postprocessing import postprocess
from app.schemas import ChurnPrediction, CustomerFeatures

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "churn_v1.joblib"


@asynccontextmanager
async def lifespan(app: FastAPI):
    artifact = joblib.load(MODEL_PATH)          # 1x at startup, not per request
    app.state.pipeline = artifact["pipeline"]
    app.state.version = artifact["version"]
    app.state.features = artifact["features"]
    print(f"loaded churn model v{artifact['version']}")
    yield
    app.state.pipeline = None                   # shutdown: release memory


app = FastAPI(title="Churn API", lifespan=lifespan)


@app.get("/health")
def health(request: Request):
    return {"status": "ok", "model_loaded": request.app.state.pipeline is not None,
            "model_version": request.app.state.version}


@app.post("/predict", response_model=ChurnPrediction)
def predict(customer: CustomerFeatures, request: Request):
    pipeline = request.app.state.pipeline
    # Preprocessing: Pydantic object -> 1-row DataFrame with the training column order
    X = pd.DataFrame([customer.model_dump()])[request.app.state.features]
    try:
        proba = pipeline.predict_proba(X)[0]    # model -> [p_stay, p_churn]
    except Exception as exc:                    # never leak a stack trace to clients
        raise HTTPException(status_code=500, detail="Prediction failed") from exc
    return postprocess(proba, request.app.state.version)`;
const TESTS_PY = `"""TEST CODE - pytest -q"""
from fastapi.testclient import TestClient

from app.main import app

GOOD = {"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4,
        "contract": "month-to-month"}


def test_health():
    with TestClient(app) as client:          # 'with' runs the lifespan
        r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["model_loaded"] is True


def test_predict_high_risk_customer():
    with TestClient(app) as client:
        r = client.post("/predict", json=GOOD)
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"will_churn", "churn_probability", "risk_level", "model_version"}
    assert 0.0 <= body["churn_probability"] <= 1.0
    assert body["risk_level"] == "high"


def test_invalid_contract_is_422():
    with TestClient(app) as client:
        r = client.post("/predict", json={**GOOD, "contract": "weekly"})
    assert r.status_code == 422


def test_extra_field_is_rejected():
    with TestClient(app) as client:
        r = client.post("/predict", json={**GOOD, "age": 30})
    assert r.status_code == 422`;

const CHURN_OUTPUTS = `GET  /health  → 200 {"status":"ok","model_loaded":true,"model_version":"1.0.0"}
POST /predict {"tenure_months":2,"monthly_charges":95.5,"support_calls":4,"contract":"month-to-month"}
     → 200 {"will_churn":true,"churn_probability":0.987,"risk_level":"high","model_version":"1.0.0"}
POST /predict {"tenure_months":60,"monthly_charges":30.0,"support_calls":0,"contract":"two-year"}
     → 200 {"will_churn":false,"churn_probability":0.006,"risk_level":"low","model_version":"1.0.0"}
POST /predict {"tenure_months":12,"monthly_charges":70.0,"support_calls":1,"contract":"one-year"}
     → 200 {"will_churn":true,"churn_probability":0.516,"risk_level":"medium","model_version":"1.0.0"}`;

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'ml-deployment-architecture',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'The Complete ML Deployment Architecture',
    summary: 'Follow one prediction through every layer: Frontend → FastAPI → Validation → Preprocessing → Model → Prediction → Postprocessing → JSON → Frontend.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-why-apis', 'training-vs-inference', 'saving-preprocessing-pipelines', 'loading-models-lifespan'],
    related: ['ml-arch-complete-implementation', 'ml-prediction-endpoint', 'ml-input-schemas', 'mlops-overview'],
    keywords: ['ml system design', 'inference pipeline', 'model serving architecture', 'end to end ml api'],
    learningObjectives: [
      'Name the eight stages a prediction request passes through and what each one is responsible for',
      'Explain which stages run once (at startup) and which run on every request',
      'Spot which stage is to blame when a prediction is wrong or an error appears',
      'Map each stage to a concrete file in a FastAPI project',
    ],
    what:
      'An **ML deployment architecture** is the full path a request travels from the moment a user clicks "Predict" until the answer appears on their screen. In a FastAPI ML service it has eight stages:\n\n1. **Frontend** — the web page / mobile app / other service that asks for a prediction.\n2. **FastAPI** — receives the HTTP request and routes it to the right Python function.\n3. **Request validation** — Pydantic checks that the input has the right fields, types and ranges.\n4. **Preprocessing pipeline** — turns the clean input into the exact numeric table the model was trained on (scaling, encoding, column order).\n5. **Trained model** — the fitted object loaded from disk (e.g. a `.joblib` file).\n6. **Prediction** — calling `predict()` / `predict_proba()` on the preprocessed data.\n7. **Postprocessing** — turns raw numbers (`array([[0.013, 0.987]])`) into a business answer (`"risk_level": "high"`).\n8. **JSON response** — FastAPI serialises the answer and sends it back to the frontend.',
    why:
      'In a notebook all eight stages are mixed together in a few cells and you are the only user. In production, thousands of strangers send messy data at the same time. Splitting the work into clear stages lets you:\n\n- **reject bad data early** (validation) instead of crashing inside the model,\n- **guarantee identical preprocessing** in training and serving (no training-serving skew),\n- **change one part without breaking the others** (a new model, a new threshold, a new frontend),\n- **debug quickly**: every error belongs to exactly one stage.',
    how:
      '**At startup (once):** the lifespan function loads the saved pipeline (preprocessing + model) into memory.\n\n**Per request:**\n1. The browser sends `POST /predict` with a JSON body.\n2. Uvicorn hands the raw HTTP request to FastAPI, which finds the matching route.\n3. FastAPI parses the JSON and Pydantic validates it against `CustomerFeatures`. Bad input → **422**, the model never runs.\n4. Your function converts the Pydantic object into a one-row `DataFrame` with the training column names.\n5. `pipeline.predict_proba(X)` runs the saved scaler/encoder and then the model.\n6. The model returns probabilities, e.g. `[0.013, 0.987]`.\n7. Postprocessing applies a threshold, a risk bucket and converts numpy types to plain Python.\n8. FastAPI validates the result against `response_model`, serialises it to JSON and returns **200**.',
    when:
      'Use this architecture for any **real-time** (online) prediction service: a user or another system waits for an answer within milliseconds to a few seconds. It is the default shape of almost every ML API.',
    whenNot:
      'If predictions are only needed once a night for a whole table (e.g. scoring all customers for a marketing email), a scheduled **batch job** that reads from and writes to a database is simpler — no web server needed. If the model takes minutes, use the job + polling pattern (see `long-running-predictions`).',
    where:
      'Fraud checks during card payments, churn scores in a CRM, product recommendations on a shop page, document classification in a back-office tool, credit decisions in a loan app — all follow this exact chain.',
    analogy:
      'A restaurant. The **customer** (frontend) gives an order to the **waiter** (FastAPI). The waiter checks the order is on the menu (**validation**). The **prep cook** washes and chops the ingredients exactly as the recipe says (**preprocessing**). The **chef** (model) cooks. The dish is **plated** nicely (postprocessing) and **served** (JSON response). The recipe was written long before service started (training).',
    explanation: [
      {
        heading: 'The eight stages and the file that owns each one',
        body: '```text\nStage                 Runs           Lives in\n--------------------  -------------  ------------------------------\n1 Frontend            per request    React/HTML/mobile app (other repo)\n2 FastAPI routing     per request    app/main.py  (@app.post)\n3 Request validation  per request    app/schemas.py (Pydantic)\n4 Preprocessing       per request    saved INSIDE the sklearn Pipeline\n5 Trained model       loaded once    models/churn_v1.joblib + lifespan\n6 Prediction          per request    pipeline.predict_proba(X)\n7 Postprocessing      per request    app/postprocessing.py\n8 JSON response       per request    response_model + FastAPI\n```\n\nTraining (`train.py`) is **not** part of the serving path at all. It runs offline and produces the artifact that stage 5 loads.',
      },
      {
        heading: 'Training path vs serving path',
        body: '- **Training path (offline, slow, rare):** raw data → clean → fit preprocessing → fit model → evaluate → save artifact.\n- **Serving path (online, fast, constant):** request → validate → *apply* the saved preprocessing → *apply* the model → postprocess → respond.\n\nThe word to notice is **apply**. Serving never calls `fit()`. If you ever see `.fit(` inside an endpoint, something is wrong.',
      },
      {
        heading: 'Where errors come from (debugging map)',
        body: '- **422** → stage 3: the client sent bad input. Read the `detail` list.\n- **500 with a `ValueError: columns are missing`** → stage 4: your DataFrame does not match the training columns.\n- **Prediction is valid JSON but nonsense** → stage 4 or 5: different preprocessing than in training, or the wrong model file.\n- **`TypeError: \'numpy.int64\' object is not iterable`** → stage 7/8: you returned a numpy value instead of a Python number.\n- **503 / model_loaded=false** → stage 5: the artifact failed to load at startup.',
      },
      {
        heading: 'What the next topics cover',
        body: 'Each stage has its own topic in this group (frontend, FastAPI layer, validation, preprocessing, trained model, prediction, postprocessing, JSON response). The last topic, **Complete Runnable Implementation**, puts them together into one tested project you can copy.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'One prediction, eight stages',
      caption: 'Click through the stages to see what each one receives and produces.',
      stages: [
        { id: 'fe', label: 'Frontend', icon: 'Monitor', color: 'sky', detail: 'The user fills a form and clicks Predict. JavaScript sends POST /predict with a JSON body.', output: '{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}' },
        { id: 'api', label: 'FastAPI', icon: 'Zap', color: 'emerald', detail: 'Uvicorn receives the HTTP request; FastAPI matches the route POST /predict and prepares the function arguments.', output: 'predict(customer=..., request=...)' },
        { id: 'val', label: 'Request validation', icon: 'ShieldCheck', color: 'violet', detail: 'Pydantic checks types, ranges and allowed categories. Bad input stops here with 422.', output: 'CustomerFeatures(tenure_months=2, ...)' },
        { id: 'pre', label: 'Preprocessing', icon: 'Filter', color: 'amber', detail: 'The input becomes a 1-row DataFrame; the saved ColumnTransformer scales numbers and one-hot encodes the contract.', output: '[[-1.65, 0.89, 2.09, 1, 0, 0]]' },
        { id: 'model', label: 'Trained model', icon: 'Brain', color: 'pink', detail: 'The LogisticRegression loaded once at startup (inside the same Pipeline object).', output: 'Pipeline(preprocess → model)' },
        { id: 'pred', label: 'Prediction', icon: 'Cpu', color: 'orange', detail: 'predict_proba returns one probability per class: [p_stay, p_churn].', output: 'array([0.013, 0.987])' },
        { id: 'post', label: 'Postprocessing', icon: 'Wand2', color: 'teal', detail: 'Apply the business threshold, add a risk level, convert numpy float to Python float, attach the model version.', output: '{"will_churn": true, "churn_probability": 0.987, "risk_level": "high"}' },
        { id: 'json', label: 'JSON response', icon: 'Braces', color: 'indigo', detail: 'FastAPI validates against response_model, serialises to JSON, returns 200. The frontend renders it.', output: 'HTTP/1.1 200 OK  {"will_churn":true,...}' },
      ],
    },
    examples: [
      {
        id: 'arch-overview-run',
        title: 'The whole chain in action (real outputs)',
        language: 'python',
        filename: 'app/main.py',
        description: 'The serving code from the complete implementation. Each comment marks the stage. The full project (training script, schemas, postprocessing, tests) is in the topic "Complete Runnable Implementation".',
        code: MAIN_PY,
        lineByLine: [
          { lines: '15-23', text: 'Stage 5: the lifespan loads the artifact ONCE before the first request and keeps it in `app.state`.' },
          { lines: '35-36', text: 'Stage 2 + 3: the route receives the body; FastAPI validates it as `CustomerFeatures` before calling the function.' },
          { lines: '39', text: 'Stage 4 (part 1): turn the validated object into a 1-row DataFrame in the training column order. The rest of preprocessing is inside the saved pipeline.' },
          { lines: '41', text: 'Stage 4 (part 2) + 6: `predict_proba` runs the saved scaler/encoder, then the model, and returns probabilities.' },
          { lines: '42-43', text: 'Unexpected model failures become a clean 500 instead of a stack trace sent to the client.' },
          { lines: '44', text: 'Stage 7 + 8: postprocess into a business answer; FastAPI checks it against `ChurnPrediction` and serialises to JSON.' },
        ],
        executionSteps: [
          'Startup: lifespan loads models/churn_v1.joblib (pipeline, version, feature list).',
          'Client sends POST /predict with a JSON body.',
          'Pydantic validates the body (422 if invalid).',
          'The body becomes a 1-row DataFrame with the training columns.',
          'pipeline.predict_proba scales + encodes + predicts → [p_stay, p_churn].',
          'postprocess() applies threshold and risk level and converts numpy → float.',
          'FastAPI validates the dict against ChurnPrediction and returns JSON with 200.',
        ],
        run: 'python train.py   # once\nfastapi dev app/main.py',
        output: CHURN_OUTPUTS,
        outputNote: 'Real responses captured with TestClient (FastAPI 0.165, scikit-learn 1.9.1).',
      },
    ],
    commonMistakes: [
      { mistake: 'Putting all eight stages into one 80-line endpoint function.', why: 'Nothing is testable on its own, and changing the threshold means touching model code.', fix: 'One responsibility per file: schemas, preprocessing (in the pipeline), postprocessing, routes.' },
      { mistake: 'Re-implementing preprocessing by hand in the API ("I scale by dividing by 100 like in the notebook").', why: 'Hand-written copies drift from what training did → silent wrong predictions (training-serving skew).', fix: 'Save the fitted preprocessing together with the model in one sklearn `Pipeline` and only call it.' },
      { mistake: 'Loading the model inside the endpoint.', why: 'Every request pays the disk-read and unpickling cost and memory spikes.', fix: 'Load once in the lifespan (see `loading-models-lifespan`).' },
    ],
    bestPractices: [
      'Draw the eight stages for every new ML API before writing code; name the file that owns each.',
      'Keep training code and inference code in separate files (or repos).',
      'Validate at the edge, transform with saved objects, postprocess with plain-Python business rules.',
      'Always return the model version with every prediction.',
    ],
    realWorld:
      'A telecom company shows a "churn risk" badge in its customer-support dashboard. When an agent opens a customer, the React page calls `POST /predict`. FastAPI validates the customer fields, the saved scikit-learn pipeline scales and encodes them, a logistic-regression model scores them, postprocessing maps 0.987 to a red "high risk" badge, and the response arrives in under 20 ms.',
    quiz: [
      { question: 'A request has `"contract": "weekly"`, which is not an allowed value. Which stage stops it?', options: ['Preprocessing', 'Request validation', 'Postprocessing', 'The model'], answer: 1, explanation: 'Pydantic validation rejects it with 422 before any ML code runs.' },
      { question: 'Which stage should run only once, at application startup?', options: ['Request validation', 'Loading the trained model', 'Postprocessing', 'JSON serialisation'], answer: 1, explanation: 'Loading the artifact is slow and the same for every request, so it happens in the lifespan.' },
      { question: 'Where should the StandardScaler fitted during training live in production?', options: ['Re-fitted on each request', 'Inside the saved Pipeline together with the model', 'Copied as numbers into the endpoint code', 'In the frontend'], answer: 1, explanation: 'Saving it inside the Pipeline guarantees the same transformation as in training.' },
      { question: 'Turning `0.987` into `"risk_level": "high"` is which stage?', options: ['Prediction', 'Preprocessing', 'Postprocessing', 'Validation'], answer: 2, explanation: 'Postprocessing turns raw model output into a business-friendly answer.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-frontend-client',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 1 — The Frontend (Who Asks for Predictions)',
    summary: 'The client that collects user input, sends it to your ML API as JSON, and displays the result — browser, mobile app or another backend.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['what-is-frontend', 'frontend-ml-communication', 'what-is-json'],
    related: ['ml-deployment-architecture', 'ml-arch-json-response', 'cors', 'ex-ml-connect-frontend'],
    keywords: ['fetch', 'javascript', 'client', 'react', 'form', 'cors'],
    learningObjectives: [
      'Describe what the frontend is responsible for in an ML system (and what it is not)',
      'Write a fetch() call that sends features as JSON and reads the prediction',
      'Handle 422 validation errors and network failures in the UI',
      'Explain why the browser needs CORS to call your API',
    ],
    what:
      'The **frontend** is whatever *calls* your ML API: a web page (HTML + JavaScript, React, Vue), a mobile app, a spreadsheet plug-in, or another backend service. It collects input from a person or system, sends it as an HTTP request with a JSON body, and shows the response.',
    why:
      'Users never talk to a model directly. The frontend turns a form ("How long has the customer been with us?") into machine-friendly JSON and turns the JSON answer back into something humans understand (a coloured badge, a chart). Keeping the model behind an API means **every** frontend — web, mobile, Excel — uses the **same** model.',
    how:
      '1. The user fills a form.\n2. JavaScript builds an object with the exact field names the API expects.\n3. `fetch()` sends `POST /predict` with header `Content-Type: application/json`.\n4. The browser first checks CORS (is this origin allowed to call that API?).\n5. The API answers with JSON. The frontend checks `response.ok`:\n   - **200** → show the prediction,\n   - **422** → show which field was wrong (from `detail[].loc`),\n   - **5xx / network error** → show "service unavailable, try again".',
    when: 'Every user-facing ML feature has one. For machine-to-machine use (a CRM calling your API nightly), the "frontend" is just another program using `httpx` or `requests`.',
    whenNot: 'The frontend must **not** contain the model, preprocessing rules, secrets (API keys for paid LLMs) or the decision threshold. Anything in the browser can be read and changed by the user.',
    where: 'React dashboards, Streamlit/Gradio demos, Flutter apps, Power BI / Excel calling a REST endpoint, Slack bots, other microservices.',
    analogy: 'The frontend is the shop counter: it takes your order and hands you the parcel. It does not make the product — the factory (API + model) does.',
    explanation: [
      {
        heading: 'Responsibilities of the frontend',
        body: '- **Collect input** with sensible widgets (dropdown for `contract`, number input with min/max for `tenure_months`).\n- **Light client-side checks** for a better user experience (the server still validates — never trust the client).\n- **Send JSON** with the exact field names and types.\n- **Display results** and **errors** clearly; show the model version in a tooltip for support teams.\n- **Never** hold secrets or business logic.',
      },
      {
        heading: 'CORS in one paragraph',
        body: 'If your page is served from `http://localhost:5500` and your API runs on `http://127.0.0.1:8000`, they are different *origins*. Browsers block such calls unless the API replies with `Access-Control-Allow-Origin`. In FastAPI you add `CORSMiddleware` with an explicit list of allowed origins. Details: `cors` (module 11) and the practice exercise `ex-ml-connect-frontend`.',
      },
    ],
    examples: [
      {
        id: 'frontend-fetch-predict',
        title: 'Calling the churn API from a web page',
        language: 'javascript',
        filename: 'predict.js',
        description: 'Plain JavaScript (no framework). Works the same inside React: put the function in an event handler.',
        code: `async function predictChurn() {
  const body = {
    tenure_months: Number(document.querySelector("#tenure").value),
    monthly_charges: Number(document.querySelector("#charges").value),
    support_calls: Number(document.querySelector("#calls").value),
    contract: document.querySelector("#contract").value, // "month-to-month" | "one-year" | "two-year"
  };
  const out = document.querySelector("#result");
  try {
    const res = await fetch("http://127.0.0.1:8000/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.status === 422) {
      // detail is a list: [{loc: ["body", "tenure_months"], msg: "..."}]
      out.textContent = data.detail.map((e) => \`\${e.loc.at(-1)}: \${e.msg}\`).join("; ");
      return;
    }
    if (!res.ok) throw new Error(data.detail ?? res.statusText);
    out.textContent = \`Churn risk: \${data.risk_level} (\${Math.round(data.churn_probability * 100)}%)\`;
  } catch (err) {
    out.textContent = "Prediction service unavailable — please try again.";
    console.error(err);
  }
}`,
        lineByLine: [
          { lines: '2-7', text: 'Build the request body with the EXACT field names the Pydantic schema expects. `Number(...)` converts text inputs to numbers.' },
          { lines: '10-14', text: '`fetch` sends a POST with a JSON body. The Content-Type header tells FastAPI to parse JSON.' },
          { lines: '16-20', text: '422 means the server rejected the input; show the field name (last item of `loc`) and message.' },
          { lines: '21', text: 'Any other non-2xx status is turned into an error.' },
          { lines: '22', text: 'Success: display the postprocessed fields — the frontend does no ML maths itself.' },
          { lines: '23-26', text: 'Network failures (API down, CORS blocked) land here.' },
        ],
        outputNote: 'Browser code — not executed in our test environment. The API side of this call is verified in the complete implementation topic.',
      },
    ],
    commonMistakes: [
      { mistake: 'Sending numbers as strings from an `<input>` (`"12"` instead of `12`).', why: 'Pydantic in lax mode converts "12" to 12, but strict schemas or lists of features may reject it, and it hides bugs.', fix: 'Convert with `Number()` and validate on the server anyway.' },
      { mistake: 'Putting an LLM/API key in frontend JavaScript.', why: 'Anyone can open DevTools and copy it.', fix: 'The frontend calls *your* FastAPI; only FastAPI holds the key.' },
      { mistake: 'Using `allow_origins=["*"]` forever.', why: 'Any website can then call your API from a visitor\'s browser.', fix: 'List the real frontend origins.' },
    ],
    bestPractices: [
      'Show a loading state while waiting; ML calls can take hundreds of milliseconds.',
      'Render validation errors next to the right form field using `detail[].loc`.',
      'Display the model version somewhere for support/debugging.',
      'Treat the frontend as untrusted — all real validation happens in FastAPI.',
    ],
    realWorld: 'A bank\'s loan officers use an internal React app. When they press "Assess", the app posts the applicant\'s fields to the FastAPI credit-risk service and renders the returned risk band and top reasons. The same API is called by the mobile app for pre-approval checks.',
    quiz: [
      { question: 'Which of these belongs in the frontend?', options: ['The decision threshold 0.5', 'The StandardScaler', 'A dropdown limiting contract to valid values', 'The OpenAI API key'], answer: 2, explanation: 'UI widgets that guide the user are frontend work. Thresholds, preprocessing and secrets live on the server.' },
      { question: 'The API returns 422. What should the UI do?', options: ['Retry the same request', 'Show the user which field is invalid', 'Show "server crashed"', 'Ignore it'], answer: 1, explanation: '422 means the input was invalid; `detail` tells you which field and why.' },
      { question: 'Why can a page on localhost:5500 fail to call an API on 127.0.0.1:8000?', options: ['Ports cannot talk to each other', 'The browser blocks cross-origin calls unless CORS allows them', 'JSON is not allowed', 'fetch only supports GET'], answer: 1, explanation: 'Different origins require the API to send CORS headers.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-fastapi-layer',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 2 — The FastAPI Layer (Routing an ML Request)',
    summary: 'What FastAPI itself does for an ML request: receive HTTP, match the route, inject the model, run validation, choose def vs async def, and return status codes.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['first-endpoint', 'post-requests', 'loading-models-lifespan'],
    related: ['ml-deployment-architecture', 'cpu-bound-inference', 'ml-model-app-state', 'health-checks'],
    keywords: ['route', 'path operation', 'app.state', 'request', 'health endpoint'],
    learningObjectives: [
      'List the jobs FastAPI performs before and after your prediction function runs',
      'Design the minimum set of endpoints for an ML service (/predict, /health, metadata)',
      'Access the loaded model from inside an endpoint',
      'Choose plain `def` for CPU-bound sklearn prediction',
    ],
    what: 'The **FastAPI layer** is the web framework part of the system: it turns an HTTP request into a call of your Python function and your return value into an HTTP response. Your ML code should not care about HTTP — FastAPI handles it.',
    why: 'Without a framework you would parse raw HTTP bytes, decode JSON, check types, write error responses and generate documentation yourself. FastAPI does all of that from type hints, so your endpoint can stay 5–10 lines long.',
    how:
      '1. **Uvicorn** (the ASGI server) accepts the TCP connection and parses HTTP.\n2. **Routing**: FastAPI compares method + path (`POST /predict`) with registered routes.\n3. **Dependency & parameter resolution**: body → Pydantic model, `Request` → gives access to `request.app.state.pipeline`.\n4. **Execution**: a plain `def` endpoint runs in a worker thread (threadpool) so CPU work does not freeze the server; an `async def` endpoint runs directly on the event loop.\n5. **Response**: the return value is validated against `response_model`, converted to JSON, sent with the status code.',
    when: 'Always — this is the shell around your model.',
    whenNot: 'Do not put heavy business logic or preprocessing code directly in route functions; call helpers instead so you can unit-test them without HTTP.',
    where: 'The `app/main.py` (or `app/api/routes/predict.py` with an `APIRouter` in bigger projects).',
    analogy: 'FastAPI is the receptionist: it greets visitors, checks their appointment, takes them to the right room (your function) and shows them out.',
    explanation: [
      {
        heading: 'Minimum endpoints of an ML API',
        body: '- `POST /predict` — one prediction (body = features).\n- `POST /predict/batch` — many rows in one call (see `batch-prediction`).\n- `GET /health` — is the process alive and is the model loaded? Used by Docker/Kubernetes and load balancers.\n- `GET /model` or `/metadata` — model name, version, training date, expected features.\n- `/docs` — free Swagger UI, extremely useful for data scientists testing the model.',
      },
      {
        heading: 'def or async def for prediction?',
        body: 'scikit-learn, XGBoost and PyTorch calls are **CPU-bound and synchronous**. Inside `async def` they would block the event loop and every other request would wait. Use plain `def` (FastAPI runs it in a threadpool) or offload explicitly. The anchor topic `cpu-bound-inference` proves this with a timing experiment.',
      },
      {
        heading: 'Getting the model into the endpoint',
        body: 'Three common options (compared in `ml-model-app-state`): `request.app.state.pipeline` (used here), a module-level global, or a dependency function `Depends(get_model)` that also lets tests swap in a fake model.',
      },
    ],
    examples: [
      {
        id: 'fastapi-layer-health',
        title: 'Route + health check from the churn service',
        language: 'python',
        filename: 'app/main.py (excerpt)',
        code: `@app.get("/health")
def health(request: Request):
    return {"status": "ok", "model_loaded": request.app.state.pipeline is not None,
            "model_version": request.app.state.version}


@app.post("/predict", response_model=ChurnPrediction)
def predict(customer: CustomerFeatures, request: Request):
    ...`,
        lineByLine: [
          { lines: '1-4', text: 'A health endpoint reports whether the model is in memory — orchestrators restart the container if it is not.' },
          { lines: '7', text: '`response_model` makes FastAPI validate and document the output.' },
          { lines: '8', text: 'Plain `def`: FastAPI runs it in the threadpool, so CPU-heavy prediction does not block other requests. `customer` comes from the JSON body; `request` gives access to `app.state`.' },
        ],
        request: 'GET http://127.0.0.1:8000/health',
        output: '{"status":"ok","model_loaded":true,"model_version":"1.0.0"}',
        outputNote: 'Real response from the complete implementation, via TestClient.',
      },
    ],
    commonMistakes: [
      { mistake: 'Declaring the prediction endpoint `async def` and calling `model.predict()` inside.', why: 'Blocks the event loop: all other requests (even /health) wait.', fix: 'Use `def`, or `await run_in_threadpool(model.predict, X)`.' },
      { mistake: 'No health endpoint.', why: 'Load balancers send traffic to containers whose model failed to load.', fix: 'Add `/health` that checks the model is loaded.' },
      { mistake: 'Returning 200 with `{"error": "..."}`.', why: 'Clients and monitoring think everything worked.', fix: 'Use proper status codes (422, 400, 503) via `HTTPException`.' },
    ],
    bestPractices: [
      'Keep route functions thin: parse → call helpers → return.',
      'Use `response_model` on every prediction endpoint.',
      'Expose `/health` and a metadata endpoint with the model version.',
      'Group ML routes with an `APIRouter(prefix="/v1")` in larger apps.',
    ],
    realWorld: 'In Kubernetes, the platform calls `/health` every few seconds. When a new container starts and the 500 MB model is still loading, health is not ready, so no traffic is routed to it until loading finishes — users never see errors during deployments.',
    quiz: [
      { question: 'Who parses the raw HTTP bytes before FastAPI sees the request?', options: ['Pydantic', 'Uvicorn', 'scikit-learn', 'The browser'], answer: 1, explanation: 'Uvicorn (the ASGI server) handles the network and HTTP parsing.' },
      { question: 'Why use plain `def` for a scikit-learn prediction endpoint?', options: ['It is required by Pydantic', 'FastAPI runs it in a threadpool so CPU work does not block the event loop', 'async def cannot return JSON', 'It loads the model faster'], answer: 1, explanation: 'Synchronous CPU work inside async def blocks every other request.' },
      { question: 'What should GET /health report in an ML API?', options: ['The training accuracy', 'Whether the process is up and the model is loaded', 'All past predictions', 'The model weights'], answer: 1, explanation: 'Health checks are used by infrastructure to decide whether to send traffic.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-request-validation',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 3 — Request Validation (The Gatekeeper)',
    summary: 'Use Pydantic to reject wrong types, impossible values, unknown categories and extra fields before any data reaches the model.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-basemodel', 'pydantic-field-constraints', 'ml-input-schemas'],
    related: ['ml-feature-validation', 'ml-categorical-features', 'validation-errors', 'ml-data-validation'],
    keywords: ['pydantic', '422', 'extra forbid', 'Literal', 'Field constraints'],
    learningObjectives: [
      'Explain why models must never receive unvalidated input',
      'Express numeric ranges, allowed categories and "no extra fields" in a schema',
      'Read a 422 error body',
    ],
    what: '**Request validation** checks every incoming request against a schema (a Pydantic model) *before* your code runs: required fields present, correct types, values in allowed ranges, categories from a fixed list.',
    why: 'A model happily multiplies any number you give it. `tenure_months = -50` or `monthly_charges = 1e9` produce a confident but meaningless prediction — no error, just a wrong business decision. Validation turns these into a clear **422** response, protects the model from garbage, and documents the contract in `/docs`.',
    how: '1. FastAPI reads the JSON body.\n2. Pydantic tries to build `CustomerFeatures(**body)`.\n3. Each field rule is checked: `int`, `ge=0`, `Literal[...]`, `extra="forbid"`.\n4. All failures are collected into one list.\n5. Any failure → FastAPI returns **422** with that list; your function is never called.',
    when: 'Every ML endpoint, always. Also for batch endpoints (validate each row) and WebSocket messages (validate manually).',
    whenNot: 'Validation is not a substitute for **data drift monitoring**: valid inputs can still be very different from training data (see `data-drift`).',
    where: '`app/schemas.py` in the churn project; the same schema can be reused in tests and client SDKs.',
    analogy: 'The bouncer at the club door checks ID before anyone gets in. Inside, nobody has to check again.',
    explanation: [
      {
        heading: 'Rules worth adding for ML inputs',
        body: '- **Ranges from the training data**: if training tenure was 1–72 months, accept 0–600 (realistic) but reject negatives.\n- **`Literal[...]` for categories**: exactly the categories the encoder knows.\n- **`extra="forbid"`**: a typo like `"tenure_month"` becomes a 422 instead of a silently missing feature.\n- **Length limits** for text and lists (protects memory and CPU).',
      },
    ],
    examples: [
      {
        id: 'arch-validation-schema',
        title: 'The churn input and output schemas',
        language: 'python',
        filename: 'app/schemas.py',
        code: SCHEMAS_PY,
        lineByLine: [
          { lines: '8', text: '`extra="forbid"`: unknown fields are rejected — catches typos in field names.' },
          { lines: '10-12', text: 'Numeric constraints: `ge` (≥), `gt` (>), `le` (≤). Values outside the range are refused.' },
          { lines: '13', text: '`Literal` = only these exact strings. Matches the categories the OneHotEncoder saw in training.' },
          { lines: '16-20', text: 'The response schema: FastAPI also validates and documents what we send back.' },
        ],
        request: 'POST /predict {"tenure_months": -1, "monthly_charges": 95.5, "support_calls": 4, "contract": "weekly"}\nPOST /predict {... valid fields ..., "age": 30}',
        output: `422 {"detail": [{"type": "greater_than_equal", "loc": ["body", "tenure_months"], "msg": "Input should be greater than or equal to 0", "input": -1, "ctx": {"ge": 0}}, {"type": "literal_error", "loc": ["body", "contract"], "msg": "Input should be 'month-to-month', 'one-year' or 'two-year'", "input": "weekly", "ctx": {"expected": "'month-to-month', 'one-year' or 'two-year'"}}]}
422 {"detail": [{"type": "extra_forbidden", "loc": ["body", "age"], "msg": "Extra inputs are not permitted", "input": 30}]}`,
        outputNote: 'Real TestClient output. Note that both errors of the first request are reported at once.',
      },
    ],
    commonMistakes: [
      { mistake: 'Accepting `features: list[float]` without length or meaning.', why: 'Clients can send 3 or 300 numbers in any order; the model cannot tell.', fix: 'Use named fields, or at least `Field(min_length=n, max_length=n)` plus documented order.' },
      { mistake: 'Using `str` for a categorical feature.', why: '"Month-to-month" (capital M) silently becomes an unknown category.', fix: 'Use `Literal[...]` or an `Enum`.' },
    ],
    bestPractices: [
      'Derive ranges and categories from the training data and store them with the model metadata.',
      'Forbid extra fields on ML input schemas.',
      'Keep the error format standard (FastAPI 422) so frontends can map errors to form fields.',
    ],
    realWorld: 'An insurance pricing API rejected a partner integration on day one: the partner sent `"age": "45 years"`. Without validation, a hand-written `float()` would have crashed with 500; with Pydantic, the partner got a precise 422 pointing at `age` and fixed it in minutes.',
    quiz: [
      { question: 'Which setting turns a misspelled field name into a 422?', options: ['`Field(gt=0)`', '`ConfigDict(extra="forbid")`', '`Literal`', '`response_model`'], answer: 1, explanation: 'With extra="forbid", unknown keys are rejected.' },
      { question: 'If validation fails, does the model run?', options: ['Yes, with default values', 'No — FastAPI returns 422 before calling the function', 'Only for numeric fields', 'Only in debug mode'], answer: 1, explanation: 'Validation happens before the endpoint function is called.' },
      { question: 'A valid request has monthly_charges = 9000 although training data only went up to 120. What catches this?', options: ['Pydantic, if you set a sensible upper bound', 'Nothing — and drift monitoring should notice many such requests', 'Both of the above can play a role', 'The model raises an error'], answer: 2, explanation: 'Validation can enforce hard limits; drift monitoring catches distribution changes within allowed limits.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-preprocessing',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 4 — The Preprocessing Pipeline at Inference Time',
    summary: 'Turn validated input into exactly the numeric table the model was trained on — by applying the saved, already-fitted transformers, never by re-coding them.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['saving-preprocessing-pipelines', 'training-serving-skew', 'feature-names-order'],
    related: ['ml-arch-trained-model', 'ml-categorical-features', 'ml-missing-values', 'model-artifacts'],
    keywords: ['ColumnTransformer', 'Pipeline', 'StandardScaler', 'OneHotEncoder', 'training-serving skew', 'transform'],
    learningObjectives: [
      'Explain what preprocessing does at inference time and why it must match training',
      'Convert a Pydantic object into a correctly named DataFrame',
      'Predict what happens with missing columns, reordered columns and unseen categories',
    ],
    what: '**Preprocessing** converts human-readable input (`contract = "two-year"`, `monthly_charges = 95.5`) into the numbers the model expects (`[..., 0.89, 0, 0, 1]`): scaling numeric columns, one-hot encoding categories, filling missing values, selecting columns in the right order. At inference time you only **apply** (`transform`) transformers that were **fitted** during training.',
    why: 'A model learned patterns on *scaled, encoded* data. Feed it raw values and it sees nonsense. Worse, if you scale with *different* numbers (e.g. compute the mean of the current request), predictions are silently wrong. This mismatch is called **training-serving skew** and is one of the most common ML production bugs.',
    how: '1. The validated Pydantic object becomes a dict (`model_dump()`).\n2. The dict becomes a **1-row DataFrame** with the training column names.\n3. `ColumnTransformer` picks columns **by name**, runs `StandardScaler.transform` (using the training mean/std) and `OneHotEncoder.transform` (using the training categories).\n4. The resulting numeric matrix is passed to the model — all inside one `pipeline.predict_proba(X)` call.',
    when: 'Any time the model was trained on transformed features — almost always for tabular models.',
    whenNot: 'Never call `fit` or `fit_transform` at inference time. Never compute statistics from the incoming request(s).',
    where: 'Inside the saved scikit-learn `Pipeline` in `models/churn_v1.joblib`; the API only builds the DataFrame.',
    analogy: 'A translator who learned a dictionary during training. At serving time she uses the same dictionary — she does not invent new translations for each sentence.',
    explanation: [
      {
        heading: 'Experiments with the real churn pipeline',
        body: 'We fed the saved pipeline some tricky inputs (output below):\n\n- **Missing column** → sklearn raises `ValueError: columns are missing` → a 500 if you do not validate first.\n- **Columns in a different order** → same result, because `ColumnTransformer` selects by **name** when given a DataFrame. (With a plain numpy array, order would matter!)\n- **Unseen category** `"weekly"` → no crash because the encoder was built with `handle_unknown="ignore"`, but the prediction (0.952) is based on *no contract information at all*. That is why we also restrict categories in the Pydantic schema.',
      },
      {
        heading: 'DataFrame vs numpy array',
        body: 'Prefer a DataFrame with named columns. Numpy arrays carry no names — if a teammate reorders fields in the schema, a numpy-based endpoint silently feeds monthly charges into the tenure slot.',
      },
    ],
    examples: [
      {
        id: 'arch-preprocessing-experiments',
        title: 'What the saved pipeline does with tricky input',
        language: 'python',
        filename: 'preprocessing_demo.py',
        code: `import joblib
import pandas as pd

art = joblib.load("models/churn_v1.joblib")
pipe = art["pipeline"]
row = {"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}

X = pd.DataFrame([row])                      # 1 row, named columns
print("predict_proba ->", repr(pipe.predict_proba(X)))

# missing column
try:
    pipe.predict_proba(pd.DataFrame([{k: v for k, v in row.items() if k != "contract"}]))
except Exception as e:
    print(type(e).__name__, ":", e)

# column order different -> ColumnTransformer selects by name
X2 = pd.DataFrame([row])[["contract", "support_calls", "monthly_charges", "tenure_months"]]
print("reordered columns ->", pipe.predict_proba(X2).round(3))

# unseen category
print("unseen category ->", pipe.predict_proba(pd.DataFrame([{**row, "contract": "weekly"}])).round(3))`,
        lineByLine: [
          { lines: '4-5', text: 'Load the artifact saved by train.py; the pipeline contains the fitted ColumnTransformer + model.' },
          { lines: '8-9', text: 'A list with one dict → a DataFrame with one row. predict_proba returns a 2-D array: one row, one column per class.' },
          { lines: '12-15', text: 'Dropping a column makes sklearn raise ValueError — validate inputs so this never reaches the model.' },
          { lines: '18-19', text: 'Reordering columns gives the same probabilities because columns are selected by name.' },
          { lines: '22', text: 'An unseen category does not crash (handle_unknown="ignore") but the encoder outputs all zeros for it.' },
        ],
        run: 'python preprocessing_demo.py',
        output: `predict_proba -> array([[0.01283735, 0.98716265]])
ValueError : columns are missing: {'contract'}
reordered columns -> [[0.013 0.987]]
unseen category -> [[0.048 0.952]]`,
        outputNote: 'Real output (scikit-learn 1.9.1).',
      },
    ],
    commonMistakes: [
      { mistake: 'Fitting a new scaler in the endpoint: `StandardScaler().fit_transform(X)`.', why: 'With one row, mean = the value itself → every scaled value is 0 → constant predictions.', fix: 'Use the fitted scaler saved with the model (inside the Pipeline).' },
      { mistake: 'Saving only the model, then re-writing encoding rules by hand in the API.', why: 'Category order or scaling constants differ → skew.', fix: 'Save the whole Pipeline (see `saving-preprocessing-pipelines`).' },
      { mistake: 'Passing a numpy array built from `model_dump().values()`.', why: 'Dict order follows the schema, which may differ from training order.', fix: 'Build a DataFrame and select `artifact["features"]` explicitly.' },
    ],
    bestPractices: [
      'Put all preprocessing in one sklearn `Pipeline`/`ColumnTransformer` and save it with the model.',
      'Store the feature list in the artifact and select it explicitly: `df[features]`.',
      'Use `handle_unknown="ignore"` as a safety net, plus strict categories in the schema.',
      'Write a test that compares an API prediction with a notebook prediction for the same row.',
    ],
    realWorld: 'A team shipped a house-price model whose notebook used `np.log1p(area)`. The API developer forgot the log. Prices for big houses came out 100× too high — no errors anywhere. Moving the log into a `FunctionTransformer` inside the saved pipeline fixed it permanently.',
    quiz: [
      { question: 'What should happen to a StandardScaler at inference time?', options: ['fit on the request', 'fit_transform on the request', 'transform only, with training statistics', 'It is not needed'], answer: 2, explanation: 'The scaler learned mean/std during training; inference just applies them.' },
      { question: 'You give a ColumnTransformer a DataFrame with columns in a different order. Result?', options: ['Error', 'Wrong predictions', 'Same predictions — columns are selected by name', 'Random'], answer: 2, explanation: 'With DataFrames, ColumnTransformer selects columns by name.' },
      { question: 'An unseen category with `handle_unknown="ignore"`...', options: ['crashes', 'is encoded as all zeros and still gets a prediction', 'is replaced by the most common category', 'is sent back as 422 automatically'], answer: 1, explanation: 'The one-hot columns are all zero; the model predicts without that information — validate categories in the schema.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-trained-model',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 5 — The Trained Model Artifact in Memory',
    summary: 'The fitted model object: where it comes from, how it is loaded once at startup, how big and how fast it is, and what metadata travels with it.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['saving-models-joblib', 'loading-models-lifespan', 'model-metadata'],
    related: ['why-not-load-per-request', 'ml-memory-management', 'model-artifact-management', 'model-versioning'],
    keywords: ['joblib', 'artifact', 'lifespan', 'app.state', 'model size', 'load time'],
    learningObjectives: [
      'Describe what is inside a saved model artifact',
      'Measure load time vs prediction time and explain why loading happens once',
      'Store model + metadata together',
    ],
    what: 'The **trained model** is the object produced by `fit()` during training — learned coefficients, trees or neural-network weights — saved to a file (the **artifact**) and loaded into the API process\'s memory. In our project the artifact is a dict holding the whole pipeline plus metadata: version, feature list, metrics, training date.',
    why: 'Training may take hours; inference must take milliseconds. Saving the fitted object lets the API reuse the learning without re-training. Loading it **once** keeps every request fast.',
    how: '1. `train.py` calls `joblib.dump(artifact, "models/churn_v1.joblib")`.\n2. The Docker image (or server) contains that file.\n3. At startup the lifespan calls `joblib.load` and stores pieces in `app.state`.\n4. Every request reuses the same in-memory object. The object is **read-only** during serving, so many threads can use it safely.',
    when: 'Every ML API. For huge models (GBs) consider memory per worker (`workers-model-memory`) and dedicated serving tools.',
    whenNot: 'Do not load artifacts from untrusted sources: joblib/pickle files can execute code when loaded (see `pickle-for-models`).',
    where: '`models/` folder, an S3 bucket, or a model registry such as MLflow (`mlflow-model-registry`).',
    analogy: 'A trained chef. Training = years of cooking school. Serving = the chef is already in the kitchen; you don\'t send him back to school for every order.',
    explanation: [
      {
        heading: 'Real numbers: load once, predict many times',
        body: 'We saved a 200-tree RandomForest (20 000 rows, 20 features). Output below: the file is **44 MB**, `joblib.load` takes **~110 ms**, a single prediction with the loaded model **~63 ms** (this forest uses all cores, which adds overhead for one row). Loading per request would add the load time to *every* call and allocate 44 MB per request — under load this means seconds of latency and out-of-memory crashes. Bigger models (deep learning, GBs) take many seconds to load.',
      },
      {
        heading: 'What to keep with the model',
        body: '- `version` — returned with every prediction.\n- `features` — exact column names/order.\n- `metrics` — so `/model` can show test accuracy.\n- `trained_at`, library versions — to debug "it worked last month".',
      },
    ],
    examples: [
      {
        id: 'arch-model-load-timing',
        title: 'How big and how slow is loading a model?',
        language: 'python',
        filename: 'load_timing.py',
        code: `import os, time, joblib, numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier

X, y = make_classification(n_samples=20_000, n_features=20, random_state=0)
rf = RandomForestClassifier(n_estimators=200, random_state=0, n_jobs=-1).fit(X, y)
joblib.dump(rf, "rf.joblib")
print(f"file size: {os.path.getsize('rf.joblib') / 1e6:.1f} MB")

t = time.perf_counter(); model = joblib.load("rf.joblib"); load_ms = (time.perf_counter() - t) * 1000
t = time.perf_counter(); model.predict(X[:1]); pred_ms = (time.perf_counter() - t) * 1000
print(f"joblib.load: {load_ms:.0f} ms")
print(f"predict 1 row (model already loaded): {pred_ms:.0f} ms")`,
        lineByLine: [
          { lines: '5-7', text: 'Train and save a realistic 200-tree forest.' },
          { lines: '10', text: 'Measure the cost of loading the artifact from disk.' },
          { lines: '11', text: 'Measure the cost of one prediction with the model already in memory.' },
        ],
        run: 'python load_timing.py',
        output: `file size: 44.3 MB
joblib.load: 110 ms
predict 1 row (model already loaded): 63 ms`,
        outputNote: 'Real output on a 4-core sandbox; your timings will differ.',
      },
    ],
    commonMistakes: [
      { mistake: 'Relative paths like `joblib.load("model.joblib")`.', why: 'Works only when you start the server from that folder.', fix: 'Build paths from `Path(__file__).resolve().parent`.' },
      { mistake: 'Mutating the model during requests (e.g. `partial_fit`).', why: 'Concurrent requests see half-updated weights.', fix: 'Treat the loaded model as read-only; retrain offline.' },
    ],
    bestPractices: [
      'Load in the lifespan; fail fast at startup if the file is missing.',
      'Save model + preprocessing + metadata as one artifact.',
      'Version artifact filenames (`churn_v1.joblib`) and never overwrite a released version.',
    ],
    realWorld: 'A recommendation API loaded a 1.2 GB model per request during a demo and fell over at 5 users. Moving the load to startup made every request ~40 ms and the same box served hundreds of users.',
    quiz: [
      { question: 'Why is the model loaded in the lifespan?', options: ['Pydantic requires it', 'Loading is slow and identical for every request', 'Models cannot be loaded in functions', 'To retrain it'], answer: 1, explanation: 'Pay the cost once, reuse the in-memory object for every request.' },
      { question: 'Is it safe for many threads to call `predict` on the same sklearn model?', options: ['Yes, prediction does not modify the model', 'No, never', 'Only with async def', 'Only for linear models'], answer: 0, explanation: 'Read-only prediction is safe; never modify the model while serving.' },
      { question: 'Which is NOT useful metadata to save with the model?', options: ['Version', 'Feature list', 'The user\'s browser name', 'Training date'], answer: 2, explanation: 'Metadata describes the model, not the clients.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-prediction',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 6 — Making the Prediction (predict vs predict_proba)',
    summary: 'Call the model correctly: 2-D input, predict vs predict_proba vs decision_function, classes_ order, and what the raw output looks like.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['ml-inference', 'prediction-probabilities'],
    related: ['ml-arch-postprocessing', 'regression-prediction-outputs', 'confidence-scores-limitations', 'cpu-bound-inference'],
    keywords: ['predict', 'predict_proba', 'classes_', '2D array', 'numpy'],
    learningObjectives: [
      'Pass correctly shaped input (rows × features) to a model',
      'Choose predict, predict_proba or decision_function',
      'Map probability columns to labels with `classes_`',
    ],
    what: 'The **prediction** step is the single line where the model does its work: `pipeline.predict(X)` (labels/values) or `pipeline.predict_proba(X)` (probabilities per class). Its output is a **numpy array**, not a Python list or dict.',
    why: 'This is the whole point of the service — but details matter: wrong input shape crashes, misreading column order flips the meaning of probabilities, and numpy types break JSON serialisation.',
    how: '1. Input must be **2-D**: rows × features. One prediction = one row (`DataFrame([row])` or `[[...]]`).\n2. `predict` → `array([1])` (dtype int64).\n3. `predict_proba` → `array([[0.013, 0.987]])`: one row, one column per class, in the order of `model.classes_` (`[0 1]`).\n4. Take row 0 → `[p_stay, p_churn]` and hand it to postprocessing.',
    when: 'Use `predict_proba` whenever the business needs a *risk* or wants to choose its own threshold; `predict` for regression or when only the label matters.',
    whenNot: 'Some models (e.g. `SVC` without calibration) have no `predict_proba`; use `decision_function` or wrap them in `CalibratedClassifierCV` (see `serving-knn-svm`).',
    where: 'One line in the endpoint, or in a `services/predictor.py` module.',
    analogy: 'Asking a weather expert: `predict` = "it will rain"; `predict_proba` = "80% chance of rain" — far more useful for deciding whether to cancel the picnic.',
    explanation: [
      {
        heading: 'Real raw outputs',
        body: '```text\npredict       -> array([1])   (type numpy.int64)\npredict_proba -> array([[0.01283735, 0.98716265]])\nclasses_      -> [0 1]\n```\nColumn 1 of `predict_proba` is the probability of class `classes_[1]` = 1 = "churned". Always look at `classes_` — for string labels like `["ham", "spam"]` the order is alphabetical, not the order you think.',
      },
      {
        heading: 'Batch is cheaper than a loop',
        body: 'Calling the model once with 1000 rows is much faster than 1000 calls with 1 row (vectorised numpy code, less Python overhead). See `batch-prediction`.',
      },
    ],
    examples: [
      {
        id: 'arch-raw-prediction',
        title: 'Raw model outputs',
        language: 'python',
        filename: 'raw_outputs.py',
        code: `import joblib
import pandas as pd

pipe = joblib.load("models/churn_v1.joblib")["pipeline"]
X = pd.DataFrame([{"tenure_months": 2, "monthly_charges": 95.5,
                   "support_calls": 4, "contract": "month-to-month"}])
print("predict ->", repr(pipe.predict(X)), type(pipe.predict(X)[0]))
print("predict_proba ->", repr(pipe.predict_proba(X)))
print("classes_ ->", pipe.classes_)`,
        lineByLine: [
          { lines: '5-6', text: 'One row as a DataFrame — the model always wants 2-D input.' },
          { lines: '7', text: '`predict` returns an array of labels; the element type is numpy.int64, not int.' },
          { lines: '8', text: '`predict_proba` returns shape (1, 2).' },
          { lines: '9', text: '`classes_` tells you which column belongs to which class.' },
        ],
        output: `predict -> array([1]) <class 'numpy.int64'>
predict_proba -> array([[0.01283735, 0.98716265]])
classes_ -> [0 1]`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      { mistake: 'Passing a 1-D list: `model.predict([2, 95.5, 4])`.', why: 'sklearn raises "Expected 2D array".', fix: 'Wrap in another list or use a 1-row DataFrame.' },
      { mistake: 'Assuming column 1 of predict_proba is "the positive class" for string labels.', why: 'Columns follow sorted `classes_`.', fix: 'Use `list(model.classes_).index("spam")`.' },
      { mistake: 'Returning `model.predict(X)[0]` directly.', why: 'numpy.int64 is not JSON-serialisable by FastAPI → 500.', fix: 'Convert: `int(...)`, `float(...)`, `.tolist()` (next stages).' },
    ],
    bestPractices: [
      'Prefer `predict_proba` for classifiers and let postprocessing apply the threshold.',
      'Keep the prediction call in one small function you can unit-test.',
      'Wrap unexpected model exceptions into a clean 500 and log them.',
    ],
    realWorld: 'A fraud team uses `predict_proba` so that the payment service can block above 0.95, ask for 2-factor authentication between 0.7 and 0.95, and approve below — three actions from one model output.',
    quiz: [
      { question: 'Shape of `predict_proba` for 5 rows and 3 classes?', options: ['(3, 5)', '(5,)', '(5, 3)', '(15,)'], answer: 2, explanation: 'One row per input row, one column per class.' },
      { question: 'How do you know which probability column is "spam"?', options: ['It is always the last', 'Look at `model.classes_`', 'It is always the first', 'Look at the training CSV'], answer: 1, explanation: '`classes_` defines the column order.' },
      { question: 'Why is a 1-row DataFrame preferred over a plain list?', options: ['It is faster', 'Column names let the pipeline select features correctly', 'Lists are not allowed', 'JSON requires it'], answer: 1, explanation: 'Named columns protect against order mistakes.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-postprocessing',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 7 — Postprocessing: From Numbers to Business Answers',
    summary: 'Apply thresholds, labels, risk buckets, rounding and type conversion so the response is useful, honest and JSON-safe.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['ml-arch-prediction', 'prediction-probabilities'],
    related: ['ml-arch-json-response', 'confidence-scores-limitations', 'ml-response-schemas'],
    keywords: ['threshold', 'risk level', 'label mapping', 'numpy to python', 'rounding'],
    learningObjectives: [
      'Separate business rules (thresholds, buckets) from the model',
      'Convert numpy values to plain Python types',
      'Unit-test postprocessing without a model or server',
    ],
    what: '**Postprocessing** is the code that runs after the model and before the response: it maps class ids to names, applies the decision threshold, groups probabilities into risk levels, rounds numbers, clips impossible values (e.g. negative prices from a regressor) and converts numpy types to Python types.',
    why: '`array([0.013, 0.987])` means nothing to a support agent. And the threshold (0.5? 0.3?) is a **business decision** — catching more churners costs more retention offers — so it should be changeable without retraining. Keeping these rules in a small separate module makes them visible, testable and easy to tune.',
    how: '1. Take the probability row from stage 6.\n2. `float(proba[1])` → plain Python float.\n3. Compare with `THRESHOLD` → `will_churn`.\n4. Bucket into low / medium / high.\n5. Round for readability and add the model version.\n6. Return a dict that matches the response schema.',
    when: 'Always for classifiers; for regressors, at least type conversion, rounding and clipping to valid ranges.',
    whenNot: 'Do not hide uncertainty: if the model is unsure (0.51), say "medium" instead of a confident "will churn".',
    where: '`app/postprocessing.py` in the churn project.',
    analogy: 'A doctor reading lab numbers and telling you "your cholesterol is slightly high — change your diet" instead of handing you a printout of raw values.',
    explanation: [
      {
        heading: 'Thresholds are a business choice',
        body: 'Lowering the threshold from 0.5 to 0.3 flags more customers as churners (higher recall, more false alarms). Decide with the business using precision/recall on validation data, store the value in config, and log which threshold produced each prediction.',
      },
    ],
    examples: [
      {
        id: 'arch-postprocessing-module',
        title: 'The churn postprocessing module',
        language: 'python',
        filename: 'app/postprocessing.py',
        code: POST_PY,
        lineByLine: [
          { lines: '4', text: 'The threshold is a named constant (in real apps: from settings) — not hidden inside the model.' },
          { lines: '7-12', text: 'Risk buckets: a human-friendly summary of the probability.' },
          { lines: '16', text: '`float(...)` converts numpy.float64 to a plain Python float — safe for JSON.' },
          { lines: '17-22', text: 'Return a plain dict matching the ChurnPrediction response schema.' },
        ],
        output: `postprocess(array([0.013, 0.987]), "1.0.0")
→ {"will_churn": true, "churn_probability": 0.987, "risk_level": "high", "model_version": "1.0.0"}
postprocess for probability 0.516 → risk_level "medium", will_churn true`,
        outputNote: 'Values taken from the real /predict responses of the complete implementation.',
      },
    ],
    commonMistakes: [
      { mistake: 'Hard-coding `if proba > 0.5` inside the endpoint.', why: 'Changing it later means hunting through route code.', fix: 'One named constant/setting in the postprocessing module.' },
      { mistake: 'Returning probabilities with 16 decimals.', why: 'False precision; noisy logs.', fix: 'Round to 3 decimals for display (keep full precision in logs if needed).' },
    ],
    bestPractices: [
      'Keep postprocessing pure (no I/O) so it is trivially unit-testable.',
      'Return both the decision and the probability.',
      'Clip regressor outputs to valid ranges and document it.',
    ],
    realWorld: 'A hospital readmission model returns probabilities; postprocessing maps them to "routine / follow-up call / nurse visit" bands agreed with clinicians. When capacity changed, the bands were adjusted in a config file the same day — the model did not change.',
    quiz: [
      { question: 'Who should own the decision threshold?', options: ['The model', 'The frontend', 'The business, implemented in postprocessing/config', 'Pydantic'], answer: 2, explanation: 'It reflects business costs, so keep it configurable on the server.' },
      { question: 'Why `float(proba[1])`?', options: ['To round it', 'To convert numpy.float64 to a plain Python float', 'To make it a string', 'It is required by sklearn'], answer: 1, explanation: 'Plain Python types serialise cleanly to JSON.' },
      { question: 'A regressor predicts a price of -120. Best postprocessing?', options: ['Return it', 'Clip to 0 and log it', 'Return 500', 'Retrain on the fly'], answer: 1, explanation: 'Clip impossible values and log them for investigation.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-json-response',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Stage 8 — The JSON Response (and the numpy Trap)',
    summary: 'Design a stable response schema, let FastAPI validate it, and avoid the classic crash when returning numpy values.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['response-model', 'what-is-json', 'ml-arch-postprocessing'],
    related: ['ml-response-schemas', 'fastapi-serialization', 'ml-arch-frontend-client'],
    keywords: ['response_model', 'serialization', 'numpy int64', 'tolist', 'JSON'],
    learningObjectives: [
      'Design a response schema that frontends can rely on',
      'Explain and fix "numpy.int64 object is not iterable" errors',
      'Use response_model to validate outputs',
    ],
    what: 'The **JSON response** is what the client finally receives: a status code plus a JSON body such as `{"will_churn": true, "churn_probability": 0.987, "risk_level": "high", "model_version": "1.0.0"}`. FastAPI turns your returned dict/model into JSON and validates it against `response_model`.',
    why: 'Frontends, mobile apps and other teams write code against this shape. A stable, documented, validated response is a **contract** — breaking it breaks every client.',
    how: '1. Your function returns a dict or Pydantic object.\n2. FastAPI validates it against `response_model` (wrong output → 500, so *you* notice, not the client).\n3. `jsonable_encoder` converts it to JSON-compatible types.\n4. The body is sent with `Content-Type: application/json`.',
    when: 'Every endpoint.',
    whenNot: 'For files (CSV, images, Excel) return a `Response`/`StreamingResponse` instead (see `csv-batch-inference`).',
    where: 'The `ChurnPrediction` schema in `app/schemas.py`.',
    analogy: 'A standard parcel label: every courier knows where to look for the address, so the label format must not change randomly.',
    explanation: [
      {
        heading: 'The numpy trap — real errors',
        body: 'We returned raw numpy values from endpoints. FastAPI cannot serialise them and the request crashes with a 500:\n\n```text\n/int64  -> ValueError [TypeError("\'numpy.int64\' object is not iterable"), ...]\n/array  -> ValueError [TypeError(\'cannot convert dictionary update sequence element #0 to a sequence\'), ...]\n/fixed  -> 200 {"prediction": 1, "proba": [0.013, 0.987]}\n```\nFix: `int(x)`, `float(x)`, `array.tolist()`. (Note: `numpy.float64` happens to work because it subclasses Python `float`, but `float32`, `int64` and arrays do not — convert everything explicitly.)',
      },
      {
        heading: 'A good ML response contains',
        body: '- the **decision** (`will_churn`) and the **score** (`churn_probability`),\n- a **human-friendly** summary (`risk_level`),\n- the **model version**,\n- optionally a `request_id` for support and logs.',
      },
    ],
    examples: [
      {
        id: 'arch-numpy-json-trap',
        title: 'Returning numpy values vs plain Python values',
        language: 'python',
        filename: 'numpy_trap.py',
        code: `import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.testclient import TestClient

pipe = joblib.load("models/churn_v1.joblib")["pipeline"]
X = pd.DataFrame([{"tenure_months": 2, "monthly_charges": 95.5,
                   "support_calls": 4, "contract": "month-to-month"}])
app = FastAPI()


@app.get("/int64")
def a():
    return {"prediction": pipe.predict(X)[0]}            # numpy.int64


@app.get("/array")
def b():
    return {"proba": pipe.predict_proba(X)[0]}           # numpy array


@app.get("/fixed")
def c():
    return {"prediction": int(pipe.predict(X)[0]),
            "proba": pipe.predict_proba(X)[0].round(3).tolist()}


client = TestClient(app)
for p in ["/int64", "/array", "/fixed"]:
    try:
        r = client.get(p); print(p, r.status_code, r.json())
    except Exception as e:
        print(p, type(e).__name__, str(e)[:200])`,
        lineByLine: [
          { lines: '12-14', text: 'Returning a numpy.int64 → FastAPI cannot encode it.' },
          { lines: '17-19', text: 'Returning a numpy array → also fails.' },
          { lines: '22-25', text: 'Convert explicitly: `int()` for scalars, `.tolist()` for arrays.' },
          { lines: '28-33', text: 'TestClient re-raises server exceptions by default, so we catch and print them.' },
        ],
        output: `/int64 ValueError [TypeError("'numpy.int64' object is not iterable"), TypeError('vars() argument must have __dict__ attribute')]
/array ValueError [TypeError('cannot convert dictionary update sequence element #0 to a sequence'), TypeError('vars() argument must have __dict__ attribute')]
/fixed 200 {'prediction': 1, 'proba': [0.013, 0.987]}`,
        outputNote: 'Real output (FastAPI 0.165). A real client would see HTTP 500 for the first two.',
      },
    ],
    commonMistakes: [
      { mistake: 'Returning numpy values.', why: 'Serialisation fails → 500.', fix: 'Convert to int/float/list in postprocessing.' },
      { mistake: 'Changing field names in a new model version.', why: 'Breaks every client silently.', fix: 'Keep the schema stable; add fields instead of renaming; version the API (`/v2`) for breaking changes.' },
    ],
    bestPractices: [
      'Always declare `response_model` for prediction endpoints.',
      'Include `model_version` in every response.',
      'Return errors with proper status codes, never 200 + error text.',
    ],
    realWorld: 'A partner integration parsed `"probability"` from a fraud API. A new model release renamed it to `"score"`, and the partner\'s system treated every payment as risk 0 for a day. Since then the team freezes response schemas and runs contract tests in CI.',
    quiz: [
      { question: 'Returning `{"pred": model.predict(X)[0]}` leads to...', options: ['200 with the number', '500 because numpy.int64 is not serialisable', '422', 'A string "1"'], answer: 1, explanation: 'FastAPI cannot encode numpy integers; convert with int().' },
      { question: 'What does `response_model` add?', options: ['Faster predictions', 'Output validation and documentation', 'Authentication', 'Caching'], answer: 1, explanation: 'It validates and documents the response shape.' },
      { question: 'Best way to convert a numpy array of probabilities?', options: ['str(array)', 'array.tolist()', 'dict(array)', 'json.dumps(array)'], answer: 1, explanation: '`.tolist()` gives plain Python floats.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'ml-arch-complete-implementation',
    moduleId: 'm18',
    groupId: 'm18-architecture',
    title: 'Complete Runnable Implementation: Churn Prediction API',
    summary: 'A full, tested project — training script, schemas, lifespan loading, preprocessing pipeline, postprocessing and pytest tests — verified end to end.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    prerequisites: ['ml-deployment-architecture', 'ml-arch-preprocessing', 'ml-arch-postprocessing', 'testclient'],
    related: ['ml-prediction-endpoint', 'docker-ml-api', 'ml-cicd', 'csv-batch-inference'],
    keywords: ['end to end', 'project', 'train.py', 'pytest', 'churn'],
    learningObjectives: [
      'Build and run a complete ML API project from training to tests',
      'Organise code into training, schemas, postprocessing, app and tests',
      'Verify the whole chain with TestClient and pytest',
    ],
    what: 'A complete, copy-and-run project that implements all eight stages for a **customer churn** model (will a customer cancel their subscription?). It contains:\n\n```text\nchurn-api/\n├── train.py              # TRAINING code (offline)\n├── models/churn_v1.joblib  # artifact created by train.py\n├── app/\n│   ├── __init__.py\n│   ├── schemas.py        # stage 3: request/response contracts\n│   ├── postprocessing.py # stage 7: business rules\n│   └── main.py           # stages 2,4,5,6,8: FastAPI + lifespan\n└── tests/\n    ├── __init__.py\n    └── test_api.py       # pytest + TestClient\n```',
    why: 'Reading about stages is not the same as wiring them together. This project is a template you can adapt to your own dataset: replace `make_data()` with your CSV and the schema with your features.',
    how: '1. `pip install fastapi[standard] scikit-learn pandas joblib pytest`\n2. `python train.py` → trains a scikit-learn Pipeline (StandardScaler + OneHotEncoder + LogisticRegression) and saves it with metadata.\n3. `fastapi dev app/main.py` → open http://127.0.0.1:8000/docs and try `/predict`.\n4. `pytest -q` → 4 tests check health, a real prediction, invalid category and extra field.',
    when: 'As a starting template for any tabular classification API.',
    whenNot: 'For deep-learning or LLM models the structure is the same, but loading and prediction code change (see the model-types group).',
    where: 'Copy it into your own repo; add Docker (`docker-ml-api`) and CI (`ml-cicd`) next.',
    explanation: [
      {
        heading: 'Training code vs inference code',
        body: '- **Training (train.py)**: generates/loads data, fits the pipeline, evaluates, saves `models/churn_v1.joblib`. Runs on your laptop or a training job. Imports sklearn estimators and metrics.\n- **Inference (app/)**: never calls `fit`, only `joblib.load` and `predict_proba`. Runs in the server.\n\nThe only thing they share is the **artifact file** (and the feature names stored inside it).',
      },
      {
        heading: 'Windows notes',
        body: 'All commands work in PowerShell inside a virtual environment (`.venv\\Scripts\\activate`). Run them from the `churn-api` folder so `app` is importable. Training this model takes about a second on any laptop CPU — no GPU needed.',
      },
    ],
    examples: [
      {
        id: 'arch-full-train',
        title: '1. TRAINING CODE — train.py',
        language: 'python',
        filename: 'train.py',
        description: 'Synthetic data stands in for your real CSV so the project runs anywhere. The whole preprocessing + model is one Pipeline.',
        code: TRAIN_PY,
        lineByLine: [
          { lines: '15-16', text: 'The feature lists — saved inside the artifact so the API uses the same names.' },
          { lines: '19-31', text: '`make_data` creates realistic customer rows with a known churn pattern (replace with `pd.read_csv`).' },
          { lines: '37', text: 'Hold out 20% for an honest test score; `stratify=y` keeps the churn ratio equal in both parts.' },
          { lines: '39-45', text: 'Preprocessing and model in ONE Pipeline: scale numbers, one-hot encode contract (ignoring unknown categories), then logistic regression.' },
          { lines: '49-55', text: 'The artifact is a dict: pipeline + version + features + metrics + training time.' },
          { lines: '56-57', text: 'Save to models/churn_v1.joblib — the only thing the API needs from training.' },
        ],
        run: 'python train.py',
        output: `test accuracy: 0.790
saved models/churn_v1.joblib`,
        outputNote: 'Real output.',
      },
      {
        id: 'arch-full-schemas',
        title: '2. INFERENCE CODE — app/schemas.py',
        language: 'python',
        filename: 'app/schemas.py',
        code: SCHEMAS_PY,
        lineByLine: [
          { lines: '7-13', text: 'Input contract with ranges, a fixed category list and no extra fields.' },
          { lines: '16-20', text: 'Output contract — the frontend relies on these four fields.' },
        ],
      },
      {
        id: 'arch-full-post',
        title: '3. INFERENCE CODE — app/postprocessing.py',
        language: 'python',
        filename: 'app/postprocessing.py',
        code: POST_PY,
        lineByLine: [
          { lines: '4', text: 'Business threshold.' },
          { lines: '15-22', text: 'Raw probability row → business answer with plain Python types.' },
        ],
      },
      {
        id: 'arch-full-main',
        title: '4. INFERENCE CODE — app/main.py',
        language: 'python',
        filename: 'app/main.py',
        code: MAIN_PY,
        lineByLine: [
          { lines: '12', text: 'Absolute path to the artifact, independent of the folder you start the server from.' },
          { lines: '15-23', text: 'Lifespan: load once at startup, release at shutdown.' },
          { lines: '29-32', text: 'Health endpoint for monitoring and orchestrators.' },
          { lines: '35-44', text: 'The prediction endpoint: validate → DataFrame → predict_proba → postprocess.' },
        ],
        executionSteps: [
          'fastapi dev starts Uvicorn, which imports app.main and runs the lifespan: the artifact is loaded and "loaded churn model v1.0.0" is printed.',
          'POST /predict arrives; FastAPI validates the body as CustomerFeatures.',
          'A 1-row DataFrame with the stored feature order is built.',
          'predict_proba applies the saved preprocessing and model.',
          'postprocess builds the answer; FastAPI validates it against ChurnPrediction and returns 200 JSON.',
        ],
        run: 'fastapi dev app/main.py',
        request: 'POST http://127.0.0.1:8000/predict\nContent-Type: application/json\n\n{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}',
        output: CHURN_OUTPUTS,
        outputNote: 'Real responses (TestClient, which runs the same ASGI app as Uvicorn).',
      },
      {
        id: 'arch-full-tests',
        title: '5. TEST CODE — tests/test_api.py',
        language: 'python',
        filename: 'tests/test_api.py',
        code: TESTS_PY,
        lineByLine: [
          { lines: '11', text: '`with TestClient(app)` runs the lifespan, so the real model is loaded for the test.' },
          { lines: '17-24', text: 'End-to-end prediction test: checks the response shape, probability range and risk level of an obviously risky customer.' },
          { lines: '27-30', text: 'Invalid category → 422.' },
          { lines: '33-36', text: 'Extra field → 422 thanks to extra="forbid".' },
        ],
        run: 'pytest -q',
        output: `....                                                                     [100%]
4 passed in 1.26s`,
        outputNote: 'Real pytest output (a PytestDeprecationWarning from the asyncio plugin was removed for brevity).',
      },
    ],
    commonMistakes: [
      { mistake: 'Running `fastapi dev main.py` from inside `app/`.', why: '`from app.schemas import ...` fails because `app` is not on the import path.', fix: 'Run from the project root: `fastapi dev app/main.py`.' },
      { mistake: 'Forgetting to run train.py before starting the API.', why: 'The lifespan raises FileNotFoundError and the server does not start.', fix: 'Train first (or download the artifact in your Docker build).' },
      { mistake: 'Tests without `with TestClient(app)`.', why: 'The lifespan never runs → `app.state.pipeline` does not exist.', fix: 'Always use the context manager when your app has a lifespan.' },
    ],
    bestPractices: [
      'Commit code, not artifacts — store models in a registry or bucket (or Git LFS for small projects).',
      'Keep a test that hits the real model so broken artifacts fail CI.',
      'Add `/model` metadata and request logging next (see MLOps group).',
    ],
    realWorld: 'This exact layout (train script + app package + tests) is how many teams start production ML services. Later they add a Dockerfile, a CI pipeline that runs `pytest` and a quality gate, and a model registry — but the eight-stage core stays the same.',
    quiz: [
      { question: 'Which file must never call `.fit()`?', options: ['train.py', 'app/main.py', 'Both', 'Neither'], answer: 1, explanation: 'Inference code only applies the fitted pipeline.' },
      { question: 'Why does the test use `with TestClient(app) as client`?', options: ['It is faster', 'It runs the lifespan so the model is loaded', 'It enables async', 'It is required for POST'], answer: 1, explanation: 'Without the context manager, startup/shutdown events do not run.' },
      { question: 'What is the only link between training and serving?', options: ['A shared database', 'The saved artifact file (with its metadata)', 'The notebook', 'Environment variables'], answer: 1, explanation: 'Training produces the artifact; serving loads it.' },
    ],
    challenge: {
      title: 'Add a batch endpoint and a metadata endpoint',
      description: 'Extend the churn API with `GET /model` (returns version, features and test accuracy from the artifact) and `POST /predict/batch` that accepts `{"customers": [...]}` (1–500 items) and returns a list of predictions using ONE `predict_proba` call.',
      starterCode: '# in app/main.py — add to the lifespan:\n#   app.state.metrics = artifact["metrics"]\n\n# then add two routes here\n',
      hints: [
        'Store `artifact["metrics"]` in `app.state` during the lifespan.',
        'Create `class CustomerBatch(BaseModel): customers: Annotated[list[CustomerFeatures], Field(min_length=1, max_length=500)]`.',
        'Build one DataFrame from all customers and call `predict_proba` once, then postprocess each row.',
      ],
      solution: `from typing import Annotated

from pydantic import BaseModel, Field


class CustomerBatch(BaseModel):
    customers: Annotated[list[CustomerFeatures], Field(min_length=1, max_length=500)]


@app.get("/model")
def model_info(request: Request):
    return {"version": request.app.state.version,
            "features": request.app.state.features,
            "metrics": request.app.state.metrics}


@app.post("/predict/batch", response_model=list[ChurnPrediction])
def predict_batch(batch: CustomerBatch, request: Request):
    X = pd.DataFrame([c.model_dump() for c in batch.customers])[request.app.state.features]
    probas = request.app.state.pipeline.predict_proba(X)        # one call for all rows
    return [postprocess(row, request.app.state.version) for row in probas]`,
      solutionExplanation: 'The batch schema validates every customer; one DataFrame and one predict_proba call keep it fast; the existing postprocess() is reused per row so single and batch responses look identical.',
    },
  },
];
