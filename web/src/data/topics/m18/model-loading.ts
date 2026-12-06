import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'why-not-load-per-request',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Why Not Load the Model on Every Request',
    summary: 'Loading an 84 MB random forest took 0.8–2 s while predicting one row took ~12 ms — load once at startup, never inside the endpoint.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['saving-models-joblib', 'ml-prediction-endpoint'],
    related: ['loading-models-lifespan', 'ml-memory-management', 'ml-model-app-state'],
    keywords: [
      'load per request',
      'model loading time',
      'latency',
      'joblib.load in endpoint',
      'performance',
    ],
    learningObjectives: [
      'Measure load time vs prediction time',
      'Explain the latency and memory cost of per-request loading',
      'Know where loading belongs instead',
    ],
    what: '**Per-request loading** means calling `joblib.load(...)` (or `torch.load`) inside the endpoint, so every request reads the file from disk and rebuilds the model before predicting.',
    why: `Loading = disk read + unpickling (rebuilding every object and array) + memory allocation. For real models it is **10–1000× slower than one prediction**:

- latency: every user waits for the load;
- memory: 10 concurrent requests = 10 copies of the model in RAM at once;
- disk/network: models on network storage make it even worse.`,
    how: 'Load once when the application starts (FastAPI **lifespan**), keep the object in memory, and let every request reuse it. Inference with scikit-learn is read-only, so sharing one fitted model between requests and threads is safe.',
    when: 'Always load at startup for serving. (Per-request loading only makes sense for rarely used, huge models — and then you\'d use a cache, not a fresh load.)',
    where: 'Every production model service.',
    analogy: 'A barista who goes to the warehouse to fetch the coffee machine for every single cup, instead of keeping it on the counter.',
    explanation: [
      {
        heading: 'Reading the measurements',
        body: `- Isolated script: load **805 ms** (2063 ms on another run with a cold disk cache), predict **~12 ms** → loading costs 68–181× a prediction.
- Inside the API (20 requests each): \`/predict/slow\` **125–148 ms/request** vs \`/predict/fast\` **15–21 ms/request**.

Why is the in-API load faster than the script's first load? The very first load in a process also imports scikit-learn's tree classes and warms caches; later loads are cheaper but still ~130 ms of pure waste per request — and each allocates another ~120 MB temporarily.`,
      },
    ],
    examples: [
      {
        id: 'measure-load-vs-predict',
        title: 'Measure: one load vs one prediction',
        language: 'python',
        filename: 'measure.py',
        description: '`rf_model.joblib` is a 300-tree random forest trained on 20,000 synthetic loan rows (`RandomForestClassifier(n_estimators=300).fit(...)` then `joblib.dump`).',
        code: `import os
import time

import joblib
import pandas as pd

row = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5}])
print(f"File size: {os.path.getsize('rf_model.joblib') / 1e6:.1f} MB")

t0 = time.perf_counter()
model = joblib.load("rf_model.joblib")
load_ms = (time.perf_counter() - t0) * 1000

t0 = time.perf_counter()
for _ in range(20):
    model.predict_proba(row)
predict_ms = (time.perf_counter() - t0) * 1000 / 20

print(f"Load once     : {load_ms:8.1f} ms")
print(f"Predict 1 row : {predict_ms:8.1f} ms")
print(f"Loading costs {load_ms / predict_ms:.0f}x more than predicting")`,
        lineByLine: [
          {
            lines: '10-12',
            text: 'Time a single joblib.load.',
          },
          {
            lines: '14-17',
            text: 'Time 20 single-row predictions and average them.',
          },
          {
            lines: '19-21',
            text: 'Compare.',
          },
        ],
        run: 'python measure.py',
        output: `File size: 83.8 MB
Load once     :    805.1 ms
Predict 1 row :     11.9 ms
Loading costs 68x more than predicting`,
        outputNote: 'Real output (Linux container). Another run with a cold disk cache gave 2063.3 ms / 11.4 ms (181x). Your laptop will differ.',
      },
      {
        id: 'slow-vs-fast-endpoint',
        title: 'In an API: per-request load vs startup load',
        language: 'python',
        filename: 'compare_api.py',
        code: `import time
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.testclient import TestClient

MODEL_PATH = "rf_model.joblib"
ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml["model"] = joblib.load(MODEL_PATH)      # ONCE, at startup
    yield
    ml.clear()


app = FastAPI(lifespan=lifespan)


@app.get("/predict/slow")
def predict_slow(age: int, income: float, experience: int):
    model = joblib.load(MODEL_PATH)            # BAD: every single request
    row = pd.DataFrame([{"age": age, "income": income, "experience": experience}])
    return {"p": float(model.predict_proba(row)[0, 1])}


@app.get("/predict/fast")
def predict_fast(age: int, income: float, experience: int):
    row = pd.DataFrame([{"age": age, "income": income, "experience": experience}])
    return {"p": float(ml["model"].predict_proba(row)[0, 1])}


params = {"age": 30, "income": 50000, "experience": 5}
with TestClient(app) as client:
    for path in ["/predict/slow", "/predict/fast"]:
        t0 = time.perf_counter()
        for _ in range(20):
            r = client.get(path, params=params)
        avg = (time.perf_counter() - t0) * 1000 / 20
        print(f"{path:14} avg {avg:7.1f} ms/request  -> {r.json()}")`,
        lineByLine: [
          {
            lines: '13-17',
            text: 'The right way: load once in lifespan.',
          },
          {
            lines: '23-27',
            text: 'The wrong way: joblib.load inside the endpoint.',
          },
          {
            lines: '30-33',
            text: 'Uses the model loaded at startup.',
          },
          {
            lines: '36-43',
            text: '20 requests to each endpoint; same answer, very different cost.',
          },
        ],
        run: 'python compare_api.py',
        output: `/predict/slow  avg   125.6 ms/request  -> {'p': 0.4277777777777778}
/predict/fast  avg    15.0 ms/request  -> {'p': 0.4277777777777778}`,
        outputNote: 'Real output via TestClient (no network); an earlier run gave 147.8 vs 21.2 ms. With bigger models (deep learning: seconds to load) the gap is far larger.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'joblib.load inside the endpoint \'because it\'s simpler\'.',
        why: 'Latency and memory explode under load.',
        fix: 'Lifespan loading.',
      },
      {
        mistake: 'Loading lazily on the first request without a lock.',
        why: 'The first users wait; concurrent first requests load several copies.',
        fix: 'Load at startup; if lazy, use a lock and a readiness check.',
      },
    ],
    bestPractices: [
      'Load once per process at startup.',
      'Measure load time — it determines startup time and readiness delays.',
      'Keep models read-only after loading.',
    ],
    realWorld: 'A team\'s API p95 latency dropped from 1.2 s to 40 ms after moving `torch.load` out of the endpoint into the lifespan — the model itself never changed.',
    quiz: [
      {
        question: 'In the measurement, how did load time compare to one prediction?',
        options: ['About equal', 'Roughly 70–180× slower', 'Faster', '1000× faster'],
        answer: 1,
        explanation: '805–2063 ms vs ~12 ms.',
      },
      {
        question: 'Besides latency, what else goes wrong with per-request loading?',
        options: [
          'Accuracy drops',
          'Concurrent requests each hold a full model copy in memory',
          'Validation stops',
          'Nothing',
        ],
        answer: 1,
        explanation: 'Memory multiplies with concurrency.',
      },
      {
        question: 'Is sharing one fitted scikit-learn model across requests safe?',
        options: [
          'No, each request needs its own',
          'Yes, predict is read-only',
          'Only with async',
          'Only on Linux',
        ],
        answer: 1,
        explanation: 'Inference doesn\'t modify the model.',
      },
    ],
  },
  {
    id: 'loading-models-lifespan',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Loading Models at Startup with Lifespan',
    summary: 'An asynccontextmanager lifespan runs code once before the first request (load model) and once after the last (release it); every request reuses the same object.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['why-not-load-per-request', 'lifespan-events'],
    related: [
      'ml-model-app-state',
      'model-loading-errors',
      'ml-resource-cleanup',
      'loading-saved-model',
      'workers-model-memory',
    ],
    keywords: [
      'lifespan',
      'asynccontextmanager',
      'startup',
      'shutdown',
      'on_event',
      'model initialization',
      'yield',
    ],
    learningObjectives: [
      'Write a lifespan function that loads a model at startup',
      'Trace the order: startup → requests → shutdown',
      'Prove that all requests share one model object',
    ],
    what: `**Lifespan** is FastAPI's (and Starlette's) official hook for application startup and shutdown. You write an \`async\` generator function decorated with \`@asynccontextmanager\`:

- code **before \`yield\`** runs once when the server starts, before any request is accepted;
- the app serves requests while paused at \`yield\`;
- code **after \`yield\`** runs once when the server shuts down.

You pass it with \`FastAPI(lifespan=lifespan)\`.`,
    why: 'It is the right place for **model initialization**: loading artifacts, warming up, opening connections — done once, before traffic arrives, with a clear place for cleanup. If loading fails, startup fails visibly instead of the first user getting an error.',
    how: `1. Uvicorn starts the process and imports your app.
2. It sends the ASGI *lifespan startup* event → FastAPI runs your function up to \`yield\` (loads the model).
3. Uvicorn logs \`Application startup complete.\` and starts accepting requests.
4. Every request reads the already-loaded model (from a dict, \`app.state\`, or a dependency).
5. On Ctrl+C / SIGTERM, uvicorn stops accepting requests, then sends *lifespan shutdown* → code after \`yield\` runs.`,
    when: 'Any resource that is expensive to create and should be shared: models, tokenizers, database engines, HTTP clients.',
    whenNot: 'Per-request resources (a DB session per request) belong in dependencies with `yield`, not the lifespan.',
    where: '`app/main.py` of every FastAPI model service; FastAPI\'s own docs use an ML model as the lifespan example.',
    analogy: 'Opening a shop: before the doors open, staff stock the shelves (startup). During the day customers buy from the same shelves (requests). After closing, staff clean up (shutdown).',
    explanation: [
      {
        heading: 'Legacy: @app.on_event',
        body: 'Older code uses `@app.on_event("startup")` and `@app.on_event("shutdown")`. They are **deprecated** in favour of lifespan, and you can\'t combine them with a lifespan. Prefer lifespan: startup and shutdown live in one function and can share local variables.',
      },
      {
        heading: 'TestClient and lifespan',
        body: '`with TestClient(app) as client:` runs startup on entering and shutdown on leaving. `client = TestClient(app)` without `with` does **not** run the lifespan → the model is missing.',
      },
      {
        heading: 'Warm-up',
        body: 'Some models (especially deep learning) are slow on their first prediction (lazy initialisation, GPU kernels). A dummy prediction in the lifespan moves that cost to startup.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'Lifespan model loading',
      caption: 'App starts → lifespan executes → model loads → API ready → many requests → one shared model infers for all of them.',
      component: 'lifespan-model-loading',
    },
    examples: [
      {
        id: 'lifespan-trace',
        title: 'Watch the order of events',
        language: 'python',
        filename: 'lifespan_demo.py',
        code: `import time
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.testclient import TestClient

ml: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ---------- STARTUP: runs once, before the first request ----------
    print("[startup] loading model...")
    t0 = time.perf_counter()
    ml["model"] = joblib.load("rf_model.joblib")
    print(f"[startup] model ready in {time.perf_counter() - t0:.2f} s")
    yield                                     # <-- the app serves requests here
    # ---------- SHUTDOWN: runs once, after the last request ----------
    ml.clear()
    print("[shutdown] model released")


app = FastAPI(lifespan=lifespan)


@app.get("/predict")
def predict(age: int, income: float, experience: int):
    row = pd.DataFrame([{"age": age, "income": income, "experience": experience}])
    model = ml["model"]
    print(f"[request] using model object id={id(model)}")
    return {"probability": round(float(model.predict_proba(row)[0, 1]), 3)}


print("creating TestClient")
with TestClient(app) as client:              # entering "with" = server startup
    for income in (30000, 50000, 90000):
        r = client.get("/predict", params={"age": 30, "income": income, "experience": 5})
        print("[client] income", income, "->", r.json())
print("done")                                # leaving "with" = server shutdown`,
        lineByLine: [
          {
            lines: '9',
            text: 'Shared storage for loaded objects.',
          },
          {
            lines: '12-18',
            text: 'Startup part: runs once before any request; loads and times the model.',
          },
          {
            lines: '19',
            text: 'yield: the application is now serving requests.',
          },
          {
            lines: '20-22',
            text: 'Shutdown part: runs once at the end.',
          },
          {
            lines: '25',
            text: 'Register the lifespan.',
          },
          {
            lines: '28-33',
            text: 'Each request uses the same model object — printing its id proves it.',
          },
          {
            lines: '37-41',
            text: 'TestClient\'s `with` block = server startup + shutdown.',
          },
        ],
        executionSteps: [
          'Entering the `with` block triggers lifespan startup: the model loads (1.14 s).',
          'Three requests arrive; each reads ml[\'model\'] — the same object id every time.',
          'Leaving the block triggers shutdown: the dict is cleared.',
        ],
        run: 'python lifespan_demo.py',
        output: `creating TestClient
[startup] loading model...
[startup] model ready in 1.14 s
[request] using model object id=139995340316288
[client] income 30000 -> {'probability': 0.038}
[request] using model object id=139995340316288
[client] income 50000 -> {'probability': 0.428}
[request] using model object id=139995340316288
[client] income 90000 -> {'probability': 1.0}
[shutdown] model released
done`,
        outputNote: 'Real output. The object id will differ on your machine but is identical across requests.',
      },
      {
        id: 'lifespan-uvicorn-log',
        title: 'The same lifecycle in uvicorn\'s log',
        language: 'bash',
        description: 'Running the 18.3 loan API with uvicorn and stopping it with Ctrl+C.',
        code: 'uvicorn app.main:app --port 8011',
        output: `INFO:     Started server process [19866]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8011 (Press CTRL+C to quit)
INFO:     127.0.0.1:59910 - "POST /predict HTTP/1.1" 200 OK
INFO:     Shutting down
INFO:     Waiting for application shutdown.
INFO:     Application shutdown complete.
INFO:     Finished server process [19866]`,
        outputNote: 'Real uvicorn 0.55 log (stopped with SIGINT = Ctrl+C; one /docs line omitted). \'Waiting for application startup\' = your code before yield is running; requests are only accepted after \'startup complete\'.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Loading the model at import time (module level) without lifespan.',
        why: 'Runs on every import (tests, tools), no clean shutdown hook, harder to handle errors.',
        fix: 'Load in lifespan.',
      },
      {
        mistake: 'Mixing `@app.on_event` with `lifespan=`.',
        why: 'on_event handlers are ignored when a lifespan is set (and are deprecated).',
        fix: 'Use only lifespan.',
      },
      {
        mistake: 'Forgetting the `yield`.',
        why: 'Not a valid context manager; startup crashes.',
        fix: 'Exactly one yield.',
      },
    ],
    bestPractices: [
      'Load + validate (+ warm up) models before yield.',
      'Clean up after yield (inside try/finally for robustness).',
      'Use `with TestClient(app)` in tests.',
    ],
    realWorld: 'An NLP service loads a tokenizer and a 400 MB model in its lifespan (~6 s), runs one warm-up inference, and only then reports ready; Kubernetes waits for readiness before sending traffic.',
    quiz: [
      {
        question: 'When does code before `yield` in the lifespan run?',
        options: ['On every request', 'Once, before the app accepts requests', 'At shutdown', 'Never'],
        answer: 1,
        explanation: 'Startup phase.',
      },
      {
        question: 'What is the modern replacement for `@app.on_event(\'startup\')`?',
        options: ['Middleware', 'Lifespan with @asynccontextmanager', 'BackgroundTasks', 'Depends'],
        answer: 1,
        explanation: 'on_event is deprecated.',
      },
      {
        question: 'Why did all three requests print the same object id?',
        options: [
          'Coincidence',
          'They share the single model loaded at startup',
          'Python caches ids',
          'TestClient fakes it',
        ],
        answer: 1,
        explanation: 'One object, loaded once.',
      },
    ],
  },
  {
    id: 'ml-model-app-state',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Sharing the Model: app.state vs Global vs Dependency',
    summary: 'Store the loaded model in app.state (or a module dict) and hand it to endpoints through a dependency — testable, overridable and with one place for the 503 check.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['loading-models-lifespan', 'depends'],
    related: [
      'dependency-overrides',
      'testing-with-dependency-overrides',
      'multiple-models-registry',
    ],
    keywords: [
      'app.state',
      'request.app.state',
      'global variable',
      'dependency',
      'Depends',
      'shared model',
      'dependency_overrides',
    ],
    learningObjectives: [
      'Compare module globals, app.state and dependencies for shared models',
      'Write a get_model dependency with a readiness check',
      'Replace the model with a fake in tests via dependency_overrides',
    ],
    what: `Three common ways for endpoints to reach the model loaded in the lifespan:

1. **Module-level global/dict** (\`ml = {}\` filled in lifespan) — the FastAPI docs example. Simple.
2. **\`app.state\`** — an attribute bag on the application object; read it as \`request.app.state.model\`. Tied to the app instance, not the module.
3. **A dependency** (\`def get_model(request) -> model\` + \`Depends\`) — wraps either of the above; endpoints declare they *need* a model.`,
    why: 'All three share one instance (a **shared model instance**). The difference is testability and structure: a dependency gives one place for the \'is it loaded?\' check and lets tests inject a fake model with `app.dependency_overrides` — no real artifact needed.',
    how: `- Lifespan: \`app.state.model = joblib.load(...)\`.
- Dependency: \`get_model(request)\` returns \`request.app.state.model\` or raises 503.
- Type alias: \`ModelDep = Annotated[Any, Depends(get_model)]\`.
- Endpoint: \`def predict(..., model: ModelDep)\`.
- Test: \`app.dependency_overrides[get_model] = lambda: FakeModel()\`.`,
    when: 'Module dict: tiny apps and demos. app.state + dependency: real services, especially with tests or multiple app instances (application factory).',
    where: 'Larger projects put `get_model` in `app/dependencies.py` and reuse it across routers.',
    analogy: 'A shared office printer. A global is \'everyone knows it\'s in room 3\'. app.state is \'it\'s registered to this office\'. A dependency is \'ask reception for a printer\' — and during a fire drill (tests), reception can hand you a toy printer.',
    explanation: [
      {
        heading: 'Comparison',
        body: `- **Global dict:** simplest; shared across all app instances in the process; tests must patch the module.
- **app.state:** per app instance (good with \`create_app()\` factories); untyped attributes.
- **Dependency:** central readiness check, easy overrides, self-documenting endpoints. Small extra indirection.

Recommended: \`app.state\` (or a dict) **plus** a \`get_model\` dependency.`,
      },
      {
        heading: 'Thread safety',
        body: 'Sync endpoints run in a thread pool, so several threads may call `predict_proba` on the same model concurrently. scikit-learn prediction is read-only and safe to share. Never mutate the shared model per request (e.g. calling `set_params` or `fit`).',
      },
      {
        heading: 'Lifespan state (alternative)',
        body: 'Starlette also lets the lifespan `yield {"model": ...}`; the values are then available as `request.state.model` in each request. It\'s another clean option you may see in newer code.',
      },
    ],
    examples: [
      {
        id: 'app-state-dependency',
        title: 'app.state + get_model dependency + a fake model in tests',
        language: 'python',
        filename: 'state_demo.py',
        code: `from contextlib import asynccontextmanager
from typing import Annotated, Any

import joblib
import numpy as np
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.testclient import TestClient


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load("models/loan_model/1.0/model.joblib")
    app.state.model_version = "1.0"
    yield
    del app.state.model


app = FastAPI(lifespan=lifespan)


def get_model(request: Request) -> Any:
    model = getattr(request.app.state, "model", None)
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    return model


ModelDep = Annotated[Any, Depends(get_model)]


@app.get("/predict")
def predict(age: int, income: float, experience: int, model: ModelDep):
    row = pd.DataFrame([{"age": age, "income": income, "experience": experience}])
    return {"probability": round(float(model.predict_proba(row)[0, 1]), 3)}


# ------------------ in a test: swap the real model for a fake one ------------------
class AlwaysApprove:
    def predict_proba(self, X):
        return np.array([[0.0, 1.0]] * len(X))


q = {"age": 30, "income": 50000, "experience": 5}
with TestClient(app) as client:
    print("real model:", client.get("/predict", params=q).json())
    app.dependency_overrides[get_model] = lambda: AlwaysApprove()
    print("fake model:", client.get("/predict", params=q).json())
    app.dependency_overrides.clear()`,
        lineByLine: [
          {
            lines: '11-16',
            text: 'Lifespan stores the model on app.state.',
          },
          {
            lines: '22-26',
            text: 'The dependency: fetch the model from the app that received the request; 503 if missing.',
          },
          {
            lines: '29',
            text: 'Reusable annotated type for endpoints.',
          },
          {
            lines: '32-35',
            text: 'The endpoint just declares it needs a model.',
          },
          {
            lines: '39-41',
            text: 'A fake model with the same method — returns \'approve\' for every row.',
          },
          {
            lines: '45-49',
            text: 'Real model first, then override the dependency with the fake, then restore.',
          },
        ],
        run: 'python state_demo.py',
        output: `real model: {'probability': 0.622}
fake model: {'probability': 1.0}`,
        outputNote: 'Real output. Unit tests can now run without any model file.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Creating the model in a dependency without caching.',
        why: 'Dependencies run per request → per-request loading again.',
        fix: 'Load in lifespan; the dependency only returns the stored object.',
      },
      {
        mistake: 'Mutating the shared model in an endpoint.',
        why: 'Race conditions between concurrent requests.',
        fix: 'Treat it as read-only.',
      },
      {
        mistake: 'Forgetting to clear dependency_overrides after a test.',
        why: 'Other tests silently use the fake.',
        fix: 'Clear in teardown / fixture.',
      },
    ],
    bestPractices: [
      'Lifespan loads → app.state stores → dependency provides.',
      'Readiness (503) check inside the dependency.',
      'Fake models in unit tests; one integration test with the real artifact.',
    ],
    realWorld: 'A team\'s test suite runs 300 API tests in 4 seconds using a fake model via dependency_overrides, plus 5 slower integration tests that load the real 200 MB artifact.',
    quiz: [
      {
        question: 'How does an endpoint access app.state through the request?',
        options: ['request.state.app', 'request.app.state', 'app.request.state', 'Depends(state)'],
        answer: 1,
        explanation: 'request.app is the application.',
      },
      {
        question: 'Main testing advantage of a get_model dependency?',
        options: [
          'Faster inference',
          'Tests can swap in a fake model via dependency_overrides',
          'Automatic retraining',
          'No need for lifespan',
        ],
        answer: 1,
        explanation: 'Overrides replace the dependency.',
      },
      {
        question: 'Where should the model be loaded when using a dependency?',
        options: [
          'Inside the dependency on each call',
          'In the lifespan; the dependency only returns it',
          'In the test',
          'In the frontend',
        ],
        answer: 1,
        explanation: 'Avoid per-request loading.',
      },
    ],
  },
  {
    id: 'model-loading-errors',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Model Loading Errors: Fail Fast or Degrade',
    summary: 'If the model can\'t load, either refuse to start (fail fast) or keep running in degraded mode with /health/ready returning 503 — never serve as if everything were fine.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['loading-models-lifespan', 'loading-saved-model'],
    related: ['ml-error-handling-status-codes', 'health-checks', 'ml-resource-cleanup'],
    keywords: ['fail fast', 'degraded mode', 'health check', 'readiness', 'liveness', '503', 'startup failure'],
    learningObjectives: [
      'Implement fail-fast startup',
      'Implement degraded mode with liveness and readiness endpoints',
      'Choose between them for a deployment',
    ],
    what: `Model loading can fail: missing file, wrong version, incompatible scikit-learn, corrupt download, out of memory. Two honest strategies:

- **Fail fast:** raise in the lifespan → the server never starts (uvicorn logs \`Application startup failed. Exiting.\`).
- **Degraded mode:** catch the error, keep the process up, report **not ready** (503) on a readiness endpoint and on prediction endpoints, and expose the reason.`,
    why: 'The worst outcome is an API that *looks* healthy but can\'t predict. Both strategies make failure visible — to orchestrators (Docker, Kubernetes), load balancers, monitoring, and humans.',
    how: `- **Liveness** (\`/health/live\`): 'the process is running' — 200 unless the process is wedged.
- **Readiness** (\`/health/ready\`): 'I can serve predictions' — 503 until the model is loaded.

Kubernetes restarts pods failing liveness and stops routing traffic to pods failing readiness.`,
    when: `- **Fail fast** — the default for single-model services in orchestrated deployments: a crash-looping container is obvious and the previous version keeps serving.
- **Degraded** — multi-model services (one bad model shouldn't kill the others), models downloaded in the background, or when other endpoints remain useful.`,
    where: 'Lifespan functions; Docker HEALTHCHECK; Kubernetes readinessProbe/livenessProbe.',
    analogy: 'A pilot who finds a fault before take-off either cancels the flight (fail fast) or flies a reduced route with passengers informed (degraded) — never takes off pretending all is well.',
    explanation: [
      {
        heading: 'Why not keep retrying forever inside the app?',
        body: 'Retry loops hide the problem and delay startup indefinitely. Let the orchestrator restart the container with back-off, and alert on repeated failures.',
      },
    ],
    examples: [
      {
        id: 'fail-fast',
        title: 'Fail fast: refuse to start without a model',
        language: 'python',
        filename: 'fail_fast.py',
        code: `from contextlib import asynccontextmanager
from pathlib import Path

import joblib
from fastapi import FastAPI
from fastapi.testclient import TestClient

MODEL_PATH = Path("models/loan_model/9.9/model.joblib")   # wrong version -> file missing


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MODEL_PATH.exists():
        raise RuntimeError(f"Model file not found: {MODEL_PATH}")
    app.state.model = joblib.load(MODEL_PATH)
    yield


app = FastAPI(lifespan=lifespan)

try:
    with TestClient(app) as client:
        print("server started")          # never reached
except RuntimeError as e:
    print("Startup aborted:", e)`,
        lineByLine: [
          {
            lines: '8',
            text: 'A wrong version path — the file doesn\'t exist.',
          },
          {
            lines: '11-16',
            text: 'Check and raise a clear error in startup; the app never reaches yield.',
          },
          {
            lines: '21-25',
            text: 'TestClient\'s startup raises the same error, so tests catch it too.',
          },
        ],
        run: 'python fail_fast.py      # and: uvicorn fail_fast:app',
        output: `$ python fail_fast.py
Startup aborted: Model file not found: models/loan_model/9.9/model.joblib

$ uvicorn fail_fast:app --port 8765
INFO:     Started server process [27021]
INFO:     Waiting for application startup.
ERROR:    Traceback (most recent call last):
  ...
RuntimeError: Model file not found: models/loan_model/9.9/model.joblib

ERROR:    Application startup failed. Exiting.`,
        outputNote: 'Real output (uvicorn 0.55; traceback shortened).',
      },
      {
        id: 'degraded-mode',
        title: 'Degraded mode: stay up, report not ready',
        language: 'python',
        filename: 'degraded.py',
        code: `import logging
from contextlib import asynccontextmanager
from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException, Request
from fastapi.testclient import TestClient

log = logging.getLogger("ml")
MODEL_PATH = Path("models/loan_model/9.9/model.joblib")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model, app.state.model_error = None, None
    try:
        app.state.model = joblib.load(MODEL_PATH)
        log.info("model loaded from %s", MODEL_PATH)
    except Exception as exc:                       # keep running, but report "not ready"
        app.state.model_error = f"{type(exc).__name__}: {exc}"
        log.error("model failed to load: %s", app.state.model_error)
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/health/live")
def live():
    return {"status": "alive"}                     # the process is running


@app.get("/health/ready")
def ready(request: Request):
    if request.app.state.model is None:
        raise HTTPException(503, detail={"status": "not ready",
                                         "reason": request.app.state.model_error})
    return {"status": "ready"}


with TestClient(app) as client:
    for path in ["/health/live", "/health/ready"]:
        r = client.get(path)
        print(path, "->", r.status_code, r.json())`,
        lineByLine: [
          {
            lines: '15',
            text: 'Start with \'no model, no error\'.',
          },
          {
            lines: '16-21',
            text: 'Try to load; on failure remember the reason and log it — but keep going.',
          },
          {
            lines: '28-30',
            text: 'Liveness: the process works.',
          },
          {
            lines: '33-38',
            text: 'Readiness: 503 with the reason until a model is loaded.',
          },
        ],
        run: 'python degraded.py',
        output: `model failed to load: FileNotFoundError: [Errno 2] No such file or directory: 'models/loan_model/9.9/model.joblib'
/health/live -> 200 {'status': 'alive'}
/health/ready -> 503 {'detail': {'status': 'not ready', 'reason': "FileNotFoundError: [Errno 2] No such file or directory: 'models/loan_model/9.9/model.joblib'"}}`,
        outputNote: 'Real output. Prediction endpoints should also return 503 (see the get_model dependency). In public APIs you may want to hide the detailed reason.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`except Exception: pass` around loading.',
        why: 'Service runs \'healthy\' with no model → 500s or crashes on each request.',
        fix: 'Fail fast or explicit degraded mode with 503 readiness.',
      },
      {
        mistake: 'Health endpoint that always returns 200.',
        why: 'Orchestrators route traffic to broken instances.',
        fix: 'Readiness must check the model.',
      },
      {
        mistake: 'Leaking file paths and stack traces in public health responses.',
        why: 'Information disclosure.',
        fix: 'Detailed reasons in logs or protected endpoints.',
      },
    ],
    bestPractices: [
      'Separate liveness and readiness endpoints.',
      'Fail fast for single-model services.',
      'Degraded mode per model in multi-model services.',
      'Alert on startup failures.',
    ],
    realWorld: 'A multi-model API serves 6 models. When one artifact download failed, that model\'s endpoints returned 503 while the other five kept serving; the readiness endpoint listed the failed model, and an alert fired.',
    quiz: [
      {
        question: 'What does a readiness endpoint answer?',
        options: [
          'Is the process alive?',
          'Can this instance serve predictions now?',
          'How many users?',
          'Which version of Python?',
        ],
        answer: 1,
        explanation: 'Readiness = able to serve traffic.',
      },
      {
        question: 'Fail-fast lifespan raises an exception. What does uvicorn do?',
        options: [
          'Serves anyway',
          'Logs \'Application startup failed. Exiting.\' and stops',
          'Retries forever',
          'Returns 404',
        ],
        answer: 1,
        explanation: 'Startup failure stops the server.',
      },
      {
        question: 'Best strategy for a single-model service on Kubernetes?',
        options: [
          'Silently ignore failures',
          'Fail fast and let the orchestrator keep the old version serving',
          'Return random predictions',
          'Load on first request',
        ],
        answer: 1,
        explanation: 'Visible failure, safe rollout.',
      },
    ],
  },
  {
    id: 'ml-memory-management',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Memory Management for Models',
    summary: 'A model\'s RAM use can be about twice its file size; measure it, prefer smaller models when accuracy allows, and remember every worker holds its own copy.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['loading-models-lifespan'],
    related: [
      'workers-model-memory',
      'why-not-load-per-request',
      'pytorch-model-saving',
      'ml-resource-cleanup',
    ],
    keywords: ['memory', 'RAM', 'RSS', 'model size', 'random forest memory', 'GPU memory', 'VRAM', 'OOM'],
    learningObjectives: [
      'Measure how much RAM a loaded model uses',
      'Reduce model memory without losing accuracy',
      'Plan RAM/VRAM for workers and GPUs realistically',
    ],
    what: '**Memory management** for ML APIs means knowing how much RAM (and GPU memory, VRAM) each loaded model needs, keeping it bounded, and avoiding duplicates. Memory is often the real limit on how many models/workers a server can run.',
    why: `- Out-of-memory (OOM) kills crash containers without a Python error.
- Memory multiplies: models × versions × worker processes.
- On disk ≠ in RAM: compressed files expand, and object overhead adds more.`,
    how: `1. **Measure** RSS (resident memory) before and after loading, in a fresh process.
2. **Right-size the model:** fewer trees, \`max_depth\`, simpler algorithms — check accuracy on the test set.
3. **Load once per process**, never per request; delete unused versions (\`del\`, then \`gc.collect()\`).
4. **Count workers:** total ≈ base process + model × workers (see next topics).
5. **Deep learning:** float16/bfloat16 or quantised weights halve or quarter memory; \`torch.inference_mode()\` avoids gradient buffers.`,
    when: 'Before choosing instance sizes, worker counts, or adding models to a service.',
    where: 'Container memory limits, Kubernetes resource requests, laptop development (6 GB VRAM).',
    analogy: 'Packing a suitcase: the folded clothes (file) take more space once unfolded (RAM). Bring only what you need, and don\'t pack the same outfit four times.',
    explanation: [
      {
        heading: 'What the measurement shows',
        body: `- 300 full-depth trees: 63.3 MB file → **+122.5 MB RAM**, accuracy 0.895.
- 100 trees, depth 10: 7.3 MB → **+14.6 MB RAM**, accuracy **0.912**.
- Logistic regression: ~0 MB, accuracy **0.916**.

The biggest model was the *least* accurate here. Always compare size against accuracy before deploying a heavy model.`,
      },
      {
        heading: 'Realistic numbers for your laptop (RTX 3050, 6 GB VRAM)',
        body: `- scikit-learn models live in system RAM, not VRAM.
- A model with N parameters in float32 needs about 4·N bytes for weights alone (100M params ≈ 0.4 GB) — plus activations during inference.
- 6 GB VRAM fits most image classifiers and small text models comfortably; a 7-billion-parameter LLM needs ~14 GB in float16, so it only fits with 4-bit quantisation (~4–5 GB) — covered in 18.6.
- Each process using the GPU creates its own CUDA context (hundreds of MB) — multiple workers on one small GPU add up quickly.`,
      },
    ],
    examples: [
      {
        id: 'train-candidates',
        title: 'Three candidate models: accuracy',
        language: 'python',
        filename: 'train_candidates.py',
        code: `import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

from make_data import make_loan_data

df = make_loan_data(n=20000).dropna()
X_train, X_test, y_train, y_test = train_test_split(
    df[["age", "income", "experience"]], df["approved"], random_state=0)

candidates = {
    "rf_300_full_depth": RandomForestClassifier(n_estimators=300, random_state=0),
    "rf_100_depth_10": RandomForestClassifier(n_estimators=100, max_depth=10, random_state=0),
    "logistic_regression": LogisticRegression(max_iter=1000),
}
for name, model in candidates.items():
    model.fit(X_train, y_train)
    joblib.dump(model, f"{name}.joblib")
    print(f"{name:20} test accuracy {model.score(X_test, y_test):.3f}")`,
        lineByLine: [
          {
            lines: '8-10',
            text: '20,000 synthetic loan rows, train/test split.',
          },
          {
            lines: '12-16',
            text: 'A large forest, a constrained forest, and logistic regression.',
          },
          {
            lines: '17-20',
            text: 'Fit, save and report test accuracy.',
          },
        ],
        run: 'python train_candidates.py',
        output: `rf_300_full_depth    test accuracy 0.895
rf_100_depth_10      test accuracy 0.912
logistic_regression  test accuracy 0.916`,
        outputNote: 'Real output.',
      },
      {
        id: 'measure-ram',
        title: 'Measure RAM after loading (fresh process per model)',
        language: 'python',
        filename: 'measure_ram.py',
        description: 'Run once per model so earlier allocations don\'t distort the numbers. Reads Linux\'s /proc; on Windows use the `psutil` package (`psutil.Process().memory_info().rss`).',
        code: `"""Usage: python measure_ram.py <model.joblib>  -- run once per model (fresh process)."""
import os
import sys

import joblib
import sklearn.ensemble, sklearn.linear_model  # import libraries first so they are not counted


def rss_mb() -> float:
    with open("/proc/self/status") as f:            # Linux: resident memory of this process
        for line in f:
            if line.startswith("VmRSS:"):
                return int(line.split()[1]) / 1024


path = sys.argv[1]
before = rss_mb()
model = joblib.load(path)
print(f"{path:28} file {os.path.getsize(path) / 1e6:6.1f} MB | RAM after load +{rss_mb() - before:6.1f} MB")`,
        lineByLine: [
          {
            lines: '6',
            text: 'Import the libraries first so their memory isn\'t counted as model memory.',
          },
          {
            lines: '9-13',
            text: 'Read the process\'s resident set size (RAM actually in use).',
          },
          {
            lines: '16-19',
            text: 'Memory before and after loading the given file.',
          },
        ],
        run: 'for m in rf_300_full_depth rf_100_depth_10 logistic_regression; do python measure_ram.py $m.joblib; done',
        output: `rf_300_full_depth.joblib     file   63.3 MB | RAM after load + 122.5 MB
rf_100_depth_10.joblib       file    7.3 MB | RAM after load +  14.6 MB
logistic_regression.joblib   file    0.0 MB | RAM after load +   0.1 MB`,
        outputNote: 'Real output (Linux). RSS is approximate but good enough for capacity planning.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Sizing servers from the model file size.',
        why: 'RAM use can be ~2× the file (and more when compressed).',
        fix: 'Measure RSS after loading.',
      },
      {
        mistake: 'Keeping every old version loaded \'just in case\'.',
        why: 'Memory grows with each version.',
        fix: 'Load only versions you serve; keep others on disk.',
      },
      {
        mistake: 'Running many GPU workers on a 6 GB card.',
        why: 'Each holds a model copy + CUDA context → OOM.',
        fix: 'One GPU worker, or batch requests to it.',
      },
    ],
    bestPractices: [
      'Measure RAM per model; budget models × workers.',
      'Prefer the smallest model that meets accuracy targets.',
      'Set container memory limits and alert before OOM.',
    ],
    realWorld: 'A team replaced a 1.2 GB gradient-boosting ensemble with a 90 MB model of equal AUC; they went from 2 workers per machine to 8 and cut infrastructure cost by 60%.',
    quiz: [
      {
        question: 'The 63 MB forest used how much RAM after loading?',
        options: ['~6 MB', '~63 MB', '~122 MB', '~1 GB'],
        answer: 2,
        explanation: 'About twice the file size.',
      },
      {
        question: 'Do scikit-learn models use GPU memory?',
        options: [
          'Yes, always',
          'No, they run on CPU/system RAM',
          'Only random forests',
          'Only on Windows',
        ],
        answer: 1,
        explanation: 'scikit-learn is CPU-based.',
      },
      {
        question: 'Roughly how much memory do 100M float32 parameters need for weights?',
        options: ['40 MB', '400 MB', '4 GB', '40 GB'],
        answer: 1,
        explanation: '4 bytes × 100M ≈ 0.4 GB.',
      },
    ],
  },
  {
    id: 'multiple-models-registry',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Serving Multiple Models (Model Registry Dict)',
    summary: 'Load several models/versions at startup into a dict keyed by name and version, route with /models/{name}/versions/{version}/predict, and return 404 for unknown ones.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['loading-models-lifespan', 'model-versioning'],
    related: ['model-version-switching', 'ml-memory-management', 'path-parameters'],
    keywords: ['multiple models', 'model registry', 'dict', 'routing', 'versions', 'multi-model api'],
    learningObjectives: [
      'Discover and load all model folders at startup',
      'Route requests to a model by name and version',
      'Know the memory and contract limits of multi-model services',
    ],
    what: 'An **in-memory model registry** is a dictionary like `registry["loan_model"]["1.1"] = {"model": ..., "meta": ...}` filled in the lifespan. Endpoints look up the requested model; unknown names/versions → 404.',
    why: 'One service can host several related models (versions for comparison, per-country models, different tasks) without duplicating API code, and clients can pin the version they validated.',
    how: `1. Lifespan scans \`models/<name>/<version>/metadata.json\`.
2. Optionally filter by compatible contract (here: only 3-feature models).
3. Load each artifact into the dict.
4. \`GET /models\` lists what's available; \`POST /models/{name}/versions/{version}/predict\` serves.
5. Validate the path (\`pattern=\`) and return 404 for unknown entries.`,
    when: 'A handful of related models with the same or similar input schemas and modest memory.',
    whenNot: 'Many large models (memory explodes — load on demand with an LRU cache or use a serving platform), or models with completely different schemas (separate endpoints/services are clearer).',
    where: 'Per-region pricing models, A/B comparison of versions, internal model hubs.',
    analogy: 'A library catalogue: you ask for a title and edition; the librarian fetches that exact book from the shelf, or tells you it doesn\'t exist.',
    explanation: [
      {
        heading: 'Model registry: two meanings',
        body: 'Here \'registry\' is an in-memory dict. In MLOps, a **model registry** (MLflow, SageMaker, Vertex AI) is a service storing versioned artifacts with stages/aliases. A common setup: the API asks the MLOps registry which version is \'production\' at startup and loads it into its in-memory dict.',
      },
      {
        heading: 'Sorting versions',
        body: '`sorted(versions)` sorts strings — fine for \'1.0\' and \'1.1\', wrong for \'1.10\'. Use numeric tuples or packaging.version (see *Model versioning*).',
      },
    ],
    examples: [
      {
        id: 'registry-app',
        title: 'A multi-version registry API',
        language: 'python',
        filename: 'registry_app.py',
        description: 'The models folder contains loan_model 1.0 and 1.1 (same 3 features; 1.1 retrained with stronger regularisation, C=0.05) and 2.0 (4 features — skipped by this API).',
        code: `import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Path as PathParam
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

MODELS_ROOT = Path("models")
# registry["loan_model"]["1.0"] = {"model": <Pipeline>, "meta": {...}}
registry: dict[str, dict[str, dict]] = {}


def load_all_models() -> None:
    for meta_file in MODELS_ROOT.glob("*/*/metadata.json"):   # models/<name>/<version>/
        name, version = meta_file.parent.parent.name, meta_file.parent.name
        meta = json.loads(meta_file.read_text())
        if meta["features"] != ["age", "income", "experience"]:
            continue                                         # this API only serves 3-feature models
        registry.setdefault(name, {})[version] = {
            "model": joblib.load(meta_file.parent / "model.joblib"),
            "meta": meta,
        }


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_all_models()
    yield
    registry.clear()


app = FastAPI(lifespan=lifespan)


class LoanApplication(BaseModel):
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0)]
    experience: Annotated[int, Field(ge=0, le=80)]


@app.get("/models")
def list_models():
    return {name: sorted(versions) for name, versions in registry.items()}


@app.post("/models/{name}/versions/{version}/predict")
def predict(name: str, version: Annotated[str, PathParam(pattern=r"^\\d+\\.\\d+$")],
            application: LoanApplication):
    entry = registry.get(name, {}).get(version)
    if entry is None:
        raise HTTPException(404, detail=f"Model {name!r} version {version!r} not found")
    row = pd.DataFrame([application.model_dump()], columns=entry["meta"]["features"])
    proba = float(entry["model"].predict_proba(row)[0, 1])
    return {"model": name, "version": version, "probability": round(proba, 3)}


body = {"age": 30, "income": 50000, "experience": 5}
with TestClient(app) as client:
    print(client.get("/models").json())
    for v in ["1.0", "1.1", "3.0"]:
        r = client.post(f"/models/loan_model/versions/{v}/predict", json=body)
        print(v, "->", r.status_code, r.json())`,
        lineByLine: [
          {
            lines: '14',
            text: 'registry[name][version] → model + metadata.',
          },
          {
            lines: '17-26',
            text: 'Discover every version folder, skip incompatible contracts, load the rest.',
          },
          {
            lines: '29-33',
            text: 'Load everything at startup; clear at shutdown.',
          },
          {
            lines: '45-47',
            text: 'List available models and versions.',
          },
          {
            lines: '50-52',
            text: 'Name and version come from the path; the version must look like \'1.0\'.',
          },
          {
            lines: '53-55',
            text: 'Unknown model/version → 404.',
          },
          {
            lines: '56-58',
            text: 'Predict with that entry\'s own feature order.',
          },
        ],
        run: 'python registry_app.py',
        output: `{'loan_model': ['1.0', '1.1']}
1.0 -> 200 {'model': 'loan_model', 'version': '1.0', 'probability': 0.622}
1.1 -> 200 {'model': 'loan_model', 'version': '1.1', 'probability': 0.503}
3.0 -> 404 {'detail': "Model 'loan_model' version '3.0' not found"}`,
        outputNote: 'Real output. Same applicant, two versions, different probabilities — exactly why clients need to know which version answered.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Loading every version ever trained.',
        why: 'Memory grows without bound.',
        fix: 'Load only configured/active versions.',
      },
      {
        mistake: 'Using the user-supplied name directly as a file path.',
        why: 'Path traversal (`../../secret`).',
        fix: 'Only look up keys already in the registry; validate with patterns.',
      },
      {
        mistake: 'One schema for models with different features.',
        why: 'Wrong inputs for some models.',
        fix: 'Check contracts at load time; separate endpoints for different schemas.',
      },
    ],
    bestPractices: [
      'Registry filled at startup from configuration or metadata.',
      '404 for unknown models, versions in every response.',
      'Monitor memory as models are added.',
    ],
    realWorld: 'A delivery company serves a separate ETA model per country from one FastAPI service: `/models/eta-de/versions/3.2/predict`, `/models/eta-fr/versions/2.9/predict` — same schema, different training data.',
    quiz: [
      {
        question: 'Request for an unknown version should return…',
        options: ['500', '404', '200 with the latest', '422'],
        answer: 1,
        explanation: 'The resource (model version) doesn\'t exist.',
      },
      {
        question: 'Main risk of loading many models in one process?',
        options: ['Slower validation', 'Memory usage', 'CORS errors', 'HTTP/2'],
        answer: 1,
        explanation: 'Each model occupies RAM in every worker.',
      },
      {
        question: 'Why skip models whose features differ in this API?',
        options: [
          'Performance',
          'The endpoint\'s input schema wouldn\'t match their contract',
          'joblib limitation',
          'No reason',
        ],
        answer: 1,
        explanation: 'Contracts must match the schema used.',
      },
    ],
  },
  {
    id: 'model-version-switching',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Switching Model Versions Safely',
    summary: 'Hot-swap a model by loading the new version in a thread, checking compatibility, and atomically replacing one reference under a lock — or, in production, roll out a new deployment (blue/green).',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['multiple-models-registry', 'ml-model-app-state'],
    related: ['model-versioning', 'workers-model-memory', 'loading-saved-model', 'thread-pools'],
    keywords: [
      'hot reload',
      'model switching',
      'atomic swap',
      'asyncio.Lock',
      'run_in_threadpool',
      'blue green',
      'canary',
      'rollback',
    ],
    learningObjectives: [
      'Implement an admin endpoint that switches the served model version safely',
      'Explain atomic reference swaps and why in-flight requests stay consistent',
      'Know why hot-swapping is per-process and when to prefer blue/green deployment',
    ],
    what: '**Model version switching** means changing which model version answers requests: either **hot** (inside the running process, via an admin endpoint) or by **deployment** (start new instances with the new version, move traffic, stop the old ones — *blue/green*).',
    why: 'You\'ll ship new versions and sometimes need to roll back fast. Doing it carelessly can serve a half-loaded model, mix one version\'s model with another\'s metadata, block the server while loading, or switch to a model that expects different features.',
    how: `Safe hot switch:

1. Bundle model + metadata into one immutable object (\`LoadedModel\`, a frozen dataclass).
2. Each request grabs **one** reference at the start (\`current = app.state.current\`) and uses only it.
3. The admin endpoint takes an \`asyncio.Lock\` (one switch at a time), loads the new version with \`run_in_threadpool\` (slow disk I/O doesn't block the event loop), checks compatibility (same features → else 409), then **replaces the reference in one assignment**.
4. In-flight requests finish with the old object; new requests get the new one. The old model is freed when nobody references it.`,
    when: 'Hot switching: single-process services, demos, internal tools, quick rollbacks. Blue/green or canary deployment: production with multiple workers/instances.',
    whenNot: 'Don\'t rely on an in-process switch with several workers or replicas — each process has its own `app.state`; one request only switches the worker that received it.',
    where: 'Admin endpoints (protected!), deployment pipelines, Kubernetes rolling updates, canary releases in service meshes.',
    analogy: 'Changing the menu board in a café: you prepare the new board in the back (load), check prices make sense (compatibility), then hang it in one move (atomic swap). Customers mid-order keep the menu they were reading.',
    explanation: [
      {
        heading: 'Blue/green and canary',
        body: `- **Blue/green:** run the current version (blue) and the new one (green) side by side; switch the load balancer from blue to green at once; switch back to roll back.
- **Canary:** send a small share of traffic (e.g. 5%) to the new version, watch metrics, then increase.
- **Version in path:** keep \`/models/loan_model/versions/1.0/...\` and \`/1.1/...\` both live; clients move when ready.

These operate on whole processes/instances, so the multi-worker problem disappears.`,
      },
      {
        heading: 'Protect admin endpoints',
        body: 'An unauthenticated `/admin/model` lets anyone change your model. Require an admin token/role (module 10), or don\'t expose switching over HTTP at all — change configuration and redeploy.',
      },
    ],
    examples: [
      {
        id: 'switch-app',
        title: 'Hot-swap with a lock, a thread and an atomic reference',
        language: 'python',
        filename: 'switch_app.py',
        code: `import asyncio
import json
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.testclient import TestClient
from pydantic import BaseModel

MODELS_ROOT = Path("models/loan_model")


@dataclass(frozen=True)
class LoadedModel:            # model + its metadata travel together, never half-updated
    version: str
    model: Any
    meta: dict


def load_version(version: str) -> LoadedModel:
    folder = MODELS_ROOT / version
    return LoadedModel(version, joblib.load(folder / "model.joblib"),
                       json.loads((folder / "metadata.json").read_text()))


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.current = load_version("1.0")
    app.state.swap_lock = asyncio.Lock()
    yield


app = FastAPI(lifespan=lifespan)


class Application(BaseModel):
    age: int
    income: float
    experience: int


class SwitchRequest(BaseModel):
    version: str


@app.post("/predict")
def predict(application: Application, request: Request):
    current: LoadedModel = request.app.state.current      # grab ONE reference for this request
    row = pd.DataFrame([application.model_dump()], columns=current.meta["features"])
    return {"probability": round(float(current.model.predict_proba(row)[0, 1]), 3),
            "model_version": current.version}


@app.post("/admin/model")
async def switch_model(body: SwitchRequest, request: Request):
    if not (MODELS_ROOT / body.version / "model.joblib").exists():
        raise HTTPException(404, detail=f"Version {body.version} not found")
    async with request.app.state.swap_lock:                 # one switch at a time
        new = await run_in_threadpool(load_version, body.version)   # slow part, off the event loop
        if new.meta["features"] != request.app.state.current.meta["features"]:
            raise HTTPException(409, detail="New version expects different features")
        old_version = request.app.state.current.version
        request.app.state.current = new                     # atomic reference swap
    return {"switched_from": old_version, "switched_to": new.version}


body = {"age": 30, "income": 50000, "experience": 5}
with TestClient(app) as c:
    print("predict      :", c.post("/predict", json=body).json())
    print("switch 1.1   :", c.post("/admin/model", json={"version": "1.1"}).json())
    print("predict      :", c.post("/predict", json=body).json())
    r = c.post("/admin/model", json={"version": "2.0"})
    print("switch 2.0   :", r.status_code, r.json())
    r = c.post("/admin/model", json={"version": "7.0"})
    print("switch 7.0   :", r.status_code, r.json())
    print("predict      :", c.post("/predict", json=body).json())`,
        lineByLine: [
          {
            lines: '18-22',
            text: 'Model + metadata + version in one immutable object.',
          },
          {
            lines: '25-28',
            text: 'Load a version folder into a LoadedModel.',
          },
          {
            lines: '31-35',
            text: 'Startup: serve 1.0; create the lock.',
          },
          {
            lines: '53-56',
            text: 'A request uses one consistent reference from start to finish.',
          },
          {
            lines: '61-62',
            text: 'Unknown version → 404 before doing any work.',
          },
          {
            lines: '63-64',
            text: 'One switch at a time; the slow load runs in a worker thread so other requests keep flowing.',
          },
          {
            lines: '65-66',
            text: 'Different feature contract → 409 Conflict; the current model stays.',
          },
          {
            lines: '67-68',
            text: 'The swap is a single assignment — requests see either the old or the new object, never a mix.',
          },
          {
            lines: '73-81',
            text: 'Switch 1.0 → 1.1, try an incompatible version and a missing one.',
          },
        ],
        run: 'python switch_app.py',
        output: `predict      : {'probability': 0.622, 'model_version': '1.0'}
switch 1.1   : {'switched_from': '1.0', 'switched_to': '1.1'}
predict      : {'probability': 0.503, 'model_version': '1.1'}
switch 2.0   : 409 {'detail': 'New version expects different features'}
switch 7.0   : 404 {'detail': 'Version 7.0 not found'}
predict      : {'probability': 0.503, 'model_version': '1.1'}`,
        outputNote: 'Real output. Remember: with `--workers 4` this switches only one of the four processes.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Updating `app.state.model` and `app.state.meta` in two separate statements.',
        why: 'A request in between sees model 1.1 with metadata 1.0.',
        fix: 'One immutable bundle, one assignment.',
      },
      {
        mistake: 'Loading the new model directly in an async endpoint.',
        why: 'Blocks the event loop for the whole load.',
        fix: 'run_in_threadpool / a sync helper in a thread.',
      },
      {
        mistake: 'Hot-switching with multiple workers.',
        why: 'Workers disagree on the version.',
        fix: 'Redeploy (blue/green/rolling) or use shared configuration plus restarts.',
      },
    ],
    bestPractices: [
      'Immutable model bundles and atomic swaps.',
      'Compatibility checks before switching.',
      'Authenticated admin endpoints, or switch by redeploying.',
      'Keep the previous version ready for rollback.',
    ],
    realWorld: 'A pricing team canaries every new model to 5% of traffic for an hour via the service mesh, compares conversion and error metrics per `model_version`, then promotes it to 100% — rollback is a config change.',
    quiz: [
      {
        question: 'Why grab `current = request.app.state.current` once per request?',
        options: [
          'Speed',
          'So the whole request uses one consistent model+metadata, even if a switch happens mid-request',
          'Required by FastAPI',
          'To copy the model',
        ],
        answer: 1,
        explanation: 'The reference won\'t change under the request.',
      },
      {
        question: 'With 4 uvicorn workers, POST /admin/model hits one worker. Result?',
        options: ['All 4 switch', 'Only that worker switches', 'Server restarts', 'Error 500'],
        answer: 1,
        explanation: 'Each process has its own state.',
      },
      {
        question: 'What does blue/green deployment do?',
        options: [
          'Colours logs',
          'Runs old and new versions side by side and switches traffic between them',
          'Trains two models',
          'Encrypts models',
        ],
        answer: 1,
        explanation: 'Instant switch and rollback at the infrastructure level.',
      },
    ],
  },
  {
    id: 'ml-resource-cleanup',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Resource Cleanup on Shutdown',
    summary: 'Release models, close HTTP clients/database pools and free GPU memory after the lifespan\'s yield — inside try/finally so cleanup also runs when startup fails halfway.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['loading-models-lifespan'],
    related: ['model-loading-errors', 'ml-memory-management', 'dependencies-with-yield'],
    keywords: [
      'shutdown',
      'cleanup',
      'try finally',
      'aclose',
      'torch.cuda.empty_cache',
      'graceful shutdown',
      'SIGTERM',
    ],
    learningObjectives: [
      'Write cleanup code after yield',
      'Use try/finally so partial startups are cleaned up',
      'Know which resources need explicit closing',
    ],
    what: '**Resource cleanup** is releasing what startup acquired: model references, open HTTP clients, database connection pools, thread/process pools, temporary files, GPU memory.',
    why: 'Unclosed connections leak on the other side (database \'too many connections\'), unflushed logs/metrics are lost, temp files pile up, and in tests repeated app startups can exhaust memory or sockets. Clean shutdown also makes rolling deployments smooth.',
    how: `- Put cleanup after \`yield\`.
- Wrap the startup + yield in \`try:\` / \`finally:\` so cleanup runs even if a later startup step fails (the real demo below: the second model is missing, yet the HTTP client opened earlier is closed).
- Close async clients with \`await client.aclose()\`; dispose DB engines (\`await engine.dispose()\`).
- Drop model references (\`del\` / clear dicts). For PyTorch on GPU, after deleting models \`torch.cuda.empty_cache()\` returns cached memory to the driver.
- Uvicorn handles SIGTERM gracefully: stops accepting requests, lets in-flight ones finish (configurable timeout), then runs shutdown.`,
    when: 'Every lifespan that acquires something closable.',
    where: 'Lifespan functions; per-request resources use dependencies with yield instead.',
    analogy: 'Leaving a rented flat: hand back the keys, switch off the gas, empty the fridge — even if you had to leave early.',
    explanation: [
      {
        heading: 'What doesn\'t need much cleanup',
        body: 'A plain scikit-learn model is just Python memory; when the process exits, the OS reclaims it. Clearing references matters mostly for long-lived processes that swap models, for tests creating many apps, and for GPU memory.',
      },
    ],
    examples: [
      {
        id: 'cleanup-try-finally',
        title: 'Cleanup that also runs when startup fails halfway',
        language: 'python',
        filename: 'cleanup_demo.py',
        description: '`httpx.AsyncClient` stands in for any closable resource (feature-store client, DB pool). The second run points at a missing model.',
        code: `from contextlib import asynccontextmanager

import httpx
import joblib
from fastapi import FastAPI
from fastapi.testclient import TestClient


def make_app(second_model_path: str) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.http = httpx.AsyncClient(timeout=5)          # e.g. to call a feature store
        print("startup : http client opened")
        try:
            app.state.loan = joblib.load("models/loan_model/1.0/model.joblib")
            print("startup : loan model loaded")
            app.state.amount = joblib.load(second_model_path)    # may fail!
            print("startup : amount model loaded")
            yield
        finally:                                                 # runs on normal shutdown AND on errors
            await app.state.http.aclose()
            for name in ("loan", "amount"):
                if hasattr(app.state, name):
                    delattr(app.state, name)
            print("cleanup : http client closed, models released")

    return FastAPI(lifespan=lifespan)


print("--- normal run ---")
with TestClient(make_app("models/loan_model/1.1/model.joblib")):
    print("serving requests...")

print("--- second model missing ---")
try:
    with TestClient(make_app("models/amount/1.0/model.joblib")):
        pass
except FileNotFoundError as e:
    print("startup failed:", e.filename)`,
        lineByLine: [
          {
            lines: '9',
            text: 'An app factory so we can create apps with different model paths.',
          },
          {
            lines: '12-13',
            text: 'Acquire a resource first.',
          },
          {
            lines: '14-19',
            text: 'Load models, then serve (yield) — all inside try.',
          },
          {
            lines: '20-25',
            text: 'finally: always close the client and drop model references.',
          },
          {
            lines: '30-32',
            text: 'Normal start and stop.',
          },
          {
            lines: '34-39',
            text: 'Second model missing: startup fails, yet cleanup still ran.',
          },
        ],
        run: 'python cleanup_demo.py',
        output: `--- normal run ---
startup : http client opened
startup : loan model loaded
startup : amount model loaded
serving requests...
cleanup : http client closed, models released
--- second model missing ---
startup : http client opened
startup : loan model loaded
cleanup : http client closed, models released
startup failed: models/amount/1.0/model.joblib`,
        outputNote: 'Real output.',
      },
      {
        id: 'gpu-cleanup',
        title: 'GPU memory release (PyTorch)',
        language: 'python',
        description: 'Pattern for a GPU model in a lifespan. Not executed here (no GPU in the verification environment).',
        code: `@asynccontextmanager
async def lifespan(app: FastAPI):
    model = LoanNet()
    model.load_state_dict(torch.load("loan_net.pt", map_location="cpu", weights_only=True))
    app.state.model = model.to("cuda").eval()
    try:
        yield
    finally:
        del app.state.model
        torch.cuda.empty_cache()   # give cached GPU memory back to the driver`,
        outputNote: 'Illustrative — not executed. Important when several processes share a small (e.g. 6 GB) GPU.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Cleanup after yield without try/finally.',
        why: 'If startup fails after acquiring resources, they leak.',
        fix: 'try/finally around startup + yield.',
      },
      {
        mistake: 'Creating a new HTTP client per request.',
        why: 'Connection churn, slow, can exhaust sockets.',
        fix: 'One shared client from lifespan, closed at shutdown.',
      },
      {
        mistake: 'Killing containers with SIGKILL immediately.',
        why: 'No graceful shutdown; in-flight requests fail.',
        fix: 'SIGTERM + grace period.',
      },
    ],
    bestPractices: [
      'Every acquire in startup has a release in finally.',
      'Share clients/pools via lifespan.',
      'Configure graceful shutdown timeouts.',
    ],
    realWorld: 'A service\'s database started rejecting connections during deployments because old pods never closed their pools. Adding `await engine.dispose()` in the lifespan\'s finally block fixed it.',
    quiz: [
      {
        question: 'Where does shutdown cleanup go in a lifespan?',
        options: [
          'Before yield',
          'After yield (ideally in finally)',
          'In each endpoint',
          'In middleware',
        ],
        answer: 1,
        explanation: 'After yield runs at shutdown.',
      },
      {
        question: 'Why use try/finally?',
        options: [
          'Speed',
          'Cleanup runs even if startup fails partway',
          'Required syntax',
          'To catch 422s',
        ],
        answer: 1,
        explanation: 'The demo shows the client closed despite the failure.',
      },
      {
        question: 'What does torch.cuda.empty_cache() do?',
        options: [
          'Deletes the model',
          'Returns cached, unused GPU memory to the driver',
          'Trains faster',
          'Clears the CPU cache',
        ],
        answer: 1,
        explanation: 'Useful after deleting GPU tensors.',
      },
    ],
  },
  {
    id: 'workers-model-memory',
    moduleId: 'm18',
    groupId: 'm18-model-loading',
    title: 'Worker Processes and Duplicated Model Memory',
    summary: 'Each uvicorn worker is a separate process that runs the lifespan and loads its own model copy; preloading can share pages via copy-on-write, with caveats.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['loading-models-lifespan', 'ml-memory-management', 'production-servers'],
    related: [
      'model-version-switching',
      'horizontal-scaling',
      'cpu-bound-inference',
      'thread-pools',
    ],
    keywords: [
      'workers',
      'uvicorn --workers',
      'gunicorn',
      'preload',
      'copy-on-write',
      'multiprocessing',
      'memory duplication',
      'PSS',
    ],
    learningObjectives: [
      'Explain why each worker has its own model copy',
      'Observe it with real uvicorn worker logs',
      'Weigh preload/copy-on-write, fewer workers, threads and horizontal scaling',
    ],
    what: `\`uvicorn app:app --workers 3\` starts a parent process and **3 worker processes**. Processes don't share Python memory, so each worker imports your app, **runs the lifespan** and **loads its own copy of the model**.

Memory ≈ workers × (Python + libraries + model).`,
    why: 'Workers let you use several CPU cores (Python\'s GIL limits one process to one core for Python code). But for big models, duplication can exhaust RAM — or GPU memory, if each worker loads the model on the GPU.',
    how: `Options:

- **Fewer workers + threads:** scikit-learn/NumPy release the GIL in heavy native code; the thread pool behind sync endpoints can overlap requests in one process.
- **Preload + copy-on-write:** Gunicorn's \`--preload\` imports the app (and a module-level model) once in the master before forking; Linux shares those memory pages between workers until they are written to. Caveats: Python's reference counting writes to object headers, so shared pages gradually get copied; models loaded in the **lifespan** are still loaded per worker (lifespan runs in each worker); not available on Windows (no fork).
- **Horizontal scaling:** more containers, each with 1–2 workers — the usual approach in Kubernetes.
- **Separate model server:** one process holds the model (e.g. Triton, or a dedicated inference service) and API workers call it.`,
    when: 'Whenever you set `--workers` > 1 with non-trivial models, or plan capacity.',
    where: 'Production server configuration (`fastapi run --workers`, uvicorn, gunicorn with uvicorn workers), container sizing.',
    analogy: 'Four chefs in four separate kitchens each need their own copy of the cookbook. Photocopying it once before they move in (preload) saves paper — until they start scribbling notes in it.',
    explanation: [
      {
        heading: 'What the real runs show',
        body: `- \`uvicorn --workers 3\` with the 63 MB forest loaded in the lifespan: three \`worker pid=... loaded model, process RAM = 377 MB\` lines — **three separate loads, ~1.1 GB total**.
- \`gunicorn --preload -w 3 -k uvicorn_worker.UvicornWorker\` with the model loaded at module level: \`model loaded in pid=...\` printed **once** (master). Each worker still *reports* RSS ≈ 270 MB, because RSS counts shared pages in every process — but the kernel's proportional measure (PSS) for one worker was ~114 MB, i.e. much of the memory was genuinely shared.`,
      },
      {
        heading: 'Windows note',
        body: 'On your Windows laptop, multiple workers use *spawn* instead of fork, so there is no copy-on-write sharing; for development use a single worker anyway. Production Linux containers behave as described.',
      },
      {
        heading: 'Hot switching and workers',
        body: 'In-process state (current model version, caches, counters) is per worker. That\'s why version switching in production is done by redeploying, and shared state belongs in Redis/a database.',
      },
    ],
    examples: [
      {
        id: 'uvicorn-workers',
        title: 'Three uvicorn workers = three model loads',
        language: 'python',
        filename: 'workers_app.py',
        code: `import os
from contextlib import asynccontextmanager

import joblib
from fastapi import FastAPI


def rss_mb() -> float:
    with open("/proc/self/status") as f:
        for line in f:
            if line.startswith("VmRSS:"):
                return int(line.split()[1]) / 1024


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load("rf_300_full_depth.joblib")
    print(f"worker pid={os.getpid()} loaded model, process RAM = {rss_mb():.0f} MB", flush=True)
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/whoami")
def whoami():
    return {"pid": os.getpid(), "ram_mb": round(rss_mb())}`,
        lineByLine: [
          {
            lines: '8-12',
            text: 'Report this process\'s resident memory (Linux).',
          },
          {
            lines: '15-19',
            text: 'The lifespan loads the forest and prints the worker\'s PID — it runs once per worker.',
          },
          {
            lines: '25-27',
            text: 'Shows which worker answered.',
          },
        ],
        run: 'uvicorn workers_app:app --workers 3 --port 8766   # then: curl localhost:8766/whoami (several times)',
        output: `INFO:     Uvicorn running on http://127.0.0.1:8766 (Press CTRL+C to quit)
INFO:     Started parent process [28959]
INFO:     Started server process [28962]
INFO:     Waiting for application startup.
INFO:     Started server process [28961]
INFO:     Waiting for application startup.
INFO:     Started server process [28963]
INFO:     Waiting for application startup.
worker pid=28962 loaded model, process RAM = 376 MB
INFO:     Application startup complete.
worker pid=28961 loaded model, process RAM = 377 MB
INFO:     Application startup complete.
worker pid=28963 loaded model, process RAM = 377 MB
INFO:     Application startup complete.

$ curl localhost:8766/whoami   (6 times)
{"pid":28963,"ram_mb":377}
{"pid":28962,"ram_mb":377}
{"pid":28963,"ram_mb":377}
{"pid":28962,"ram_mb":377}
{"pid":28962,"ram_mb":377}
{"pid":28962,"ram_mb":377}`,
        outputNote: 'Real output on Linux (uvicorn 0.55). Which worker answers each request is decided by the OS.',
      },
      {
        id: 'gunicorn-preload',
        title: 'Preload: load once in the master, fork workers',
        language: 'python',
        filename: 'preload_app.py',
        code: `import os

import joblib
from fastapi import FastAPI

MODEL = joblib.load("rf_300_full_depth.joblib")   # module level: runs in the master with --preload
print(f"model loaded in pid={os.getpid()}", flush=True)


def mem() -> dict:
    out = {}
    with open("/proc/self/status") as f:
        for line in f:
            if line.split(":")[0] in ("VmRSS", "RssAnon", "RssFile"):
                out[line.split(":")[0]] = int(line.split()[1]) // 1024
    return out


app = FastAPI()


@app.get("/whoami")
def whoami():
    return {"pid": os.getpid(), **mem()}`,
        lineByLine: [
          {
            lines: '6-7',
            text: 'Module-level load: with --preload this runs once in the gunicorn master before workers are forked.',
          },
          {
            lines: '10-16',
            text: 'Report RSS split into anonymous and file-backed memory.',
          },
          {
            lines: '22-24',
            text: 'Endpoint reporting PID and memory.',
          },
        ],
        run: 'gunicorn preload_app:app --preload -w 3 -k uvicorn_worker.UvicornWorker -b 127.0.0.1:8767',
        output: `model loaded in pid=29316
[2026-12-05 20:03:34 +0000] [29316] [INFO] Starting gunicorn 26.2.0
[2026-12-05 20:03:34 +0000] [29316] [INFO] Using worker: uvicorn_worker.UvicornWorker
[2026-12-05 20:03:34 +0000] [29324] [INFO] Booting worker with pid: 29324
[2026-12-05 20:03:34 +0000] [29325] [INFO] Booting worker with pid: 29325
[2026-12-05 20:03:34 +0000] [29326] [INFO] Booting worker with pid: 29326

$ curl localhost:8767/whoami
{"pid":29326,"VmRSS":270,"RssAnon":250,"RssFile":19}

$ grep Pss /proc/<worker pid>/smaps_rollup
Pss:              114308 kB`,
        outputNote: 'Real output (gunicorn 26.2, uvicorn-worker 0.4, Linux; some log lines omitted). Sharing decreases over time as reference counting touches objects. Not applicable on Windows.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Setting `--workers` to the number of cores without checking RAM.',
        why: 'workers × model size can exceed memory → OOM kills.',
        fix: 'Budget memory per worker first.',
      },
      {
        mistake: 'Expecting --preload to share a model loaded in the lifespan.',
        why: 'Lifespan runs inside each worker after the fork.',
        fix: 'Module-level load for preload sharing (accepting its trade-offs), or fewer workers.',
      },
      {
        mistake: 'Several GPU workers on one small GPU.',
        why: 'Each needs its own model copy + CUDA context.',
        fix: 'One GPU worker (batching) or a dedicated inference server.',
      },
    ],
    bestPractices: [
      'In containers: 1–2 workers per container, scale with replicas.',
      'Measure total memory with all workers running.',
      'Keep shared state outside processes (Redis/DB).',
    ],
    realWorld: 'A team ran 8 workers with a 2 GB model on a 16 GB VM and suffered random OOM restarts. They switched to 2 workers per container on 4 smaller containers behind a load balancer: same throughput, stable memory, and rolling updates for free.',
    quiz: [
      {
        question: 'With `--workers 4`, how many times does the lifespan run?',
        options: ['Once', '4 times (once per worker)', 'Never', 'Per request'],
        answer: 1,
        explanation: 'Each worker process runs it.',
      },
      {
        question: 'What does copy-on-write sharing rely on?',
        options: [
          'Threads',
          'Forking after loading, so workers share unchanged memory pages',
          'Redis',
          'The GIL',
        ],
        answer: 1,
        explanation: 'Pages are shared until written.',
      },
      {
        question: 'Why can shared pages slowly become private after preload?',
        options: [
          'Python reference counting writes to object headers',
          'Linux bug',
          'joblib re-reads files',
          'Workers retrain',
        ],
        answer: 0,
        explanation: 'Touching objects modifies their pages, triggering copies.',
      },
    ],
  },
];
