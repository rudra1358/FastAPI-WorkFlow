import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'sync-vs-async',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'Synchronous vs Asynchronous Programming',
    summary: 'Synchronous code waits idly for each slow operation; asynchronous code uses the waiting time to make progress on other work.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['python-functions', 'python-async-await'],
    related: ['blocking-vs-non-blocking', 'event-loop-in-fastapi', 'concurrency', 'async-endpoints', 'async-performance'],
    keywords: ['synchronous', 'asynchronous', 'sync', 'async', 'I/O bound', 'waiting', 'asyncio.gather'],
    learningObjectives: [
      'Explain synchronous and asynchronous execution with an everyday example',
      'Measure the difference for I/O waits with a real experiment',
      'Know that async helps with waiting, not with computing',
    ],
    what:
      "**Synchronous** (sync) code runs one step at a time, and each step must finish before the next starts. If a step is *waiting* (for a network reply, a database, a file), the whole program waits with it.\n\n**Asynchronous** (async) code can *pause* a task while it waits and run other tasks in the meantime, then resume the first task when its result is ready. In Python this is done with `async def`, `await` and an **event loop** (module `asyncio`).",
    why:
      'Web APIs spend most of their time **waiting**: on databases, other APIs, file storage, ML model servers. If each waiting request blocks the server, you need many threads or processes to serve many users. With async, a single thread can keep hundreds or thousands of requests "in flight" because none of them occupies the CPU while waiting.',
    how:
      "1. Each piece of async work is a *coroutine* (created by calling an `async def` function).\n2. The event loop runs one coroutine until it hits `await` on something slow.\n3. At that `await`, the coroutine pauses and hands control back to the loop.\n4. The loop runs another coroutine that is ready.\n5. When the slow operation finishes, the loop resumes the paused coroutine right after its `await`.\n\nResult: three 1-second waits take ~1 s total instead of 3 s.",
    when:
      'Async shines for **I/O-bound** work: many network calls, database queries, websockets, streaming, calling LLM/ML APIs.',
    whenNot:
      'Async does **not** speed up **CPU-bound** work (number crunching, image processing, model training/inference in Python). Only one coroutine runs at a time on the loop; heavy computation blocks all of them. Use processes or task queues for that (see performance considerations).',
    where:
      'FastAPI itself (built on Starlette/AnyIO/asyncio), Uvicorn, async database drivers (asyncpg, aiosqlite), httpx.AsyncClient, websockets, chat apps, API gateways.',
    analogy:
      'A **synchronous** waiter takes one table\'s order, walks to the kitchen and stands there until the food is ready, then serves it — and only then goes to the next table. An **asynchronous** waiter takes an order, hands it to the kitchen, and serves other tables while the food cooks. Same waiter, many more happy tables — as long as the waiter is mostly waiting, not cooking.',
    explanation: [
      {
        heading: 'Same work, different waiting',
        body: "```text\nSYNC   [a: wait 1s][b: wait 1s][c: wait 1s]   = 3 s\nASYNC  [a: wait 1s]\n       [b: wait 1s]                            = 1 s\n       [c: wait 1s]\n```\nThe waits overlap because nobody needs the CPU while waiting.",
      },
      {
        heading: 'Async is cooperative',
        body: 'Coroutines only switch at `await` points. A coroutine that never awaits (or calls a blocking function like `time.sleep`) keeps the loop to itself, and every other task freezes. This is the #1 async mistake in FastAPI — see common async mistakes.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'Synchronous vs asynchronous request handling',
      caption: 'Watch the sync worker handle requests one by one while the async worker overlaps the waiting.',
      component: 'sync-vs-async',
    },
    examples: [
      {
        id: 'sync-vs-async-downloads',
        title: 'Three "downloads": sync vs async',
        language: 'python',
        filename: 'sync_vs_async.py',
        description: 'Each fake download waits 1 second. The sync version waits three times in a row; the async version waits for all three at once.',
        code: `import asyncio
import time


def download_sync(name: str) -> str:
    time.sleep(1)  # pretend: waiting 1 s for the network
    return f"{name} done"


async def download_async(name: str) -> str:
    await asyncio.sleep(1)  # same wait, but we give control back while waiting
    return f"{name} done"


start = time.perf_counter()
results = [download_sync(n) for n in ("a.jpg", "b.jpg", "c.jpg")]
print("sync :", results, f"{time.perf_counter() - start:.2f} s")


async def main():
    start = time.perf_counter()
    results = await asyncio.gather(
        download_async("a.jpg"), download_async("b.jpg"), download_async("c.jpg")
    )
    print("async:", results, f"{time.perf_counter() - start:.2f} s")


asyncio.run(main())`,
        lineByLine: [
          { lines: '5-7', text: 'A normal function. `time.sleep` blocks the whole thread for 1 s.' },
          { lines: '10-12', text: 'An async function. `await asyncio.sleep(1)` pauses only this coroutine and lets others run.' },
          { lines: '15-17', text: 'Call the sync version three times in a row and time it.' },
          { lines: '20-25', text: '`asyncio.gather` starts all three coroutines and waits until all are done.' },
          { lines: '28', text: '`asyncio.run` creates an event loop, runs `main()` to completion and closes the loop.' },
        ],
        executionSteps: [
          'Sync: a.jpg waits 1 s, then b.jpg waits 1 s, then c.jpg waits 1 s → 3 s.',
          'Async: gather schedules three coroutines; each runs until `await asyncio.sleep(1)` and pauses.',
          'The loop has nothing else to do, so it waits ~1 s; all three timers finish together.',
          'gather returns the three results in order → ~1 s total.',
        ],
        run: 'python sync_vs_async.py',
        output: `sync : ['a.jpg done', 'b.jpg done', 'c.jpg done'] 3.00 s
async: ['a.jpg done', 'b.jpg done', 'c.jpg done'] 1.00 s`,
        outputNote: 'Real output, Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Believing `async def` makes code faster by itself.',
        why: 'Async only overlaps waiting. A single request that does one database call is not faster; CPU work is never faster.',
        fix: 'Use async for concurrency of I/O waits; measure before assuming.',
      },
      {
        mistake: 'Calling blocking functions (time.sleep, requests.get) inside async code.',
        why: 'They do not hand control back to the loop, so everything waits.',
        fix: 'Use async equivalents (asyncio.sleep, httpx.AsyncClient) or a thread pool.',
      },
    ],
    bestPractices: [
      'Think "Is this code waiting or computing?" before choosing async.',
      'Use `asyncio.gather` to run independent I/O operations together.',
      'Keep async code non-blocking end-to-end.',
    ],
    realWorld:
      'An LLM gateway forwards prompts to a model provider that takes 2–10 s to answer. With async FastAPI endpoints and httpx.AsyncClient, one small server keeps hundreds of conversations waiting on the provider at the same time, using little CPU and memory.',
    quiz: [
      {
        question: 'Three independent 1-second network waits run with asyncio.gather. Roughly how long?',
        options: ['3 s', '1 s', '0 s', '6 s'],
        answer: 1,
        explanation: 'The waits overlap, so the total is about the longest single wait (real output: 1.00 s).',
      },
      {
        question: 'Async programming mainly helps with…',
        options: ['CPU-heavy calculations', 'Waiting on I/O like networks and databases', 'Reducing memory of big arrays', 'Making single requests compute faster'],
        answer: 1,
        explanation: 'Async overlaps waiting time; it does not add CPU power.',
      },
      {
        question: 'Where can an async coroutine be paused?',
        options: ['Anywhere', 'Only at `await` points', 'Only at the end', 'At every line'],
        answer: 1,
        explanation: 'Async in Python is cooperative: switching happens only at `await`.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'blocking-vs-non-blocking',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'Blocking vs Non-Blocking Operations',
    summary: 'A blocking call freezes the whole thread until it finishes; a non-blocking (awaitable) call lets the event loop keep working.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['sync-vs-async'],
    related: ['common-async-mistakes', 'event-loop-in-fastapi', 'thread-pools'],
    keywords: ['blocking', 'non-blocking', 'time.sleep', 'asyncio.sleep', 'requests', 'httpx', 'freeze event loop', 'I/O'],
    learningObjectives: [
      'Identify blocking calls in Python code',
      'See a blocking call freeze other tasks in a real experiment',
      'Know the non-blocking replacements for common blocking libraries',
    ],
    what:
      "A **blocking** operation keeps the current thread busy (or stuck waiting) until it completes — nothing else can run on that thread meanwhile. Examples: `time.sleep()`, `requests.get()`, `open().read()` on a slow disk, most classic database drivers (`psycopg2`, `sqlite3`), heavy computations.\n\nA **non-blocking** operation starts the work and immediately gives control back; in asyncio you `await` it and the event loop runs other tasks until it is done. Examples: `asyncio.sleep()`, `httpx.AsyncClient().get()`, `asyncpg`, `aiosqlite`.",
    why:
      'In an async server all requests share **one event loop thread**. A single blocking call in async code freezes *every* request, health check and websocket on that worker. Recognising blocking code is essential to writing fast async APIs.',
    how:
      "In the experiment below, a *heartbeat* task prints every 0.2 s while another task waits 1 s:\n\n- With `time.sleep(1)` the heartbeat **stops** for a whole second (the loop is frozen) and the total grows to 1.8 s.\n- With `await asyncio.sleep(1)` the heartbeat keeps ticking and both finish in 1.0 s.",
    when:
      'Ask "does this call block?" for every library you use inside `async def` code.',
    whenNot:
      'Blocking calls are perfectly fine in normal `def` functions and in `def` endpoints — FastAPI runs those in a thread pool so they do not block the loop.',
    where:
      'Common blocking culprits in FastAPI code: `requests`, `time.sleep`, synchronous SQLAlchemy sessions, `boto3`, many ML SDKs, `pandas.read_csv` on large files, model `.predict()`.',
    analogy:
      'A blocking call is a phone call where you hold the line in silence until the other side finds the answer — you can\'t do anything else. Non-blocking is "text me when you have it" — you carry on and react when the message arrives.',
    explanation: [
      {
        heading: 'Blocking → non-blocking replacements',
        body: "```text\ntime.sleep(x)            -> await asyncio.sleep(x)\nrequests.get(url)        -> await httpx.AsyncClient().get(url)\nsqlite3 / psycopg2       -> aiosqlite / asyncpg (or SQLAlchemy async)\nopen(path).read()        -> await anyio.Path(path).read_text()  (or a thread)\nheavy CPU function       -> run in a process pool / task queue\n```",
      },
      {
        heading: 'No async version? Use a thread',
        body: 'If a library is blocking and has no async alternative, call it from a `def` endpoint, or use `await run_in_threadpool(func, ...)` from async code (see thread pools).',
      },
    ],
    examples: [
      {
        id: 'heartbeat-blocking',
        title: 'A heartbeat that freezes',
        language: 'python',
        filename: 'heartbeat.py',
        description: 'Two tasks run together: a heartbeat printing every 0.2 s, and a 1-second wait — blocking in the first run, non-blocking in the second.',
        code: `import asyncio
import time


async def heartbeat():
    for i in range(5):
        print(f"  heartbeat {i}")
        await asyncio.sleep(0.2)


async def blocking_wait():
    time.sleep(1)              # blocks the WHOLE event loop
    print("  blocking wait finished")


async def non_blocking_wait():
    await asyncio.sleep(1)     # pauses only this coroutine
    print("  non-blocking wait finished")


async def run(label, waiter):
    print(label)
    start = time.perf_counter()
    await asyncio.gather(heartbeat(), waiter())
    print(f"  total {time.perf_counter() - start:.1f} s")


asyncio.run(run("time.sleep(1):", blocking_wait))
asyncio.run(run("asyncio.sleep(1):", non_blocking_wait))`,
        lineByLine: [
          { lines: '5-8', text: 'Prints 5 beats, pausing 0.2 s between them (non-blocking).' },
          { lines: '11-13', text: '`time.sleep` inside async code: the event loop cannot run anything else for 1 s.' },
          { lines: '16-18', text: '`await asyncio.sleep` yields control so the heartbeat keeps running.' },
          { lines: '21-25', text: 'Run the heartbeat and a waiter together and time it.' },
        ],
        executionSteps: [
          'Blocking run: heartbeat prints beat 0 and awaits; blocking_wait starts and freezes the loop for 1 s.',
          'Only after the freeze can the heartbeat continue: beats 1–4 come after "blocking wait finished" → 1.8 s total.',
          'Non-blocking run: both tasks interleave; the heartbeat ticks during the wait → 1.0 s total.',
        ],
        run: 'python heartbeat.py',
        output: `time.sleep(1):
  heartbeat 0
  blocking wait finished
  heartbeat 1
  heartbeat 2
  heartbeat 3
  heartbeat 4
  total 1.8 s
asyncio.sleep(1):
  heartbeat 0
  heartbeat 1
  heartbeat 2
  heartbeat 3
  heartbeat 4
  non-blocking wait finished
  total 1.0 s`,
        outputNote: 'Real output, Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `requests` inside `async def` endpoints.',
        why: '`requests` is blocking; each call freezes the event loop for its full duration.',
        fix: 'Use `httpx.AsyncClient`, or make the endpoint a plain `def`.',
      },
      {
        mistake: 'Assuming a library is non-blocking because your code is async.',
        why: 'Being called from async code does not change how a library works internally.',
        fix: 'Check the docs: non-blocking APIs are awaitable (`await client.get(...)`).',
      },
    ],
    bestPractices: [
      'Inside `async def`, only await non-blocking libraries.',
      'Move unavoidable blocking calls to a thread (`run_in_threadpool`) or to `def` endpoints.',
      'Watch for hidden blocking calls in SDKs and ML libraries.',
    ],
    realWorld:
      'A health check endpoint started timing out under load, causing Kubernetes to restart healthy pods. The cause: another `async def` endpoint used `boto3` (blocking) to upload to S3, freezing the loop for seconds at a time. Moving the upload to a `def` endpoint fixed both problems.',
    quiz: [
      {
        question: 'Which call is blocking?',
        options: ['await asyncio.sleep(1)', 'await client.get(url) with httpx.AsyncClient', 'requests.get(url)', 'await session.execute(stmt) with AsyncSession'],
        answer: 2,
        explanation: '`requests` is a synchronous, blocking HTTP library.',
      },
      {
        question: 'In the heartbeat experiment, why did the blocking version take 1.8 s?',
        options: ['time.sleep is slower', 'The heartbeat could not run during the 1 s freeze, so its remaining 0.8 s happened afterwards', 'gather adds overhead', 'Random noise'],
        answer: 1,
        explanation: 'The loop was frozen for 1 s, then the remaining four beats (0.8 s) ran.',
      },
      {
        question: 'Is `time.sleep(1)` acceptable in a plain `def` FastAPI endpoint?',
        options: ['Never', 'Yes — def endpoints run in a thread pool, so they do not block the event loop', 'Only on Windows', 'Only with --reload'],
        answer: 1,
        explanation: 'FastAPI runs def endpoints in worker threads (real experiment: 5 such requests took 1.05 s).',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'async-keyword',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'The async Keyword',
    summary: 'async def creates a coroutine function; async for and async with are their loop and context-manager partners.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['python-functions', 'sync-vs-async'],
    related: ['await-keyword', 'coroutines', 'async-endpoints'],
    keywords: ['async def', 'async for', 'async with', 'coroutine function', 'async generator', 'asynccontextmanager'],
    learningObjectives: [
      'Define an async function with async def',
      'Recognise async for and async with',
      'Know that calling an async function does not run it',
    ],
    what:
      "The `async` keyword marks code that works with the event loop:\n\n- `async def f(): ...` defines a **coroutine function**. Calling `f()` returns a coroutine object; the body runs only when awaited.\n- `async for x in stream:` loops over an **async iterator** (each next item may need waiting, e.g. rows from a database or chunks of an HTTP response).\n- `async with resource as r:` uses an **async context manager** (opening/closing may need waiting, e.g. a database connection or an HTTP client).",
    why:
      'Only inside an `async def` can you use `await`, `async for` and `async with`. FastAPI looks at whether your endpoint is `async def` or `def` to decide *how* to run it (on the event loop or in a thread pool).',
    how:
      "1. Write `async def` instead of `def`.\n2. Inside, `await` other coroutines.\n3. Use `async for` / `async with` with async libraries.\n4. Something (an event loop, FastAPI, `asyncio.run`) must eventually await the coroutine to run it.",
    when:
      'When the function needs to await something (async DB, async HTTP, asyncio.sleep, other coroutines).',
    whenNot:
      'Do not mark a function `async` if it only does blocking or CPU work — that turns it into code that blocks the event loop. A plain `def` is better then.',
    where:
      'FastAPI endpoints and dependencies, lifespan functions (`@asynccontextmanager async def lifespan(app)`), websocket handlers, background tasks.',
    analogy:
      'Putting `async` on a function is like labelling a recipe "may need to wait (oven, rising dough)". The cook (event loop) knows it can work on other recipes during those waits.',
    explanation: [
      {
        heading: 'Three forms',
        body: "```python\nasync def fetch(): ...                  # coroutine function\n\nasync for chunk in response.aiter_bytes():   # async iteration\n    ...\n\nasync with httpx.AsyncClient() as client:    # async context manager\n    ...\n```",
      },
      {
        heading: 'Where you already met async with',
        body: 'FastAPI\'s modern `lifespan` uses `@asynccontextmanager async def lifespan(app): ... yield ...` — code before `yield` runs at startup, after it at shutdown.',
      },
    ],
    syntax: 'async def name(args):\n    result = await something()\n    return result',
    examples: [
      {
        id: 'async-forms',
        title: 'async def, async for, async with',
        language: 'python',
        filename: 'async_forms.py',
        description: 'One coroutine function, one async generator and one async context manager used together.',
        code: `import asyncio
import inspect
from contextlib import asynccontextmanager


async def fetch_price(sku: str) -> float:           # async def -> coroutine function
    await asyncio.sleep(0.1)
    return 9.5


async def stream_rows():                              # async generator
    for i in range(3):
        await asyncio.sleep(0.05)
        yield {"row": i}


@asynccontextmanager
async def db_connection():                            # async context manager
    print("  open connection")
    yield "conn"
    print("  close connection")


async def main():
    print("is coroutine function?", inspect.iscoroutinefunction(fetch_price))
    print("price:", await fetch_price("A-1"))
    async for row in stream_rows():
        print("  got", row)
    async with db_connection() as conn:
        print("  using", conn)


asyncio.run(main())`,
        lineByLine: [
          { lines: '6-8', text: 'A coroutine function: may await inside.' },
          { lines: '11-14', text: 'An async generator: `async def` + `yield`; consumed with `async for`.' },
          { lines: '17-21', text: 'An async context manager built with `@asynccontextmanager` — the same pattern as FastAPI lifespan.' },
          { lines: '25', text: '`inspect.iscoroutinefunction` is how frameworks detect async functions (FastAPI uses a similar check).' },
          { lines: '27-30', text: 'Using `async for` and `async with`.' },
        ],
        run: 'python async_forms.py',
        output: `is coroutine function? True
price: 9.5
  got {'row': 0}
  got {'row': 1}
  got {'row': 2}
  open connection
  using conn
  close connection`,
        outputNote: 'Real output, Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Making every function async "to be safe".',
        why: 'An async function that does blocking work freezes the event loop; FastAPI would have run a def version safely in a thread.',
        fix: 'Use async def only when you await non-blocking operations.',
      },
      {
        mistake: 'Using a normal `for`/`with` with async iterators/context managers.',
        why: 'You get TypeErrors like "object is not iterable" or the resource is never opened.',
        fix: 'Use `async for` / `async with` for async objects.',
      },
    ],
    bestPractices: [
      'async def when you await; def when you don\'t.',
      'Prefer `async with` for clients/connections so they always close.',
    ],
    realWorld:
      'An ML API streams LLM tokens with `async for chunk in provider_stream:` and forwards each chunk to the browser via a StreamingResponse — impossible without async iteration.',
    quiz: [
      {
        question: 'What does calling an `async def` function return?',
        options: ['Its return value', 'A coroutine object', 'None', 'A thread'],
        answer: 1,
        explanation: 'The body does not run until the coroutine is awaited.',
      },
      {
        question: 'Which syntax iterates over an async generator?',
        options: ['for x in gen()', 'async for x in gen()', 'await for x in gen()', 'gen().next()'],
        answer: 1,
        explanation: 'Async iterators are consumed with `async for`.',
      },
      {
        question: 'FastAPI\'s lifespan function is an example of…',
        options: ['An async context manager', 'A thread pool', 'A sync generator', 'A middleware'],
        answer: 0,
        explanation: 'It is decorated with @asynccontextmanager and uses yield to separate startup and shutdown.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'await-keyword',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'The await Keyword',
    summary: 'await runs a coroutine (or other awaitable), pauses the current coroutine until the result is ready, and lets the event loop work meanwhile.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['async-keyword'],
    related: ['coroutines', 'event-loop-in-fastapi', 'common-async-mistakes'],
    keywords: ['await', 'awaitable', 'asyncio.gather', 'pause', 'forgot await', 'never awaited'],
    learningObjectives: [
      'Use await to get a coroutine\'s result',
      'Explain what happens to the current coroutine during an await',
      'Recognise the errors caused by a missing await',
    ],
    what:
      "`await something` means: \"start (or continue) this awaitable, pause *me* until it has a result, then give me that result\". An **awaitable** is a coroutine, a Task or a Future. `await` can only be written inside an `async def` function.",
    why:
      '`await` is the *switch point* of async Python. Every `await` on real I/O is an opportunity for the event loop to run other requests. Without it, async code would be just regular sequential code.',
    how:
      "1. The current coroutine reaches `await fetch()`.\n2. `fetch()` runs until it needs to wait (e.g. network).\n3. The whole chain of awaiting coroutines is suspended; control returns to the event loop.\n4. The loop runs other ready tasks.\n5. When the data arrives, the loop resumes `fetch()`, which returns; the value becomes the result of the `await` expression.",
    when:
      'Every time you call a coroutine function and need its result (or need it to actually run).',
    whenNot:
      'You cannot `await` a normal function result or a blocking call (it is not awaitable). Awaiting things one after another when they are independent wastes time — use `asyncio.gather` instead.',
    where:
      '`await session.execute(...)`, `await client.get(...)`, `await request.json()`, `await websocket.receive_text()`, `await asyncio.sleep(...)`.',
    analogy:
      'Saying "I\'ll wait for the oven timer" in a shared kitchen: you step aside (others can use the counter) and come back exactly when your dish is ready.',
    explanation: [
      {
        heading: 'Sequential awaits vs gather',
        body: "```python\na = await get_user(1)      # 0.2 s\nb = await get_orders(1)    # +0.2 s  -> 0.4 s total\n\na, b = await asyncio.gather(get_user(1), get_orders(1))   # ~0.2 s total\n```\nAwait sequentially only when the second call needs the first result.",
      },
      {
        heading: 'Missing await: what you actually see',
        body: "Forgetting `await` gives you a coroutine object instead of the result (real output):\n\n```text\nresult is: <coroutine object save_to_db at 0x7fc4360d7ac0>\nRuntimeWarning: coroutine 'save_to_db' was never awaited\n```\nUsing it like data fails: `TypeError: 'coroutine' object is not subscriptable`. And writing `await` in a normal `def` is a `SyntaxError: 'await' outside async function`.",
      },
    ],
    syntax: 'result = await coroutine_function(args)\nresults = await asyncio.gather(coro1(), coro2())',
    examples: [
      {
        id: 'await-forgot',
        title: 'await vs forgetting await',
        language: 'python',
        filename: 'await_demo.py',
        description: 'The first call awaits correctly; the second forgets `await` and tries to use the coroutine as data.',
        code: `import asyncio


async def get_user():
    await asyncio.sleep(0.1)
    return {"name": "Ada"}


async def main():
    user = await get_user()          # waits, gives back the result
    print(user["name"])
    try:
        user = get_user()            # forgot await
        print(user["name"])
    except TypeError as exc:
        print("TypeError:", exc)
        user.close()                 # tidy up the never-awaited coroutine


asyncio.run(main())`,
        lineByLine: [
          { lines: '10-11', text: 'Correct: the result is a dict.' },
          { lines: '13-14', text: 'Bug: `get_user()` without await is a coroutine object, not a dict.' },
          { lines: '15-17', text: 'Indexing it raises TypeError. Closing the coroutine prevents a "never awaited" warning.' },
        ],
        run: 'python await_demo.py',
        output: `Ada
TypeError: 'coroutine' object is not subscriptable`,
        outputNote: 'Real output, Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `await` before an async call.',
        why: 'The call never runs (e.g. data is never saved) and you get a coroutine object plus a "never awaited" warning.',
        fix: 'Always `await` coroutine calls; linters (ruff, mypy) can flag this.',
      },
      {
        mistake: 'Awaiting independent calls one by one.',
        why: 'Total time is the sum of all waits.',
        fix: 'Use `asyncio.gather(...)` (or a TaskGroup) for independent calls.',
      },
    ],
    bestPractices: [
      'Await everything you call from an async library.',
      'Gather independent awaits; keep dependent ones sequential.',
      'Use `asyncio.TaskGroup` (Python 3.11+) when you need structured error handling for many tasks.',
    ],
    realWorld:
      'A dashboard endpoint loaded profile, orders and recommendations with three sequential awaits (600 ms). Switching to `asyncio.gather` cut it to about 220 ms — the slowest of the three.',
    quiz: [
      {
        question: 'What happens if you write `await` inside a normal `def` function?',
        options: ['It works', 'SyntaxError: \'await\' outside async function', 'It runs in a thread', 'A warning'],
        answer: 1,
        explanation: '`await` is only valid inside `async def`.',
      },
      {
        question: 'What does `x = get_user()` (async function, no await) assign to x?',
        options: ['The user dict', 'None', 'A coroutine object', 'An exception'],
        answer: 2,
        explanation: 'Without await you get a coroutine object; the body never runs.',
      },
      {
        question: 'Two independent 0.2 s calls: fastest way?',
        options: ['Two sequential awaits', 'asyncio.gather(call1(), call2())', 'time.sleep(0.2)', 'Run them in a for loop with await'],
        answer: 1,
        explanation: 'gather overlaps them: ~0.2 s instead of 0.4 s.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'coroutines',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'Coroutines (and Tasks)',
    summary: 'A coroutine is a pausable function call; wrap it in a Task to run it concurrently on the event loop.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['async-keyword', 'await-keyword'],
    related: ['event-loop-in-fastapi', 'concurrency', 'background-tasks'],
    keywords: ['coroutine', 'coroutine object', 'Task', 'asyncio.create_task', 'TaskGroup', 'Future', 'awaitable'],
    learningObjectives: [
      'Explain what a coroutine object is',
      'Show that the body runs only when awaited',
      'Distinguish a coroutine from a Task',
    ],
    what:
      "A **coroutine** is the object you get when you call an `async def` function. Think of it as a *paused function call*: it remembers its arguments and where it is, and it can be suspended at each `await` and resumed later.\n\nA **Task** (`asyncio.create_task(coro)`) wraps a coroutine and **schedules it on the event loop right away**, so it runs concurrently with whatever you are doing, even before you await it.",
    why:
      'Coroutines are the building blocks of async code; Tasks are how you run several of them at the same time. FastAPI runs each `async def` endpoint call as a coroutine inside its own task context.',
    how:
      "1. `coro = greet(\"Ada\")` — creates the coroutine; **nothing runs yet**.\n2. `await coro` — runs it until completion (pausing at inner awaits).\n3. `task = asyncio.create_task(coro)` — the loop starts it as soon as the current coroutine yields; `await task` later collects the result.\n4. `asyncio.gather(c1, c2)` turns coroutines into tasks and waits for all.",
    when:
      'Use plain `await` for one call; `gather`/`create_task`/`TaskGroup` for several concurrent calls.',
    whenNot:
      'Do not create tasks and forget them ("fire and forget") inside a request — if nobody keeps a reference or awaits them, errors are lost and the task may be garbage-collected. Use FastAPI BackgroundTasks or a task queue instead.',
    where:
      'Concurrent API calls in an endpoint, websocket handlers that read and write concurrently, startup code warming several caches at once.',
    analogy:
      'A coroutine is a recipe card with a bookmark showing where you stopped. A Task is that card pinned on the kitchen board so the cook actively works on it whenever there is a free moment.',
    explanation: [
      {
        heading: 'Coroutine vs function call',
        body: "```text\ndef f():        f()  -> runs now, returns the value\nasync def g():  g()  -> returns a coroutine; runs when awaited / scheduled\n```",
      },
      {
        heading: 'TaskGroup (Python 3.11+)',
        body: "```python\nasync with asyncio.TaskGroup() as tg:\n    t1 = tg.create_task(get_user(1))\n    t2 = tg.create_task(get_orders(1))\nprint(t1.result(), t2.result())\n```\nIf one task fails, the others are cancelled and the error is raised — safer than loose tasks.",
      },
    ],
    examples: [
      {
        id: 'coroutine-object',
        title: 'Nothing runs until you await',
        language: 'python',
        filename: 'coroutine_demo.py',
        description: 'Watch when the body of `greet` actually executes.',
        code: `import asyncio


async def greet(name: str) -> str:
    print(f"  greet({name!r}) body is running")
    await asyncio.sleep(0.1)
    return f"Hello, {name}"


async def main():
    coro = greet("Ada")             # nothing runs yet!
    print("1. calling greet() gave us:", type(coro).__name__)
    result = await coro             # NOW the body runs
    print("2. awaiting it gave us:", result)


asyncio.run(main())`,
        lineByLine: [
          { lines: '11', text: 'Creates the coroutine object — the print inside greet has not happened.' },
          { lines: '12', text: 'Proves it: the type is "coroutine".' },
          { lines: '13', text: 'Awaiting runs the body (the print appears now) and returns the value.' },
        ],
        run: 'python coroutine_demo.py',
        output: `1. calling greet() gave us: coroutine
  greet('Ada') body is running
2. awaiting it gave us: Hello, Ada`,
        outputNote: 'Real output, Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`asyncio.create_task(send_email())` in an endpoint without keeping a reference.',
        why: 'The task can be garbage-collected or fail silently; no one sees the error.',
        fix: 'Use FastAPI `BackgroundTasks`, keep references, or use a task queue (Celery/ARQ).',
      },
      {
        mistake: 'Awaiting the same coroutine twice.',
        why: 'A coroutine can only be run once (`RuntimeError: cannot reuse already awaited coroutine`).',
        fix: 'Call the function again to create a new coroutine, or store the result.',
      },
    ],
    bestPractices: [
      'Await coroutines directly for one call; use gather/TaskGroup for several.',
      'Prefer TaskGroup for structured concurrency and proper error handling.',
    ],
    realWorld:
      'A price-comparison API calls five shop APIs concurrently with a TaskGroup; if one shop fails badly, the rest are cancelled and a clear 502 is returned rather than leaving orphan tasks running.',
    quiz: [
      {
        question: 'When does the body of an async function start running?',
        options: ['When you call it', 'When it is awaited or scheduled as a task', 'At import time', 'When the program exits'],
        answer: 1,
        explanation: 'Real output shows the body printing only after `await`.',
      },
      {
        question: 'What does `asyncio.create_task(coro)` do?',
        options: ['Runs coro in a new thread', 'Schedules coro to run concurrently on the event loop', 'Runs coro in another process', 'Nothing until awaited'],
        answer: 1,
        explanation: 'Tasks are scheduled immediately on the same event loop.',
      },
      {
        question: 'Why avoid fire-and-forget tasks in request handlers?',
        options: ['They are slower', 'Errors may be lost and tasks may be garbage-collected', 'They are not allowed in Python', 'They block the loop'],
        answer: 1,
        explanation: 'Use BackgroundTasks or a queue for reliable after-response work.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'event-loop-in-fastapi',
    moduleId: 'm13',
    groupId: 'm13-foundations',
    title: 'Event Loops (and the One Inside FastAPI)',
    summary: 'The event loop is the scheduler that runs coroutines, switching between them at await points; Uvicorn runs one per worker process.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['coroutines', 'python-event-loop'],
    related: ['blocking-vs-non-blocking', 'thread-pools', 'uvicorn', 'common-async-mistakes'],
    keywords: ['event loop', 'asyncio', 'uvloop', 'scheduler', 'asyncio.run', 'get_running_loop', 'single thread', 'worker'],
    learningObjectives: [
      'Describe what an event loop does step by step',
      'Watch tasks interleave in a real trace',
      'Explain how Uvicorn, FastAPI and the event loop relate',
    ],
    what:
      "The **event loop** is a loop that keeps a queue of ready tasks and a list of things being waited on (sockets, timers). Each turn, it runs ready tasks until they `await`, then asks the operating system \"which waits have finished?\" and marks those tasks ready again. It runs in **one thread**.\n\nIn FastAPI you never create the loop yourself: **Uvicorn** starts one event loop per worker process (using `uvloop`, a faster implementation, when installed) and runs your app on it.",
    why:
      'Understanding the loop explains everything else in async: why `await` is needed, why blocking calls freeze all requests, and why one worker can serve thousands of idle connections.',
    how:
      "1. Uvicorn starts a worker process and an event loop.\n2. For each incoming connection it creates a task that runs your ASGI app.\n3. Your `async def` endpoint runs on the loop until it awaits I/O (DB, HTTP).\n4. The loop switches to other requests' tasks.\n5. When the OS reports the I/O is complete, the loop resumes your endpoint.\n6. `def` endpoints are sent to a **thread pool** instead, so they never run on the loop thread.",
    when:
      'Keep the loop in mind whenever you write async code: every operation inside `async def` either awaits (good) or occupies the loop (keep it short).',
    whenNot:
      'Do not call `asyncio.run()` inside a FastAPI endpoint — a loop is already running (`RuntimeError: asyncio.run() cannot be called from a running event loop`). Just `await`.',
    where:
      'Uvicorn workers (`--workers 4` = 4 processes = 4 event loops), Jupyter notebooks (which already run a loop — so you can `await` at top level), Node.js (same concept).',
    analogy:
      'A single chess master playing 30 boards simultaneously: she makes a move on one board (runs a task until it awaits), moves on while that opponent thinks (I/O wait), and comes back when the opponent has moved (I/O done). If she stops to think for 10 minutes at one board (blocking/CPU work), all other boards wait.',
    explanation: [
      {
        heading: 'One loop per worker process',
        body: "`uvicorn main:app --workers 4` starts 4 processes, each with its own event loop and thread pool. Together they use 4 CPU cores. Inside one process, all `async def` endpoints share that single loop thread.",
      },
      {
        heading: 'Getting the loop (rarely needed)',
        body: '`asyncio.get_running_loop()` returns the current loop inside async code. You need it mainly for `loop.run_in_executor(...)` (e.g. a process pool for CPU work). On Linux without uvloop, the default is `_UnixSelectorEventLoop`, which uses the OS `epoll`/`select` to watch many sockets at once.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'The event loop juggling two requests',
      caption: 'Request A awaits the database; the loop serves request B meanwhile.',
      actors: [
        { id: 'loop', label: 'Event loop', icon: 'RefreshCw', color: 'sky' },
        { id: 'a', label: 'Request A task', icon: 'FunctionSquare', color: 'emerald' },
        { id: 'b', label: 'Request B task', icon: 'FunctionSquare', color: 'amber' },
        { id: 'db', label: 'Database', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'loop', to: 'a', label: 'run A', detail: 'The loop starts request A\'s endpoint coroutine.' },
        { from: 'a', to: 'db', label: 'await session.execute()', detail: 'A sends a query and awaits. It pauses and gives control back to the loop.' },
        { from: 'loop', to: 'b', label: 'run B', detail: 'While A waits, the loop runs request B, which needs no I/O and returns quickly.' },
        { from: 'b', to: 'loop', label: 'B done → response', detail: 'B\'s response is sent. The loop checks for finished I/O.' },
        { from: 'db', to: 'loop', label: 'rows ready', detail: 'The OS reports A\'s socket has data; A is marked ready.' },
        { from: 'loop', to: 'a', label: 'resume A', detail: 'A continues right after its await, builds the response and finishes.' },
      ],
    },
    examples: [
      {
        id: 'event-loop-trace',
        title: 'Watch the loop interleave three tasks',
        language: 'python',
        filename: 'event_loop_demo.py',
        description: 'Three "dishes" with different cooking times start together; they finish in order of their waiting time, not their start order.',
        code: `import asyncio
import time

START = time.perf_counter()


def t() -> str:
    return f"{time.perf_counter() - START:4.1f}s"


async def cook(dish: str, minutes: float):
    print(f"[{t()}] start {dish}")
    await asyncio.sleep(minutes)        # "I'm waiting - loop, run someone else"
    print(f"[{t()}] {dish} ready")
    return dish


async def main():
    loop = asyncio.get_running_loop()
    print("event loop:", type(loop).__name__)
    tasks = [
        asyncio.create_task(cook("rice", 0.3)),
        asyncio.create_task(cook("soup", 0.1)),
        asyncio.create_task(cook("tea", 0.2)),
    ]
    done = await asyncio.gather(*tasks)
    print(f"[{t()}] all done: {done}")


asyncio.run(main())`,
        lineByLine: [
          { lines: '11-15', text: 'Each dish starts, waits (yielding to the loop), then reports.' },
          { lines: '19-20', text: 'Show which loop implementation is running.' },
          { lines: '21-25', text: 'Schedule three tasks — they all start as soon as main awaits.' },
          { lines: '26', text: 'gather returns results in the order the tasks were given, regardless of finish order.' },
        ],
        executionSteps: [
          'All three tasks start at 0.0 s and immediately await.',
          'The loop sleeps until the earliest timer: soup (0.1 s), then tea (0.2 s), then rice (0.3 s).',
          'Total time is the longest wait (0.3 s), not the sum (0.6 s).',
        ],
        run: 'python event_loop_demo.py',
        output: `event loop: _UnixSelectorEventLoop
[ 0.0s] start rice
[ 0.0s] start soup
[ 0.0s] start tea
[ 0.1s] soup ready
[ 0.2s] tea ready
[ 0.3s] rice ready
[ 0.3s] all done: ['rice', 'soup', 'tea']`,
        outputNote: 'Real output, Python 3.13 on Linux. Under Uvicorn with uvloop installed, the loop type would be uvloop\'s Loop.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `asyncio.run(...)` inside an async endpoint.',
        why: 'A loop is already running; you get a RuntimeError.',
        fix: 'Simply `await` the coroutine.',
      },
      {
        mistake: 'Running long CPU work inside `async def`.',
        why: 'The single loop thread is busy, so every other request on that worker waits.',
        fix: 'Use `def` (thread pool) for blocking I/O, a process pool or a task queue for CPU-heavy work.',
      },
    ],
    bestPractices: [
      'Treat the loop thread as precious: only quick work and awaits.',
      'Scale CPU across cores with multiple Uvicorn workers (processes).',
      'Install `uvicorn[standard]` to get uvloop and httptools for speed.',
    ],
    realWorld:
      'A chat service holds 10,000 idle websocket connections on a single Uvicorn worker. Because each connection is just a paused coroutine waiting on a socket, memory and CPU stay low; the loop only wakes up the few connections that receive messages.',
    quiz: [
      {
        question: 'How many threads does one asyncio event loop run coroutines on?',
        options: ['One', 'One per request', 'One per CPU core', '40'],
        answer: 0,
        explanation: 'The loop runs all its coroutines on a single thread, switching at await points.',
      },
      {
        question: 'With `uvicorn --workers 4`, how many event loops are there?',
        options: ['1', '4 (one per worker process)', '40', 'It depends on requests'],
        answer: 1,
        explanation: 'Each worker is a separate process with its own loop.',
      },
      {
        question: 'In the trace, why did soup finish before rice even though rice started first?',
        options: ['Random scheduling', 'Tasks resume when their own wait completes; soup\'s 0.1 s wait finished first', 'Alphabetical order', 'gather sorts them'],
        answer: 1,
        explanation: 'The loop resumes whichever task\'s I/O/timer is done first.',
      },
    ],
  },
];
