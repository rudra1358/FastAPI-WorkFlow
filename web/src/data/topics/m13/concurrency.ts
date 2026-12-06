import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'concurrency',
    moduleId: 'm13',
    groupId: 'm13-concurrency',
    title: 'Concurrency',
    summary: 'Concurrency means dealing with many tasks at once by interleaving them — even on a single CPU core.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['sync-vs-async', 'coroutines'],
    related: ['parallelism-and-gil', 'thread-pools', 'event-loop-in-fastapi', 'async-endpoints'],
    keywords: ['concurrency', 'interleaving', 'asyncio.gather', 'threads', 'many requests', 'I/O bound'],
    learningObjectives: [
      'Define concurrency and how it differs from doing things truly at the same moment',
      'Name the three ways Python achieves concurrency (asyncio, threads, processes)',
      'Explain why web servers need concurrency',
    ],
    what:
      "**Concurrency** is the ability to have several tasks *in progress* at the same time — starting a new one before the previous one has finished — by switching between them. It does not require several CPU cores: one core can interleave tasks so quickly that they all make progress.\n\nIn Python you get concurrency from:\n\n- **asyncio** — many coroutines on one thread, switching at `await` (cooperative).\n- **threads** — the OS switches between threads (preemptive); great for blocking I/O.\n- **processes** — separate Python interpreters; these also give *parallelism*.",
    why:
      'A web server receives requests from many users at once. Without concurrency, user #2 waits until user #1\'s request (including all of its database waits) has completely finished. With concurrency, the server works on many requests at once and overlaps their waiting time.',
    how:
      "FastAPI combines two kinds of concurrency inside each worker process:\n\n1. `async def` endpoints run as coroutines on the **event loop** (asyncio concurrency).\n2. `def` endpoints run in a **thread pool** (thread concurrency, up to 40 at once by default).\n\nMultiple Uvicorn workers (processes) then add **parallelism** across CPU cores.",
    when:
      'Whenever work involves waiting: serving many clients, calling several APIs, reading many files, websockets.',
    whenNot:
      'Concurrency alone does not make CPU-heavy work faster on one core — the tasks just take turns. For that you need parallelism (multiple processes/cores).',
    where:
      'Every web server, database driver connection pool, crawler, chat server and API gateway.',
    analogy:
      'One cook preparing three dishes: chop for dish A, put B in the oven, stir C, check A… Only one pair of hands (one core), but all three dishes are "in progress" — that is concurrency. Three cooks working at the same time would be parallelism.',
    explanation: [
      {
        heading: 'Concurrency vs parallelism in one picture',
        body: "```text\nConcurrency (1 core, interleaved):  A A B B A C C B A C\nParallelism (3 cores, simultaneous):\n   core 1: A A A A\n   core 2: B B B B\n   core 3: C C C C\n```\n\"Concurrency is about *dealing with* lots of things at once; parallelism is about *doing* lots of things at once.\" — Rob Pike",
      },
      {
        heading: 'Real numbers from this module',
        body: "Five concurrent requests, each waiting 1 s, against one Uvicorn worker:\n\n```text\nasync def + await asyncio.sleep(1) -> 1.01 s   (concurrent on the loop)\ndef + time.sleep(1)                -> 1.05 s   (concurrent in the thread pool)\nasync def + time.sleep(1)          -> 5.04 s   (no concurrency: loop blocked)\n```\nSee common async mistakes for the full experiment.",
      },
    ],
    examples: [
      {
        id: 'concurrency-dashboard',
        title: 'Concurrent calls inside one endpoint',
        language: 'python',
        filename: 'main.py',
        description: 'Two independent "service calls" of 0.2 s each run concurrently with asyncio.gather, so the endpoint takes ~0.2 s instead of 0.4 s.',
        code: `import asyncio

from fastapi import FastAPI

app = FastAPI()


async def fetch_user_from_service(user_id: int) -> dict:
    await asyncio.sleep(0.2)          # stands in for a network/database call
    return {"id": user_id, "name": f"user{user_id}"}


async def fetch_orders_from_service(user_id: int) -> list[dict]:
    await asyncio.sleep(0.2)
    return [{"order_id": 100 + user_id, "total": 25.0}]


@app.get("/users/{user_id}/dashboard")
async def dashboard(user_id: int):
    user, orders = await asyncio.gather(
        fetch_user_from_service(user_id),
        fetch_orders_from_service(user_id),
    )
    return {"user": user, "orders": orders}`,
        lineByLine: [
          { lines: '8-15', text: 'Two async helpers that each wait 0.2 s (like real HTTP or DB calls).' },
          { lines: '19-23', text: '`gather` runs both concurrently and returns their results in order.' },
        ],
        executionSteps: [
          'The endpoint coroutine starts both helpers via gather.',
          'Both await their 0.2 s waits at the same time.',
          'After ~0.2 s both results are ready and the JSON response is returned.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /users/7/dashboard',
        output: `200 {"user":{"id":7,"name":"user7"},"orders":[{"order_id":107,"total":25.0}]} (0.22 s)`,
        outputNote: 'Real output via TestClient (FastAPI 0.165); the time was measured by the test script.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking "concurrent" means "parallel".',
        why: 'asyncio and (because of the GIL) Python threads interleave on one core for Python code.',
        fix: 'Use processes for CPU parallelism; use concurrency for waiting.',
      },
      {
        mistake: 'Sharing mutable global state between concurrent requests without care.',
        why: 'Interleaved requests can read/modify the same object in surprising orders (race conditions), especially with threads.',
        fix: 'Keep request data local; use databases/locks for shared state.',
      },
    ],
    bestPractices: [
      'Use asyncio.gather or TaskGroup for independent awaits.',
      'Keep per-request state in local variables or dependencies, not globals.',
    ],
    realWorld:
      'A travel search API queries 8 airline APIs concurrently for each search. Sequentially it took ~9 s; concurrently it takes as long as the slowest airline, about 1.5 s.',
    quiz: [
      {
        question: 'Can a single CPU core provide concurrency?',
        options: ['No', 'Yes, by interleaving tasks', 'Only with threads', 'Only in C'],
        answer: 1,
        explanation: 'Concurrency is about interleaving progress, which one core can do.',
      },
      {
        question: 'Which gives true parallelism for CPU-bound Python code (standard CPython)?',
        options: ['asyncio', 'threads', 'multiple processes', 'await'],
        answer: 2,
        explanation: 'The GIL prevents threads from running Python bytecode in parallel; processes each have their own interpreter.',
      },
      {
        question: 'FastAPI runs `def` endpoints concurrently using…',
        options: ['The event loop directly', 'A thread pool', 'A new process per request', 'It cannot'],
        answer: 1,
        explanation: 'def endpoints are executed in a worker thread pool (AnyIO).',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'parallelism-and-gil',
    moduleId: 'm13',
    groupId: 'm13-concurrency',
    title: 'Parallelism, the GIL and Multiprocessing',
    summary: 'Parallelism runs work at the same instant on several cores; in CPython the GIL limits threads, so CPU-heavy work needs processes.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['concurrency'],
    related: ['async-performance', 'cpu-bound-inference', 'production-servers', 'celery-task-queues'],
    keywords: ['parallelism', 'GIL', 'Global Interpreter Lock', 'multiprocessing', 'ProcessPoolExecutor', 'ThreadPoolExecutor', 'free-threaded', 'python3.13t', 'CPU-bound'],
    learningObjectives: [
      'Define parallelism',
      'Explain what the GIL is and its effect on threads',
      'Measure threads vs processes on CPU-bound work',
      'Know the status of free-threaded Python (3.13+)',
    ],
    what:
      "**Parallelism** means several pieces of work execute at literally the same moment on different CPU cores.\n\nThe **GIL (Global Interpreter Lock)** is a lock inside standard CPython that allows only **one thread at a time** to execute Python bytecode in a process. Threads can still overlap *waiting* (the GIL is released during I/O and in many C extensions like NumPy), but pure-Python computation in several threads does not run in parallel.\n\n**Multiprocessing** (`multiprocessing`, `concurrent.futures.ProcessPoolExecutor`) starts separate Python processes, each with its own interpreter and GIL — so they *can* use several cores in parallel.",
    why:
      'Knowing this tells you which tool fits: threads/async for I/O, processes for CPU work. It also explains why production FastAPI runs several worker processes, and why an ML model doing heavy Python preprocessing needs special handling.',
    how:
      "The experiment below counts primes (pure CPU work) four times:\n\n- One by one: 3.24 s.\n- 4 threads: 3.94 s — no faster (even slower: threads fight over the GIL).\n- 4 processes: 1.77 s — real parallelism (less than 4× faster because starting processes and sending data costs time, and this container's 4 vCPUs are shared).",
    when:
      'Use processes for CPU-bound work: image/video processing, heavy pandas transforms, pure-Python algorithms, some ML inference. In FastAPI: multiple Uvicorn/Gunicorn workers, a `ProcessPoolExecutor`, or a task queue.',
    whenNot:
      'Do not use processes for I/O-bound tasks — they cost memory and start-up time; async or threads are lighter. Do not pass huge objects between processes repeatedly (they are pickled and copied).',
    where:
      '`uvicorn --workers 4`, Gunicorn with Uvicorn workers, Kubernetes replicas, Celery workers, `ProcessPoolExecutor` for CPU-heavy endpoints.',
    analogy:
      'The GIL is a single microphone in a meeting room: many people (threads) can be in the room, but only the one holding the mic can speak (run Python code). Processes are separate rooms, each with its own microphone.',
    explanation: [
      {
        heading: 'Free-threaded Python (3.13+)',
        body: 'Since Python 3.13 there is an **optional, separate build** of CPython without the GIL ("free-threaded", e.g. the `python3.13t` executable; PEP 703). In it, threads can run Python code in parallel. It is still considered experimental/opt-in, single-threaded code can be slower, and some C extensions are not yet compatible. Standard Python installs — including the one used for this course (`sys._is_gil_enabled()` → `True`) — still have the GIL. Write your apps assuming the GIL exists.',
      },
      {
        heading: 'Where the GIL does NOT hurt',
        body: '- Waiting on network/disk (the GIL is released while waiting).\n- NumPy, PyTorch, scikit-learn internals and other C/C++ code that releases the GIL during heavy loops.\n- async code (single thread anyway).',
      },
    ],
    examples: [
      {
        id: 'gil-experiment',
        title: 'Threads vs processes on CPU-bound work',
        language: 'python',
        filename: 'cpu_bound.py',
        description: 'Counts primes below 400,000 four times, sequentially, with 4 threads, and with 4 processes.',
        code: `import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor


def count_primes(limit: int) -> int:
    """Pure CPU work: no waiting on network or disk."""
    count = 0
    for n in range(2, limit):
        if all(n % d for d in range(2, int(n ** 0.5) + 1)):
            count += 1
    return count


JOBS = [400_000] * 4

if __name__ == "__main__":
    start = time.perf_counter()
    [count_primes(j) for j in JOBS]
    print(f"one by one         : {time.perf_counter() - start:.2f} s")

    start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(count_primes, JOBS))
    print(f"4 threads (GIL)    : {time.perf_counter() - start:.2f} s")

    start = time.perf_counter()
    with ProcessPoolExecutor(max_workers=4) as pool:
        list(pool.map(count_primes, JOBS))
    print(f"4 processes        : {time.perf_counter() - start:.2f} s")`,
        lineByLine: [
          { lines: '5-11', text: 'Pure Python arithmetic — exactly the kind of work the GIL serialises.' },
          { lines: '16', text: 'Required for multiprocessing on Windows/macOS (spawn start method): child processes re-import the module.' },
          { lines: '21-24', text: 'Four threads: they take turns holding the GIL.' },
          { lines: '26-29', text: 'Four processes: each has its own interpreter and runs on its own core.' },
        ],
        run: 'python cpu_bound.py',
        output: `one by one         : 3.24 s
4 threads (GIL)    : 3.94 s
4 processes        : 1.77 s`,
        outputNote: 'Real output on a shared 4-vCPU Linux container (Python 3.13, GIL enabled). Timings varied between runs (processes 1.8–2.3 s, threads always ≥ sequential).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using threads to speed up pure-Python CPU work.',
        why: 'The GIL lets only one thread run Python code at a time.',
        fix: 'Use a ProcessPoolExecutor, multiple workers, or vectorised libraries (NumPy).',
      },
      {
        mistake: 'Forgetting `if __name__ == "__main__":` with multiprocessing.',
        why: 'On spawn-based platforms child processes re-run module-level code, causing errors or infinite spawning.',
        fix: 'Guard the entry point.',
      },
    ],
    bestPractices: [
      'Match the tool to the work: async/threads for I/O, processes for CPU.',
      'Scale a FastAPI app across cores with multiple worker processes.',
      'Move long CPU jobs to a task queue so requests stay fast.',
    ],
    realWorld:
      'An image-thumbnail API used a thread pool and saw no speed-up on an 8-core machine. Switching the resize step to a ProcessPoolExecutor (and running 4 Uvicorn workers) increased throughput about 5×.',
    quiz: [
      {
        question: 'What does the GIL prevent in standard CPython?',
        options: ['Running async code', 'Multiple threads executing Python bytecode at the same time', 'Using more than one process', 'Network I/O in threads'],
        answer: 1,
        explanation: 'Only one thread holds the GIL and runs Python bytecode at any moment.',
      },
      {
        question: 'In the experiment, why were 4 threads not faster?',
        options: ['Too few threads', 'The GIL serialised the CPU work', 'Threads are always slow', 'The OS blocked them'],
        answer: 1,
        explanation: 'CPU-bound Python code does not run in parallel across threads under the GIL.',
      },
      {
        question: 'Which statement about free-threaded Python is accurate?',
        options: ['It is the default since 3.12', 'It is an optional, experimental build (3.13+) without the GIL', 'It removes async', 'It makes all code faster'],
        answer: 1,
        explanation: 'It is a separate opt-in build; standard installs still use the GIL.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'thread-pools',
    moduleId: 'm13',
    groupId: 'm13-concurrency',
    title: 'Thread Pools (How FastAPI Runs def Endpoints)',
    summary: 'FastAPI runs every def endpoint and dependency in an AnyIO thread pool (40 threads by default); run_in_threadpool lets async code do the same.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['concurrency', 'event-loop-in-fastapi'],
    related: ['def-vs-async-def', 'blocking-vs-non-blocking', 'common-async-mistakes'],
    keywords: ['thread pool', 'threadpool', 'run_in_threadpool', 'anyio', 'to_thread.run_sync', 'worker thread', '40 threads', 'CapacityLimiter'],
    learningObjectives: [
      'Explain how FastAPI executes def endpoints',
      'Use run_in_threadpool for blocking calls inside async code',
      'Know the default limit of 40 threads and what happens beyond it',
    ],
    what:
      "A **thread pool** is a set of pre-created worker threads that take jobs from a queue. FastAPI (via Starlette and **AnyIO**) keeps one per worker process. When an endpoint or dependency is a plain `def`, FastAPI calls it with `run_in_threadpool`, which hands it to `anyio.to_thread.run_sync` — so it runs on an **\"AnyIO worker thread\"** while the event loop stays free.\n\nThe pool is limited by a *capacity limiter* of **40 threads** by default.",
    why:
      'It lets you write ordinary blocking code (sync SQLAlchemy, `requests`, file I/O, legacy SDKs) without freezing the event loop. That is why a `def` endpoint with `time.sleep(1)` handled 5 concurrent requests in 1.05 s.',
    how:
      "1. A request arrives for a `def` endpoint.\n2. FastAPI awaits `run_in_threadpool(endpoint, **params)`.\n3. AnyIO acquires one of 40 slots and runs the function in a worker thread.\n4. The event loop continues serving other requests.\n5. When the function returns, the result goes back to the loop, which sends the response.\n6. If all 40 slots are busy, further calls wait in line — real experiment: 50 concurrent 1-second requests took **2.05 s** (40 in the first second, 10 in the next).",
    when:
      'Blocking libraries with no async alternative. Inside `async def` code, wrap a blocking call with `await run_in_threadpool(func, *args)`.',
    whenNot:
      'Threads do not help CPU-bound pure-Python work (GIL). Also avoid assuming unlimited threads — long blocking calls can exhaust the 40-thread pool and queue other def endpoints.',
    where:
      'Sync SQLAlchemy sessions in `def` endpoints, boto3 uploads, PDF generation libraries, scikit-learn `.predict()` (which mostly releases the GIL in C code).',
    analogy:
      'A restaurant with 40 helper cooks in the back. The head waiter (event loop) never cooks; he hands slow orders (blocking calls) to a free helper and keeps serving. If all 40 helpers are busy, new orders wait for the next free helper.',
    explanation: [
      {
        heading: 'Changing the limit (advanced)',
        body: "```python\nimport anyio.to_thread\n\n@asynccontextmanager\nasync def lifespan(app):\n    anyio.to_thread.current_default_thread_limiter().total_tokens = 100\n    yield\n```\nRaise it only if you have many slow blocking calls *and* enough memory/database connections. Usually better: switch those calls to async libraries.",
      },
      {
        heading: 'Dependencies follow the same rule',
        body: 'A `def` dependency (e.g. `get_db` yielding a sync session) also runs in the thread pool; an `async def` dependency runs on the loop.',
      },
    ],
    examples: [
      {
        id: 'threadpool-demo',
        title: 'Where does each endpoint run? And run_in_threadpool',
        language: 'python',
        filename: 'main.py',
        description: 'Prints the thread name used by a def endpoint vs an async def endpoint, then wraps a blocking "legacy SDK" call in run_in_threadpool so 5 calls overlap.',
        code: `import asyncio
import threading
import time

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool

app = FastAPI()


def legacy_blocking_lookup(sku: str) -> dict:
    """Imagine an old SDK with no async version (uses requests, a C driver...)."""
    time.sleep(0.5)
    return {"sku": sku, "stock": 7, "thread": threading.current_thread().name}


@app.get("/where-def")
def where_def():
    return {"thread": threading.current_thread().name}


@app.get("/where-async")
async def where_async():
    return {"thread": threading.current_thread().name}


@app.get("/stock/{sku}")
async def stock(sku: str):
    # Run the blocking function in the thread pool so the event loop stays free
    return await run_in_threadpool(legacy_blocking_lookup, sku)


if __name__ == "__main__":
    import httpx

    async def main():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
            print("def endpoint   ->", (await c.get("/where-def")).json())
            print("async endpoint ->", (await c.get("/where-async")).json())
            start = time.perf_counter()
            rs = await asyncio.gather(*(c.get(f"/stock/A{i}") for i in range(5)))
            print([r.json()["stock"] for r in rs], f"5 lookups took {time.perf_counter() - start:.2f} s")

    asyncio.run(main())

    import anyio.to_thread

    async def show_limit():
        print("default thread limit:", anyio.to_thread.current_default_thread_limiter().total_tokens)

    anyio.run(show_limit)`,
        lineByLine: [
          { lines: '6', text: '`run_in_threadpool` is re-exported by FastAPI from Starlette.' },
          { lines: '11-14', text: 'A blocking function (0.5 s) we cannot rewrite.' },
          { lines: '17-19', text: 'def endpoint → runs in a worker thread.' },
          { lines: '22-24', text: 'async def endpoint → runs on the main (event loop) thread.' },
          { lines: '27-30', text: 'From async code, push the blocking call into the pool and await the result.' },
          { lines: '36-37', text: '`httpx.ASGITransport` sends requests straight into the app (no network) — handy for async tests and experiments.' },
          { lines: '40-42', text: 'Five lookups at once: they run in five threads in parallel waits.' },
          { lines: '49-50', text: 'Read the default AnyIO thread limit.' },
        ],
        run: 'python main.py',
        output: `def endpoint   -> {'thread': 'AnyIO worker thread'}
async endpoint -> {'thread': 'MainThread'}
[7, 7, 7, 7, 7] 5 lookups took 0.50 s
default thread limit: 40`,
        outputNote: 'Real output, FastAPI 0.165 / AnyIO 4.16.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling a blocking SDK directly inside `async def`.',
        why: 'It runs on the loop thread and freezes everything.',
        fix: '`await run_in_threadpool(sdk_call, ...)` or make the endpoint `def`.',
      },
      {
        mistake: 'Very slow blocking calls (30 s+) in many def endpoints.',
        why: 'They occupy the 40 thread slots; other def endpoints queue up even if the CPU is idle.',
        fix: 'Use async clients, timeouts, background jobs, or raise the limit carefully.',
      },
    ],
    bestPractices: [
      'Use def endpoints for blocking libraries; async def with async libraries.',
      'Wrap unavoidable blocking calls in run_in_threadpool when inside async code.',
      'Always set timeouts on blocking network calls so threads are not held forever.',
    ],
    realWorld:
      'A reporting API generated PDFs with a blocking library inside `async def` and became unresponsive. Wrapping the generation in `run_in_threadpool` restored responsiveness immediately; later they moved it to a background worker.',
    quiz: [
      {
        question: 'Which thread runs a plain `def` FastAPI endpoint?',
        options: ['MainThread', 'An AnyIO worker thread', 'A new process', 'The database thread'],
        answer: 1,
        explanation: 'Real output: "AnyIO worker thread".',
      },
      {
        question: 'What is the default AnyIO thread limit?',
        options: ['4', '10', '40', 'Unlimited'],
        answer: 2,
        explanation: 'Real output: 40. 50 concurrent 1-second def requests took about 2 s because 10 had to wait.',
      },
      {
        question: 'How do you call a blocking function from inside `async def` without freezing the loop?',
        options: ['Just call it', 'await run_in_threadpool(func, args)', 'asyncio.run(func())', 'Add async before the call'],
        answer: 1,
        explanation: 'run_in_threadpool executes it in a worker thread and awaits the result.',
      },
    ],
  },
];
