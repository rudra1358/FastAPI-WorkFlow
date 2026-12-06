import type { Topic } from '../../../types/content';

/*
 * m18 — 18.7 Advanced ML API features (group m18-advanced).
 * Most examples reuse the churn model from `ml-arch-complete-implementation`
 * (models/churn_v1.joblib). All Python code was executed; outputs are real unless noted.
 */

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'cpu-bound-inference',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'CPU-Bound Inference: Why async def Does Not Make Your Model Faster',
    summary: 'A real timing experiment shows that CPU-heavy prediction inside async def freezes the whole server. Learn when to use def (threadpool), run_in_threadpool / anyio.to_thread, process pools, workers and GPU serving.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    prerequisites: ['def-vs-async-def', 'python-event-loop', 'thread-pools', 'ml-prediction-endpoint'],
    related: ['async-endpoints', 'sync-vs-async', 'celery-ml-task-queues', 'long-running-predictions', 'gpu-inference-scaling', 'workers-model-memory'],
    keywords: ['async', 'event loop', 'blocking', 'CPU-bound', 'I/O-bound', 'threadpool', 'run_in_threadpool', 'anyio.to_thread', 'ProcessPoolExecutor', 'GIL', 'workers'],
    learningObjectives: [
      'Explain the difference between I/O-bound and CPU-bound work',
      'Prove with timings that CPU work inside async def blocks every other request',
      'Choose between def, run_in_threadpool / anyio.to_thread, ProcessPoolExecutor, multiple workers and task queues',
      'Know when GPU-serving infrastructure or distributed queues are the right answer',
    ],
    what:
      '- **I/O-bound** work spends its time *waiting* — for a database, a file, an LLM API. While waiting, the CPU is idle.\n- **CPU-bound** work keeps the CPU *busy calculating* — `model.predict()`, image resizing, feature engineering, tokenisation.\n\n`async def` + `await` only helps with **waiting**. FastAPI runs every `async def` endpoint on **one event loop** (one thread). If an `async def` function computes for 0.5 s without awaiting anything, the event loop is stuck for 0.5 s — *no other request*, not even `/health`, can be handled.\n\nA plain **`def`** endpoint is run by FastAPI in a **threadpool**, so the event loop stays free.',
    why: 'Many beginners write `async def predict(...)` because "async is faster". For ML that is often the worst choice: under load the API becomes single-file — requests queue up, health checks time out, the orchestrator restarts "unhealthy" containers. Understanding this is the difference between a demo and a production ML API.',
    how:
      '1. A request arrives; the event loop calls your endpoint.\n2. **`async def` + CPU work:** the loop runs your computation itself and cannot switch to anything else until you return (there is no `await` where it could switch).\n3. **`def`:** FastAPI sends the function to a worker thread (`anyio.to_thread`) and the loop keeps serving other requests (it can answer `/ping` immediately).\n4. **Python\'s GIL** (Global Interpreter Lock) lets only one thread run *Python bytecode* at a time, so threads give **responsiveness** but not more CPU throughput for pure-Python work. Libraries like NumPy, scikit-learn (many parts) and PyTorch release the GIL inside their C code, so threads *can* run those in parallel.\n5. **Processes** (`ProcessPoolExecutor`, multiple Uvicorn workers) have separate GILs → true parallel CPU use across cores.',
    when:
      '- **`def` endpoint** — default for sklearn/XGBoost/PyTorch CPU inference taking milliseconds.\n- **`async def` + `await run_in_threadpool(fn, ...)` / `await anyio.to_thread.run_sync(fn, ...)`** — when the endpoint must be async (e.g. it also awaits an HTTP call or DB) but has a CPU step.\n- **`ProcessPoolExecutor`** — heavy pure-Python CPU work that needs several cores within one service.\n- **More Uvicorn/Gunicorn workers** — the simplest way to use all cores for many short predictions (each worker loads its own model copy — see `workers-model-memory`).\n- **Background workers / task queues (Celery, RQ, Arq)** — predictions taking seconds to minutes; return a job id (see `long-running-predictions`, `celery-ml-task-queues`).\n- **GPU-serving infrastructure (NVIDIA Triton, TorchServe, vLLM/TGI for LLMs)** — big deep-learning models, high traffic, dynamic batching on GPUs; FastAPI often stays in front as the gateway.',
    whenNot: 'Do not wrap genuinely async I/O (httpx.AsyncClient, async DB drivers) in threads — just `await` it. Do not put a 5-minute model run in any request/response endpoint, threaded or not; use a queue.',
    where: 'Every ML API that serves models with Python: the choice of `def`/`async def`/executor decides throughput and whether health checks stay green under load.',
    analogy: 'A restaurant with one waiter (the event loop). If the waiter goes into the kitchen to cook a 10-minute dish himself (CPU work in async def), every other table waits. If he hands the order to the cooks (threadpool/process pool) he can keep taking orders. Waiting for a delivery (I/O) is fine — he serves other tables while the courier is on the way (`await`).',
    explanation: [
      {
        heading: 'The experiment: four ways to run the same CPU-heavy "model"',
        body: 'We ran a real Uvicorn server (1 worker) with a pure-Python function that takes ~0.35–0.55 s of CPU. For each endpoint style we fired **4 prediction requests at the same time** plus **one /ping** 50 ms later, and measured total time and how long the ping waited:\n\n```text\none prediction alone: 0.34s\n\n/predict/async-blocking    4 predictions took  1.43s | /ping waited  1.37s\n/predict/sync              4 predictions took  1.39s | /ping waited  0.12s\n/predict/threadpool        4 predictions took  1.39s | /ping waited  0.09s\n/predict/process           4 predictions took  0.49s | /ping waited  0.01s\n```\n(Real output from the second of two runs on a 4-core sandbox; numbers vary per machine and run, the pattern does not.)',
      },
      {
        heading: 'Reading the results',
        body: '- **async-blocking:** the 4 predictions ran one after another (~4 × 0.35 s) *and* the ping waited **1.37 s** — the server was frozen. This is the bug.\n- **sync (`def`) and threadpool:** total time is the same (the GIL serialises pure-Python work) but the ping answered in ~0.1 s — the server stays **responsive**.\n- **process pool:** 4 processes on 4 cores ran in parallel → **~3× faster** and the ping was instant. Cost: each process needs its own model copy and data must be pickled between processes.',
      },
      {
        heading: 'Decision table',
        body: '```text\nWork in the endpoint                      Use\n----------------------------------------  -----------------------------------------\nawait httpx / async DB / LLM API          async def + await\nsklearn/XGBoost/torch predict (ms)        def   (threadpool)  + several workers\nasync endpoint that also has a CPU step   await run_in_threadpool(...) / anyio.to_thread.run_sync(...)\nheavy pure-Python CPU, need many cores    ProcessPoolExecutor (model loaded per process)\nseconds-to-minutes jobs                   task queue (Celery/RQ/Arq) + job id + polling\nlarge GPU models, high traffic            Triton / TorchServe / vLLM behind FastAPI\n```',
      },
      {
        heading: 'Threadpool size',
        body: 'FastAPI/Starlette run `def` endpoints in AnyIO\'s default thread limiter (40 threads). For ML this is usually plenty; it limits how many sync requests run at once per worker. Heavy models + 40 parallel threads can oversubscribe CPU — also limit library threads (`torch.set_num_threads`, `OMP_NUM_THREADS`).',
      },
    ],
    visual: { type: 'custom', title: 'Event loop vs threadpool', caption: 'See how blocking work in async def freezes every other request.', component: 'sync-vs-async' },
    examples: [
      {
        id: 'cpu-four-endpoints',
        title: 'The app under test — four endpoint styles',
        language: 'python',
        filename: 'cpu_app.py',
        code: `"""INFERENCE CODE - four ways to run the same CPU-heavy 'model'."""
import asyncio
import time
from concurrent.futures import ProcessPoolExecutor
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool


def heavy_model(n: int = 10_000_000) -> int:
    """Pure-Python CPU work (~0.5 s) standing in for a slow model.predict()."""
    total = 0
    for i in range(n):
        total += i % 7
    return total


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = ProcessPoolExecutor(max_workers=4)   # separate processes = separate GILs
    yield
    app.state.pool.shutdown()


app = FastAPI(lifespan=lifespan)


@app.get("/ping")
async def ping():
    return {"pong": time.perf_counter()}


@app.get("/predict/async-blocking")
async def predict_async_blocking():          # WRONG: CPU work directly inside async def
    return {"result": heavy_model()}


@app.get("/predict/sync")
def predict_sync():                          # plain def -> FastAPI runs it in a threadpool
    return {"result": heavy_model()}


@app.get("/predict/threadpool")
async def predict_threadpool():              # async def, but offload explicitly
    return {"result": await run_in_threadpool(heavy_model)}


@app.get("/predict/process")
async def predict_process():                 # true parallelism across CPU cores
    loop = asyncio.get_running_loop()
    return {"result": await loop.run_in_executor(app.state.pool, heavy_model)}`,
        lineByLine: [
          { lines: '11-16', text: 'A pure-Python loop that keeps one CPU core busy for ~0.5 s — a stand-in for a slow model.predict().' },
          { lines: '19-23', text: 'A process pool with 4 workers, created once and shut down cleanly.' },
          { lines: '29-31', text: '/ping: an instant endpoint used to measure whether the server is responsive.' },
          { lines: '34-36', text: 'WRONG: CPU work directly inside async def blocks the event loop.' },
          { lines: '39-41', text: 'Plain def: FastAPI runs it in the threadpool automatically.' },
          { lines: '44-46', text: 'async def that explicitly offloads CPU work with run_in_threadpool (same effect as def).' },
          { lines: '49-52', text: 'async def that runs the work in another process → real multi-core parallelism.' },
        ],
      },
      {
        id: 'cpu-experiment',
        title: 'The timing experiment against a real Uvicorn server',
        language: 'python',
        filename: 'experiment.py',
        code: `"""Timing experiment: 4 concurrent predictions + 1 health ping, against a real Uvicorn server."""
import asyncio, subprocess, sys, time
import httpx

URL = "http://127.0.0.1:18763"


async def run(endpoint: str) -> None:
    async with httpx.AsyncClient(base_url=URL, timeout=60) as client:
        await client.get(endpoint)                          # warm-up (process pool start-up etc.)
        start = time.perf_counter()

        async def ping_later():
            await asyncio.sleep(0.05)                       # ping while predictions are running
            t = time.perf_counter()
            await client.get("/ping")
            return time.perf_counter() - t

        results = await asyncio.gather(*[client.get(endpoint) for _ in range(4)], ping_later())
        total = time.perf_counter() - start
        print(f"{endpoint:26s} 4 predictions took {total:5.2f}s | /ping waited {results[-1]:5.2f}s")


async def main():
    single = time.perf_counter()
    async with httpx.AsyncClient(base_url=URL) as c:
        await c.get("/predict/sync")
    print(f"one prediction alone: {time.perf_counter() - single:.2f}s\\n")
    for ep in ["/predict/async-blocking", "/predict/sync", "/predict/threadpool", "/predict/process"]:
        await run(ep)


server = subprocess.Popen([sys.executable, "-m", "uvicorn", "cpu_app:app", "--port", "18763", "--log-level", "warning"])
try:
    for _ in range(50):
        try:
            httpx.get(URL + "/ping"); break
        except httpx.ConnectError:
            time.sleep(0.2)
    asyncio.run(main())
finally:
    server.terminate(); server.wait()`,
        lineByLine: [
          { lines: '8-21', text: 'For one endpoint: warm up, then send 4 predictions concurrently plus a ping 50 ms later; measure total time and ping latency.' },
          { lines: '24-30', text: 'Measure one prediction alone, then test each endpoint style.' },
          { lines: '33-42', text: 'Start a real Uvicorn server in a subprocess (TestClient would not show real concurrency), wait until it answers, run, then stop it.' },
        ],
        run: 'python experiment.py',
        output: `one prediction alone: 0.34s

/predict/async-blocking    4 predictions took  1.43s | /ping waited  1.37s
/predict/sync              4 predictions took  1.39s | /ping waited  0.12s
/predict/threadpool        4 predictions took  1.39s | /ping waited  0.09s
/predict/process           4 predictions took  0.49s | /ping waited  0.01s`,
        outputNote: 'Real output (second run; the first run showed the same pattern: ping waited 1.61 s / 0.10 s / 0.20 s / 0.01 s). Timings depend on your CPU.',
      },
      {
        id: 'cpu-process-pool-model',
        title: 'A process pool that loads the model once per worker process',
        language: 'python',
        filename: 'proc_pool.py',
        description: 'Processes do not share memory, so each one must load the model. The `initializer` runs once when a worker process starts.',
        code: `"""INFERENCE CODE - a process pool where EACH worker process loads the model once."""
import asyncio
import os
from concurrent.futures import ProcessPoolExecutor
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI

_pipeline = None                                   # one copy per worker PROCESS


def _init_worker(model_path: str) -> None:
    global _pipeline
    _pipeline = joblib.load(model_path)["pipeline"]


def _predict(rows: list[dict]) -> dict:            # runs inside a worker process
    probs = _pipeline.predict_proba(pd.DataFrame(rows))[:, 1].round(3).tolist()
    return {"pid": os.getpid(), "probs": probs}     # only picklable data goes back


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = ProcessPoolExecutor(max_workers=2, initializer=_init_worker,
                                         initargs=("models/churn_v1.joblib",))
    yield
    app.state.pool.shutdown()


app = FastAPI(lifespan=lifespan)


@app.post("/predict")
async def predict(rows: list[dict]):
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(app.state.pool, _predict, rows)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    rows = [{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}]
    with TestClient(app) as c:
        print("API process pid:", os.getpid())
        for _ in range(3):
            print(c.post("/predict", json=rows).json())`,
        lineByLine: [
          { lines: '11-16', text: 'A module-level slot filled once in EACH worker process by the initializer.' },
          { lines: '19-21', text: 'The function executed in the worker: it uses that process\'s model and returns only plain, picklable data.' },
          { lines: '26-27', text: 'Create the pool with initializer + initargs (the model path).' },
          { lines: '36-38', text: 'The async endpoint awaits the result without blocking the event loop.' },
        ],
        output: `API process pid: 21643
{'pid': 21650, 'probs': [0.987]}
{'pid': 21650, 'probs': [0.987]}
{'pid': 21650, 'probs': [0.987]}`,
        outputNote: 'Real output — the prediction ran in a different process (pid 21650) than the API (21643). Process ids differ on every run.',
      },
      {
        id: 'cpu-anyio-to-thread',
        title: 'Offloading a CPU step inside an async endpoint (anyio.to_thread)',
        language: 'python',
        code: `import anyio

@app.post("/enrich-and-predict")
async def enrich_and_predict(c: Customer, request: Request):
    extra = await request.app.state.http.get(f"/crm/{c.customer_id}")    # I/O -> await
    X = build_features(c, extra.json())
    proba = await anyio.to_thread.run_sync(request.app.state.pipeline.predict_proba, X)  # CPU -> thread
    return {"churn_probability": round(float(proba[0, 1]), 3)}`,
        lineByLine: [
          { lines: '5', text: 'Real async I/O is awaited normally.' },
          { lines: '7', text: 'The CPU-bound model call runs in a worker thread; `run_in_threadpool` from fastapi.concurrency does the same.' },
        ],
        outputNote: 'Pattern excerpt (depends on an HTTP client and helpers defined elsewhere); the equivalent run_in_threadpool endpoint is verified in the experiment above.',
      },
    ],
    commonMistakes: [
      { mistake: '`async def predict(...)` with `model.predict()` inside.', why: 'Blocks the event loop; all requests wait (1.37 s ping in the experiment).', fix: 'Use `def`, or `await run_in_threadpool(...)`.' },
      { mistake: 'Believing threads make pure-Python CPU work faster.', why: 'The GIL serialises Python bytecode; total time stayed ~1.4 s.', fix: 'Use processes (workers or ProcessPoolExecutor) for throughput.' },
      { mistake: 'Calling `requests.get()` or `time.sleep()` inside async def.', why: 'Same blocking problem for I/O.', fix: 'httpx.AsyncClient / `await asyncio.sleep()`, or make the endpoint def.' },
      { mistake: 'Using a process pool without loading the model per process.', why: 'Sending the model with every task is slow (pickling) or fails.', fix: 'Load it once per process with an initializer.' },
      { mistake: 'Starting many workers with a large model on a small machine.', why: 'Each worker holds a full copy → out of memory.', fix: 'Size workers to RAM; consider a dedicated model server.' },
    ],
    bestPractices: [
      'Default to `def` for model inference endpoints; reserve `async def` for awaitable I/O.',
      'Measure with a real server and concurrent requests, not single requests.',
      'Scale CPU throughput with processes (workers), responsiveness with threads.',
      'Move anything longer than a few seconds to a background worker/queue.',
      'Limit library thread counts per worker to avoid CPU oversubscription.',
    ],
    realWorld: 'A team\'s churn API passed all tests but timed out in production: Kubernetes health checks failed during traffic peaks and pods were restarted in a loop. The prediction endpoint was `async def` calling `predict_proba` on a 300-tree forest. Changing one keyword to `def` and running 4 Uvicorn workers per pod fixed both latency and the restarts.',
    quiz: [
      { question: 'In the experiment, why did /ping wait 1.37 s with the async-blocking endpoint?', options: ['The network was slow', 'CPU work inside async def blocked the single event loop', 'The process pool was busy', 'Pydantic validation'], answer: 1, explanation: 'Nothing else can run on the event loop until the CPU-bound function returns.' },
      { question: 'What does FastAPI do with a plain `def` endpoint?', options: ['Runs it on the event loop', 'Runs it in a threadpool', 'Runs it in a new process', 'Rejects it'], answer: 1, explanation: 'Sync endpoints are offloaded to worker threads.' },
      { question: 'Why did def/threadpool NOT reduce total time for the pure-Python workload?', options: ['Threads are disabled', 'The GIL allows one thread to run Python bytecode at a time', 'Uvicorn limits threads to 1', 'The model was cached'], answer: 1, explanation: 'Threads keep the server responsive but do not parallelise pure-Python CPU work.' },
      { question: 'Best tool for a prediction that takes 3 minutes?', options: ['async def', 'def', 'A task queue with a job id and polling', 'A bigger threadpool'], answer: 2, explanation: 'Long jobs should not hold an HTTP request open; queue them.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'csv-batch-inference',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'CSV Uploads for Batch Inference (pandas)',
    summary: 'Let users upload a CSV, validate columns and rows, predict all valid rows in one vectorised call, and return JSON or a downloadable CSV.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['file-uploads', 'batch-prediction', 'ml-arch-complete-implementation'],
    related: ['excel-upload-inference', 'large-dataset-processing', 'custom-responses', 'ml-data-validation'],
    keywords: ['CSV', 'UploadFile', 'pandas', 'read_csv', 'batch', 'Content-Disposition', 'download'],
    learningObjectives: [
      'Parse an uploaded CSV safely with pandas and size limits',
      'Validate required columns (422) and individual rows (report, don\'t crash)',
      'Return results as JSON or as a CSV file download',
    ],
    what: 'A **CSV batch inference endpoint** accepts a spreadsheet-style file with many rows (customers, transactions, …), runs the model on all of them, and returns one prediction per row — as JSON for programs or as a CSV file for humans who open it in Excel.',
    why: 'Business users live in spreadsheets. Instead of sending 5,000 single requests, they upload one file and get scores back. One vectorised `predict_proba` on 5,000 rows is also far faster than 5,000 calls.',
    how: '1. `file: UploadFile` → check extension and size (`file.file.read(MAX + 1)`).\n2. `pd.read_csv(io.BytesIO(raw))` inside try/except → 400 on parse errors.\n3. Check required columns → **422** listing what is missing.\n4. Row-level validation with vectorised pandas checks → mark bad rows as `invalid_row` instead of failing the whole file.\n5. One `predict_proba` call on the valid rows.\n6. `output=json` → records; `output=csv` → `Response(df.to_csv(), media_type="text/csv", headers={"Content-Disposition": "attachment; ..."})`.',
    when: 'Periodic scoring of lists (marketing campaigns, risk reviews), user-facing "upload & score" tools, back-office jobs.',
    whenNot: 'Files of hundreds of MB → chunked processing or a background job (see `large-dataset-processing`, `long-running-predictions`).',
    where: 'CRM churn scoring, credit pre-screening of applicant lists, lead scoring for sales teams.',
    analogy: 'Handing the bank a whole stack of cheques at once instead of queueing for each one.',
    explanation: [
      {
        heading: 'Fail the file vs flag the row',
        body: '- **File-level problems** (not a CSV, unparseable, required column missing, too many rows) → reject the whole request with 400/413/415/422.\n- **Row-level problems** (`"abc"` as a price, an unknown contract type) → keep going, mark the row, return counts. Users fix 2 rows instead of re-uploading blindly.',
      },
      {
        heading: 'Why def here',
        body: 'Parsing CSV and predicting are CPU work, so the endpoint is a plain `def` and reads the upload synchronously with `file.file.read()` (see `cpu-bound-inference`).',
      },
    ],
    examples: [
      {
        id: 'csv-batch-endpoint',
        title: 'INFERENCE CODE — /predict/csv',
        language: 'python',
        filename: 'csv_batch.py',
        code: `"""INFERENCE CODE - upload a CSV, get predictions for every row (JSON or CSV)."""
import io
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.responses import Response

FEATURES = ["tenure_months", "monthly_charges", "support_calls", "contract"]
REQUIRED = ["customer_id", *FEATURES]          # id column so users can match results
MAX_BYTES, MAX_ROWS = 5 * 1024 * 1024, 50_000


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    yield


app = FastAPI(lifespan=lifespan)


def read_csv_upload(raw: bytes) -> pd.DataFrame:
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except (pd.errors.ParserError, UnicodeDecodeError, pd.errors.EmptyDataError) as exc:
        raise HTTPException(400, f"Could not parse CSV: {exc.__class__.__name__}")
    missing = [c for c in REQUIRED if c not in df.columns]
    if missing:
        raise HTTPException(422, {"error": "missing columns", "missing": missing})
    if len(df) > MAX_ROWS:
        raise HTTPException(413, f"Too many rows ({len(df)}); max is {MAX_ROWS}")
    return df


def validate_rows(df: pd.DataFrame) -> pd.Series:
    """Row-level checks -> boolean mask of valid rows (bad rows are reported, not fatal)."""
    num = df[["tenure_months", "monthly_charges", "support_calls"]].apply(pd.to_numeric, errors="coerce")
    ok = num.notna().all(axis=1) & (num["tenure_months"] >= 0) & (num["monthly_charges"] > 0)
    ok &= df["contract"].isin(["month-to-month", "one-year", "two-year"])
    df[num.columns] = num
    return ok


@app.post("/predict/csv")
def predict_csv(file: UploadFile, request: Request, output: Literal["json", "csv"] = "json"):
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(415, "Please upload a .csv file")
    raw = file.file.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise HTTPException(413, "File larger than 5 MB")
    df = read_csv_upload(raw)
    ok = validate_rows(df)
    df["churn_probability"] = None
    if ok.any():   # ONE vectorised call for all valid rows - not a Python loop
        df.loc[ok, "churn_probability"] = request.app.state.pipeline.predict_proba(df.loc[ok, FEATURES])[:, 1].round(3)
    df["status"] = ok.map({True: "ok", False: "invalid_row"})
    if output == "csv":
        return Response(df.to_csv(index=False), media_type="text/csv",
                        headers={"Content-Disposition": 'attachment; filename="predictions.csv"'})
    return {"rows": len(df), "valid": int(ok.sum()), "invalid": int((~ok).sum()),
            "predictions": df[["customer_id", "churn_probability", "status"]].to_dict(orient="records")}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    csv_text = """customer_id,tenure_months,monthly_charges,support_calls,contract
C001,2,95.5,4,month-to-month
C002,60,30.0,0,two-year
C003,12,abc,1,one-year
C004,24,55.0,1,weekly
"""
    with TestClient(app) as c:
        r = c.post("/predict/csv", files={"file": ("customers.csv", csv_text, "text/csv")})
        print(r.status_code, r.json())
        r = c.post("/predict/csv?output=csv", files={"file": ("customers.csv", csv_text, "text/csv")})
        print(r.status_code, r.headers["content-disposition"]); print(r.text)
        r = c.post("/predict/csv", files={"file": ("x.csv", "customer_id,tenure_months\\nC1,3\\n", "text/csv")})
        print(r.status_code, r.json())`,
        lineByLine: [
          { lines: '11-13', text: 'Model features, required columns (with an id so users can match results) and limits.' },
          { lines: '25-35', text: 'File-level checks: parse errors → 400, missing columns → 422, too many rows → 413.' },
          { lines: '38-44', text: 'Row-level checks with vectorised pandas: numbers coerce to NaN when invalid; ranges and allowed categories.' },
          { lines: '49-53', text: 'Extension and size checks before parsing.' },
          { lines: '57-58', text: 'ONE predict_proba call for all valid rows.' },
          { lines: '60-62', text: 'CSV download: Content-Disposition makes the browser save a file.' },
          { lines: '63-64', text: 'JSON summary with per-row status.' },
        ],
        executionSteps: [
          'Client uploads customers.csv as multipart/form-data.',
          'Extension and size are checked; pandas parses the bytes.',
          'Required columns are verified; each row gets an ok/invalid flag.',
          'Valid rows are scored together; invalid rows get null.',
          'Result is returned as JSON (default) or as predictions.csv (?output=csv).',
        ],
        request: 'curl -F "file=@customers.csv" "http://127.0.0.1:8000/predict/csv?output=csv"',
        output: `200 {'rows': 4, 'valid': 2, 'invalid': 2, 'predictions': [{'customer_id': 'C001', 'churn_probability': 0.987, 'status': 'ok'}, {'customer_id': 'C002', 'churn_probability': 0.006, 'status': 'ok'}, {'customer_id': 'C003', 'churn_probability': None, 'status': 'invalid_row'}, {'customer_id': 'C004', 'churn_probability': None, 'status': 'invalid_row'}]}
200 attachment; filename="predictions.csv"
customer_id,tenure_months,monthly_charges,support_calls,contract,churn_probability,status
C001,2,95.5,4,month-to-month,0.987,ok
C002,60,30.0,0,two-year,0.006,ok
C003,12,,1,one-year,,invalid_row
C004,24,55.0,1,weekly,,invalid_row

422 {'detail': {'error': 'missing columns', 'missing': ['monthly_charges', 'support_calls', 'contract']}}`,
        outputNote: 'Real TestClient output. Row C003 has "abc" as monthly_charges, C004 an unknown contract "weekly".',
      },
    ],
    commonMistakes: [
      { mistake: 'Looping `for row in df.iterrows(): model.predict(...)`.', why: 'Hundreds of times slower than one vectorised call.', fix: 'Predict all valid rows at once.' },
      { mistake: 'Letting one bad row crash the request with 500.', why: 'Users get no useful feedback.', fix: 'Validate rows and report them.' },
      { mistake: 'No size/row limits.', why: 'A 2 GB upload exhausts memory.', fix: 'Limit bytes and rows; use chunking or jobs for big files.' },
    ],
    bestPractices: [
      'Require an id column so results can be joined back.',
      'Offer both JSON and CSV outputs.',
      'Publish a CSV template (column names, allowed values) in your docs.',
    ],
    realWorld: 'A telecom retention team uploads a weekly CSV of 20 000 customers to the churn API and downloads the scored file, which feeds their call list. Invalid rows (typos from manual edits) are flagged rather than silently dropped.',
    quiz: [
      { question: 'A required column is missing. Best response?', options: ['500', '422 listing missing columns', '200 with empty predictions', '404'], answer: 1, explanation: 'Tell the client exactly what is missing.' },
      { question: 'How should 5,000 rows be scored?', options: ['One predict call per row', 'One vectorised predict_proba call', 'In the browser', 'With 5,000 threads'], answer: 1, explanation: 'Vectorised calls are much faster.' },
      { question: 'Which header makes the browser download the CSV?', options: ['Content-Type: text/plain', 'Content-Disposition: attachment; filename=...', 'Cache-Control', 'Accept'], answer: 1, explanation: 'attachment triggers a download.' },
    ],
  },

  {
    id: 'excel-upload-inference',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Excel (.xlsx) Uploads and Downloads for Predictions (openpyxl)',
    summary: 'Read a specific worksheet from an uploaded .xlsx with pandas + openpyxl, score it, and return a new Excel file.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['csv-batch-inference'],
    related: ['large-dataset-processing', 'streaming-responses'],
    keywords: ['Excel', 'xlsx', 'openpyxl', 'read_excel', 'ExcelWriter', 'sheet_name', 'StreamingResponse'],
    learningObjectives: [
      'Read a named sheet from an uploaded workbook',
      'Handle missing sheets and columns with clear 422 errors',
      'Return an .xlsx file built in memory',
    ],
    what: 'An Excel upload endpoint reads `.xlsx` workbooks (via the `openpyxl` engine), picks a sheet, predicts, and writes the results to a new workbook that the user downloads.',
    why: 'Many non-technical users cannot (or will not) export CSV correctly — they work in Excel. Accepting and returning `.xlsx` removes friction for sales, finance and operations teams.',
    how: '1. `pip install openpyxl`.\n2. Check the extension (`.xlsx`; old `.xls` needs a different engine).\n3. `pd.read_excel(io.BytesIO(raw), sheet_name=sheet, engine="openpyxl")` — a missing sheet raises `ValueError` → 422.\n4. Check columns, predict.\n5. Write with `pd.ExcelWriter(BytesIO, engine="openpyxl")`, rewind, return a `StreamingResponse` with the xlsx media type and `Content-Disposition`.',
    when: 'Business-user tools and internal portals.',
    whenNot: 'Large data (Excel parsing is slow and memory-hungry; max ~1M rows per sheet) — use CSV/Parquet.',
    where: 'Finance forecasting uploads, HR attrition scoring, sales lead lists.',
    analogy: 'Accepting forms in the format customers already have instead of asking them to rewrite everything.',
    explanation: [
      {
        heading: 'Pitfalls specific to Excel',
        body: '- Sheet names: users rename "Sheet1" — make `sheet` a parameter and return the error clearly.\n- Merged header cells, empty rows and formulas — Excel files are messier than CSVs; validate rows like in the CSV topic.\n- Dates become `datetime` objects; numbers formatted as text stay strings — coerce with `pd.to_numeric(errors="coerce")`.',
      },
    ],
    examples: [
      {
        id: 'excel-endpoint',
        title: 'INFERENCE CODE — /predict/excel',
        language: 'python',
        filename: 'excel_upload.py',
        code: `"""INFERENCE CODE - Excel (.xlsx) upload -> predictions -> Excel download."""
import io
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.responses import StreamingResponse

FEATURES = ["tenure_months", "monthly_charges", "support_calls", "contract"]
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    yield


app = FastAPI(lifespan=lifespan)


@app.post("/predict/excel")
def predict_excel(file: UploadFile, request: Request, sheet: str = "customers"):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(415, "Upload an .xlsx file (old .xls is not supported)")
    raw = file.file.read()
    try:
        df = pd.read_excel(io.BytesIO(raw), sheet_name=sheet, engine="openpyxl")
    except ValueError as exc:                  # e.g. "Worksheet named 'x' not found"
        raise HTTPException(422, str(exc))
    missing = [c for c in FEATURES if c not in df.columns]
    if missing:
        raise HTTPException(422, {"missing": missing})
    df["churn_probability"] = request.app.state.pipeline.predict_proba(df[FEATURES])[:, 1].round(3)

    out = io.BytesIO()
    with pd.ExcelWriter(out, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="predictions", index=False)
    out.seek(0)
    return StreamingResponse(out, media_type=XLSX,
                             headers={"Content-Disposition": 'attachment; filename="predictions.xlsx"'})


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    # build a test workbook in memory (what a user would export from Excel)
    buf = io.BytesIO()
    pd.DataFrame({"customer_id": ["C001", "C002"], "tenure_months": [2, 60], "monthly_charges": [95.5, 30.0],
                  "support_calls": [4, 0], "contract": ["month-to-month", "two-year"]}
                 ).to_excel(buf, sheet_name="customers", index=False)
    with TestClient(app) as c:
        files = {"file": ("customers.xlsx", buf.getvalue(), XLSX)}
        r = c.post("/predict/excel", files=files)
        print(r.status_code, r.headers["content-type"])
        print(pd.read_excel(io.BytesIO(r.content))[["customer_id", "contract", "churn_probability"]])
        r = c.post("/predict/excel?sheet=Sheet1", files=files)
        print(r.status_code, r.json())`,
        lineByLine: [
          { lines: '11', text: 'Official MIME type for .xlsx files.' },
          { lines: '24-27', text: 'Plain def endpoint; reject non-.xlsx files and read the bytes.' },
          { lines: '28-31', text: 'Read the requested sheet; a missing sheet raises ValueError → 422 with the message.' },
          { lines: '32-35', text: 'Check feature columns and add predictions.' },
          { lines: '37-42', text: 'Write a new workbook into memory and stream it back as a download.' },
          { lines: '45-58', text: 'Test: build a workbook in memory, upload it, read the returned workbook, then try a wrong sheet name.' },
        ],
        output: `200 application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
  customer_id        contract  churn_probability
0        C001  month-to-month              0.987
1        C002        two-year              0.006
422 {'detail': "Worksheet named 'Sheet1' not found"}`,
        outputNote: 'Real output (openpyxl 3.1, pandas 3.1).',
      },
    ],
    commonMistakes: [
      { mistake: 'Hard-coding the sheet name.', why: 'Users rename sheets → KeyError/500.', fix: 'Query parameter + clear 422.' },
      { mistake: 'Forgetting `out.seek(0)`.', why: 'The response is empty because the buffer cursor is at the end.', fix: 'Rewind before returning.' },
      { mistake: 'Accepting .xls with openpyxl.', why: 'openpyxl only reads .xlsx.', fix: 'Reject .xls or add a reader that supports it.' },
    ],
    bestPractices: [
      'Provide a downloadable template workbook.',
      'Return results in a new sheet with the original columns preserved.',
      'Limit file size; Excel parsing is heavier than CSV.',
    ],
    realWorld: 'An HR analytics team uploads a monthly workbook of employees; the API adds an "attrition_risk" column and returns the workbook, which managers open directly — no data-science tooling needed.',
    quiz: [
      { question: 'Which engine reads .xlsx in pandas here?', options: ['xlrd', 'openpyxl', 'csv', 'pyarrow'], answer: 1, explanation: 'engine="openpyxl".' },
      { question: 'Missing sheet name → best status?', options: ['200', '404', '422 with the error message', '500'], answer: 2, explanation: 'Client input problem with a helpful message.' },
      { question: 'Why `out.seek(0)` before returning?', options: ['Compress', 'Rewind the buffer so the full content is sent', 'Close the file', 'Validate'], answer: 1, explanation: 'Otherwise reading starts at the end.' },
    ],
  },

  {
    id: 'ml-multiple-image-uploads',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Image Uploads for Prediction: Multiple Files in One Request',
    summary: 'Accept several images with list[UploadFile], validate each one, keep going when one file is broken, and predict all good images in one batch.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['cv-image-classification-upload', 'multiple-file-uploads'],
    related: ['csv-batch-inference', 'opencv-integration', 'serving-pytorch-models'],
    keywords: ['multiple files', 'list[UploadFile]', 'File()', 'image upload', 'batch', 'partial failure'],
    learningObjectives: [
      'Declare a multi-file upload parameter',
      'Apply per-file limits and per-file error reporting',
      'Stack images into one batch for a single model call',
    ],
    what: 'An endpoint that receives **several images** in one multipart request (`files: list[UploadFile]`) and returns one result per file. The single-image version (validation, Pillow preprocessing, digits model) is covered in `cv-image-classification-upload`.',
    why: 'Users often select many photos at once (a product shoot, a batch of scanned forms). One request with a batch prediction is faster for everyone than N separate requests.',
    how: '1. `files: Annotated[list[UploadFile], File(...)]`.\n2. Limit the number of files (413).\n3. For each file: read with a byte limit, try to preprocess; on failure append an error result and continue.\n4. `np.vstack` the good feature rows → **one** `predict` call.\n5. Merge predictions back into the per-file results in order.',
    when: 'Bulk photo classification, document batches, gallery tagging.',
    whenNot: 'Hundreds of large images → upload to object storage and process asynchronously.',
    where: 'E-commerce catalogue tagging, insurance claim photo checks, exam-sheet digit recognition.',
    analogy: 'A photo lab envelope: hand in 20 films at once; if one is damaged, you still get the other 19 developed with a note about the bad one.',
    explanation: [
      {
        heading: 'Client side',
        body: 'With curl: `curl -F "files=@a.png" -F "files=@b.png" .../digits/classify-many`. In HTML: `<input type="file" name="files" multiple>` and `FormData` with repeated `files` entries. In Python tests: a list of `("files", (name, bytes, type))` tuples.',
      },
    ],
    examples: [
      {
        id: 'multi-upload-endpoint',
        title: 'INFERENCE CODE — /digits/classify-many',
        language: 'python',
        filename: 'multi_upload.py',
        code: `"""INFERENCE CODE - several images in one request, predicted as ONE batch."""
import io
from contextlib import asynccontextmanager
from typing import Annotated

import joblib
import numpy as np
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError

MAX_FILES, MAX_BYTES = 20, 2 * 1024 * 1024


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load("digits_model.joblib")
    yield


app = FastAPI(lifespan=lifespan)


def to_features(raw: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(raw)).convert("L").resize((8, 8), Image.Resampling.LANCZOS)
    return ((255.0 - np.asarray(img, dtype=np.float32)) / 255.0 * 16.0).reshape(-1)  # (64,)


@app.post("/digits/classify-many")
def classify_many(request: Request,
                        files: Annotated[list[UploadFile], File(description="Up to 20 PNG/JPEG images")]):
    if len(files) > MAX_FILES:
        raise HTTPException(413, f"At most {MAX_FILES} files per request")
    rows, results = [], []
    for f in files:
        raw = f.file.read(MAX_BYTES + 1)
        try:
            if len(raw) > MAX_BYTES:
                raise ValueError("file too large")
            rows.append(to_features(raw))
            results.append({"filename": f.filename, "status": "ok"})
        except UnidentifiedImageError:                          # one bad file must not kill the batch
            results.append({"filename": f.filename, "status": "error", "error": "not a valid image"})
        except ValueError as exc:
            results.append({"filename": f.filename, "status": "error", "error": str(exc)})
    if rows:
        X = np.vstack(rows)                                     # (n_good, 64)
        preds = request.app.state.model.predict(X)              # ONE model call for all images
        good = iter(preds)
        for r in results:
            if r["status"] == "ok":
                r["digit"] = int(next(good))
    return {"received": len(files), "results": results}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        files = [("files", (n, open(n, "rb").read(), "image/png")) for n in ["digit_0.png", "digit_3.png", "digit_7.png"]]
        files.append(("files", ("broken.png", b"oops", "image/png")))
        print(c.post("/digits/classify-many", files=files).json())`,
        lineByLine: [
          { lines: '23-25', text: 'Same preprocessing as the single-image topic: gray, 8×8, invert, scale → 64 features.' },
          { lines: '28-30', text: 'A plain def endpoint receiving a list of UploadFile objects.' },
          { lines: '31-32', text: 'Limit the number of files per request.' },
          { lines: '34-44', text: 'Per file: size limit, preprocess, record ok or a readable error — one broken file does not stop the rest.' },
          { lines: '45-51', text: 'Stack all good rows and call the model ONCE; put predictions back in order.' },
          { lines: '55-60', text: 'Test with three valid PNGs and one broken file.' },
        ],
        output: `{'received': 4, 'results': [{'filename': 'digit_0.png', 'status': 'ok', 'digit': 0}, {'filename': 'digit_3.png', 'status': 'ok', 'digit': 3}, {'filename': 'digit_7.png', 'status': 'ok', 'digit': 7}, {'filename': 'broken.png', 'status': 'error', 'error': 'not a valid image'}]}`,
        outputNote: 'Real TestClient output.',
      },
    ],
    commonMistakes: [
      { mistake: 'Failing the whole request because one file is broken.', why: 'Users lose all results.', fix: 'Per-file status.' },
      { mistake: 'Calling the model once per image.', why: 'Loses batching speed-ups (13× for torch in our test).', fix: 'Stack and predict once.' },
      { mistake: 'Returning raw exception text (with memory addresses).', why: 'Confusing and leaks internals.', fix: 'Map to short, fixed messages.' },
    ],
    bestPractices: [
      'Limit both file count and per-file size.',
      'Keep result order equal to upload order and include filenames.',
      'Use a def endpoint for the CPU-bound preprocessing.',
    ],
    realWorld: 'A teacher scans 30 answer sheets; the app uploads all digit boxes in one request, and the API returns the recognised marks with a flag on any unreadable box for manual entry.',
    quiz: [
      { question: 'How do you declare many files?', options: ['file: UploadFile', 'files: list[UploadFile]', 'files: bytes', 'files: dict'], answer: 1, explanation: 'A list of UploadFile.' },
      { question: 'One of 10 files is not an image. Best behaviour?', options: ['500 for all', 'Return 9 results + 1 error entry', 'Ignore silently', '422 for all'], answer: 1, explanation: 'Partial success with clear per-file status.' },
      { question: 'Why stack images before predicting?', options: ['Less memory', 'One batched model call is faster', 'Required by Pillow', 'For CORS'], answer: 1, explanation: 'Batching amortises overhead.' },
    ],
  },

  {
    id: 'large-dataset-processing',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Large Dataset Processing: Chunked Reading and Streaming CSV Responses',
    summary: 'Score files with hundreds of thousands of rows using constant memory: read in chunks with pandas, and stream the scored CSV back with StreamingResponse.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['csv-batch-inference', 'streaming-responses', 'python-file-handling'],
    related: ['long-running-predictions', 'celery-ml-task-queues', 'streaming-ai-responses'],
    keywords: ['chunksize', 'streaming', 'StreamingResponse', 'generator', 'memory', 'large files', 'tempfile'],
    learningObjectives: [
      'Process a big CSV chunk by chunk with `pd.read_csv(chunksize=...)`',
      'Stream results with a generator and StreamingResponse',
      'Clean up temporary files when streaming finishes',
    ],
    what: '**Chunked processing** reads a large file in pieces (e.g. 10 000 rows at a time), predicts each piece and immediately sends its results to the client. **Streaming responses** let the client start downloading before the whole file is processed. Memory usage depends on the chunk size, not on the file size.',
    why: 'Loading a 2 GB CSV into one DataFrame can need several times that in RAM and crash the API for everyone. Chunking keeps memory flat and lets users see progress (bytes arriving).',
    how: '1. FastAPI already spools large uploads to a temporary file on disk (`UploadFile.file`). Copy it to a named temp file.\n2. A generator does `for chunk in pd.read_csv(path, chunksize=N)` → predict → `yield chunk.to_csv(header=(i == 0))`.\n3. `return StreamingResponse(generator, media_type="text/csv")` — FastAPI iterates the generator and sends each piece.\n4. A `finally:` block deletes the temp file when streaming ends (or fails).',
    when: 'Uploads from tens of MB to a few hundred MB that can be scored within a request timeout.',
    whenNot: 'Jobs that take minutes or files of many GB — use a background job with object storage and a download link (see `long-running-predictions`). Also note that streaming responses can\'t change the status code once started; validate headers/columns before streaming.',
    where: 'Monthly scoring exports, log scoring, data-warehouse extracts.',
    analogy: 'Washing dishes as they come in from the dining room instead of piling every plate in the kitchen until the party ends.',
    explanation: [
      {
        heading: 'Real result',
        body: 'A 6.0 MB CSV with 200 000 rows was scored in 20 chunks and streamed back in **0.5 s** total. The peak memory is roughly one chunk of 10 000 rows plus the model — the same for 200 000 or 20 million rows.',
      },
      {
        heading: 'Validate before you stream',
        body: 'Once the first chunk is sent, the response status (200) is fixed. If a later chunk fails, the client gets a truncated file. Check the header row (required columns) before starting, and consider writing an error marker line or using a job-based workflow for critical exports.',
      },
    ],
    examples: [
      {
        id: 'large-csv-stream',
        title: 'INFERENCE CODE — chunked scoring + streaming download',
        language: 'python',
        filename: 'large_csv.py',
        code: `"""INFERENCE CODE - score a huge CSV chunk by chunk and stream the result back."""
import os
import shutil
import tempfile
from collections.abc import Iterator
from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI, Request, UploadFile
from fastapi.responses import StreamingResponse

FEATURES = ["tenure_months", "monthly_charges", "support_calls", "contract"]
CHUNK_ROWS = 10_000


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    yield


app = FastAPI(lifespan=lifespan)


def score_in_chunks(path: str, pipeline) -> Iterator[str]:
    """Generator: memory use depends on CHUNK_ROWS, not on the file size."""
    try:
        for i, chunk in enumerate(pd.read_csv(path, chunksize=CHUNK_ROWS)):
            chunk["churn_probability"] = pipeline.predict_proba(chunk[FEATURES])[:, 1].round(3)
            yield chunk[["customer_id", "churn_probability"]].to_csv(index=False, header=(i == 0))
    finally:
        os.remove(path)                      # clean up the temp file when streaming ends


@app.post("/predict/large-csv")
def predict_large_csv(file: UploadFile, request: Request):   # plain def: runs in the threadpool
    # UploadFile is already spooled to disk for big uploads; copy it to a named temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=".csv") as tmp:
        shutil.copyfileobj(file.file, tmp)
    return StreamingResponse(score_in_chunks(tmp.name, request.app.state.pipeline),
                             media_type="text/csv",
                             headers={"Content-Disposition": 'attachment; filename="scored.csv"'})


if __name__ == "__main__":
    import io, time, numpy as np
    from fastapi.testclient import TestClient
    n = 200_000
    rng = np.random.default_rng(0)
    big = pd.DataFrame({"customer_id": [f"C{i:06d}" for i in range(n)],
                        "tenure_months": rng.integers(1, 72, n),
                        "monthly_charges": rng.uniform(20, 120, n).round(2),
                        "support_calls": rng.poisson(1.5, n),
                        "contract": rng.choice(["month-to-month", "one-year", "two-year"], n)})
    data = big.to_csv(index=False).encode()
    print(f"upload size: {len(data) / 1e6:.1f} MB, rows: {n:,}")
    with TestClient(app) as c:
        t = time.perf_counter()
        with c.stream("POST", "/predict/large-csv", files={"file": ("big.csv", data, "text/csv")}) as r:
            chunks = list(r.iter_bytes())
        body = b"".join(chunks).decode()
        print(f"status {r.status_code}, {len(body.splitlines()) - 1:,} scored rows in {time.perf_counter() - t:.1f}s")
        print("\\n".join(body.splitlines()[:4]))`,
        lineByLine: [
          { lines: '14', text: 'Chunk size controls memory use.' },
          { lines: '26-33', text: 'Generator: read a chunk, predict, yield CSV text (header only for the first chunk); delete the temp file at the end.' },
          { lines: '38-40', text: 'Copy the spooled upload into a named temp file that pandas can read in chunks.' },
          { lines: '41-43', text: 'StreamingResponse sends each yielded piece as soon as it is produced.' },
          { lines: '46-64', text: 'Test with a generated 200 000-row CSV and measure time.' },
        ],
        output: `upload size: 6.0 MB, rows: 200,000
status 200, 200,000 scored rows in 0.5s
customer_id,churn_probability
C000000,0.302
C000001,0.281
C000002,0.767`,
        outputNote: 'Real output (TestClient). Timing depends on your machine.',
      },
    ],
    commonMistakes: [
      { mistake: '`pd.read_csv(io.BytesIO(await file.read()))` for huge files.', why: 'Loads everything into memory twice (bytes + DataFrame).', fix: 'Chunked reading from a temp file.' },
      { mistake: 'Writing the header for every chunk.', why: 'The output CSV has repeated header lines.', fix: '`header=(i == 0)`.' },
      { mistake: 'Not cleaning up temp files.', why: 'Disk fills up over time.', fix: '`try/finally` in the generator.' },
    ],
    bestPractices: [
      'Pick a chunk size that balances memory and vectorisation (5k–50k rows).',
      'Validate the header before streaming begins.',
      'For very large or slow jobs, switch to background processing with a download link.',
    ],
    realWorld: 'A logistics company scores 3 million delivery records nightly. A chunked, streaming endpoint replaced an older one that loaded the whole file and regularly crashed the container with out-of-memory errors.',
    quiz: [
      { question: 'What does `chunksize=10_000` make read_csv return?', options: ['One DataFrame', 'An iterator of DataFrames', 'A list of strings', 'A generator of rows'], answer: 1, explanation: 'You loop over chunks.' },
      { question: 'Why yield the header only for the first chunk?', options: ['Speed', 'Avoid repeated header lines in the output', 'Required by FastAPI', 'Compression'], answer: 1, explanation: 'One header at the top.' },
      { question: 'Memory use with chunking depends mainly on...', options: ['File size', 'Chunk size', 'Number of columns only', 'Network speed'], answer: 1, explanation: 'Only one chunk is in memory at a time.' },
    ],
  },

  {
    id: 'background-inference-tasks',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Background Tasks After a Prediction (Logging, Alerts, Webhooks)',
    summary: 'Return the prediction immediately and run slow follow-up work — logging, alerts, notifications — after the response with FastAPI BackgroundTasks.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['background-tasks', 'ml-prediction-endpoint'],
    related: ['long-running-predictions', 'celery-ml-task-queues', 'prediction-logging'],
    keywords: ['BackgroundTasks', 'add_task', 'fire and forget', 'logging', 'alert', 'after response'],
    learningObjectives: [
      'Schedule work to run after the response is sent',
      'Measure the difference with a real server',
      'Know the limits of BackgroundTasks compared with task queues',
    ],
    what: '`BackgroundTasks` lets an endpoint register functions that FastAPI runs **after** sending the response, in the same process. Typical ML uses: writing prediction logs, sending an alert for high-risk predictions, calling a webhook, updating a cache.',
    why: 'The user waiting for a churn score should not also wait for a slow log write or e-mail. Moving side-effects out of the request path keeps latency low.',
    how: '1. Add `background_tasks: BackgroundTasks` to the endpoint.\n2. Compute the prediction.\n3. `background_tasks.add_task(func, *args)` for each follow-up.\n4. Return the response → FastAPI sends it → then runs the tasks in order (sync tasks in the threadpool).',
    when: 'Short (well under a minute), non-critical side-effects where occasional loss on a crash is acceptable.',
    whenNot: 'The prediction itself is slow (the response still waits for it), work must survive restarts or needs retries → use a task queue (`celery-ml-task-queues`).',
    where: 'Prediction logging, Slack/e-mail alerts, analytics events.',
    analogy: 'A cashier hands you your receipt and only then files the paperwork — you don\'t wait for the filing.',
    explanation: [
      {
        heading: 'TestClient vs real server timing',
        body: '`TestClient` runs the full ASGI app, including background tasks, before returning — so the test took 0.54 s. Against a real Uvicorn server the client got its response after **0.02 s** while the 0.5 s logging task continued afterwards. Keep this in mind when timing background tasks in tests.',
      },
    ],
    examples: [
      {
        id: 'bg-tasks-predict',
        title: 'INFERENCE CODE — log and alert after responding',
        language: 'python',
        filename: 'bg_tasks.py',
        code: `"""INFERENCE CODE - answer fast, do slow follow-up work after the response is sent."""
import json
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
from fastapi import BackgroundTasks, FastAPI, Request
from pydantic import BaseModel, Field

LOG_FILE = Path("prediction_log.jsonl")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: str


def log_prediction(features: dict, probability: float) -> None:
    """Runs AFTER the response was sent. Slow I/O here does not delay the user."""
    time.sleep(0.5)                                   # pretend: slow disk / network write
    record = {"ts": datetime.now(timezone.utc).isoformat(timespec="seconds"),
              "features": features, "churn_probability": probability}
    with LOG_FILE.open("a") as f:
        f.write(json.dumps(record) + "\\n")


def alert_sales_team(customer: dict) -> None:
    print(f"[background] ALERT: high churn risk for {customer}")


@app.post("/predict")
def predict(c: Customer, request: Request, background_tasks: BackgroundTasks):
    p = float(request.app.state.pipeline.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
    background_tasks.add_task(log_prediction, c.model_dump(), round(p, 3))
    if p > 0.9:
        background_tasks.add_task(alert_sales_team, c.model_dump())
    return {"churn_probability": round(p, 3)}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    LOG_FILE.unlink(missing_ok=True)
    with TestClient(app) as client:
        t = time.perf_counter()
        r = client.post("/predict", json={"tenure_months": 2, "monthly_charges": 95.5,
                                          "support_calls": 4, "contract": "month-to-month"})
        print(r.json(), f"(TestClient returned after {time.perf_counter() - t:.2f}s)")
    print("log file:", LOG_FILE.read_text().strip())`,
        lineByLine: [
          { lines: '32-38', text: 'A slow side-effect (simulated 0.5 s) that appends one JSON line per prediction.' },
          { lines: '41-42', text: 'A second task: alert for high-risk customers.' },
          { lines: '46', text: 'BackgroundTasks is injected by FastAPI.' },
          { lines: '48-50', text: 'Register tasks; they run only after the response is sent.' },
          { lines: '54-62', text: 'Test with TestClient (which waits for background tasks) and print the log file.' },
        ],
        output: `[background] ALERT: high churn risk for {'tenure_months': 2, 'monthly_charges': 95.5, 'support_calls': 4, 'contract': 'month-to-month'}
{'churn_probability': 0.987} (TestClient returned after 0.54s)
log file: {"ts": "2026-12-05T20:08:07+00:00", "features": {"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}, "churn_probability": 0.987}

# same app under a real Uvicorn server:
{'churn_probability': 0.987} real client got the response after 0.02s`,
        outputNote: 'Real outputs; timestamps differ per run. The last line comes from a separate script that started Uvicorn and timed an httpx request.',
      },
    ],
    commonMistakes: [
      { mistake: 'Putting the slow model call itself in a background task and returning nothing useful.', why: 'The client never gets the prediction.', fix: 'Use job + polling for slow predictions.' },
      { mistake: 'Relying on BackgroundTasks for critical work.', why: 'Lost if the process restarts; no retries.', fix: 'Use a persistent queue.' },
      { mistake: 'Passing a request-scoped DB session to a background task.', why: 'The session may be closed when the task runs.', fix: 'Open a new session inside the task.' },
    ],
    bestPractices: [
      'Keep background tasks short and idempotent.',
      'Log failures inside tasks — exceptions there do not reach the client.',
      'Graduate to Celery/RQ/Arq when you need retries or durability.',
    ],
    realWorld: 'A fraud-scoring API returns its decision in ~15 ms and then, in a background task, publishes the prediction to an analytics pipeline. If the analytics system is slow, payments are not affected.',
    quiz: [
      { question: 'When do BackgroundTasks run?', options: ['Before validation', 'After the response is sent', 'In another server', 'Only on shutdown'], answer: 1, explanation: 'After the response, in the same process.' },
      { question: 'Why did TestClient take 0.54 s?', options: ['The model is slow', 'TestClient waits for background tasks to finish', 'Network latency', 'Logging is synchronous in prod too'], answer: 1, explanation: 'A real client got the response in 0.02 s.' },
      { question: 'Which work should NOT use BackgroundTasks?', options: ['Writing a log line', 'Sending a Slack alert', 'A 10-minute retraining that must not be lost', 'Updating a counter'], answer: 2, explanation: 'Use a durable task queue.' },
    ],
  },

  {
    id: 'long-running-predictions',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Long-Running Predictions: Job IDs and Polling',
    summary: 'For predictions that take seconds to minutes: return 202 with a job id immediately, run the work in an executor, and let clients poll a status endpoint for progress and results.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['background-inference-tasks', 'cpu-bound-inference'],
    related: ['celery-ml-task-queues', 'websocket-predictions', 'large-dataset-processing'],
    keywords: ['job id', 'polling', '202 Accepted', 'async job', 'progress', 'ThreadPoolExecutor', 'status endpoint'],
    learningObjectives: [
      'Design submit/status endpoints with 202 Accepted',
      'Track job state and progress',
      'Know when to move job storage and execution out of the API process',
    ],
    what: 'The **job pattern** splits a slow prediction into two calls: `POST /jobs` starts the work and returns **202 Accepted** with a `job_id`; `GET /jobs/{job_id}` returns `queued` → `running` (with progress) → `done` (with result) or `failed` (with error).',
    why: 'HTTP requests time out (proxies often after 30–60 s), users close tabs, and holding a connection open for minutes wastes resources. Jobs make long work reliable and give users a progress bar.',
    how: '1. Create a `Job` record (status `queued`) and store it (dict for demos; Redis/DB in production).\n2. Submit the work to an executor (`ThreadPoolExecutor`/`ProcessPoolExecutor`) without awaiting it.\n3. Return 202 + `status_url`.\n4. The worker function updates status, progress, result or error.\n5. Clients poll every 1–5 s (or receive a webhook/WebSocket notification).',
    when: 'Forecast simulations, video/audio processing, large batch scoring, report generation.',
    whenNot: 'Sub-second predictions (just answer directly). Multi-instance deployments with in-memory jobs (state is per process — use Redis/DB + a queue).',
    where: 'Document OCR pipelines, model training-as-a-service, bulk scoring portals.',
    analogy: 'Dropping your laptop at a repair shop: you get a ticket number and check its status later instead of waiting at the counter all day.',
    explanation: [
      {
        heading: 'From demo to production',
        body: 'The example keeps jobs in a dict and runs them in a thread pool limited to 2 concurrent jobs — perfect for learning and single-instance tools. For production, store jobs in Redis/PostgreSQL and run them in separate worker processes via a queue (Celery, RQ, Arq) so jobs survive API restarts and scale independently.',
      },
    ],
    examples: [
      {
        id: 'jobs-polling',
        title: 'INFERENCE CODE — submit + poll',
        language: 'python',
        filename: 'jobs.py',
        code: `"""INFERENCE CODE - long-running predictions: submit -> job id -> poll -> result."""
import asyncio
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel


class Job(BaseModel):
    job_id: str
    status: Literal["queued", "running", "done", "failed"]
    progress: float = 0.0
    result: dict | None = None
    error: str | None = None


def slow_forecast(job: Job, horizon_days: int) -> None:
    """Pretend this is a 10-minute model run (simulation, big batch, video...)."""
    job.status = "running"
    try:
        values = []
        for day in range(horizon_days):
            time.sleep(0.1)                                  # heavy work per step
            values.append(round(100 + day * 1.5, 1))
            job.progress = round((day + 1) / horizon_days, 2)
        job.result = {"forecast": values}
        job.status = "done"
    except Exception as exc:                                 # record failures, don't lose them
        job.status, job.error = "failed", str(exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.jobs = {}                                      # job_id -> Job (production: Redis/DB)
    app.state.executor = ThreadPoolExecutor(max_workers=2)   # at most 2 heavy jobs at once
    yield
    app.state.executor.shutdown(wait=False, cancel_futures=True)


app = FastAPI(lifespan=lifespan)


class ForecastRequest(BaseModel):
    horizon_days: int = 5


@app.post("/forecast/jobs", status_code=202)                 # 202 Accepted: "working on it"
async def submit(body: ForecastRequest, request: Request):
    job = Job(job_id=uuid.uuid4().hex[:8], status="queued")
    request.app.state.jobs[job.job_id] = job
    loop = asyncio.get_running_loop()
    loop.run_in_executor(request.app.state.executor, slow_forecast, job, body.horizon_days)
    return {"job_id": job.job_id, "status_url": f"/forecast/jobs/{job.job_id}"}


@app.get("/forecast/jobs/{job_id}", response_model=Job)
def status(job_id: str, request: Request):
    job = request.app.state.jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "Unknown job id")
    return job


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        r = c.post("/forecast/jobs", json={"horizon_days": 5})
        print(r.status_code, r.json())
        url = r.json()["status_url"]
        while True:
            s = c.get(url).json()
            print(s)
            if s["status"] in ("done", "failed"):
                break
            time.sleep(0.2)                                  # a real frontend polls every 1-5 s
        print(c.get("/forecast/jobs/nope").status_code)`,
        lineByLine: [
          { lines: '13-18', text: 'The job record: id, status, progress, result, error.' },
          { lines: '21-33', text: 'The slow work: updates status and progress after every step; failures are recorded, not lost.' },
          { lines: '36-41', text: 'Job store and a thread pool limited to 2 heavy jobs at once.' },
          { lines: '51-57', text: 'Submit: create the job, schedule the work without awaiting it, return 202 and a status URL.' },
          { lines: '60-65', text: 'Status endpoint: 404 for unknown ids, otherwise the current job state.' },
        ],
        output: `202 {'job_id': '971191aa', 'status_url': '/forecast/jobs/971191aa'}
{'job_id': '971191aa', 'status': 'running', 'progress': 0.0, 'result': None, 'error': None}
{'job_id': '971191aa', 'status': 'running', 'progress': 0.4, 'result': None, 'error': None}
{'job_id': '971191aa', 'status': 'running', 'progress': 0.8, 'result': None, 'error': None}
{'job_id': '971191aa', 'status': 'done', 'progress': 1.0, 'result': {'forecast': [100.0, 101.5, 103.0, 104.5, 106.0]}, 'error': None}
404`,
        outputNote: 'Real output; job ids are random.',
      },
    ],
    commonMistakes: [
      { mistake: 'Awaiting the slow work inside the submit endpoint.', why: 'Defeats the purpose; the request still times out.', fix: 'Schedule and return 202 immediately.' },
      { mistake: 'Unlimited concurrency.', why: '100 heavy jobs at once exhaust CPU/RAM.', fix: 'Bound the executor or queue workers.' },
      { mistake: 'In-memory job store with several workers.', why: 'Polling hits a different worker that never heard of the job → 404.', fix: 'Redis/DB job store.' },
    ],
    bestPractices: [
      'Return 202 and a `status_url` (or `Location` header).',
      'Report progress and errors explicitly.',
      'Expire finished jobs after a retention period.',
      'Offer webhooks or WebSockets to avoid aggressive polling.',
    ],
    realWorld: 'A demand-forecasting service runs 5-minute simulations. The web app submits a job, shows a progress bar by polling every 2 s, and renders the chart when status is `done`. Jobs live in Redis and run in Celery workers.',
    quiz: [
      { question: 'Correct status code for "job accepted, not finished"?', options: ['200', '201', '202', '204'], answer: 2, explanation: '202 Accepted.' },
      { question: 'Why not keep one long HTTP request open for a 5-minute job?', options: ['HTTP forbids it', 'Timeouts, closed tabs and wasted connections', 'JSON limits', 'CORS'], answer: 1, explanation: 'Jobs are more robust.' },
      { question: 'Problem with in-memory job dicts and 4 Uvicorn workers?', options: ['None', 'Each worker has its own dict; polls may hit a worker without the job', 'Too fast', 'Pydantic errors'], answer: 1, explanation: 'Use shared storage.' },
    ],
  },

  {
    id: 'websocket-predictions',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'WebSockets for Real-Time Predictions',
    summary: 'Keep one connection open and send many predictions both ways — for sliders, live sensor data and interactive tools — with per-message validation.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['websockets', 'ml-input-schemas'],
    related: ['streaming-ai-responses', 'long-running-predictions', 'cpu-bound-inference'],
    keywords: ['WebSocket', 'real-time', 'receive_json', 'send_json', 'WebSocketDisconnect', 'model_validate'],
    learningObjectives: [
      'Build a WebSocket endpoint that predicts for every incoming message',
      'Validate each message with Pydantic and keep the connection alive on errors',
      'Handle disconnects and know the CPU caveat',
    ],
    what: 'A **WebSocket** is a long-lived, two-way connection between client and server. After one handshake, both sides can send messages at any time. For ML, the client streams inputs (slider values, sensor readings, video frame metadata) and the server streams predictions back.',
    why: 'Opening an HTTP request for every slider movement adds overhead (headers, connection setup). A WebSocket gives low-latency interactive "what-if" tools and live dashboards.',
    how: '1. `@app.websocket("/ws/predict")` and `await websocket.accept()`.\n2. Loop: `data = await websocket.receive_json()`.\n3. Validate with `Customer.model_validate(data)` — FastAPI does **not** validate WebSocket messages automatically. On error, send an error message and `continue`.\n4. Predict and `send_json` the result.\n5. Catch `WebSocketDisconnect` to clean up.',
    when: 'Interactive what-if tools, live sensor scoring, multiplayer/real-time apps, pushing job progress.',
    whenNot: 'Plain request/response predictions (simpler with HTTP), or one-way token streams (SSE is simpler).',
    where: 'Pricing simulators with sliders, predictive-maintenance dashboards, live sports win-probability.',
    analogy: 'A phone call instead of sending letters: once connected, both sides talk freely without redialling.',
    explanation: [
      {
        heading: 'CPU caveat',
        body: 'WebSocket handlers are `async def`, so a heavy model call blocks the event loop (see `cpu-bound-inference`). This tiny model takes milliseconds; for heavier models use `await run_in_threadpool(pipeline.predict_proba, X)` inside the loop.',
      },
      {
        heading: 'Scaling WebSockets',
        body: 'Connections are stateful and stick to one worker. Behind load balancers enable WebSocket upgrades and sticky sessions; broadcast across workers with Redis pub/sub.',
      },
    ],
    examples: [
      {
        id: 'ws-predict',
        title: 'INFERENCE CODE — /ws/predict',
        language: 'python',
        filename: 'ws_predict.py',
        code: `"""INFERENCE CODE - real-time predictions over a WebSocket."""
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field, ValidationError


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    yield


app = FastAPI(lifespan=lifespan)


@app.websocket("/ws/predict")
async def ws_predict(websocket: WebSocket):
    await websocket.accept()
    pipeline = websocket.app.state.pipeline
    n = 0
    try:
        while True:                                       # one connection, many messages
            data = await websocket.receive_json()
            try:
                c = Customer.model_validate(data)         # validate EVERY message yourself
            except ValidationError as exc:
                await websocket.send_json({"error": exc.errors(include_url=False)[0]["msg"]})
                continue                                  # keep the connection open
            n += 1
            p = float(pipeline.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
            await websocket.send_json({"seq": n, "churn_probability": round(p, 3)})
    except WebSocketDisconnect:
        print(f"client disconnected after {n} predictions")


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as client:
        with client.websocket_connect("/ws/predict") as ws:
            for months in [1, 12, 48]:                    # e.g. a slider moving in the UI
                ws.send_json({"tenure_months": months, "monthly_charges": 80, "support_calls": 2,
                              "contract": "month-to-month"})
                print(ws.receive_json())
            ws.send_json({"tenure_months": "soon"})
            print(ws.receive_json())`,
        lineByLine: [
          { lines: '27-30', text: 'WebSocket route; accept the connection and grab the model from app.state.' },
          { lines: '33-34', text: 'One connection, many messages: wait for the next JSON message.' },
          { lines: '35-39', text: 'Validate manually; on error tell the client and keep listening.' },
          { lines: '40-42', text: 'Predict and send the result with a sequence number.' },
          { lines: '43-44', text: 'The client closed the connection — clean up / log.' },
          { lines: '47-56', text: 'Test: simulate a slider moving through 3 values, then send invalid data.' },
        ],
        output: `{'seq': 1, 'churn_probability': 0.946}
{'seq': 2, 'churn_probability': 0.913}
{'seq': 3, 'churn_probability': 0.661}
{'error': 'Input should be a valid integer, unable to parse string as an integer'}
client disconnected after 3 predictions`,
        outputNote: 'Real TestClient WebSocket output.',
      },
    ],
    commonMistakes: [
      { mistake: 'Assuming FastAPI validates WebSocket messages.', why: 'It does not — bad data reaches the model.', fix: '`Model.model_validate(data)` per message.' },
      { mistake: 'Closing the connection on the first bad message.', why: 'Annoying for interactive UIs.', fix: 'Send an error and continue.' },
      { mistake: 'Heavy CPU work directly in the handler.', why: 'Blocks all other connections.', fix: 'run_in_threadpool or a process pool.' },
    ],
    bestPractices: [
      'Authenticate during the handshake (token in query/header) before accepting.',
      'Rate-limit messages per connection.',
      'Send sequence numbers so clients can match responses.',
    ],
    realWorld: 'An insurance sales tool shows a premium estimate that updates live while the agent drags sliders for age and coverage. Each slider event goes over a WebSocket and the new prediction arrives in a few milliseconds.',
    quiz: [
      { question: 'Does FastAPI validate WebSocket JSON against Pydantic models automatically?', options: ['Yes', 'No — validate each message yourself', 'Only for GET', 'Only in debug'], answer: 1, explanation: 'Use model_validate.' },
      { question: 'Which exception signals that the client left?', options: ['HTTPException', 'WebSocketDisconnect', 'TimeoutError', 'ValidationError'], answer: 1, explanation: 'Catch WebSocketDisconnect.' },
      { question: 'When is SSE better than WebSockets?', options: ['Two-way chat', 'One-way server → client streams like LLM tokens', 'Binary data both ways', 'Games'], answer: 1, explanation: 'SSE is simpler for one-way streams.' },
    ],
  },

  {
    id: 'redis-prediction-caching',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Caching Predictions in Redis (Hash of Features as the Key)',
    summary: 'Avoid recomputing identical predictions: build a canonical hash of the input, include the model version in the key, set a TTL, and degrade gracefully when Redis is down.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['caching-redis', 'ml-prediction-endpoint'],
    related: ['model-version-switching', 'llm-api-integration', 'ml-rate-limiting-usage'],
    keywords: ['Redis', 'cache', 'TTL', 'sha256', 'cache key', 'fakeredis', 'model version'],
    learningObjectives: [
      'Build deterministic cache keys from features',
      'Version cache keys with the model version',
      'Set expiry and handle Redis failures',
    ],
    what: '**Prediction caching** stores the result for a given input so that the same input next time is answered from fast storage (Redis — an in-memory key-value database) instead of running the model. The key is a **hash** of the features in canonical form; the value is the JSON result.',
    why: 'Repeated identical requests are common (refreshes, retries, popular items). Caching saves CPU/GPU and money — especially for slow models and paid LLM calls — and cuts latency (240 ms → 4 ms in the demo).',
    how: '1. `json.dumps(features, sort_keys=True, separators=(",", ":"))` — same dict, same string, regardless of key order.\n2. `sha256(...)` → short digest.\n3. Key = `pred:churn:{MODEL_VERSION}:{digest}` — a new model automatically uses new keys.\n4. `GET` key → hit: return it. Miss: predict, `SET key value EX ttl`.\n5. Wrap Redis calls in try/except so a Redis outage only disables caching.',
    when: 'Deterministic models with repeated inputs; expensive models; LLM responses with temperature 0 for identical prompts.',
    whenNot: 'Inputs are almost always unique (continuous sensor values) — near-zero hit rate; outputs must reflect fresh external data; non-deterministic generation where variety is desired.',
    where: 'Recommendation APIs, credit-check APIs called multiple times in one flow, LLM FAQ answers.',
    analogy: 'A maths teacher who writes answers to common questions on the whiteboard instead of recalculating them for every student — and wipes the board when the syllabus (model version) changes.',
    explanation: [
      {
        heading: 'Why sort_keys matters (verified)',
        body: 'The demo sends the same features twice in different key order. Thanks to the canonical JSON, both map to the same key — the third request is a cache hit even though the dict order differs.',
      },
      {
        heading: 'Floating-point keys',
        body: '`95.5` and `95.50000001` produce different hashes. If tiny differences should share a result, round features (to the precision that matters) before hashing.',
      },
    ],
    examples: [
      {
        id: 'redis-cache-predict',
        title: 'INFERENCE CODE — Redis-cached predictions (verified with fakeredis)',
        language: 'python',
        filename: 'redis_cache.py',
        code: `"""INFERENCE CODE - cache predictions in Redis, keyed by a hash of the features."""
import hashlib
import json
import time
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import pandas as pd
import redis
from fastapi import FastAPI, Request
from pydantic import BaseModel, Field

MODEL_VERSION = "1.0.0"
CACHE_TTL_SECONDS = 3600


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


def cache_key(features: dict) -> str:
    # sort_keys -> {"a":1,"b":2} and {"b":2,"a":1} give the SAME key
    canonical = json.dumps(features, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(canonical.encode()).hexdigest()[:32]
    return f"pred:churn:{MODEL_VERSION}:{digest}"   # version in key -> new model = fresh cache


def make_redis() -> redis.Redis:
    return redis.Redis.from_url("redis://localhost:6379/0", decode_responses=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    app.state.redis = make_redis()
    yield
    app.state.redis.close()


app = FastAPI(lifespan=lifespan)


@app.post("/predict")
def predict(c: Customer, request: Request):
    r: redis.Redis = request.app.state.redis
    key = cache_key(c.model_dump())
    try:
        cached = r.get(key)
    except redis.RedisError:
        cached = None                                  # Redis down -> still serve predictions
    if cached is not None:
        return {**json.loads(cached), "cached": True}
    time.sleep(0.2)                                    # pretend the model is slow
    p = float(request.app.state.pipeline.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
    result = {"churn_probability": round(p, 3), "model_version": MODEL_VERSION}
    try:
        r.set(key, json.dumps(result), ex=CACHE_TTL_SECONDS)  # expire after 1 hour
    except redis.RedisError:
        pass
    return {**result, "cached": False}


if __name__ == "__main__":
    import fakeredis
    from fastapi.testclient import TestClient
    make_redis = lambda: fakeredis.FakeRedis(decode_responses=True)   # in-memory fake for the demo
    body = {"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}
    reordered = {"contract": "month-to-month", "support_calls": 4, "monthly_charges": 95.5, "tenure_months": 2}
    with TestClient(app) as c:
        for b in [body, body, reordered]:
            t = time.perf_counter()
            r = c.post("/predict", json=b).json()
            print(r, f"{(time.perf_counter() - t) * 1000:.0f} ms")
        key = cache_key(Customer(**body).model_dump())
        print("key:", key, "| ttl:", app.state.redis.ttl(key), "s")`,
        lineByLine: [
          { lines: '14-15', text: 'Model version (part of the key) and time-to-live.' },
          { lines: '25-29', text: 'Canonical JSON → SHA-256 → key with namespace and model version.' },
          { lines: '32-33', text: 'Factory for the Redis client (real Redis URL in production).' },
          { lines: '49-56', text: 'Try the cache; on Redis errors treat it as a miss; on hit return immediately.' },
          { lines: '57-64', text: 'Miss: run the (slow) model, store the JSON with an expiry; ignore Redis write errors.' },
          { lines: '67-79', text: 'Demo: swap in fakeredis (an in-memory Redis implementation) and time three requests.' },
        ],
        run: 'pip install redis fakeredis\npython redis_cache.py',
        output: `{'churn_probability': 0.987, 'model_version': '1.0.0', 'cached': False} 240 ms
{'churn_probability': 0.987, 'model_version': '1.0.0', 'cached': True} 4 ms
{'churn_probability': 0.987, 'model_version': '1.0.0', 'cached': True} 3 ms
key: pred:churn:1.0.0:475e59c4a8622dbcdd9b97b1a9dbbe6d | ttl: 3600 s`,
        outputNote: 'Real output with fakeredis 2.41 (the slow model is simulated with a 0.2 s sleep). Against a real Redis server the code is identical.',
      },
    ],
    commonMistakes: [
      { mistake: 'Keys without the model version.', why: 'After deploying a new model, old predictions are served for hours.', fix: 'Include the version in the key.' },
      { mistake: '`str(features)` or unsorted JSON as the key.', why: 'Same input, different key order → cache misses.', fix: 'Canonical JSON with sort_keys.' },
      { mistake: 'No TTL.', why: 'Redis memory grows forever; stale results live forever.', fix: 'Always set `ex=`.' },
      { mistake: 'Letting Redis errors fail the request.', why: 'The cache becomes a single point of failure.', fix: 'Catch RedisError and compute normally.' },
    ],
    bestPractices: [
      'Track hit rate (hits / requests) as a metric.',
      'Cache only deterministic results; return `cached: true/false` for transparency.',
      'Never cache personal data longer than necessary.',
    ],
    realWorld: 'A product-recommendation API caches results per (user segment, page) for 10 minutes. With a 70% hit rate the team halved the number of GPU instances needed at peak times.',
    quiz: [
      { question: 'Why include MODEL_VERSION in the cache key?', options: ['Shorter keys', 'A new model automatically gets fresh cache entries', 'Redis requires it', 'Security'], answer: 1, explanation: 'Prevents serving stale predictions from an old model.' },
      { question: 'What does `sort_keys=True` guarantee?', options: ['Faster JSON', 'Same dict → same string regardless of key order', 'Encryption', 'Smaller values'], answer: 1, explanation: 'Canonical form for hashing.' },
      { question: 'Redis is down. Best behaviour?', options: ['Return 500', 'Skip caching and compute the prediction', 'Return the last cached value', 'Retry forever'], answer: 1, explanation: 'Degrade gracefully.' },
    ],
  },

  {
    id: 'celery-ml-task-queues',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Task Queues and Celery for ML Workloads',
    summary: 'Move heavy inference into separate worker processes: FastAPI enqueues a task in Redis, Celery workers load the model once and process jobs, clients poll for results.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['celery-task-queues', 'long-running-predictions', 'cpu-bound-inference'],
    related: ['background-inference-tasks', 'gpu-inference-scaling', 'docker-compose'],
    keywords: ['Celery', 'task queue', 'broker', 'Redis', 'worker', 'AsyncResult', 'delay', 'RQ', 'Arq'],
    learningObjectives: [
      'Explain broker, worker, result backend and task',
      'Write a Celery task that loads a model once per worker process',
      'Enqueue from FastAPI and expose task status',
    ],
    what: 'A **task queue** separates *accepting* work from *doing* work. **Celery** is the most widely used Python task queue:\n\n- **Broker** (Redis/RabbitMQ) — holds messages "please run task X with these arguments".\n- **Worker** — separate processes (`celery -A worker worker`) that take messages and run tasks.\n- **Result backend** (Redis/DB) — stores task state and return values.\n- **Task** — a decorated Python function.\n\nLighter alternatives: **RQ** (Redis Queue) and **Arq** (asyncio-based).',
    why: 'Heavy or slow inference inside the API process competes with request handling. Workers can run on different machines (even GPU boxes), scale independently, retry failed tasks and survive API restarts.',
    how: '1. Define `celery_app = Celery(broker=..., backend=...)` and a `@celery_app.task`.\n2. Load the model **lazily once per worker process** (global + `worker_process_init` signal).\n3. FastAPI: `task = score_customers.delay(rows)` → returns immediately with `task.id` (202).\n4. FastAPI: `AsyncResult(task_id, app=celery_app)` → `state` (PENDING/STARTED/SUCCESS/FAILURE/RETRY) and `result`.\n5. Run: Redis + `fastapi run` + `celery -A worker worker --loglevel=info` (on Windows add `--pool=solo`).',
    when: 'Batch scoring jobs, GPU inference on separate machines, video/audio processing, scheduled retraining (Celery beat).',
    whenNot: 'Millisecond predictions (queue overhead dominates). Small single-process tools (BackgroundTasks or an executor is simpler).',
    where: 'Document-processing pipelines, nightly scoring, media transcoding + transcription services.',
    analogy: 'A restaurant ticket rail: waiters (FastAPI) pin orders on the rail (broker); cooks (workers) take tickets when free; the pass (result backend) holds finished dishes until picked up.',
    explanation: [
      {
        heading: 'Arguments must be JSON-serialisable',
        body: 'Tasks travel as JSON messages: send lists/dicts, not DataFrames or numpy arrays, and return `.tolist()` results. Large inputs (files) should be stored in object storage; pass only the path/key.',
      },
      {
        heading: 'Windows note',
        body: 'Celery\'s default prefork pool does not work on Windows; use `--pool=solo` (one task at a time) or `--pool=threads`, or run workers in WSL2/Docker. Redis for Windows is easiest via Docker or WSL2 (`docker run -p 6379:6379 redis`).',
      },
      {
        heading: 'How we verified it',
        body: 'The test runs Celery in **eager mode** (`task_always_eager=True`) with in-memory broker/backend, so tasks execute inline without Redis or a worker. This proves the code path; in production you run real Redis and workers (e.g. with Docker Compose).',
      },
    ],
    examples: [
      {
        id: 'celery-worker',
        title: 'WORKER CODE — worker.py',
        language: 'python',
        filename: 'worker.py',
        code: `"""WORKER CODE - runs in a separate process: celery -A worker worker --loglevel=info --pool=solo"""
import joblib
import pandas as pd
from celery import Celery
from celery.signals import worker_process_init

celery_app = Celery("ml", broker="redis://localhost:6379/0", backend="redis://localhost:6379/1")
celery_app.conf.update(task_serializer="json", result_serializer="json",
                       task_acks_late=True,            # re-run the task if a worker crashes mid-way
                       worker_prefetch_multiplier=1,   # long tasks: take one at a time
                       result_expires=3600)

_pipeline = None


def get_pipeline():
    global _pipeline
    if _pipeline is None:                              # load ONCE per worker process
        _pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    return _pipeline


@worker_process_init.connect
def _warm_up(**_):
    get_pipeline()


@celery_app.task(name="score_customers", bind=True, max_retries=2)
def score_customers(self, rows: list[dict]) -> list[float]:
    """Inputs and outputs must be JSON-serialisable (lists/dicts), not DataFrames."""
    df = pd.DataFrame(rows)
    return get_pipeline().predict_proba(df)[:, 1].round(3).tolist()`,
        lineByLine: [
          { lines: '7-11', text: 'Broker and result backend in Redis; JSON serialisation; acks_late re-queues tasks if a worker dies; prefetch 1 suits long tasks.' },
          { lines: '13-20', text: 'Lazy, once-per-process model loading.' },
          { lines: '23-25', text: 'Warm up the model when each worker process starts.' },
          { lines: '28-32', text: 'The task: JSON rows in, list of floats out.' },
        ],
        run: 'docker run -d -p 6379:6379 redis\ncelery -A worker worker --loglevel=info --pool=solo',
      },
      {
        id: 'celery-api',
        title: 'INFERENCE API — enqueue and poll',
        language: 'python',
        filename: 'api_celery.py',
        code: `"""INFERENCE API - only enqueues work and reads results; never runs the model itself."""
from celery.result import AsyncResult
from fastapi import FastAPI
from pydantic import BaseModel

from worker import celery_app, score_customers

app = FastAPI()


class Batch(BaseModel):
    rows: list[dict]


@app.post("/batch-jobs", status_code=202)
def create_job(batch: Batch):
    task = score_customers.delay(batch.rows)            # push a message to Redis and return at once
    return {"task_id": task.id}


@app.get("/batch-jobs/{task_id}")
def job_status(task_id: str):
    res = AsyncResult(task_id, app=celery_app)
    body = {"task_id": task_id, "state": res.state}      # PENDING / STARTED / SUCCESS / FAILURE / RETRY
    if res.successful():
        body["result"] = res.result
    elif res.failed():
        body["error"] = str(res.result)
    return body`,
        lineByLine: [
          { lines: '15-18', text: '`.delay()` sends a message to the broker and returns at once with a task id (202).' },
          { lines: '21-29', text: 'Look up task state and result via AsyncResult.' },
        ],
      },
      {
        id: 'celery-eager-test',
        title: 'TEST — eager mode (no Redis, no worker)',
        language: 'python',
        filename: 't_celery.py',
        code: `# Demo WITHOUT Redis or a worker: eager mode runs tasks inline (for tests only)
from worker import celery_app
celery_app.conf.update(task_always_eager=True, task_store_eager_result=True,
                       broker_url="memory://", result_backend="cache+memory://")
from fastapi.testclient import TestClient
from api_celery import app
c = TestClient(app)
rows = [{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"},
        {"tenure_months": 60, "monthly_charges": 30.0, "support_calls": 0, "contract": "two-year"}]
r = c.post("/batch-jobs", json={"rows": rows}); print(r.status_code, r.json())
print(c.get(f"/batch-jobs/{r.json()['task_id']}").json())`,
        lineByLine: [
          { lines: '3-4', text: 'Eager mode: tasks run inline; memory broker/backend.' },
          { lines: '10-11', text: 'Submit a job and fetch its status.' },
        ],
        output: `202 {'task_id': '2f3e3a0c-64e3-49e7-a2c8-ff2c1a3da728'}
{'task_id': '2f3e3a0c-64e3-49e7-a2c8-ff2c1a3da728', 'state': 'SUCCESS', 'result': [0.987, 0.006]}`,
        outputNote: 'Real output in eager mode (Celery 5.7). With a real worker the first poll would usually show PENDING or STARTED.',
      },
    ],
    commonMistakes: [
      { mistake: 'Loading the model inside the task body every time.', why: 'Seconds of overhead per task.', fix: 'Load once per worker process.' },
      { mistake: 'Passing DataFrames/numpy arrays as task arguments.', why: 'Not JSON-serialisable.', fix: 'Lists/dicts or storage keys.' },
      { mistake: 'Using eager mode in production.', why: 'Tasks run in the API process — no benefit.', fix: 'Eager mode only in tests.' },
    ],
    bestPractices: [
      'Make tasks idempotent (safe to retry).',
      'Set time limits and retries per task.',
      'Monitor queue length and worker health (Flower, Prometheus).',
      'Run API, Redis and workers together with Docker Compose.',
    ],
    realWorld: 'A podcast platform transcribes uploads with a speech model on GPU workers. FastAPI stores the file in S3, enqueues a Celery task with the S3 key, and the web app polls `/jobs/{id}` until the transcript is ready.',
    quiz: [
      { question: 'Role of the broker?', options: ['Runs the model', 'Holds task messages until a worker takes them', 'Serves HTTP', 'Stores the model'], answer: 1, explanation: 'Redis/RabbitMQ queue the messages.' },
      { question: 'What does `.delay()` return immediately?', options: ['The result', 'An AsyncResult with a task id', 'Nothing', 'An HTTP response'], answer: 1, explanation: 'Use the id to poll later.' },
      { question: 'Celery on Windows typically needs...', options: ['--pool=solo or threads (or WSL2/Docker)', 'No changes', 'A GPU', 'RabbitMQ only'], answer: 0, explanation: 'Prefork is not supported on Windows.' },
    ],
  },

  {
    id: 'model-selection-endpoints',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Multiple Model Endpoints and Model Selection (Path or Query Parameter)',
    summary: 'Serve several models from one API and let clients choose with an Enum path or query parameter, with a safe default and a /models listing.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['multiple-models-registry', 'path-parameters', 'query-parameters'],
    related: ['model-ensembles-api', 'model-version-switching', 'ab-testing-canary-rollback'],
    keywords: ['multiple models', 'model selection', 'Enum', 'registry', 'path parameter', 'query parameter', 'default model'],
    learningObjectives: [
      'Expose model choice as an Enum path or query parameter',
      'Provide a default model and a model listing endpoint',
      'Decide when clients should (not) choose models',
    ],
    what: 'When one API hosts several models (algorithms, versions, regions), **model selection** lets the client pick: `/models/{model_name}/predict` (path) or `/predict?model=hgb` (query, with a default). An `Enum` restricts choices, documents them in `/docs` and returns 422 for unknown names. The registry dict pattern itself is introduced in `multiple-models-registry`.',
    why: 'Data scientists want to compare models on real requests; some clients need a specific model (e.g. a cheaper one for bulk jobs); internal tools want to list what is deployed.',
    how: '1. Define `class ModelName(str, Enum)` with allowed names.\n2. Load all models in the lifespan into `app.state.registry`.\n3. Path option: `def predict_path(model_name: ModelName, ...)`.\n4. Query option: `model: ModelName = DEFAULT_MODEL` — most clients never pass it.\n5. `GET /models` lists names, versions and the default.',
    when: 'Internal platforms, experimentation tools, APIs serving per-country/per-product models.',
    whenNot: 'Public clients choosing between experimental models for business decisions — prefer server-side routing (A/B tests, canary) so you control exposure (see `ab-testing-canary-rollback`).',
    where: 'ML platform gateways, multi-tenant prediction services.',
    analogy: 'A coffee machine with a default "regular" button and a menu for those who want something specific.',
    explanation: [
      {
        heading: 'Path vs query parameter',
        body: '- **Path** (`/models/forest/predict`) — the model is part of the resource identity; good for explicit, documented per-model URLs.\n- **Query** (`/predict?model=hgb`) — an optional tweak with a default; clients that do not care keep using `/predict`.\nBoth validate against the same Enum.',
      },
    ],
    examples: [
      {
        id: 'model-selection-api',
        title: 'INFERENCE CODE — registry + path/query selection',
        language: 'python',
        filename: 'multi_model.py',
        description: 'Three churn models (logistic regression, random forest, histogram gradient boosting) trained on the same features as the complete implementation and saved as models/churn_{name}.joblib.',
        code: `"""INFERENCE CODE - many models, one API: registry + selection + ensemble."""
from contextlib import asynccontextmanager
from enum import Enum
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import FastAPI, Query, Request
from pydantic import BaseModel, Field


class ModelName(str, Enum):              # shows up as a dropdown in /docs
    logreg = "logreg"
    forest = "forest"
    hgb = "hgb"


DEFAULT_MODEL = ModelName.logreg


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.registry = {}
    for name in ModelName:               # load every model ONCE at startup
        art = joblib.load(f"models/churn_{name.value}.joblib")
        app.state.registry[name] = {"pipeline": art["pipeline"], "version": art["version"]}
    yield


app = FastAPI(lifespan=lifespan)


def predict_with(registry: dict, name: ModelName, c: Customer) -> float:
    pipe = registry[name]["pipeline"]
    return float(pipe.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])


@app.get("/models")
def list_models(request: Request):
    return [{"name": n.value, "version": m["version"], "default": n == DEFAULT_MODEL}
            for n, m in request.app.state.registry.items()]


# Option 1: model in the PATH -> /models/forest/predict
@app.post("/models/{model_name}/predict")
def predict_path(model_name: ModelName, c: Customer, request: Request):
    p = predict_with(request.app.state.registry, model_name, c)
    return {"model": model_name.value, "churn_probability": round(p, 3)}


# Option 2: model as a QUERY parameter with a default -> /predict?model=hgb
@app.post("/predict")
def predict_query(c: Customer, request: Request, model: ModelName = DEFAULT_MODEL):
    p = predict_with(request.app.state.registry, model, c)
    return {"model": model.value, "churn_probability": round(p, 3)}


# Ensemble across served models: weighted average of probabilities
@app.post("/predict/ensemble")
def predict_ensemble(c: Customer, request: Request,
                     models: Annotated[list[ModelName], Query()] = list(ModelName)):
    reg = request.app.state.registry
    per_model = {m.value: round(predict_with(reg, m, c), 3) for m in models}
    avg = sum(per_model.values()) / len(per_model)
    spread = max(per_model.values()) - min(per_model.values())
    return {"churn_probability": round(avg, 3), "members": per_model,
            "agreement": "low" if spread > 0.3 else "high"}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    body = {"tenure_months": 12, "monthly_charges": 70.0, "support_calls": 1, "contract": "one-year"}
    with TestClient(app) as c:
        print(c.get("/models").json())
        print(c.post("/models/forest/predict", json=body).json())
        print(c.post("/predict", json=body).json())
        print(c.post("/predict?model=hgb", json=body).json())
        print(c.post("/predict/ensemble", json=body).json())
        print(c.post("/predict/ensemble?models=logreg&models=hgb", json=body).json())
        r = c.post("/models/bert/predict", json=body); print(r.status_code, r.json()["detail"][0]["msg"])`,
        lineByLine: [
          { lines: '12-18', text: 'Allowed model names as an Enum, plus the default.' },
          { lines: '28-34', text: 'Load every model once into a registry dict.' },
          { lines: '40-42', text: 'One shared helper does the actual prediction.' },
          { lines: '45-48', text: 'List deployed models and the default.' },
          { lines: '52-55', text: 'Option 1: model name in the path.' },
          { lines: '59-62', text: 'Option 2: optional query parameter with a default.' },
          { lines: '66-74', text: 'Ensemble endpoint (explained in the next topic).' },
        ],
        output: `[{'name': 'logreg', 'version': '1.0.0', 'default': True}, {'name': 'forest', 'version': '1.0.0', 'default': False}, {'name': 'hgb', 'version': '1.0.0', 'default': False}]
POST /models/forest/predict → {'model': 'forest', 'churn_probability': 0.663}
POST /predict              → {'model': 'logreg', 'churn_probability': 0.51}
POST /predict?model=hgb    → {'model': 'hgb', 'churn_probability': 0.683}
POST /models/bert/predict  → 422 Input should be 'logreg', 'forest' or 'hgb'`,
        outputNote: 'Real TestClient output for a customer with tenure 12, charges 70, 1 support call, one-year contract.',
      },
    ],
    commonMistakes: [
      { mistake: 'Accepting `model: str` and indexing a dict.', why: 'Unknown names → KeyError → 500, and no docs.', fix: 'Use an Enum.' },
      { mistake: 'Loading the chosen model on demand per request.', why: 'Slow and memory spikes.', fix: 'Load all (or lazily cache) at startup.' },
      { mistake: 'Different models returning different response shapes.', why: 'Clients break when switching.', fix: 'One response schema for all models.' },
    ],
    bestPractices: [
      'Always return which model (and version) produced the prediction.',
      'Keep a sensible default so most clients pass nothing.',
      'Watch memory: N models × M workers copies.',
    ],
    realWorld: 'An insurance platform serves country-specific pricing models from one API: `/models/{country}/predict`. A new country is added by training a model and adding one Enum member.',
    quiz: [
      { question: 'Why an Enum for model names?', options: ['Speed', 'Validation, 422 on unknown names, dropdown in docs', 'Required by sklearn', 'Smaller responses'], answer: 1, explanation: 'FastAPI validates and documents Enum values.' },
      { question: 'Which design lets most clients ignore model choice?', options: ['Path parameter', 'Query parameter with default', 'Header required', 'Separate apps'], answer: 1, explanation: 'Defaults make it optional.' },
      { question: 'For risky experiments on real users, better approach?', options: ['Let clients pick', 'Server-side A/B or canary routing', 'Random', 'Use the newest always'], answer: 1, explanation: 'Control exposure centrally.' },
    ],
  },

  {
    id: 'model-ensembles-api',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Model Ensembles at the API Level',
    summary: 'Combine predictions from several separately deployed models inside one endpoint: averaging, member scores and an agreement signal.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['model-selection-endpoints'],
    related: ['serving-voting-stacking-ensembles', 'confidence-scores-limitations'],
    keywords: ['ensemble', 'averaging', 'agreement', 'members', 'API-level ensemble'],
    learningObjectives: [
      'Average probabilities from multiple registry models',
      'Report member predictions and disagreement',
      'Compare API-level ensembles with single-artifact ensembles',
    ],
    what: 'An **API-level ensemble** calls several independently trained and deployed models and combines their outputs at request time (e.g. average probability). Unlike a `VotingClassifier` artifact (`serving-voting-stacking-ensembles`), members can be retrained, versioned and swapped individually.',
    why: 'Teams often own different models (a rules-based score, a gradient-boosting model, a deep model). Combining them in the API gives a more robust score and exposes disagreement for review.',
    how: '1. Load members into the registry.\n2. Accept which members to use (`models` query list; default all).\n3. Predict with each, average, compute spread (max − min).\n4. Return combined score, members and an agreement flag.',
    when: 'Members come from different teams/release cycles; you want transparency per member.',
    whenNot: 'Latency-critical paths (cost = sum of members) or when one member clearly dominates.',
    where: 'Fraud scoring combining vendor scores and in-house models; credit risk with challenger models.',
    analogy: 'A panel of judges scoring a performance: you report the average and notice when one judge strongly disagrees.',
    explanation: [
      {
        heading: 'Weights and calibration',
        body: 'A simple average assumes members are equally good and calibrated (their probabilities mean the same thing). In practice, learn weights on validation data or calibrate members first.',
      },
    ],
    examples: [
      {
        id: 'api-ensemble',
        title: 'The /predict/ensemble endpoint (from multi_model.py)',
        language: 'python',
        code: `@app.post("/predict/ensemble")
def predict_ensemble(c: Customer, request: Request,
                     models: Annotated[list[ModelName], Query()] = list(ModelName)):
    reg = request.app.state.registry
    per_model = {m.value: round(predict_with(reg, m, c), 3) for m in models}
    avg = sum(per_model.values()) / len(per_model)
    spread = max(per_model.values()) - min(per_model.values())
    return {"churn_probability": round(avg, 3), "members": per_model,
            "agreement": "low" if spread > 0.3 else "high"}`,
        lineByLine: [
          { lines: '3', text: 'A repeated query parameter (`?models=logreg&models=hgb`), validated against the Enum; default = all models.' },
          { lines: '5', text: 'Prediction from each selected member.' },
          { lines: '6-7', text: 'Average and spread (disagreement).' },
          { lines: '8-9', text: 'Return combined score, member scores and an agreement flag.' },
        ],
        request: 'POST /predict/ensemble\nPOST /predict/ensemble?models=logreg&models=hgb',
        output: `{'churn_probability': 0.619, 'members': {'logreg': 0.51, 'forest': 0.663, 'hgb': 0.683}, 'agreement': 'high'}
{'churn_probability': 0.597, 'members': {'logreg': 0.51, 'hgb': 0.683}, 'agreement': 'high'}`,
        outputNote: 'Real TestClient output (same customer as in the model-selection topic).',
      },
    ],
    commonMistakes: [
      { mistake: 'Averaging uncalibrated scores from very different models.', why: 'One model\'s 0.6 may mean another\'s 0.9.', fix: 'Calibrate or learn weights.' },
      { mistake: 'Hiding member outputs.', why: 'Disagreement is valuable information.', fix: 'Return members (or log them).' },
    ],
    bestPractices: [
      'Log member predictions for later analysis.',
      'Run members in parallel (threads/processes) if latency matters.',
      'Evaluate whether the ensemble beats the best member.',
    ],
    realWorld: 'A bank combines a vendor bureau score and two in-house models; applications with low agreement are routed to manual underwriting.',
    quiz: [
      { question: 'Main advantage of API-level ensembles over a VotingClassifier artifact?', options: ['Always more accurate', 'Members can be updated independently', 'Smaller memory', 'No latency cost'], answer: 1, explanation: 'Independent lifecycles.' },
      { question: 'Latency of an ensemble of 3 sequential members is roughly...', options: ['the fastest member', 'the sum of member latencies', 'zero', 'the average'], answer: 1, explanation: 'Unless run in parallel.' },
      { question: 'What does a large spread indicate?', options: ['High confidence', 'Members disagree — a hard case', 'A bug', 'Cache hit'], answer: 1, explanation: 'Useful for routing to humans.' },
    ],
  },

  {
    id: 'prediction-history-database',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Prediction History: Storing Predictions in a Database (SQLAlchemy)',
    summary: 'Save every prediction with its inputs, model version and timestamp; query history; attach ground-truth feedback later — the foundation for monitoring and retraining.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['sqlalchemy-models', 'database-dependency', 'ml-prediction-endpoint'],
    related: ['prediction-logging', 'model-performance-monitoring', 'concept-drift-retraining', 'alembic-migrations'],
    keywords: ['prediction history', 'SQLAlchemy', 'database', 'JSON column', 'ground truth', 'feedback', 'from_attributes'],
    learningObjectives: [
      'Design a predictions table (features, output, model version, time, ground truth)',
      'Insert and query predictions with SQLAlchemy 2.0 style',
      'Add a feedback endpoint for actual outcomes',
    ],
    what: 'A **prediction history** table stores each prediction: input features (often as JSON), output, model version, timestamp and — later — the **actual outcome** (ground truth). SQLAlchemy maps that table to a Python class.',
    why: 'Without stored predictions you cannot answer "why did the model say X last Tuesday?", measure real accuracy once outcomes arrive, detect drift, or build the next training set. It is also often required for audits in finance/health.',
    how: '1. Model `PredictionRecord` with `Mapped[...]` columns (features as `JSON`).\n2. `get_db` dependency yields a session per request.\n3. `/predict` computes, inserts, commits, returns the record (Pydantic `from_attributes=True`).\n4. `/predictions` lists history with filters.\n5. `PATCH /predictions/{id}/feedback` stores the actual outcome when it becomes known.',
    when: 'Any production model whose decisions matter or that you plan to monitor/retrain.',
    whenNot: 'Very high-volume, low-value predictions (millions per minute): log to a stream/data lake asynchronously instead of synchronous DB inserts.',
    where: 'Credit decisions, churn scores, medical triage, fraud flags.',
    analogy: 'A doctor\'s patient record: symptoms, diagnosis and later the real outcome — essential for learning which diagnoses were right.',
    explanation: [
      {
        heading: 'Timezone gotcha with SQLite (real output)',
        body: 'Look at `created_at` below: the freshly created object prints `...Z` (timezone-aware UTC), but rows read back from SQLite print **without** a timezone — SQLite has no real timezone type. PostgreSQL with `DateTime(timezone=True)` keeps it. Store UTC and be explicit.',
      },
      {
        heading: 'Synchronous insert vs background',
        body: 'This example writes inside the request for simplicity (a millisecond on SQLite/Postgres). If DB latency matters, write in a background task or push to a queue — but then the response cannot contain the database id.',
      },
    ],
    examples: [
      {
        id: 'prediction-history-api',
        title: 'INFERENCE CODE — predictions table, history and feedback',
        language: 'python',
        filename: 'history_db.py',
        code: `"""INFERENCE CODE - store every prediction in a database (SQLAlchemy 2.0 style)."""
from collections.abc import Iterator
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import JSON, DateTime, Float, String, create_engine, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

engine = create_engine("sqlite:///predictions.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class PredictionRecord(Base):
    __tablename__ = "predictions"
    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True),
                                                 default=lambda: datetime.now(timezone.utc), index=True)
    model_version: Mapped[str] = mapped_column(String(20), index=True)
    features: Mapped[dict] = mapped_column(JSON)               # exact input -> reproducible
    churn_probability: Mapped[float] = mapped_column(Float)
    actual_churned: Mapped[bool | None] = mapped_column(default=None)  # filled in later (ground truth)


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


DB = Annotated[Session, Depends(get_db)]


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)                            # demo only; use Alembic in real apps
    art = joblib.load("models/churn_v1.joblib")
    app.state.pipeline, app.state.version = art["pipeline"], art["version"]
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)             # read from ORM objects
    id: int
    created_at: datetime
    model_version: str
    churn_probability: float
    actual_churned: bool | None


@app.post("/predict", response_model=PredictionOut, status_code=201)
def predict(c: Customer, request: Request, db: DB):
    p = float(request.app.state.pipeline.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
    rec = PredictionRecord(model_version=request.app.state.version,
                           features=c.model_dump(), churn_probability=round(p, 3))
    db.add(rec)
    db.commit()
    return rec


@app.get("/predictions", response_model=list[PredictionOut])
def history(db: DB, limit: Annotated[int, Query(ge=1, le=100)] = 10,
            min_probability: Annotated[float, Query(ge=0, le=1)] = 0.0):
    stmt = (select(PredictionRecord)
            .where(PredictionRecord.churn_probability >= min_probability)
            .order_by(PredictionRecord.id.desc()).limit(limit))
    return db.scalars(stmt).all()


class Feedback(BaseModel):
    actual_churned: bool


@app.patch("/predictions/{pred_id}/feedback", response_model=PredictionOut)
def add_feedback(pred_id: int, fb: Feedback, db: DB):
    rec = db.get(PredictionRecord, pred_id)
    if rec is None:
        raise HTTPException(404, "Prediction not found")
    rec.actual_churned = fb.actual_churned                      # ground truth arrives weeks later
    db.commit()
    return rec


@app.get("/predictions/stats")
def stats(db: DB):
    row = db.execute(select(func.count(PredictionRecord.id),
                            func.avg(PredictionRecord.churn_probability))).one()
    return {"total": row[0], "avg_probability": round(row[1] or 0, 3)}


if __name__ == "__main__":
    import os
    from fastapi.testclient import TestClient
    if os.path.exists("predictions.db"):
        os.remove("predictions.db")
    with TestClient(app) as c:
        for b in [{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"},
                  {"tenure_months": 60, "monthly_charges": 30.0, "support_calls": 0, "contract": "two-year"},
                  {"tenure_months": 12, "monthly_charges": 70.0, "support_calls": 1, "contract": "one-year"}]:
            r = c.post("/predict", json=b)
        print(r.status_code, r.json())
        print(c.patch("/predictions/1/feedback", json={"actual_churned": True}).json())
        print(c.get("/predictions?min_probability=0.5").json())
        print(c.get("/predictions/stats").json())
        print(c.patch("/predictions/999/feedback", json={"actual_churned": False}).status_code)`,
        lineByLine: [
          { lines: '14-15', text: 'SQLite engine for the demo (use PostgreSQL in production) and a session factory.' },
          { lines: '22-30', text: 'The table: timestamp (indexed), model version, features as JSON, output, and nullable ground truth.' },
          { lines: '33-38', text: 'Session-per-request dependency and a reusable Annotated alias.' },
          { lines: '59-65', text: 'Response schema reading directly from ORM objects (from_attributes=True).' },
          { lines: '68-75', text: 'Predict, insert, commit, return the stored record (201 Created).' },
          { lines: '78-84', text: 'History with limit and minimum-probability filters using select().' },
          { lines: '91-98', text: 'Attach the real outcome later (404 if the id does not exist).' },
          { lines: '101-105', text: 'Aggregate statistics with SQL functions.' },
        ],
        output: `201 {'id': 3, 'created_at': '2026-12-05T20:09:58.784223Z', 'model_version': '1.0.0', 'churn_probability': 0.516, 'actual_churned': None}
{'id': 1, 'created_at': '2026-12-05T20:09:58.761117', 'model_version': '1.0.0', 'churn_probability': 0.987, 'actual_churned': True}
[{'id': 3, 'created_at': '2026-12-05T20:09:58.784223', 'model_version': '1.0.0', 'churn_probability': 0.516, 'actual_churned': None}, {'id': 1, 'created_at': '2026-12-05T20:09:58.761117', 'model_version': '1.0.0', 'churn_probability': 0.987, 'actual_churned': True}]
{'total': 3, 'avg_probability': 0.503}
404`,
        outputNote: 'Real output (SQLAlchemy 2.1, SQLite). Timestamps differ per run.',
      },
    ],
    commonMistakes: [
      { mistake: 'Not storing the model version.', why: 'You cannot tell which model made a decision.', fix: 'Always store version (and threshold if relevant).' },
      { mistake: 'Storing personal data (names, e-mails) with features without need.', why: 'Privacy/compliance risk.', fix: 'Store only what you need; pseudonymise ids.' },
      { mistake: '`create_all` in production.', why: 'No schema migrations.', fix: 'Use Alembic.' },
    ],
    bestPractices: [
      'Index timestamp and model_version for monitoring queries.',
      'Collect ground truth with a feedback endpoint or a batch join.',
      'Define a retention policy.',
    ],
    realWorld: 'A lender stores every credit decision with features, model version and threshold. Six months later, repayment outcomes are joined in; the data powers performance dashboards, regulator audits and the next model\'s training set.',
    quiz: [
      { question: 'Why store ground truth later?', options: ['To retrain and measure real accuracy', 'For caching', 'To speed up predictions', 'It is not useful'], answer: 0, explanation: 'Outcomes enable monitoring and retraining.' },
      { question: 'What does `from_attributes=True` allow?', options: ['Reading Pydantic models from ORM objects', 'Faster SQL', 'Async sessions', 'Migrations'], answer: 0, explanation: 'Pydantic reads attributes of the ORM instance.' },
      { question: 'Why did timestamps read back from SQLite lack a timezone?', options: ['Bug in FastAPI', 'SQLite has no native timezone-aware datetime type', 'UTC is not supported', 'Pydantic strips it'], answer: 1, explanation: 'Use PostgreSQL or store UTC consistently.' },
    ],
  },

  {
    id: 'ml-api-key-auth',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Authentication for ML APIs (API Key Header)',
    summary: 'Protect prediction endpoints with an X-API-Key header: store only hashes, compare in constant time, and identify the calling client for limits and usage.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['api-keys', 'depends'],
    related: ['ml-rate-limiting-usage', 'token-usage-tracking', 'jwt'],
    keywords: ['API key', 'X-API-Key', 'APIKeyHeader', 'Security', 'hmac.compare_digest', 'hash', '401'],
    learningObjectives: [
      'Use APIKeyHeader with Security() to read and document an API key',
      'Store hashed keys and compare them safely',
      'Return the authenticated client to downstream dependencies',
    ],
    what: 'An **API key** is a long secret string that identifies a client application (not a human). Clients send it in a header such as `X-API-Key`. FastAPI\'s `APIKeyHeader` reads the header and adds an "Authorize" button in `/docs`.',
    why: 'ML endpoints cost compute (and LLM endpoints cost money). Keys let you block strangers, know who is calling, apply per-client limits and plans, and revoke access.',
    how: '1. `api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)`.\n2. Dependency `get_client(key = Security(api_key_header))`: missing → 401; hash the key with SHA-256; compare with stored hashes using `hmac.compare_digest`; unknown → 401.\n3. Return the client record (name, plan) for later dependencies (rate limiting, usage).',
    when: 'Machine-to-machine ML APIs (backends, partners, scripts).',
    whenNot: 'End-user logins in browsers — use OAuth2/JWT sessions (see `jwt`). Never embed API keys in public frontend code.',
    where: 'Internal model platforms, partner scoring APIs, paid ML APIs.',
    analogy: 'A keycard for an office building: it identifies which company\'s employee is entering and which floors they can access.',
    explanation: [
      {
        heading: 'Why hash keys',
        body: 'If your key table leaks, hashed keys cannot be used directly. Show the full key to the client once at creation, store only its hash (for random high-entropy keys a fast hash like SHA-256 is fine; for human passwords use slow hashes like Argon2).',
      },
    ],
    examples: [
      {
        id: 'api-key-dependency',
        title: 'API key dependency (excerpt of secure_api.py)',
        language: 'python',
        code: `def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


# Store only HASHES of keys (like passwords). Real apps: a database table.
API_KEYS = {
    sha256("sk-demo-free-123"): {"client": "student-app", "plan": "free"},
    sha256("sk-demo-pro-456"): {"client": "crm-backend", "plan": "pro"},
}

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def get_client(key: Annotated[str | None, Security(api_key_header)]) -> dict:
    if key is None:
        raise HTTPException(401, "Missing X-API-Key header")
    digest = sha256(key)
    for stored, client in API_KEYS.items():
        if hmac.compare_digest(stored, digest):        # constant-time comparison
            return client
    raise HTTPException(401, "Invalid API key")`,
        lineByLine: [
          { lines: '6-9', text: 'Only hashes are stored, mapped to client metadata (name, plan).' },
          { lines: '11', text: 'auto_error=False lets us return our own clear 401 message.' },
          { lines: '14-16', text: 'Security() reads the header and documents it in OpenAPI; missing key → 401.' },
          { lines: '17-21', text: 'Hash and compare in constant time (avoids timing attacks); return the client record.' },
        ],
        request: 'POST /predict (no header)\nPOST /predict  X-API-Key: guess\nPOST /predict  X-API-Key: sk-demo-free-123',
        output: `401 {'detail': 'Missing X-API-Key header'}
{'detail': 'Invalid API key'}
200 {'client': 'student-app', 'churn_probabilities': [0.987, 0.006]}`,
        outputNote: 'Real TestClient output from secure_api.py (full file in the rate-limiting topic).',
      },
    ],
    commonMistakes: [
      { mistake: 'Keys in query strings (`?api_key=...`).', why: 'URLs end up in logs and browser history.', fix: 'Use a header.' },
      { mistake: 'Plain-text keys in the database.', why: 'A leak exposes all clients.', fix: 'Store hashes.' },
      { mistake: '`==` comparison of secrets.', why: 'Timing side channels (minor but avoidable).', fix: '`hmac.compare_digest`.' },
    ],
    bestPractices: [
      'Prefix keys (`sk-live-`, `sk-test-`) to make leaks easy to scan for.',
      'Support multiple keys per client for rotation; allow revocation.',
      'Always use HTTPS.',
    ],
    realWorld: 'A company exposes its document-classification model to three partner systems. Each partner has its own key and plan; when one partner leaked a key in a public repository, it was revoked in seconds without affecting the others.',
    quiz: [
      { question: 'Best place to send an API key?', options: ['URL query', 'Request header', 'Request body of GET', 'Cookie only'], answer: 1, explanation: 'Headers are not logged like URLs.' },
      { question: 'Why `hmac.compare_digest`?', options: ['Faster', 'Constant-time comparison', 'Encrypts', 'Required by FastAPI'], answer: 1, explanation: 'Avoids leaking information via timing.' },
      { question: 'Missing key → status?', options: ['403', '401', '422', '404'], answer: 1, explanation: '401 Unauthorized (not authenticated).' },
    ],
  },

  {
    id: 'ml-rate-limiting-usage',
    moduleId: 'm18',
    groupId: 'm18-advanced',
    title: 'Rate Limiting and Usage Tracking for ML APIs',
    summary: 'Protect expensive models with per-client sliding-window limits (429 + Retry-After) and record requests, rows scored and latency per client.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-api-key-auth', 'rate-limiting'],
    related: ['token-usage-tracking', 'redis-prediction-caching', 'prometheus-grafana-monitoring'],
    keywords: ['rate limiting', '429', 'Retry-After', 'sliding window', 'usage tracking', 'quota', 'plans', 'slowapi'],
    learningObjectives: [
      'Implement a sliding-window rate limiter as a dependency',
      'Return 429 with Retry-After',
      'Track usage per client (requests, rows, latency)',
    ],
    what: '**Rate limiting** caps how many requests a client may make in a time window (e.g. 3 per minute on the free plan). **Usage tracking** records what each client consumed — requests, rows scored, time — for billing, quotas and dashboards.',
    why: 'One runaway script can saturate the CPU and slow the model for everyone. Limits keep the service fair and costs predictable; usage data shows who uses what.',
    how: '1. Authenticate → client + plan.\n2. Limiter keeps a deque of timestamps per client; drop those older than the window; if the count ≥ limit → **429** with `Retry-After`.\n3. Chain dependencies: `rate_limited_client` depends on `get_client`.\n4. In the endpoint, update usage counters (requests, rows, ms).\n5. `GET /usage` shows a client its own numbers.',
    when: 'Every externally used ML API, especially expensive models.',
    whenNot: 'In-memory limiters with several workers/instances count separately — use Redis (e.g. INCR with EXPIRE or a sorted set) or a gateway (Nginx, Kong, cloud API gateway) for global limits. Libraries like `slowapi` implement this for FastAPI.',
    where: 'Freemium ML APIs, partner APIs, internal platforms with team quotas.',
    analogy: 'A buffet rule: three plates per person every 15 minutes, with a note telling you when you may come back.',
    explanation: [
      {
        heading: 'Limit by cost, not only by requests',
        body: 'A request with 1 row and one with 10 000 rows are very different. Consider limiting rows per minute or a "compute units" budget, just like token budgets for LLMs (`token-usage-tracking`).',
      },
    ],
    examples: [
      {
        id: 'rate-limit-usage-api',
        title: 'INFERENCE CODE — API keys + sliding-window limits + usage',
        language: 'python',
        filename: 'secure_api.py',
        code: `"""INFERENCE CODE - API keys + per-key rate limit + usage tracking for an ML API."""
import hashlib
import hmac
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Request, Security
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, Field


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


# Store only HASHES of keys (like passwords). Real apps: a database table.
API_KEYS = {
    sha256("sk-demo-free-123"): {"client": "student-app", "plan": "free"},
    sha256("sk-demo-pro-456"): {"client": "crm-backend", "plan": "pro"},
}
LIMITS = {"free": 3, "pro": 100}          # requests per 60-second window

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def get_client(key: Annotated[str | None, Security(api_key_header)]) -> dict:
    if key is None:
        raise HTTPException(401, "Missing X-API-Key header")
    digest = sha256(key)
    for stored, client in API_KEYS.items():
        if hmac.compare_digest(stored, digest):        # constant-time comparison
            return client
    raise HTTPException(401, "Invalid API key")


class RateLimiter:
    """Sliding window per client, in memory (one process). Use Redis for many workers."""
    def __init__(self, window_s: int = 60):
        self.window_s, self.calls = window_s, defaultdict(deque)

    def check(self, client: str, limit: int) -> None:
        now, q = time.monotonic(), self.calls[client]
        while q and now - q[0] > self.window_s:
            q.popleft()                                 # forget calls older than the window
        if len(q) >= limit:
            retry = int(self.window_s - (now - q[0])) + 1
            raise HTTPException(429, "Rate limit exceeded", headers={"Retry-After": str(retry)})
        q.append(now)


def rate_limited_client(request: Request, client: Annotated[dict, Depends(get_client)]) -> dict:
    request.app.state.limiter.check(client["client"], LIMITS[client["plan"]])
    return client


Client = Annotated[dict, Depends(rate_limited_client)]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pipeline = joblib.load("models/churn_v1.joblib")["pipeline"]
    app.state.limiter = RateLimiter()
    app.state.usage = defaultdict(lambda: {"requests": 0, "rows_scored": 0, "total_ms": 0.0})
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@app.post("/predict")
def predict(customers: list[Customer], request: Request, client: Client):
    t = time.perf_counter()
    X = pd.DataFrame([c.model_dump() for c in customers])
    probs = request.app.state.pipeline.predict_proba(X)[:, 1].round(3).tolist()
    u = request.app.state.usage[client["client"]]      # usage tracking (billing, dashboards)
    u["requests"] += 1
    u["rows_scored"] += len(customers)
    u["total_ms"] += (time.perf_counter() - t) * 1000
    return {"client": client["client"], "churn_probabilities": probs}


@app.get("/usage")
def usage(request: Request, client: Annotated[dict, Depends(get_client)]):
    u = request.app.state.usage[client["client"]]
    return {"client": client["client"], "plan": client["plan"], "requests": u["requests"],
            "rows_scored": u["rows_scored"], "avg_ms": round(u["total_ms"] / max(u["requests"], 1), 1)}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    rows = [{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"},
            {"tenure_months": 60, "monthly_charges": 30.0, "support_calls": 0, "contract": "two-year"}]
    with TestClient(app) as c:
        print(c.post("/predict", json=rows).status_code, c.post("/predict", json=rows).json())
        print(c.post("/predict", json=rows, headers={"X-API-Key": "guess"}).json())
        free = {"X-API-Key": "sk-demo-free-123"}
        for i in range(4):
            r = c.post("/predict", json=rows, headers=free)
            print(i + 1, r.status_code, r.json(), r.headers.get("retry-after"))
        print(c.get("/usage", headers=free).json())`,
        lineByLine: [
          { lines: '21-25', text: 'Hashed keys with plans and per-plan limits (requests per 60 s).' },
          { lines: '30-37', text: 'Authentication dependency (see the API-key topic).' },
          { lines: '40-52', text: 'Sliding window: forget old timestamps, refuse with 429 + Retry-After when the limit is reached.' },
          { lines: '55-60', text: 'A dependency chain: authenticate, then rate-limit, exposed as the `Client` alias.' },
          { lines: '81-90', text: 'Batch prediction that also records usage per client.' },
          { lines: '93-97', text: 'Clients can query their own usage (authenticated but not rate-limited).' },
        ],
        output: `401 {'detail': 'Missing X-API-Key header'}
{'detail': 'Invalid API key'}
1 200 {'client': 'student-app', 'churn_probabilities': [0.987, 0.006]} None
2 200 {'client': 'student-app', 'churn_probabilities': [0.987, 0.006]} None
3 200 {'client': 'student-app', 'churn_probabilities': [0.987, 0.006]} None
4 429 {'detail': 'Rate limit exceeded'} 60
{'client': 'student-app', 'plan': 'free', 'requests': 3, 'rows_scored': 6, 'avg_ms': 12.5}`,
        outputNote: 'Real TestClient output. The last column of lines 1–4 is the Retry-After header (seconds).',
      },
    ],
    commonMistakes: [
      { mistake: 'In-memory limits with 4 workers.', why: 'Each worker allows the full limit → 4× the intended rate.', fix: 'Redis-backed limiter or gateway.' },
      { mistake: 'Returning 403 or 500 for throttled requests.', why: 'Clients cannot tell it is temporary.', fix: '429 + Retry-After.' },
      { mistake: 'Counting failed auth attempts against nobody.', why: 'Brute-force key guessing is unlimited.', fix: 'Also limit by IP for unauthenticated traffic.' },
    ],
    bestPractices: [
      'Expose remaining quota in headers or a /usage endpoint.',
      'Export usage as metrics (Prometheus) for dashboards.',
      'Use different limits per plan; document them.',
    ],
    realWorld: 'A public sentiment API gives free keys 60 requests/minute and paid keys 6,000. Limits live in Redis and are shared by 8 API instances; usage records feed monthly invoices.',
    quiz: [
      { question: 'Status code for "too many requests"?', options: ['400', '403', '429', '503'], answer: 2, explanation: '429 Too Many Requests.' },
      { question: 'What does Retry-After tell the client?', options: ['Its key is invalid', 'When it may try again', 'The server version', 'Cache duration'], answer: 1, explanation: 'Seconds to wait.' },
      { question: 'Why can in-memory limiters fail with multiple workers?', options: ['They are slow', 'Each process counts separately', 'They need a GPU', 'They crash'], answer: 1, explanation: 'Use shared storage.' },
    ],
  },
];
