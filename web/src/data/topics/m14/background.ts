import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'background-tasks',
    moduleId: 'm14',
    groupId: 'm14-background',
    title: 'BackgroundTasks',
    summary: 'Send the response first, then run a small job (email, log, cleanup) in the same server process.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['first-endpoint', 'depends', 'async-endpoints'],
    related: ['long-running-tasks', 'celery-task-queues', 'sending-emails', 'def-vs-async-def'],
    keywords: ['background job', 'after response', 'add_task', 'fire and forget', 'BackgroundTasks'],
    learningObjectives: [
      'Explain what "run after the response" means and why users notice the difference',
      'Add a background task from an endpoint and from a dependency',
      'Know what happens to background tasks on errors and server restarts',
      'Decide when BackgroundTasks is enough and when you need a task queue',
    ],
    what:
      '`BackgroundTasks` is a small FastAPI helper that lets an endpoint say: *"after you send my response, please also run this function."*\n\nYou add `background_tasks: BackgroundTasks` as a parameter, call `background_tasks.add_task(func, arg1, arg2)`, and return as usual. The client gets its response immediately; `func(arg1, arg2)` runs right after, **in the same server process**.',
    why:
      'Some work is needed but the user should not have to wait for it: sending a welcome email (1–3 seconds talking to a mail server), writing an audit log, resizing an uploaded image, clearing a cache. If you do it *inside* the endpoint, every user waits for it. With a background task the response returns in milliseconds and the slow part happens afterwards.',
    how:
      '1. FastAPI sees the `BackgroundTasks` type hint and injects one shared object per request (endpoints and dependencies get the **same** object).\n2. `add_task(func, *args, **kwargs)` only *records* the call. Nothing runs yet.\n3. Your endpoint returns. FastAPI builds and **sends** the full response to the client.\n4. Then Starlette runs every recorded task **in order**. `async def` tasks are awaited on the event loop; normal `def` tasks run in the thread pool so they do not block other requests.\n5. If a task raises an exception it is logged on the server; the client never sees it (its response was already sent).',
    when:
      'Use it for **short, non-critical** work (a few seconds at most) that is triggered by a request: notification emails, analytics events, log lines, deleting a temporary file, warming a cache.',
    whenNot:
      '- Work that takes minutes (video encoding, ML training, big reports) → use a job + status polling or a task queue.\n- Work that **must not be lost**: tasks live only in memory; if the server restarts or crashes, pending tasks are gone, with no retry.\n- CPU-heavy work in an `async def` task: it would freeze the event loop for everyone.\n- When you need the result in the response — then it is not background work.',
    where:
      'Signup flows ("Account created, check your inbox"), password-reset emails, writing audit trails, sending a Slack/webhook notification after an order, deleting a temp upload after processing, logging prediction inputs in an ML API.',
    analogy:
      'A restaurant waiter takes your order, brings your drink right away, and only *then* goes to tidy the next table. You are not kept waiting while the table is wiped. But if the restaurant suddenly closes, the tidying never happens — nobody wrote it down anywhere permanent.',
    explanation: [
      {
        heading: 'The three-line recipe',
        body: '```python\n@app.post("/signup")\ndef signup(email: str, background_tasks: BackgroundTasks):\n    background_tasks.add_task(send_welcome_email, email)\n    return {"message": "Account created"}\n```\n\n- The parameter name can be anything; the **type** `BackgroundTasks` is what FastAPI looks for.\n- Pass the function **itself** (`send_welcome_email`), not the result of calling it (`send_welcome_email(email)`).',
      },
      {
        heading: 'Adding tasks from a dependency',
        body: 'Dependencies can also declare `BackgroundTasks`. FastAPI gives the dependency and the endpoint the **same** object, so all tasks are collected and run after the response. This is handy for cross-cutting work such as an audit log dependency used by many endpoints.',
      },
      {
        heading: 'def or async def for the task?',
        body: '- `async def` task: awaited on the event loop. Only use it if everything inside is `await`-able (e.g. `aiosmtplib`, `httpx.AsyncClient`).\n- `def` task: run in a worker thread. Use it for blocking libraries (`smtplib`, `requests`, file I/O).\n\nThe same rules as for endpoints apply (see m13).',
      },
      {
        heading: 'Testing background tasks',
        body: '`TestClient` waits until background tasks have finished before `client.post(...)` returns. That makes tests deterministic: right after the call you can assert that the task did its job (or that a mocked email function was called).',
      },
      {
        heading: 'BackgroundTasks vs a task queue',
        body: 'Comparing BackgroundTasks with a task queue (Celery, ARQ, RQ, Dramatiq):\n\n- **Where it runs:** same process as the API vs separate worker processes/machines.\n- **Survives restarts:** no vs yes (jobs are stored in Redis/RabbitMQ).\n- **Retries:** none built-in vs automatic retries with back-off.\n- **Setup:** zero vs a broker + worker deployment.\n\nStart with BackgroundTasks; move to a queue when jobs become long, critical, or numerous.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'Response first, background work second',
      caption: 'Watch the response leave before the background task starts.',
      component: 'background-tasks',
    },
    syntax: 'def endpoint(..., background_tasks: BackgroundTasks):\n    background_tasks.add_task(func, *args, **kwargs)\n    return {...}',
    examples: [
      {
        id: 'bg-basic',
        title: 'Background task from an endpoint and from a dependency',
        language: 'python',
        filename: 'main.py',
        description: 'A signup endpoint queues a "welcome email" (here: a log line), and a reusable `audit` dependency queues a log entry for every search. A list `log` stands in for a real email service / log file so we can see what ran.',
        code: `from typing import Annotated

from fastapi import BackgroundTasks, Depends, FastAPI

app = FastAPI()
log: list[str] = []


def write_log(message: str) -> None:
    log.append(message)


def audit(background_tasks: BackgroundTasks, q: str | None = None) -> str | None:
    if q:
        background_tasks.add_task(write_log, f"search query: {q}")
    return q


@app.post("/signup")
def signup(email: str, background_tasks: BackgroundTasks):
    background_tasks.add_task(write_log, f"welcome email queued for {email}")
    return {"message": "Account created"}


@app.get("/search")
def search(q: Annotated[str | None, Depends(audit)]):
    return {"q": q}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    r = client.post("/signup", params={"email": "ada@example.com"})
    print(r.status_code, r.json())
    r = client.get("/search", params={"q": "fastapi"})
    print(r.status_code, r.json())
    print("log:", log)`,
        lineByLine: [
          { lines: '3', text: 'Import `BackgroundTasks` from FastAPI (it re-exports Starlette\'s class).' },
          { lines: '6', text: 'A plain list stands in for a log file or email outbox so the demo can print what happened.' },
          { lines: '9-10', text: 'The task itself: an ordinary function. It is a normal `def`, so FastAPI will run it in a worker thread.' },
          { lines: '13-16', text: 'A dependency can also receive `BackgroundTasks`. It is the same object the endpoint gets, so its task runs after the same response.' },
          { lines: '19-22', text: 'The endpoint records the task with `add_task(func, arg)` and returns at once. The function is passed without parentheses.' },
          { lines: '25-27', text: 'The `/search` endpoint uses the audit dependency; it never touches BackgroundTasks itself.' },
          { lines: '30-37', text: 'A quick check with `TestClient`, which waits for background tasks before returning, so `log` is already filled when we print it.' },
        ],
        executionSteps: [
          '`POST /signup?email=ada@example.com` arrives; FastAPI creates a fresh `BackgroundTasks` object for this request.',
          '`signup()` calls `add_task(write_log, ...)` — the call is only recorded.',
          '`signup()` returns `{"message": "Account created"}`; FastAPI sends the 200 response to the client.',
          'After the response is sent, Starlette runs `write_log("welcome email queued for ...")` in the thread pool.',
          'For `GET /search?q=fastapi`, the `audit` dependency records its task, the endpoint returns, and the task runs after the response.',
        ],
        run: 'python main.py',
        output: `200 {'message': 'Account created'}
200 {'q': 'fastapi'}
log: ['welcome email queued for ada@example.com', 'search query: fastapi']`,
        outputNote: 'Real output from FastAPI 0.165 with TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling the function inside `add_task`: `background_tasks.add_task(send_email(user))`.',
        why: 'Python runs `send_email(user)` immediately (blocking the response) and passes its *return value* (often `None`) as the task, which then fails.',
        fix: 'Pass the function and its arguments separately: `add_task(send_email, user)`.',
      },
      {
        mistake: 'Using BackgroundTasks for critical or long work (payments, 10-minute reports).',
        why: 'Tasks are only in memory. A deploy, crash or autoscaler stopping the container silently drops them, and there are no retries.',
        fix: 'Store a job in a database and process it with a task queue (Celery/ARQ/RQ) that persists jobs and retries.',
      },
      {
        mistake: 'Doing heavy CPU work or blocking I/O inside an `async def` task.',
        why: 'Async tasks run on the event loop; blocking code freezes every other request in that worker.',
        fix: 'Make the task a normal `def` (runs in a thread) or send CPU work to a process pool / worker.',
      },
      {
        mistake: 'Passing the request-scoped database session to the task.',
        why: 'The session from `Depends(get_db)` may already be closed when the task runs after the response.',
        fix: 'Pass plain ids/values to the task and open a new session inside the task.',
      },
    ],
    bestPractices: [
      'Keep background tasks short (seconds) and idempotent (safe to run twice).',
      'Pass simple data (ids, strings) to tasks, not request objects or DB sessions.',
      'Catch and log exceptions inside the task so failures are visible in your logs.',
      'Return a message that is honest about async work: "check your inbox", not "email sent".',
      'Graduate to a task queue when you need persistence, retries, scheduling or many workers.',
    ],
    realWorld:
      'A SaaS signup endpoint saves the user, returns `201` in ~30 ms, and uses a background task to call the email provider\'s API (Postmark/SendGrid) to send the welcome email. A separate nightly Celery job handles the heavy "weekly summary email to 100k users" campaign, because that must survive restarts and be retried.',
    quiz: [
      {
        question: 'When does a function added with `background_tasks.add_task()` run?',
        options: ['Immediately when add_task is called', 'After the response has been sent', 'On the next request', 'In a separate Celery worker'],
        answer: 1,
        explanation: 'add_task only records the call. Starlette runs recorded tasks after the response has been sent, in the same process.',
      },
      {
        question: 'The server restarts while 50 background tasks are still pending. What happens to them?',
        options: ['They resume after restart', 'They are retried automatically', 'They are lost', 'FastAPI saves them to disk'],
        answer: 2,
        explanation: 'BackgroundTasks live in memory only. That is why critical work belongs in a persistent task queue.',
      },
      {
        question: 'A dependency and the endpoint both declare `BackgroundTasks`. How many objects exist for that request?',
        options: ['One shared object', 'Two separate objects', 'One per task', 'None — dependencies cannot use it'],
        answer: 0,
        explanation: 'FastAPI injects the same BackgroundTasks object into all dependencies and the endpoint of a request; all tasks run after the response.',
      },
      {
        question: 'Which job is the best fit for BackgroundTasks?',
        options: ['Training an ML model for 2 hours', 'Charging a credit card', 'Writing an audit log line after an update', 'A job that must run every night at 2am'],
        answer: 2,
        explanation: 'Short, non-critical, request-triggered work fits. Long, critical, or scheduled jobs need a queue or a scheduler.',
      },
    ],
    challenge: {
      title: 'Clean up after a download',
      description: 'Write `GET /export` that writes a temporary file `/tmp/export.txt`, returns `{"file": "/tmp/export.txt"}`, and adds a background task that deletes the file again after the response. Use `pathlib.Path.unlink(missing_ok=True)`.',
      starterCode: 'from pathlib import Path\n\nfrom fastapi import BackgroundTasks, FastAPI\n\napp = FastAPI()\n',
      hints: ['Add `background_tasks: BackgroundTasks` to the endpoint.', '`add_task(path.unlink, missing_ok=True)` — add_task also accepts keyword arguments.'],
      solution: `from pathlib import Path

from fastapi import BackgroundTasks, FastAPI

app = FastAPI()


@app.get("/export")
def export(background_tasks: BackgroundTasks):
    path = Path("/tmp/export.txt")
    path.write_text("id,name\\n1,Ada\\n")
    background_tasks.add_task(path.unlink, missing_ok=True)
    return {"file": str(path)}`,
      solutionExplanation: 'Any callable works as a task, including a bound method like `path.unlink`. Keyword arguments are forwarded, so the file is deleted after the response is sent.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'long-running-tasks',
    moduleId: 'm14',
    groupId: 'm14-background',
    title: 'Long-Running Tasks: Job ID + Status Polling',
    summary: 'Answer "202 Accepted, here is your job id" immediately, do the work elsewhere, and let the client poll a status URL.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['background-tasks', 'http-status-codes'],
    related: ['celery-task-queues', 'server-sent-events', 'websockets'],
    keywords: ['202 accepted', 'job status', 'polling', 'async job', 'task id', 'progress'],
    learningObjectives: [
      'Explain why an HTTP request should not stay open for minutes',
      'Implement the submit → 202 + job id → poll status pattern',
      'Model job states (pending, running, done, failed) with Pydantic',
      'Know where to store job state in production',
    ],
    what:
      'A **long-running task** is work that takes longer than a normal request should (more than a few seconds): generating a big report, transcribing audio, running a batch ML prediction.\n\nThe **job + polling pattern** splits it into two kinds of requests:\n1. `POST /reports` → the server creates a *job* with an id, starts the work in the background and immediately answers **202 Accepted** with `{"job_id": ..., "status_url": "/jobs/<id>"}`.\n2. `GET /jobs/<id>` → the client asks again and again ("polls") until the status is `done` or `failed`.',
    why:
      'Keeping one HTTP request open for minutes is fragile: browsers, proxies and load balancers cut idle connections (often after 30–60 s), the user cannot close the tab, and a worker is tied up. Returning a job id right away makes the API responsive and lets the client show a progress bar, retry polling after a network hiccup, or come back later.',
    how:
      '1. The submit endpoint validates input, creates a `Job` record (`status="pending"`) and stores it (memory, Redis or DB).\n2. It schedules the work (BackgroundTasks, or a Celery/ARQ task) passing only the job id.\n3. It returns `202 Accepted` + the job id + a status URL.\n4. The worker updates the job record as it goes: `running`, `progress=50`, then `done` + `result`, or `failed` + `error`.\n5. The status endpoint just reads and returns the job record. The client stops polling at a final state.',
    when:
      'Any operation that may take more than ~5–10 seconds, or whose duration is unpredictable: exports, imports, media processing, batch inference, sending a mass email.',
    whenNot:
      'Quick operations (just do them in the request). If clients need instant updates without polling, push progress with Server-Sent Events or WebSockets instead (often combined with the same job record).',
    where:
      'Cloud APIs use it everywhere: AWS Transcribe jobs, OpenAI batch jobs, GitHub Actions runs, video upload "processing…" pages, "Your export is being prepared" emails.',
    analogy:
      'A dry cleaner gives you a ticket number instead of making you wait at the counter. You come back (poll) and show the ticket; they tell you "still cleaning" or hand over your clothes.',
    explanation: [
      {
        heading: 'Why 202 Accepted?',
        body: '`202 Accepted` means: *"I received your request and will process it, but it is not finished."* It is more honest than `200 OK` (which suggests the work is done) and tells clients to look at the returned status URL.',
      },
      {
        heading: 'Where to store job state',
        body: '- **In-memory dict** (demo below): fine for learning, lost on restart, and not shared between multiple workers.\n- **Redis**: fast, shared by all workers, can expire old jobs automatically (`SET job:<id> ... EX 86400`).\n- **Database table** (`jobs` with `id, status, progress, result, error, created_at`): durable and queryable; the usual choice in production.\n- **Celery result backend**: if you use Celery, it stores state for you (`AsyncResult(task_id).state`).',
      },
      {
        heading: 'Polling politely',
        body: 'Clients should wait between polls (e.g. 1–2 s, growing over time) and stop at a final state. The server can help by returning a `Retry-After` header. If polling is too chatty, push updates with SSE.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Submit, then poll',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
        { id: 'store', label: 'Job store', icon: 'Database', color: 'orange' },
        { id: 'worker', label: 'Worker', icon: 'Cpu', color: 'violet' },
      ],
      steps: [
        { from: 'client', to: 'api', label: 'POST /reports', detail: 'The client asks for a report that takes a while to build.' },
        { from: 'api', to: 'store', label: 'save job (pending)', detail: 'The API creates a job record with a unique id and status pending.' },
        { from: 'api', to: 'client', label: '202 {job_id, status_url}', detail: 'The client gets an answer in milliseconds, with the URL to check later.', payload: '{"job_id": "9f1c...", "status_url": "/jobs/9f1c..."}' },
        { from: 'worker', to: 'store', label: 'running, progress 50%', detail: 'The background worker does the work and updates the job record as it goes.' },
        { from: 'client', to: 'api', label: 'GET /jobs/9f1c...', detail: 'The client polls the status URL.' },
        { from: 'api', to: 'client', label: '{"status": "running"}', detail: 'Not finished yet; the client waits a bit and polls again.' },
        { from: 'worker', to: 'store', label: 'done + result', detail: 'The worker stores the result and marks the job done.' },
        { from: 'api', to: 'client', label: '{"status": "done", "result": ...}', detail: 'The next poll returns the final result; the client stops polling.' },
      ],
    },
    examples: [
      {
        id: 'jobs-api',
        title: 'Job API with BackgroundTasks and an in-memory job store',
        language: 'python',
        filename: 'jobs.py',
        code: `import time
import uuid
from enum import Enum

from fastapi import BackgroundTasks, FastAPI, HTTPException, status
from pydantic import BaseModel

app = FastAPI()


class JobStatus(str, Enum):
    pending = "pending"
    running = "running"
    done = "done"
    failed = "failed"


class Job(BaseModel):
    id: str
    status: JobStatus = JobStatus.pending
    progress: int = 0
    result: dict | None = None
    error: str | None = None


JOBS: dict[str, Job] = {}  # production: Redis or a database table


def build_report(job_id: str, rows: int) -> None:
    job = JOBS[job_id]
    job.status = JobStatus.running
    try:
        for i in range(1, 5):
            time.sleep(0.05)  # pretend: heavy work in 4 steps
            job.progress = i * 25
        job.result = {"rows": rows, "download_url": f"/reports/{job_id}.csv"}
        job.status = JobStatus.done
    except Exception as exc:
        job.status = JobStatus.failed
        job.error = str(exc)


@app.post("/reports", status_code=status.HTTP_202_ACCEPTED)
def start_report(rows: int, background_tasks: BackgroundTasks):
    job = Job(id=uuid.uuid4().hex)
    JOBS[job.id] = job
    background_tasks.add_task(build_report, job.id, rows)
    return {"job_id": job.id, "status_url": f"/jobs/{job.id}"}


@app.get("/jobs/{job_id}", response_model=Job)
def get_job(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(404, "Job not found")
    return JOBS[job_id]`,
        lineByLine: [
          { lines: '11-15', text: 'An Enum lists every allowed state. Using `str, Enum` makes the values serialize as plain strings in JSON.' },
          { lines: '18-23', text: 'The job record: id, status, progress percentage, and either a result or an error.' },
          { lines: '26', text: 'The job store. A dict is enough to learn the pattern, but it is per-process and lost on restart.' },
          { lines: '29-40', text: 'The worker function updates the shared job record as it progresses, and records failures instead of crashing silently.' },
          { lines: '43-48', text: 'Submit endpoint: create the job, schedule the work with only the job id, return 202 with the status URL.' },
          { lines: '51-55', text: 'Status endpoint: just read the record. 404 for unknown ids.' },
        ],
        executionSteps: [
          '`POST /reports?rows=1000` creates a Job with status `pending` and a random hex id.',
          'The endpoint returns `202` with `job_id` and `status_url` right away.',
          'After the response, `build_report` runs in a worker thread and sets status `running`, then progress 25 → 50 → 75 → 100.',
          'Every `GET /jobs/<id>` returns the current snapshot of the job record.',
          'When `build_report` finishes it stores the result and sets `done`; the client stops polling.',
        ],
        run: 'uvicorn jobs:app --port 8000',
      },
      {
        id: 'jobs-poll-client',
        title: 'A client that polls until the job is finished',
        language: 'python',
        filename: 'poll_client.py',
        description: 'Run the API with uvicorn in one terminal, then this script in another. It submits a job and polls the status URL.',
        code: `import time

import httpx

BASE = "http://127.0.0.1:8000"

r = httpx.post(f"{BASE}/reports", params={"rows": 1000})
status_url = r.json()["status_url"]
print("submitted:", r.status_code)

while True:
    job = httpx.get(BASE + status_url).json()
    print(f"status={job['status']:<8} progress={job['progress']}%")
    if job["status"] in ("done", "failed"):
        break
    time.sleep(0.06)  # poll again a bit later
print("result rows:", job["result"]["rows"])`,
        lineByLine: [
          { lines: '7-9', text: 'Submit the job and remember the status URL from the 202 response.' },
          { lines: '11-16', text: 'Poll in a loop: read the status, stop at a final state, otherwise wait and ask again.' },
          { lines: '17', text: 'The final result is part of the job record.' },
        ],
        run: 'python poll_client.py',
        output: `submitted: 202
status=running  progress=0%
status=running  progress=25%
status=running  progress=75%
status=done     progress=100%
result rows: 1000`,
        outputNote: 'Real output against uvicorn running jobs.py. Which progress values you catch depends on timing, so your lines may differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Keeping the HTTP request open until a 5-minute job finishes.',
        why: 'Proxies and load balancers time out idle connections, clients retry and start the job twice, and server workers are blocked.',
        fix: 'Return 202 + job id immediately and let the client poll (or subscribe via SSE).',
      },
      {
        mistake: 'Storing job state in a Python dict when running several workers (`uvicorn --workers 4`).',
        why: 'Each worker process has its own dict; a poll that lands on another worker returns 404.',
        fix: 'Store jobs in Redis or a database that all workers share.',
      },
      {
        mistake: 'Swallowing errors in the worker so jobs stay "running" forever.',
        why: 'The client polls endlessly and never learns that something failed.',
        fix: 'Wrap the work in try/except, set status `failed` and an error message.',
      },
    ],
    bestPractices: [
      'Return `202 Accepted` with a `status_url` (or a `Location` header).',
      'Use a fixed set of states and always end in `done` or `failed`.',
      'Store jobs somewhere shared and durable; expire old jobs.',
      'Make clients poll with a delay and a maximum number of attempts.',
      'Let users only see their own jobs (check ownership in the status endpoint).',
    ],
    realWorld:
      'An ML platform accepts `POST /batch-predictions` with a CSV of 2 million rows. It stores the file, creates a job row in PostgreSQL and sends a Celery task. The frontend polls `GET /jobs/{id}` every 2 seconds to show a progress bar, then shows a download link when the status becomes `done`.',
    quiz: [
      {
        question: 'Which status code best fits "I have received your job and started it"?',
        options: ['200 OK', '201 Created', '202 Accepted', '204 No Content'],
        answer: 2,
        explanation: '202 means accepted for processing but not completed yet.',
      },
      {
        question: 'Why is an in-memory dict a problem for job state with 4 uvicorn workers?',
        options: ['Dicts are slow', 'Each worker process has its own memory, so polls may hit a worker that does not know the job', 'Dicts cannot store Pydantic models', 'It is not a problem'],
        answer: 1,
        explanation: 'Processes do not share memory. Use Redis or a database for shared state.',
      },
      {
        question: 'What should the status endpoint do?',
        options: ['Run the job again', 'Return the current job record', 'Wait until the job finishes', 'Delete the job'],
        answer: 1,
        explanation: 'It is a cheap read of the stored state. The work happens elsewhere.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'celery-task-queues',
    moduleId: 'm14',
    groupId: 'm14-background',
    title: 'Celery and Task Queues',
    summary: 'Move heavy or critical work to separate worker processes via a message broker (Redis/RabbitMQ), with retries and persistence.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    prerequisites: ['background-tasks', 'long-running-tasks', 'redis-integration'],
    related: ['scheduled-jobs', 'microservices', 'horizontal-scaling'],
    keywords: ['celery', 'task queue', 'broker', 'worker', 'redis', 'rabbitmq', 'arq', 'rq', 'dramatiq', 'delay', 'AsyncResult'],
    learningObjectives: [
      'Describe the producer → broker → worker → result backend architecture',
      'Define a Celery task and call it from FastAPI with .delay()',
      'Check task status with AsyncResult',
      'Test Celery code without Redis using an in-memory broker and eager mode',
      'Compare Celery with ARQ, RQ and Dramatiq',
    ],
    what:
      'A **task queue** is a system where your API puts a *message* ("please make a thumbnail for image 42") into a **queue**, and separate **worker** programs take messages out and do the work.\n\n- **Producer**: your FastAPI app, which sends tasks.\n- **Broker**: the queue itself, usually **Redis** or **RabbitMQ**. It stores messages until a worker takes them.\n- **Worker**: a separate process (`celery -A celery_app worker`) that runs the task functions. You can run many, on many machines.\n- **Result backend** (optional): where workers store results/status, often Redis or a database.\n\n**Celery** is the most widely used Python task queue.',
    why:
      'BackgroundTasks run inside the web server and are lost on restart. A task queue gives you:\n- **Durability**: messages wait in the broker even if workers restart.\n- **Retries** with delays when something fails (e.g. an external API is down).\n- **Scaling**: add more workers for more throughput, independent of the web servers.\n- **Isolation**: CPU-heavy work does not slow down API responses.\n- **Scheduling** (Celery Beat) and routing tasks to special queues (e.g. GPU workers).',
    how:
      '1. You define tasks with `@celery.task`.\n2. In an endpoint you call `task.delay(args)`. Celery serializes the call to JSON and pushes it to the broker. This takes milliseconds.\n3. The endpoint returns `202` with the task id.\n4. A worker process pulls the message, runs the function, and (if configured) writes the state/result to the result backend.\n5. A status endpoint reads `AsyncResult(task_id).state` → `PENDING`, `STARTED`, `RETRY`, `SUCCESS` or `FAILURE`.',
    when:
      'Long or CPU-heavy jobs, jobs that must not be lost, jobs that need retries, high volumes of jobs, periodic jobs in a multi-server deployment, or work that needs special hardware.',
    whenNot:
      'Small, non-critical post-response work (BackgroundTasks is simpler). Tiny projects where running and monitoring Redis + workers is more operational burden than value.',
    where:
      'Image/video processing, PDF and report generation, sending bulk email, ML batch inference and training jobs, data imports, web scraping pipelines, syncing with third-party systems.',
    analogy:
      'A restaurant ticket rail. Waiters (the API) pin order tickets (messages) on the rail (broker). Cooks (workers) take tickets one by one. If a cook goes home, the tickets stay on the rail for the next cook. More customers? Hire more cooks — the waiters do not change.',
    explanation: [
      {
        heading: 'Architecture',
        body: '```text\n FastAPI (producer) --.delay()--> Broker (Redis/RabbitMQ) --> Worker 1\n        ^                                              \\--> Worker 2\n        |                                                      |\n        +---- AsyncResult(task_id) <--- Result backend <-------+\n```\n\nThe API and the workers share the **same task code** (same Python package) but run as **different processes**, often in different containers.',
      },
      {
        heading: 'Running it for real',
        body: '```bash\n# 1. Start Redis (broker + result backend)\ndocker run -d -p 6379:6379 redis:7\n\n# 2. Start a worker (separate terminal)\ncelery -A celery_app worker --loglevel=info\n\n# 3. Start the API\nfastapi dev celery_api.py\n```\n\nFor monitoring, **Flower** (`celery -A celery_app flower`) gives a web dashboard of tasks and workers.',
      },
      {
        heading: 'Important settings',
        body: '- `task_acks_late=True`: the message is acknowledged only after the task finishes, so a crashed worker\'s task is redelivered. Requires tasks to be **idempotent** (safe to run twice).\n- `worker_prefetch_multiplier=1`: a worker takes one long task at a time instead of hoarding several.\n- `max_retries` / `self.retry(...)`: automatic retries with a delay.\n- Pass **ids**, not big objects or ORM instances: messages must be JSON-serialisable and small.',
      },
      {
        heading: 'Async FastAPI + Celery',
        body: 'Celery tasks are normal synchronous functions. Calling `.delay()` is quick (one Redis write), so it is fine from a `def` endpoint. From an `async def` endpoint it is also usually fine, but it is a blocking network call; under heavy load prefer a `def` endpoint or an async-native queue such as ARQ.',
      },
      {
        heading: 'Alternatives: ARQ, RQ, Dramatiq',
        body: '- **ARQ**: async-native (`async def` tasks), Redis only, small and simple. Good fit for async FastAPI apps.\n- **RQ (Redis Queue)**: very simple, sync, Redis only; great for getting started.\n- **Dramatiq**: simpler API than Celery, Redis or RabbitMQ, good defaults (retries on by default).\n- **Celery**: most features (routing, chords/groups, beat scheduler, many brokers), largest community, more configuration.\n- Cloud options: AWS SQS + Lambda, Google Cloud Tasks.',
      },
      {
        heading: 'Testing without Redis',
        body: 'Celery can use an **in-memory broker** (`memory://`) and **eager mode** (`task_always_eager=True`): `.delay()` then runs the task immediately in the same process. This lets unit tests check your API + task logic without Redis or a worker. Eager mode skips serialization and real concurrency, so also keep a few integration tests against a real broker (for example in Docker during CI).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Producer, broker, worker, result backend',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
        { id: 'broker', label: 'Broker (Redis)', icon: 'Inbox', color: 'rose' },
        { id: 'worker', label: 'Celery worker', icon: 'Cpu', color: 'violet' },
        { id: 'backend', label: 'Result backend', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'client', to: 'api', label: 'POST /images/42/thumbnail', detail: 'The client asks for a thumbnail.' },
        { from: 'api', to: 'broker', label: 'generate_thumbnail.delay(42)', detail: 'Celery serializes the call to JSON and pushes it onto the queue.', payload: '{"task": "generate_thumbnail", "args": [42], "id": "c0ffee..."}' },
        { from: 'api', to: 'client', label: '202 {task_id}', detail: 'The API answers immediately with the task id.' },
        { from: 'broker', to: 'worker', label: 'deliver message', detail: 'An idle worker pulls the message and runs the task function.' },
        { from: 'worker', to: 'backend', label: 'SUCCESS + result', detail: 'The worker stores state and return value.' },
        { from: 'client', to: 'api', label: 'GET /tasks/c0ffee...', detail: 'The client polls the status endpoint.' },
        { from: 'api', to: 'backend', label: 'AsyncResult(id).state', detail: 'The API reads the state from the result backend and returns it.' },
      ],
    },
    examples: [
      {
        id: 'celery-app',
        title: 'Celery app and a task',
        language: 'python',
        filename: 'celery_app.py',
        code: `import os
import time

from celery import Celery

celery = Celery(
    "worker",
    broker=os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0"),
    backend=os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1"),
)
celery.conf.update(
    task_serializer="json",
    result_serializer="json",
    task_acks_late=True,           # re-run the task if a worker dies mid-way
    worker_prefetch_multiplier=1,  # fair distribution of long tasks
)


@celery.task(bind=True, max_retries=3, default_retry_delay=5)
def generate_thumbnail(self, image_id: int) -> dict:
    try:
        time.sleep(0.1)  # pretend: download, resize, upload
        return {"image_id": image_id, "thumbnail": f"/thumbs/{image_id}.jpg"}
    except ConnectionError as exc:
        raise self.retry(exc=exc)  # try again later`,
        lineByLine: [
          { lines: '6-10', text: 'Create the Celery app. Broker and result backend URLs come from environment variables (Redis db 0 and db 1 by default).' },
          { lines: '11-16', text: 'JSON serialization, late acknowledgement (crash-safe) and prefetch 1 (fair for long tasks).' },
          { lines: '19', text: '`bind=True` gives the task access to `self` (for retries); retry up to 3 times, 5 s apart.' },
          { lines: '20-24', text: 'The task receives only an id. On a temporary error it asks Celery to retry it later.' },
        ],
      },
      {
        id: 'celery-api',
        title: 'FastAPI endpoints that enqueue a task and report its status',
        language: 'python',
        filename: 'celery_api.py',
        code: `from celery.result import AsyncResult
from fastapi import FastAPI

from celery_app import celery, generate_thumbnail

app = FastAPI()


@app.post("/images/{image_id}/thumbnail", status_code=202)
def request_thumbnail(image_id: int):
    task = generate_thumbnail.delay(image_id)  # put a message on the queue
    return {"task_id": task.id}


@app.get("/tasks/{task_id}")
def task_status(task_id: str):
    result = AsyncResult(task_id, app=celery)
    return {
        "task_id": task_id,
        "state": result.state,  # PENDING / STARTED / RETRY / SUCCESS / FAILURE
        "result": result.result if result.successful() else None,
    }`,
        lineByLine: [
          { lines: '9-12', text: '`.delay(image_id)` sends the task to the broker and returns at once with an `AsyncResult` that has an id.' },
          { lines: '15-22', text: 'Look up the task by id. `state` comes from the result backend; unknown ids show `PENDING`.' },
        ],
        executionSteps: [
          '`POST /images/42/thumbnail` calls `generate_thumbnail.delay(42)`.',
          'Celery pushes a JSON message to Redis and returns a task id.',
          'The endpoint returns 202 with the task id.',
          'A worker process runs `generate_thumbnail(42)` and saves the result in the result backend.',
          '`GET /tasks/<id>` reads `state` and `result` from the backend.',
        ],
      },
      {
        id: 'celery-eager-test',
        title: 'Run it without Redis: in-memory broker + eager mode',
        language: 'python',
        filename: 'celery_demo.py',
        description: 'Test configuration that makes `.delay()` run the task immediately in-process. Perfect for unit tests and for trying the code without Docker.',
        code: `# Test-mode: in-memory broker + "eager" execution (no Redis, no worker process).
from celery_app import celery

celery.conf.update(
    broker_url="memory://",
    result_backend="cache+memory://",
    task_always_eager=True,       # .delay() runs the task immediately, in-process
    task_store_eager_result=True,  # keep the result so AsyncResult can read it
)

from fastapi.testclient import TestClient
from celery_api import app

c = TestClient(app)
r = c.post("/images/42/thumbnail")
print(r.status_code, {"task_id": "<uuid>"} if "task_id" in r.json() else r.json())
status = c.get(f"/tasks/{r.json()['task_id']}").json()
print({**status, "task_id": "<uuid>"})`,
        lineByLine: [
          { lines: '4-9', text: 'Override the broker and backend with in-memory versions and switch on eager execution.' },
          { lines: '11-12', text: 'Import the API after configuring Celery.' },
          { lines: '15-18', text: 'Enqueue a task and read its status. The random task id is replaced with `<uuid>` in the printout.' },
        ],
        run: 'python celery_demo.py',
        output: `202 {'task_id': '<uuid>'}
{'task_id': '<uuid>', 'state': 'SUCCESS', 'result': {'image_id': 42, 'thumbnail': '/thumbs/42.jpg'}}`,
        outputNote: 'Real output with Celery 5.7 in eager mode. With a real Redis + worker you would first see PENDING (or STARTED) and SUCCESS a moment later.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Passing ORM objects or huge payloads to `.delay()`.',
        why: 'Messages are serialized to JSON; ORM objects cannot be serialized and big payloads bloat the broker.',
        fix: 'Pass ids and small values; let the task load data itself.',
      },
      {
        mistake: 'Non-idempotent tasks with `acks_late` or retries (e.g. "charge card" runs twice).',
        why: 'Redelivery and retries mean a task can run more than once.',
        fix: 'Make tasks idempotent: check "already done?" with a unique key before acting.',
      },
      {
        mistake: 'Forgetting to start the worker.',
        why: 'Tasks pile up in the broker forever and status stays PENDING.',
        fix: 'Run `celery -A celery_app worker` as its own process/container and monitor it (Flower).',
      },
      {
        mistake: 'Relying only on eager mode in tests.',
        why: 'Eager mode hides serialization and concurrency problems.',
        fix: 'Add a few integration tests with a real Redis in CI.',
      },
    ],
    bestPractices: [
      'Keep tasks small, idempotent and parameterized by ids.',
      'Configure retries with back-off for temporary failures; do not retry on bad input.',
      'Set time limits (`task_time_limit`) so stuck tasks are killed.',
      'Run workers in separate containers and scale them independently of the API.',
      'Consider ARQ for async-first apps and RQ/Dramatiq for simpler needs.',
    ],
    realWorld:
      'A photo-sharing API receives uploads, saves the original to S3 and enqueues `generate_thumbnail.delay(photo_id)`. Five Celery workers on cheaper machines create three sizes of thumbnail. When the S3 call fails temporarily, the task retries in 5 s. During a traffic spike the team adds workers without touching the API servers.',
    quiz: [
      {
        question: 'What is the role of the broker?',
        options: ['It runs the task code', 'It stores task messages until a worker takes them', 'It serves HTTP requests', 'It renders results as HTML'],
        answer: 1,
        explanation: 'The broker (Redis/RabbitMQ) is the queue. Workers run the code; the API produces messages.',
      },
      {
        question: 'What does `task.delay(42)` do in the API process?',
        options: ['Runs the task and waits for the result', 'Sends a message to the broker and returns immediately', 'Starts a new worker', 'Schedules the task for tomorrow'],
        answer: 1,
        explanation: '.delay() only enqueues. The work happens in a worker process.',
      },
      {
        question: 'Which setting lets tests run Celery tasks without Redis or a worker?',
        options: ['task_acks_late=True', 'worker_prefetch_multiplier=1', 'task_always_eager=True with a memory:// broker', 'result_expires=0'],
        answer: 2,
        explanation: 'Eager mode runs tasks in-process when called; the memory broker avoids Redis.',
      },
      {
        question: 'Which queue is async-native and a natural fit for async FastAPI code?',
        options: ['RQ', 'ARQ', 'cron', 'Flower'],
        answer: 1,
        explanation: 'ARQ tasks are `async def` functions running on asyncio with Redis.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'scheduled-jobs',
    moduleId: 'm14',
    groupId: 'm14-background',
    title: 'Scheduled Jobs',
    summary: 'Run code on a timetable — every 5 minutes, every night at 2am — with APScheduler, cron, or an external scheduler.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['lifespan-events', 'background-tasks'],
    related: ['celery-task-queues', 'startup-shutdown-management'],
    keywords: ['apscheduler', 'cron', 'periodic task', 'celery beat', 'interval', 'scheduler', 'k8s cronjob'],
    learningObjectives: [
      'Start and stop APScheduler from the lifespan function',
      'Use interval and cron triggers',
      'Explain why in-process schedulers run duplicate jobs with multiple workers',
      'Choose between APScheduler, OS cron, Celery Beat and cloud schedulers',
    ],
    what:
      'A **scheduled job** is code that runs because of the *time*, not because a user sent a request: "every 10 minutes delete expired sessions", "every day at 07:30 email the sales report".\n\nOptions:\n- **APScheduler**: a Python library that runs jobs inside your app process.\n- **cron**: the classic Linux scheduler; runs a command (e.g. `python -m app.jobs.cleanup`) on a timetable.\n- **External schedulers**: Kubernetes CronJob, GitHub Actions `schedule`, AWS EventBridge, Celery Beat.',
    why:
      'Many systems need housekeeping and periodic work: cleanup, syncing data from another system, refreshing caches, sending digests, retraining or re-scoring ML models. Doing it by hand is unreliable; doing it on a schedule is automatic.',
    how:
      'With APScheduler inside FastAPI:\n1. Create an `AsyncIOScheduler` (it uses the same event loop as FastAPI).\n2. In the **lifespan** startup part, add jobs (`"interval"` or `CronTrigger(...)`) and call `scheduler.start()`.\n3. The scheduler wakes up at the right times and runs the job functions.\n4. In the shutdown part, call `scheduler.shutdown()`.',
    when:
      'APScheduler in-process: small apps with **one** server process, or jobs that are harmless to run multiple times. For anything bigger, use one dedicated scheduler (cron / CronJob / Celery Beat) that triggers the job exactly once.',
    whenNot:
      'Do not put an in-process scheduler in an app that runs with several workers or replicas unless you add a lock: each process starts its own scheduler, so "send daily report" would be sent 4 times with `--workers 4`.',
    where:
      'Cleaning up expired tokens/uploads, nightly database backups, hourly currency-rate sync, daily KPI emails, re-indexing search, model monitoring jobs (data-drift checks) in ML systems.',
    analogy:
      'An alarm clock. APScheduler is an alarm clock inside each employee\'s pocket — if four employees each carry one, the meeting reminder rings four times. A single wall clock in the office (cron / Kubernetes CronJob) rings once for everyone.',
    explanation: [
      {
        heading: 'Interval vs cron triggers',
        body: '- `"interval", minutes=10`: every 10 minutes from start.\n- `CronTrigger(hour=7, minute=30)`: at a specific wall-clock time (here 07:30 every day). Cron syntax `minute hour day month weekday`, e.g. `30 7 * * 1-5` = weekdays 07:30.\n- Always set a **timezone** (`timezone="UTC"`) so daylight saving changes do not surprise you.',
      },
      {
        heading: 'The multiple-workers problem',
        body: '`uvicorn --workers 4`, Gunicorn, or 3 Kubernetes replicas = several copies of your app. Each copy runs the lifespan and starts its **own** scheduler. Solutions:\n- Run the scheduler in **one separate process** (e.g. a `scheduler` container) instead of the web app.\n- Use **OS cron / Kubernetes CronJob** to call a script or an internal endpoint once.\n- Use **Celery Beat**, which sends scheduled tasks to the queue once; workers execute them.\n- Use a distributed **lock** (e.g. Redis `SET lock NX EX 60`) so only one copy runs the job.',
      },
      {
        heading: 'Cron and Kubernetes CronJob examples',
        body: '```bash\n# crontab -e  (every day at 02:00, run a cleanup script)\n0 2 * * * cd /srv/app && /srv/app/.venv/bin/python -m app.jobs.cleanup >> /var/log/cleanup.log 2>&1\n```\n\n```yaml\napiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: cleanup\nspec:\n  schedule: "0 2 * * *"\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: OnFailure\n          containers:\n            - name: cleanup\n              image: myapp:1.4.0\n              command: ["python", "-m", "app.jobs.cleanup"]\n```',
      },
    ],
    examples: [
      {
        id: 'apscheduler-lifespan',
        title: 'APScheduler started and stopped in lifespan',
        language: 'python',
        filename: 'scheduler.py',
        code: `import time
from contextlib import asynccontextmanager
from datetime import datetime

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from fastapi import FastAPI

scheduler = AsyncIOScheduler(timezone="UTC")
runs: list[str] = []


async def cleanup_expired_sessions() -> None:
    runs.append(datetime.now().strftime("%H:%M:%S"))
    print("cleanup job ran")


async def send_daily_report() -> None:
    print("daily report sent")


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(cleanup_expired_sessions, "interval", seconds=1, id="cleanup")
    scheduler.add_job(send_daily_report, CronTrigger(hour=7, minute=30), id="daily-report")
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(lifespan=lifespan)


@app.get("/jobs")
def list_jobs():
    return [
        {"id": job.id, "next_run": job.next_run_time.isoformat(timespec="seconds")}
        for job in scheduler.get_jobs()
    ]


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        print(c.get("/jobs").json())
        time.sleep(2.5)
    print("cleanup ran", len(runs), "times")`,
        lineByLine: [
          { lines: '9', text: 'An asyncio-based scheduler: it runs async jobs on FastAPI\'s event loop. Always give it a timezone.' },
          { lines: '13-19', text: 'Two job functions. In a real app: delete expired rows, email a report.' },
          { lines: '22-28', text: 'Lifespan: register jobs and start the scheduler on startup; shut it down on exit.' },
          { lines: '24', text: 'Interval trigger: every second (for the demo; use minutes/hours in reality).' },
          { lines: '25', text: 'Cron trigger: every day at 07:30 UTC.' },
          { lines: '34-39', text: 'An endpoint that lists jobs and their next run time — useful for an admin page.' },
          { lines: '42-47', text: '`with TestClient(app)` runs the lifespan, so the scheduler starts; we wait 2.5 s and count runs.' },
        ],
        run: 'pip install apscheduler && python scheduler.py',
        output: `[{'id': 'cleanup', 'next_run': '2026-12-05T19:55:24+00:00'}, {'id': 'daily-report', 'next_run': '2026-12-06T07:30:00+00:00'}]
cleanup job ran
cleanup job ran
cleanup ran 2 times`,
        outputNote: 'Real output with APScheduler 3.11. The next_run timestamps depend on when you run it.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Starting APScheduler in an app that runs with `--workers 4`.',
        why: 'Every worker process runs its own scheduler, so each job runs 4 times.',
        fix: 'Run the scheduler in a single dedicated process, use cron/CronJob/Celery Beat, or protect the job with a distributed lock.',
      },
      {
        mistake: 'Using the deprecated `@app.on_event("startup")` to start the scheduler and forgetting to shut it down.',
        why: 'Threads/jobs may keep running during shutdown or tests.',
        fix: 'Start and stop it in the `lifespan` function.',
      },
      {
        mistake: 'Running long blocking code in an async job.',
        why: 'It blocks the event loop and freezes the API.',
        fix: 'Use a normal `def` job (APScheduler runs it in a thread) or hand the work to a task queue.',
      },
    ],
    bestPractices: [
      'Make scheduled jobs idempotent and log every run (start, end, duration, errors).',
      'Use UTC and explicit timezones.',
      'Prefer one external scheduler that triggers work exactly once in multi-instance deployments.',
      'Alert when a job fails or did not run (heartbeat monitoring).',
    ],
    realWorld:
      'An e-commerce API runs on 4 Kubernetes pods. Instead of APScheduler, a Kubernetes CronJob runs `python -m app.jobs.cancel_unpaid_orders` every 15 minutes using the same Docker image. A separate CronJob triggers a nightly Celery task that recomputes product recommendations.',
    quiz: [
      {
        question: 'Your API runs `uvicorn --workers 3` and starts APScheduler in lifespan with a daily email job. How many emails go out per day?',
        options: ['1', '3', '0', 'It depends on the timezone'],
        answer: 1,
        explanation: 'Each worker process runs the lifespan and its own scheduler, so the job runs 3 times.',
      },
      {
        question: 'What does `CronTrigger(hour=7, minute=30)` mean?',
        options: ['Every 7 hours 30 minutes', 'Every day at 07:30', 'After 7.5 minutes', 'Every 30 minutes between 7 and 8'],
        answer: 1,
        explanation: 'Cron triggers fire at matching wall-clock times.',
      },
      {
        question: 'Where should you start and stop an in-process scheduler in modern FastAPI?',
        options: ['Inside each endpoint', 'In the lifespan function', 'In a middleware', 'In the Pydantic model'],
        answer: 1,
        explanation: 'lifespan is the place for startup/shutdown resources.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'sending-emails',
    moduleId: 'm14',
    groupId: 'm14-background',
    title: 'Sending Emails',
    summary: 'Send transactional emails via SMTP (aiosmtplib) or a provider API, in the background, and test it with mocks instead of real emails.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['background-tasks', 'python-environment-variables'],
    related: ['celery-task-queues', 'mocking-in-tests', 'external-api-integrations'],
    keywords: ['email', 'smtp', 'aiosmtplib', 'smtplib', 'sendgrid', 'postmark', 'ses', 'welcome email', 'EmailMessage'],
    learningObjectives: [
      'Build an email with the standard `email.message.EmailMessage` class',
      'Send it with aiosmtplib (async SMTP) using credentials from environment variables',
      'Send it after the response with BackgroundTasks',
      'Test the flow without sending real emails by mocking the send function',
    ],
    what:
      '**Transactional emails** are emails triggered by something a user did: welcome, password reset, order confirmation.\n\nTwo ways to send them from Python:\n- **SMTP** (Simple Mail Transfer Protocol): the standard protocol mail servers speak. Python has `smtplib` (blocking) and the `aiosmtplib` package (async).\n- **Provider HTTP API**: services like Amazon SES, SendGrid, Postmark, Mailgun or Resend offer a REST API (`POST /email`) and handle deliverability (spam reputation, bounces). You call it with `httpx`.',
    why:
      'Email is how apps reach users outside the app: verify an address, reset a password, deliver a receipt. Doing it wrong means slow endpoints (SMTP can take seconds), leaked credentials, or test runs that spam real people.',
    how:
      '1. Read SMTP host/port/username/password (or the provider API key) from **environment variables**.\n2. Build an `EmailMessage` with From, To, Subject and a body.\n3. In the endpoint, save your data, then `background_tasks.add_task(send_email, ...)` so the user does not wait.\n4. `send_email` connects to the SMTP server with TLS, authenticates and sends; errors are logged, not raised to the user.\n5. In tests, **patch** `aiosmtplib.send` with a mock and assert it was called with the right message.',
    when:
      'Any user-facing notification. Use BackgroundTasks for single emails; a task queue for bulk/marketing sends or when you need retries.',
    whenNot:
      'Do not send directly from your own server\'s mail daemon in production (emails land in spam). Do not send emails synchronously inside the request. Never send real emails from automated tests.',
    where:
      'Signup verification, password reset links, receipts, alert notifications, weekly digests.',
    analogy:
      'Posting a letter: you write it (EmailMessage), drop it in the post box (SMTP server / provider) and leave. You do not stand at the box waiting until it arrives.',
    explanation: [
      {
        heading: 'SMTP settings you will see',
        body: '- **Host/port**: e.g. `smtp.sendgrid.net` port `587` with **STARTTLS** (upgrade to encryption), or port `465` with implicit TLS.\n- **Username/password**: often an API key. Store them in env vars / a secrets manager, never in code.\n- Local development: run a fake SMTP inbox such as **Mailpit** (`docker run -p 1025:1025 -p 8025:8025 axllent/mailpit`) and point `SMTP_HOST=localhost`, `SMTP_PORT=1025`. Emails appear in a web UI at `localhost:8025` instead of real inboxes.',
      },
      {
        heading: 'Provider API instead of SMTP',
        body: 'Most providers offer an HTTP API that is simpler and gives better error messages:\n\n```python\nasync def send_via_api(client: httpx.AsyncClient, to: str, subject: str, text: str):\n    r = await client.post(\n        "https://api.provider.example/v1/send",\n        headers={"Authorization": f"Bearer {os.environ[\'EMAIL_API_KEY\']}"},\n        json={"from": "no-reply@example.com", "to": to, "subject": subject, "text": text},\n    )\n    r.raise_for_status()\n```\n\n(The URL and JSON shape differ per provider — check their docs.)',
      },
      {
        heading: 'HTML emails and templates',
        body: 'Use `message.add_alternative(html, subtype="html")` after `set_content(text)` to send both plain text and HTML. Render the HTML with Jinja2 templates (see the templates topic) so emails share a layout.',
      },
    ],
    examples: [
      {
        id: 'email-aiosmtplib',
        title: 'Welcome email with aiosmtplib in a background task',
        language: 'python',
        filename: 'emails.py',
        code: `import logging
import os
from email.message import EmailMessage

import aiosmtplib
from fastapi import BackgroundTasks, FastAPI
from pydantic import BaseModel, EmailStr

logger = logging.getLogger("emails")

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.example.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "apikey")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")  # never hard-code secrets


async def send_email(to: str, subject: str, body: str) -> None:
    message = EmailMessage()
    message["From"] = "Shop <no-reply@example.com>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)  # plain-text body
    try:
        await aiosmtplib.send(
            message,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASSWORD,
            start_tls=True,
            timeout=10,
        )
    except aiosmtplib.SMTPException:
        logger.exception("Could not send email to %s", to)  # never crash the app


class SignupIn(BaseModel):
    email: EmailStr
    name: str


app = FastAPI()


@app.post("/signup", status_code=201)
async def signup(data: SignupIn, background_tasks: BackgroundTasks):
    # ... save the user to the database here ...
    background_tasks.add_task(
        send_email, data.email, "Welcome!", f"Hi {data.name}, thanks for joining."
    )
    return {"message": "Account created, check your inbox"}`,
        lineByLine: [
          { lines: '3', text: '`EmailMessage` from the standard library builds a correct email (headers, encoding).' },
          { lines: '5', text: '`aiosmtplib` is an async SMTP client: `pip install aiosmtplib`.' },
          { lines: '7', text: '`EmailStr` validates the address format (needs `pip install "pydantic[email]"`).' },
          { lines: '11-14', text: 'Connection settings from environment variables, with harmless defaults for development.' },
          { lines: '17-22', text: 'Build the message: sender, recipient, subject, plain-text body.' },
          { lines: '23-34', text: 'Send over STARTTLS with a timeout. Failures are logged, because the user already got their response.' },
          { lines: '45-51', text: 'The endpoint queues the email as a background task and answers 201 immediately.' },
        ],
        executionSteps: [
          '`POST /signup` with `{"email": "ada@example.com", "name": "Ada"}` is validated by `SignupIn`.',
          'The user would be saved; `send_email` is recorded as a background task.',
          'The 201 response is sent.',
          '`send_email` builds the message and talks to the SMTP server (or logs an error).',
        ],
        run: 'SMTP_HOST=localhost SMTP_PORT=1025 fastapi dev emails.py   # with Mailpit running',
      },
      {
        id: 'email-test-mock',
        title: 'Test it without sending anything',
        language: 'python',
        filename: 'test_emails.py',
        description: '`unittest.mock.patch` replaces `aiosmtplib.send` with an `AsyncMock` for the duration of the test. No network, no real email — but we can inspect exactly what would have been sent.',
        code: `from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from emails import app


def test_signup_sends_welcome_email():
    with patch("emails.aiosmtplib.send", new_callable=AsyncMock) as fake_send:
        client = TestClient(app)
        r = client.post("/signup", json={"email": "ada@example.com", "name": "Ada"})

    assert r.status_code == 201
    fake_send.assert_awaited_once()          # the email "was sent" exactly once
    message = fake_send.await_args.args[0]   # the EmailMessage we built
    assert message["To"] == "ada@example.com"
    assert message["Subject"] == "Welcome!"
    assert "Hi Ada" in message.get_content()`,
        lineByLine: [
          { lines: '9', text: 'Patch the name where it is *used* (`emails.aiosmtplib.send`). `AsyncMock` because the real function is awaited.' },
          { lines: '10-11', text: 'TestClient runs the request and waits for the background task, so the mock has been called when this returns.' },
          { lines: '14-18', text: 'Assert it was awaited once and inspect the EmailMessage argument.' },
        ],
        run: 'pytest test_emails.py -v',
        output: `test_emails.py::test_signup_sends_welcome_email PASSED                   [100%]

============================== 1 passed in 0.29s ===============================`,
        outputNote: 'Real pytest output (header lines trimmed). Timing will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Hard-coding the SMTP password or API key in the source code.',
        why: 'It ends up in git history and logs; anyone with repo access can send email as you.',
        fix: 'Read it from environment variables or a secrets manager.',
      },
      {
        mistake: 'Sending the email inside the request before returning.',
        why: 'The user waits seconds; if SMTP is down the signup fails with 500.',
        fix: 'Send in a background task (or a queue) and log failures.',
      },
      {
        mistake: 'Tests that send real emails.',
        why: 'Slow, flaky, costs money and spams real addresses.',
        fix: 'Mock the send function, or point tests at Mailpit.',
      },
    ],
    bestPractices: [
      'Use a reputable provider (SES, Postmark, SendGrid…) with SPF/DKIM configured for your domain.',
      'Always send plain text (and optionally HTML).',
      'Put secrets in env vars; use Mailpit locally; mock in tests.',
      'Use a task queue with retries for important or bulk emails.',
    ],
    realWorld:
      'A password-reset endpoint creates a one-time token, stores its hash, and queues an email with the reset link. In development the team uses Mailpit to see emails in the browser; in production the same code points at Amazon SES via environment variables.',
    quiz: [
      {
        question: 'Why patch `emails.aiosmtplib.send` with an `AsyncMock` in tests?',
        options: ['To make emails faster', 'Because the real function is awaited and we must not send real email', 'Because aiosmtplib does not work in tests', 'To encrypt the email'],
        answer: 1,
        explanation: 'AsyncMock can be awaited and records the call, so you can assert on it without touching the network.',
      },
      {
        question: 'Where should SMTP credentials live?',
        options: ['In the Python source', 'In environment variables / a secrets manager', 'In the email subject', 'In the OpenAPI docs'],
        answer: 1,
        explanation: 'Secrets never belong in code.',
      },
      {
        question: 'Port 587 with `start_tls=True` means…',
        options: ['No encryption', 'The connection starts plain and is upgraded to TLS', 'UDP transport', 'Email is sent over HTTP'],
        answer: 1,
        explanation: 'STARTTLS upgrades a plain connection to an encrypted one.',
      },
    ],
  },
];
