import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'common-async-mistakes',
    moduleId: 'm13',
    groupId: 'm13-performance',
    title: 'Common Async Mistakes (Measured!)',
    summary: 'time.sleep or requests inside async def freezes the whole server — a real experiment shows 5 concurrent requests taking 5.04 s instead of ~1 s.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['def-vs-async-def', 'blocking-vs-non-blocking'],
    related: ['async-performance', 'thread-pools', 'event-loop-in-fastapi', 'async-http-requests'],
    keywords: ['blocking the event loop', 'time.sleep in async', 'requests in async', 'forgot await', 'benchmark', 'uvicorn', 'httpx.AsyncClient', 'concurrency bug'],
    learningObjectives: [
      'Reproduce the blocking-in-async-def bug with a real benchmark',
      'Read the measured timings and explain each one',
      'Recognise the other frequent async mistakes and their fixes',
    ],
    what:
      "The most damaging async mistake is calling a **blocking** function (`time.sleep`, `requests.get`, a sync DB driver, heavy CPU code) **inside `async def`**. Because `async def` endpoints run on the single event-loop thread, the blocking call stops the loop: every other request on that worker waits — even a trivial `/ping`.\n\nThe experiment: one Uvicorn worker, three endpoints that each \"work\" for 1 second, and 5 concurrent requests to each:\n\n- `async def` + `time.sleep(1)` → **5.04 s** (requests processed one after another)\n- `async def` + `await asyncio.sleep(1)` → **1.01 s**\n- `def` + `time.sleep(1)` → **1.05 s** (thread pool)",
    why:
      'This bug passes every functional test (each request still returns the right answer) and only appears under concurrent load — in production, as timeouts, failing health checks and "random" slowness. Seeing the numbers once makes it unforgettable.',
    how:
      "1. `slow_app.py` defines the three endpoints plus `/ping`.\n2. `benchmark.py` starts Uvicorn in a subprocess (a real server), waits until it answers, then uses `httpx.AsyncClient` + `asyncio.gather` to fire 5 requests at once at each endpoint and measures the wall-clock time.\n3. A second script measures how long `/ping` takes while one slow request is in progress, and fires 50 requests at the `def` endpoint to reveal the 40-thread limit.",
    when:
      'Run a check like this whenever you add a new library to async code, or when an async service gets slow under load.',
    where:
      'Load-testing tools (Locust, k6, hey) find the same issue at scale; this tiny benchmark shows it in seconds.',
    analogy:
      'A single cashier (the event loop) who, instead of asking the customer to step aside while their card payment processes (await), stares at the card machine for a full minute while the whole queue waits.',
    explanation: [
      {
        heading: 'Reading the results',
        body: "```text\n5 concurrent requests -> /async-time-sleep      took 5.04 s\n5 concurrent requests -> /async-asyncio-sleep   took 1.01 s\n5 concurrent requests -> /sync-time-sleep       took 1.05 s\n```\n- **5.04 s**: `time.sleep` held the loop; the 5 requests ran strictly one after another (5 × 1 s).\n- **1.01 s**: each request paused at `await`; all five waits overlapped.\n- **1.05 s**: each `def` request got its own worker thread; the waits overlapped in threads (a tiny overhead for thread hand-off).",
      },
      {
        heading: 'Collateral damage: even /ping freezes',
        body: "Real output from `bench2.py`:\n\n```text\n/ping while /async-time-sleep    is running answered in 0.93 s\n/ping while /async-asyncio-sleep is running answered in 0.00 s\n50 concurrent requests -> /sync-time-sleep took 2.05 s\n```\nA health check that normally takes 1 ms waited almost a full second. In Kubernetes, that is how blocking code turns into pods being killed as \"unhealthy\". The last line shows the thread pool limit: 50 blocking requests need two rounds of 40 threads.",
      },
      {
        heading: 'Other common async mistakes',
        body: "- **Forgetting `await`** → coroutine never runs; `RuntimeWarning: coroutine '...' was never awaited`.\n- **Sequential awaits for independent calls** → use `asyncio.gather`.\n- **Sync DB session / requests / boto3 in async def** → use async libraries, def endpoints, or `run_in_threadpool`.\n- **CPU-heavy work in async def** (model inference in pure Python, big JSON parsing, image resize) → process pool or task queue.\n- **`asyncio.run()` inside an endpoint** → `RuntimeError: asyncio.run() cannot be called from a running event loop`.\n- **Creating an AsyncClient per request** → share one via lifespan.\n- **Fire-and-forget `create_task`** in handlers → use BackgroundTasks or a queue.",
      },
    ],
    visual: {
      type: 'custom',
      title: 'Synchronous vs asynchronous request handling',
      caption: 'Compare a blocked loop (requests one by one) with an async loop overlapping waits.',
      component: 'sync-vs-async',
    },
    examples: [
      {
        id: 'slow-app',
        title: 'The app under test',
        language: 'python',
        filename: 'slow_app.py',
        description: 'Three ways to "work for 1 second", plus a /ping endpoint.',
        code: `import asyncio
import time

from fastapi import FastAPI

app = FastAPI()


@app.get("/async-time-sleep")
async def async_with_time_sleep():
    time.sleep(1)            # BLOCKING call inside async def -> freezes the event loop
    return {"done": True}


@app.get("/async-asyncio-sleep")
async def async_with_asyncio_sleep():
    await asyncio.sleep(1)   # non-blocking: the loop serves others while we wait
    return {"done": True}


@app.get("/sync-time-sleep")
def sync_with_time_sleep():
    time.sleep(1)            # blocking, but FastAPI runs def endpoints in a thread pool
    return {"done": True}


@app.get("/ping")
async def ping():
    return {"pong": True}`,
        lineByLine: [
          { lines: '9-12', text: 'THE BUG: a blocking sleep in an async endpoint. Replace time.sleep with requests.get or a sync DB query — same effect.' },
          { lines: '15-18', text: 'Correct async: awaiting a non-blocking operation.' },
          { lines: '21-24', text: 'Correct sync: blocking code in a def endpoint runs in a worker thread.' },
          { lines: '27-29', text: 'A trivial endpoint used to detect a frozen loop.' },
        ],
        run: 'uvicorn slow_app:app --port 8011',
      },
      {
        id: 'benchmark-concurrent',
        title: 'The benchmark: 5 concurrent requests per endpoint against real Uvicorn',
        language: 'python',
        filename: 'benchmark.py',
        description: 'Starts Uvicorn in a subprocess, fires 5 simultaneous requests with httpx.AsyncClient, and reports wall-clock time per endpoint.',
        code: `import asyncio
import subprocess
import sys
import time

import httpx

BASE = "http://127.0.0.1:8011"


async def fire(client: httpx.AsyncClient, path: str, n: int = 5) -> float:
    start = time.perf_counter()
    responses = await asyncio.gather(*(client.get(path) for _ in range(n)))
    assert all(r.status_code == 200 for r in responses)
    return time.perf_counter() - start


async def main():
    async with httpx.AsyncClient(base_url=BASE, timeout=30) as client:
        for path in ("/async-time-sleep", "/async-asyncio-sleep", "/sync-time-sleep"):
            elapsed = await fire(client, path)
            print(f"5 concurrent requests -> {path:22} took {elapsed:.2f} s")


server = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "slow_app:app", "--port", "8011", "--log-level", "warning"]
)
try:
    for _ in range(50):  # wait until the server is up
        try:
            httpx.get(BASE + "/docs")
            break
        except httpx.ConnectError:
            time.sleep(0.1)
    asyncio.run(main())
finally:
    server.terminate()
    server.wait()`,
        lineByLine: [
          { lines: '11-15', text: 'Send n requests at the same moment with gather and measure total time.' },
          { lines: '18-22', text: 'One AsyncClient; test each endpoint in turn.' },
          { lines: '25-27', text: 'Start a real Uvicorn server (one worker) as a subprocess.' },
          { lines: '29-34', text: 'Poll until the server accepts connections.' },
          { lines: '36-38', text: 'Always stop the server, even if something fails.' },
        ],
        executionSteps: [
          'Uvicorn starts one worker with one event loop and a 40-thread pool.',
          '/async-time-sleep: the first request blocks the loop for 1 s; the other four cannot even be read until it finishes → 5 × 1 s.',
          '/async-asyncio-sleep: all five requests reach their await within milliseconds and wait together → ~1 s.',
          '/sync-time-sleep: five worker threads sleep in parallel while the loop stays free → ~1 s.',
        ],
        run: 'python benchmark.py',
        output: `5 concurrent requests -> /async-time-sleep      took 5.04 s
5 concurrent requests -> /async-asyncio-sleep   took 1.01 s
5 concurrent requests -> /sync-time-sleep       took 1.05 s`,
        outputNote: 'Real output (FastAPI 0.165, Uvicorn 0.55, httpx 0.29, Python 3.13, Linux). A second run gave 5.04 / 1.02 / 1.07 s.',
      },
      {
        id: 'benchmark-ping',
        title: 'Collateral damage and the thread limit',
        language: 'python',
        filename: 'bench2.py',
        description: 'Measures /ping latency while a slow request is running, then sends 50 requests at the def endpoint.',
        code: `import asyncio
import subprocess
import sys
import time

import httpx

BASE = "http://127.0.0.1:8012"


async def timed(client, path):
    start = time.perf_counter()
    await client.get(path)
    return time.perf_counter() - start


async def main():
    async with httpx.AsyncClient(base_url=BASE, timeout=30) as client:
        for slow in ("/async-time-sleep", "/async-asyncio-sleep"):
            slow_task = asyncio.create_task(client.get(slow))
            await asyncio.sleep(0.1)  # let the slow request start first
            ping_time = await timed(client, "/ping")
            await slow_task
            print(f"/ping while {slow:20} is running answered in {ping_time:.2f} s")

        # 50 concurrent requests to a def endpoint that sleeps 1 s
        start = time.perf_counter()
        await asyncio.gather(*(client.get("/sync-time-sleep") for _ in range(50)))
        print(f"50 concurrent requests -> /sync-time-sleep took {time.perf_counter() - start:.2f} s")


server = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "slow_app:app", "--port", "8012", "--log-level", "warning"]
)
try:
    for _ in range(50):
        try:
            httpx.get(BASE + "/ping")
            break
        except httpx.ConnectError:
            time.sleep(0.1)
    asyncio.run(main())
finally:
    server.terminate()
    server.wait()`,
        lineByLine: [
          { lines: '19-24', text: 'Start a slow request, wait 0.1 s, then time a /ping.' },
          { lines: '27-29', text: '50 concurrent blocking def requests: more than the 40 threads available.' },
        ],
        run: 'python bench2.py',
        output: `/ping while /async-time-sleep    is running answered in 0.93 s
/ping while /async-asyncio-sleep is running answered in 0.00 s
50 concurrent requests -> /sync-time-sleep took 2.05 s`,
        outputNote: 'Real output, same environment as above.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`time.sleep()` / `requests.get()` / sync DB calls inside `async def`.',
        why: 'Freezes the event loop: measured 5.04 s instead of ~1 s for 5 requests, and /ping delayed to 0.93 s.',
        fix: 'Use `await asyncio.sleep`, `httpx.AsyncClient`, async DB drivers — or make the endpoint `def`.',
      },
      {
        mistake: 'Testing only one request at a time.',
        why: 'The bug is invisible without concurrency: a single request is equally fast in all three versions.',
        fix: 'Benchmark with concurrent requests (gather, Locust, k6).',
      },
      {
        mistake: 'Raising the thread limit instead of fixing slow blocking calls.',
        why: 'More threads cost memory and database connections and only postpone the problem.',
        fix: 'Prefer async libraries, timeouts and background jobs.',
      },
    ],
    bestPractices: [
      'Never block inside async def; audit third-party calls.',
      'Load-test with concurrency before production.',
      'Keep a fast /health endpoint and watch its latency — it reveals a blocked loop.',
      'Enable asyncio debug mode (`PYTHONASYNCIODEBUG=1`) in development: it logs callbacks that take longer than 100 ms.',
    ],
    realWorld:
      'A startup\'s ML API wrapped a scikit-learn model in `async def predict()`. At 20 concurrent users latency jumped from 50 ms to 1 s and Kubernetes started killing pods. Changing `async def` to `def` (so FastAPI used the thread pool) fixed it instantly; later they moved heavy batch predictions to a process pool.',
    quiz: [
      {
        question: 'In the benchmark, why did async def + time.sleep(1) take ~5 s for 5 requests?',
        options: ['Uvicorn limits async endpoints to one', 'time.sleep blocked the single event loop, so requests ran one after another', 'httpx sends sequentially', 'The thread pool was full'],
        answer: 1,
        explanation: 'Blocking the loop serialises everything on that worker.',
      },
      {
        question: 'Why was def + time.sleep(1) fast (1.05 s)?',
        options: ['def endpoints are compiled', 'FastAPI ran each in a separate thread-pool thread', 'time.sleep is non-blocking in def', 'Uvicorn started 5 processes'],
        answer: 1,
        explanation: 'def endpoints run in the AnyIO thread pool, so the sleeps overlapped.',
      },
      {
        question: '50 concurrent requests to the 1-second def endpoint took 2.05 s. Why not ~1 s?',
        options: ['The GIL', 'The default thread pool has 40 threads, so 10 requests waited for a second round', 'Network latency', 'httpx connection limit'],
        answer: 1,
        explanation: 'AnyIO\'s default limit is 40 concurrent threads.',
      },
      {
        question: 'Which change correctly fixes `async def` + `requests.get(...)`?',
        options: ['Add await before requests.get', 'Use `await client.get(...)` with httpx.AsyncClient, or make the endpoint def', 'Wrap it in asyncio.run', 'Increase Uvicorn timeout'],
        answer: 1,
        explanation: 'requests is not awaitable; use an async client or let FastAPI run a def endpoint in a thread.',
      },
    ],
    challenge: {
      title: 'Find and fix the blocking call',
      description: 'This endpoint is slow under load. Identify the problem and give two different fixes.\n\n```python\nimport requests\n\n@app.get("/rate")\nasync def rate():\n    r = requests.get("https://api.example.com/rate", timeout=5)\n    return r.json()\n```',
      hints: ['Is `requests` blocking?', 'One fix changes the function type; the other changes the library.'],
      solution: `# Fix 1: keep requests, make the endpoint a plain def (runs in the thread pool)
import requests

@app.get("/rate")
def rate():
    r = requests.get("https://api.example.com/rate", timeout=5)
    return r.json()


# Fix 2: keep async def, use a non-blocking client (ideally shared via lifespan)
import httpx

@app.get("/rate")
async def rate():
    async with httpx.AsyncClient(timeout=5) as client:
        r = await client.get("https://api.example.com/rate")
    return r.json()`,
      solutionExplanation: '`requests.get` blocks the event loop inside async def. Either let FastAPI run it in a worker thread (def) or switch to an awaitable client.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'async-performance',
    moduleId: 'm13',
    groupId: 'm13-performance',
    title: 'Performance Considerations: When Async Helps and When It Doesn\'t',
    summary: 'Async speeds up I/O-bound concurrency, not CPU-bound work. For heavy computation use processes, more workers or a task queue.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['common-async-mistakes', 'parallelism-and-gil'],
    related: ['cpu-bound-inference', 'celery-task-queues', 'production-servers', 'horizontal-scaling', 'background-tasks'],
    keywords: ['performance', 'I/O bound', 'CPU bound', 'ProcessPoolExecutor', 'run_in_executor', 'workers', 'task queue', 'throughput', 'latency'],
    learningObjectives: [
      'Classify work as I/O-bound or CPU-bound',
      'Explain when async improves throughput and when it does not',
      'Offload CPU-bound work to a process pool from an async endpoint',
      'Choose between workers, process pools and task queues',
    ],
    what:
      "Two kinds of slow work:\n\n- **I/O-bound** — time is spent *waiting* (network, database, disk). Async (or threads) lets many requests wait at once → big gains in **throughput** (requests per second) and much lower resource use.\n- **CPU-bound** — time is spent *computing* (feature engineering in pure Python, image processing, cryptography, model inference). Async gives **no** gain: there is no waiting to overlap, and the work blocks the loop. You need more CPU cores working in parallel: **processes**.",
    why:
      'Teams often switch to async expecting magic speed-ups, then see none — or make things worse by running CPU work on the event loop. Knowing where async helps lets you invest effort in the right place.',
    how:
      "Decision guide:\n\n```text\nSituation                                     Tool\n--------------------------------------------- ------------------------------------------\nMany requests waiting on DB/HTTP              async def + async libraries\nBlocking library, I/O wait                    def endpoint (thread pool)\nShort CPU work (< ~10-50 ms)                  fine anywhere; just keep it short\nMedium CPU work per request (0.1 s - few s)   ProcessPoolExecutor via run_in_executor,\n                                              plus multiple Uvicorn workers\nLong jobs (seconds - hours), retries needed   task queue (Celery, ARQ, RQ) + return job id\nScale overall CPU capacity                    more worker processes / more replicas\n```\n\nIn async code, offload CPU work with `await loop.run_in_executor(process_pool, func, args)` so the loop keeps serving other requests.",
    when:
      'Profile first: measure where time goes (timing middleware, profilers like py-spy) before choosing async, threads or processes.',
    whenNot:
      'Do not rewrite a working sync app to async just for speed if it is CPU-bound or has low concurrency — the gain may be zero.',
    where:
      'ML inference services (see m18 `cpu-bound-inference`), report generation, image/video APIs, data-processing endpoints.',
    analogy:
      'Async gives one chef the ability to juggle many orders that are mostly *waiting* in ovens. It does not make the chef chop vegetables faster — for more chopping you need more chefs (processes/cores).',
    explanation: [
      {
        heading: 'Where async actually improves performance',
        body: "- **High concurrency of waits**: 1,000 users each waiting 200 ms on a database → async handles them with little memory.\n- **Fan-out**: one request calling several services → `gather` cuts latency to the slowest call (measured: 1.51 s → 0.5 s).\n- **Long-lived connections**: websockets, streaming, server-sent events.",
      },
      {
        heading: 'Where async does NOT help',
        body: "- A single request doing one DB query: same latency sync or async.\n- CPU-bound work: no waiting to overlap (measured: 4 threads were *slower* than sequential for prime counting; only processes helped).\n- When the bottleneck is the database itself: async lets you send more queries, which may overload the DB — pool sizes still matter.",
      },
      {
        heading: 'Workers multiply everything',
        body: '`uvicorn main:app --workers 4` (or Gunicorn with Uvicorn workers, or multiple containers) runs 4 independent processes — 4 event loops, 4 thread pools, 4 CPU cores. This is the simplest way to use all cores. Each worker loads its own copy of large objects (e.g. ML models), so watch memory.',
      },
    ],
    examples: [
      {
        id: 'process-pool-endpoint',
        title: 'Offload CPU work to a process pool from an async endpoint',
        language: 'python',
        filename: 'main.py',
        description: 'A ProcessPoolExecutor created in lifespan computes primes in another process; the event loop stays free for /ping.',
        code: `import asyncio
from concurrent.futures import ProcessPoolExecutor
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request


def count_primes(limit: int) -> int:  # must be a top-level function (picklable)
    return sum(
        1 for n in range(2, limit) if all(n % d for d in range(2, int(n ** 0.5) + 1))
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = ProcessPoolExecutor(max_workers=2)
    yield
    app.state.pool.shutdown()


app = FastAPI(lifespan=lifespan)


@app.get("/primes/{limit}")
async def primes(limit: int, request: Request):
    loop = asyncio.get_running_loop()
    # Heavy CPU work runs in ANOTHER PROCESS; the event loop stays responsive.
    count = await loop.run_in_executor(request.app.state.pool, count_primes, limit)
    return {"limit": limit, "primes": count}


@app.get("/ping")
async def ping():
    return {"pong": True}


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    with TestClient(app) as client:
        print(client.get("/primes/100000").text)
        print(client.get("/ping").text)`,
        lineByLine: [
          { lines: '8-11', text: 'Pure CPU work. It must be a module-level function so it can be pickled and sent to the worker process.' },
          { lines: '14-18', text: 'Create the process pool once at startup and shut it down at exit.' },
          { lines: '24-28', text: '`run_in_executor` sends the job to a worker process and returns an awaitable; the loop serves other requests meanwhile.' },
          { lines: '36', text: '`with TestClient(app)` runs the lifespan so the pool exists.' },
        ],
        executionSteps: [
          'Startup: a 2-process pool is created.',
          'GET /primes/100000: the endpoint awaits the result from a worker process.',
          'The event loop remains free — /ping would answer immediately even during the computation.',
          'The count (9592) is returned as JSON.',
        ],
        run: 'python main.py',
        output: `{"limit":100000,"primes":9592}
{"pong":true}`,
        outputNote: 'Real output, FastAPI 0.165 / Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running heavy CPU work directly in async def.',
        why: 'It blocks the loop exactly like time.sleep — every other request waits.',
        fix: 'Use run_in_executor with a ProcessPoolExecutor, or a task queue.',
      },
      {
        mistake: 'Expecting async to make a single request faster.',
        why: 'Async improves concurrency (many requests), not the speed of one sequential operation.',
        fix: 'Measure; optimise queries/algorithms; parallelise independent calls.',
      },
      {
        mistake: 'Using a thread pool for pure-Python CPU work.',
        why: 'The GIL serialises it (measured: threads 3.94 s vs sequential 3.24 s).',
        fix: 'Use processes.',
      },
    ],
    bestPractices: [
      'Classify each slow operation: waiting (async/threads) or computing (processes).',
      'Use multiple worker processes in production to use all cores.',
      'Return 202 + job id for long jobs handled by a task queue.',
      'Measure with load tests and profilers before and after changes.',
    ],
    realWorld:
      'An image-tagging API had async endpoints calling a pure-Python preprocessing step plus a model. Latency was fine for one user but collapsed at 10. The fix combined three tools: preprocessing and inference in a ProcessPoolExecutor, 4 Uvicorn workers, and a Celery queue for bulk uploads — while fetching images from S3 stayed async.',
    quiz: [
      {
        question: 'Which workload benefits most from async?',
        options: ['Training a neural network', 'Resizing images in pure Python', 'Handling 1,000 concurrent requests that each wait on a database', 'Computing prime numbers'],
        answer: 2,
        explanation: 'Async overlaps waiting; the others are CPU-bound.',
      },
      {
        question: 'How do you run CPU-heavy work from an async endpoint without blocking the loop?',
        options: ['await asyncio.sleep(0) first', 'await loop.run_in_executor(process_pool, func, arg)', 'Mark the function async', 'Use time.sleep'],
        answer: 1,
        explanation: 'The work runs in another process while the loop stays free.',
      },
      {
        question: 'A report takes 3 minutes to generate. Best design?',
        options: ['async def endpoint that computes it', 'def endpoint that computes it', 'Task queue job + return a job id (202), client polls or gets notified', 'Increase the HTTP timeout to 5 minutes'],
        answer: 2,
        explanation: 'Long jobs belong in a task queue; HTTP requests should stay short.',
      },
    ],
  },
];
