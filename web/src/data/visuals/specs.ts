/**
 * Built-in process visualizations referenced by `{ type: 'custom', component: '...' }`.
 * The ones expressible as sequences/pipelines are defined here as data;
 * the rest are hand-built interactive components (see components/visuals/custom).
 */
import type { PipelineVisual, SequenceVisual } from '../../types/content';

export const SPEC_VISUALS: Record<string, SequenceVisual | PipelineVisual> = {
  'request-response': {
    type: 'sequence',
    title: 'The HTTP request–response cycle',
    caption: 'What happens between clicking “Show my orders” and seeing them on screen.',
    actors: [
      { id: 'user', label: 'User', icon: 'User', color: 'slate' },
      { id: 'fe', label: 'Frontend (browser)', icon: 'Monitor', color: 'sky' },
      { id: 'be', label: 'Backend server', icon: 'Server', color: 'emerald' },
      { id: 'db', label: 'Database', icon: 'Database', color: 'orange' },
    ],
    steps: [
      { from: 'user', to: 'fe', label: 'clicks “My orders”', detail: 'The user interacts with the **frontend** — the part of the app that runs in their browser. A click is just an event; nothing has reached the server yet.' },
      { from: 'fe', to: 'be', label: 'GET /orders', detail: 'JavaScript in the page builds an **HTTP request**: a method (`GET`), a path (`/orders`), **headers** (e.g. who you are) and sometimes a **body**. It travels over the internet to the backend’s address and **port**.', payload: 'GET /orders HTTP/1.1\nHost: api.shop.com\nAuthorization: Bearer eyJhbGciOi...\nAccept: application/json' },
      { from: 'be', to: 'be', label: 'route + validate', detail: 'The backend server receives the text of the request, finds the function registered for `GET /orders` (**routing**), and checks the input is valid and the user is allowed (**validation**, **authentication**).' },
      { from: 'be', to: 'db', label: 'SELECT … WHERE user_id = 7', detail: 'To answer, the backend needs data it keeps permanently, so it asks the **database**.' },
      { from: 'db', to: 'be', label: '3 rows', detail: 'The database returns the matching rows. The backend turns them into Python objects and then into **JSON** — a text format both sides understand.' },
      { from: 'be', to: 'fe', label: '200 OK + JSON', detail: 'The backend sends an **HTTP response**: a **status code** (`200` means success), headers (`Content-Type: application/json`) and the body.', payload: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n[{"id": 101, "total": 49.99}, …]' },
      { from: 'fe', to: 'user', label: 'renders the list', detail: 'The frontend parses the JSON and updates the page. The user sees their orders — usually within a few hundred milliseconds for the whole round trip.' },
    ],
  },

  'fastapi-architecture': {
    type: 'pipeline',
    title: 'Inside a FastAPI application',
    caption: 'Every layer between the network and your Python function.',
    stages: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky', detail: 'A browser, mobile app, another service or `curl` sends raw HTTP bytes to your server’s host and port.', output: 'POST /items HTTP/1.1\n{"name": "Pen", "price": 2.5}' },
      { id: 'uvicorn', label: 'Uvicorn', icon: 'Server', color: 'emerald', detail: '**Uvicorn** is the *web server*. It listens on a port, accepts TCP connections, parses the HTTP bytes and converts them into a Python dictionary called the ASGI **scope**, plus `receive`/`send` functions.', output: "scope = {'type': 'http', 'method': 'POST', 'path': '/items', ...}" },
      { id: 'asgi', label: 'ASGI', icon: 'Cable', color: 'teal', detail: '**ASGI** (Asynchronous Server Gateway Interface) is the *contract* between servers and Python frameworks: the server calls `await app(scope, receive, send)`. Because it is a standard, you can swap Uvicorn for Hypercorn or Granian without changing your code.' },
      { id: 'fastapi', label: 'FastAPI app', icon: 'Zap', color: 'emerald', detail: 'Your `app = FastAPI()` object *is* an ASGI application. FastAPI adds routing by decorators, dependency injection, validation and automatic docs on top of Starlette.' },
      { id: 'starlette', label: 'Starlette', icon: 'Route', color: 'violet', detail: '**Starlette** (the toolkit FastAPI is built on) runs middleware, matches the path to a route and provides the `Request`/`Response` classes, WebSockets, background tasks and the test client.' },
      { id: 'pydantic', label: 'Pydantic', icon: 'ShieldCheck', color: 'violet', detail: '**Pydantic** reads your type hints and validates/converts the incoming data (path, query, headers, JSON body). Invalid data never reaches your function — FastAPI answers 422 automatically.', output: 'Item(name="Pen", price=2.5)' },
      { id: 'logic', label: 'Your function', icon: 'FunctionSquare', color: 'amber', detail: 'Your *path operation function* runs with clean, typed arguments. This is where your **application logic** lives: talk to a database, call a model, compute something.' },
      { id: 'response', label: 'Response', icon: 'Send', color: 'sky', detail: 'FastAPI converts the return value to JSON (using the `response_model` if you declared one), Starlette builds the HTTP response, and Uvicorn writes the bytes back to the client.', output: 'HTTP/1.1 201 Created\n{"name":"Pen","price":2.5}' },
    ],
  },

  'jwt-auth': {
    type: 'sequence',
    title: 'Login with JWT and calling a protected route',
    caption: 'From typing a password to getting “access granted” (or denied).',
    actors: [
      { id: 'user', label: 'User / Frontend', icon: 'User', color: 'sky' },
      { id: 'api', label: 'FastAPI', icon: 'Zap', color: 'emerald' },
      { id: 'db', label: 'Users table', icon: 'Database', color: 'orange' },
      { id: 'jwt', label: 'JWT signer', icon: 'KeyRound', color: 'rose' },
    ],
    steps: [
      { from: 'user', to: 'api', label: 'POST /token (username, password)', detail: 'The login form sends credentials **once**, as form data, over **HTTPS** so nobody on the network can read them.', payload: 'username=asha&password=s3cret!' },
      { from: 'api', to: 'db', label: 'find user "asha"', detail: '**Credentials validation**: look up the user. If no user exists, stop with 401 — and use the same message as for a wrong password so attackers can’t discover which usernames exist.' },
      { from: 'db', to: 'api', label: 'hashed_password', detail: 'The database never stores the real password, only a **hash** (Argon2/bcrypt) — a one-way scrambled fingerprint.', payload: '$argon2id$v=19$m=65536,t=3,p=4$...' },
      { from: 'api', to: 'api', label: 'verify(password, hash)', detail: '**Password verification**: hash the submitted password with the same salt/settings and compare. Match → identity proven.' },
      { from: 'api', to: 'jwt', label: 'sign {sub, exp}', detail: '**JWT creation**: build a payload with the user id (`sub`) and an expiry (`exp`), then sign it with the server’s secret key. The signature makes the token tamper-proof — change one character and verification fails.', payload: '{"sub": "asha", "role": "user", "exp": 1767225600}' },
      { from: 'api', to: 'user', label: '200 {access_token}', detail: '**Token returned.** The frontend stores it (memory or a secure cookie) and sends it with every later request. The password is no longer needed.', payload: '{"access_token": "eyJhbGciOiJIUzI1NiIs...", "token_type": "bearer"}' },
      { from: 'user', to: 'api', label: 'GET /users/me + Bearer token', detail: '**Protected request.** The token goes in the `Authorization` header.', payload: 'Authorization: Bearer eyJhbGciOiJIUzI1NiIs...' },
      { from: 'api', to: 'jwt', label: 'verify signature + exp', detail: '**Token verification** inside a dependency (`get_current_user`): check the signature with the secret key and that `exp` is in the future. No database lookup is needed to trust the token’s contents.' },
      { from: 'api', to: 'user', label: '200 {username: "asha"}', detail: '**Authorized response.** The route runs with the current user injected. If the token were missing, expired or forged, the dependency would raise **401 Unauthorized**; if valid but lacking the required role, **403 Forbidden**.' },
    ],
  },

  'docker-deploy': {
    type: 'pipeline',
    title: 'From your laptop to production',
    caption: 'The deployment workflow most teams follow.',
    stages: [
      { id: 'local', label: 'Local development', icon: 'Laptop', color: 'sky', detail: 'You write code and run `fastapi dev` with auto-reload, using a `.env` file for local settings. Tests run on your machine.' },
      { id: 'github', label: 'Push to GitHub', icon: 'Github', color: 'slate', detail: '`git push` sends your commits to GitHub. The repository is the single source of truth; secrets are **never** committed.' },
      { id: 'ci', label: 'CI tests', icon: 'FlaskConical', color: 'emerald', detail: '**GitHub Actions** starts a fresh machine, installs dependencies and runs `pytest`. A failing test blocks the deployment — bugs are caught before users see them.' },
      { id: 'build', label: 'Docker build', icon: 'Container', color: 'cyan', detail: 'The `Dockerfile` is turned into an **image**: an immutable package containing Python, your dependencies and your code. The image is pushed to a **registry** (Docker Hub, GHCR, ECR…).', output: 'ghcr.io/you/api:1.4.0' },
      { id: 'deploy', label: 'Cloud deploy', icon: 'Cloud', color: 'violet', detail: 'The platform (Render, Railway, Cloud Run, ECS…) pulls the image and starts **containers** from it, injecting production environment variables and secrets.' },
      { id: 'domain', label: 'Domain + DNS', icon: 'Globe', color: 'amber', detail: 'A DNS record (`A` or `CNAME`) points `api.yourapp.com` at the platform’s load balancer.' },
      { id: 'https', label: 'HTTPS', icon: 'Lock', color: 'emerald', detail: 'A TLS certificate (often automatic via Let’s Encrypt) encrypts traffic. A reverse proxy / load balancer terminates HTTPS and forwards requests to your containers.' },
      { id: 'monitor', label: 'Monitoring', icon: 'Activity', color: 'rose', detail: 'Logs, metrics (latency, error rate), health checks and alerts tell you when something breaks — ideally before users notice.' },
    ],
  },

  'app-startup': {
    type: 'pipeline',
    title: 'What happens when you run `fastapi dev main.py`',
    stages: [
      { id: 'cmd', label: 'You run the command', icon: 'Terminal', color: 'slate', detail: 'The `fastapi` CLI (installed by `fastapi[standard]`) finds `main.py` and the `app` object inside it. `uvicorn main:app --reload` does the same thing explicitly: *module* `main`, *variable* `app`.' },
      { id: 'import', label: 'Python imports main.py', icon: 'FileCode2', color: 'amber', detail: 'Importing the module executes it top to bottom: `app = FastAPI()` creates the application, and each `@app.get(...)` decorator **registers** a route. No request has been handled yet.' },
      { id: 'server', label: 'Uvicorn starts', icon: 'Server', color: 'emerald', detail: 'Uvicorn binds to a **host** and **port** (default `127.0.0.1:8000`) and starts the asyncio **event loop** that will handle connections.', output: 'INFO:     Uvicorn running on http://127.0.0.1:8000' },
      { id: 'lifespan', label: 'Lifespan startup', icon: 'Power', color: 'teal', detail: 'If you defined a `lifespan` function, the code before its `yield` runs now: open database pools, load ML models, read config.', output: 'INFO:     Application startup complete.' },
      { id: 'serve', label: 'Serving requests', icon: 'ArrowLeftRight', color: 'sky', detail: 'The server waits for requests. `/docs` and `/openapi.json` are generated from your routes and type hints.' },
      { id: 'reload', label: 'Auto-reload', icon: 'RefreshCw', color: 'violet', detail: 'In dev mode a file watcher restarts the server when you save a `.py` file. Never use `--reload` in production — it watches files and costs resources.' },
      { id: 'shutdown', label: 'Ctrl+C → shutdown', icon: 'PowerOff', color: 'rose', detail: 'Uvicorn stops accepting connections, finishes in-flight requests and runs the code *after* `yield` in your lifespan (close pools, free memory).' },
    ],
  },

  'crud-database': {
    type: 'sequence',
    title: 'A request that touches the database',
    caption: 'Client → Route → Dependency → Session → ORM → Database → Response',
    actors: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
      { id: 'route', label: 'Route function', icon: 'Route', color: 'emerald' },
      { id: 'dep', label: 'get_db() dependency', icon: 'Puzzle', color: 'pink' },
      { id: 'orm', label: 'Session + ORM', icon: 'Layers', color: 'violet' },
      { id: 'db', label: 'Database', icon: 'Database', color: 'orange' },
    ],
    steps: [
      { from: 'client', to: 'route', label: 'POST /tasks {title}', detail: 'FastAPI matches the route and validates the JSON body into a Pydantic `TaskCreate` schema.', payload: '{"title": "Write report"}' },
      { from: 'route', to: 'dep', label: 'Depends(get_db)', detail: 'Before calling your function, FastAPI runs the `get_db` **dependency**. It opens a new **Session** — a unit of work with the database — and `yield`s it.' },
      { from: 'dep', to: 'route', label: 'session', detail: 'Your function receives the session as an argument. It never creates connections itself; that keeps it simple and testable.' },
      { from: 'route', to: 'orm', label: 'session.add(Task(...)); commit()', detail: 'You work with Python objects. The **ORM** (SQLAlchemy) tracks the new `Task` object and, on `commit()`, translates it into SQL.' },
      { from: 'orm', to: 'db', label: 'INSERT INTO tasks …', detail: 'SQLAlchemy sends the SQL through a pooled connection, inside a **transaction**. Either everything is saved, or nothing is.', payload: "INSERT INTO tasks (title, done) VALUES ('Write report', 0) RETURNING id" },
      { from: 'db', to: 'orm', label: 'id = 1', detail: 'The database stores the row and returns the generated primary key. `session.refresh(task)` loads it into the object.' },
      { from: 'route', to: 'client', label: '201 {id, title, done}', detail: 'The route returns the ORM object; the `response_model` (with `from_attributes=True`) converts it to JSON.', payload: '{"id": 1, "title": "Write report", "done": false}' },
      { from: 'dep', to: 'dep', label: 'finally: session.close()', detail: 'After the response is produced, the code after `yield` in `get_db` runs and closes the session, returning the connection to the pool — even if an error happened.' },
    ],
  },

  'lifespan-model-loading': {
    type: 'sequence',
    title: 'Load the model once, share it with every request',
    caption: 'App starts → lifespan → model loads → API ready → many requests reuse the same model.',
    actors: [
      { id: 'server', label: 'Uvicorn', icon: 'Server', color: 'emerald' },
      { id: 'lifespan', label: 'lifespan()', icon: 'Power', color: 'teal' },
      { id: 'disk', label: 'models/model.joblib', icon: 'HardDrive', color: 'orange' },
      { id: 'app', label: 'app.state.model', icon: 'BrainCircuit', color: 'violet' },
      { id: 'clients', label: 'Clients', icon: 'Users', color: 'sky' },
    ],
    steps: [
      { from: 'server', to: 'lifespan', label: 'startup', detail: 'Before accepting any request, the server enters your `lifespan` async context manager.' },
      { from: 'lifespan', to: 'disk', label: 'joblib.load(path)', detail: 'Loading a model means reading a file and rebuilding Python objects — often **hundreds of milliseconds to seconds**, and lots of memory. Doing it once here, not per request, is the whole point.' },
      { from: 'disk', to: 'app', label: 'pipeline object', detail: 'The fitted pipeline (preprocessing + model) is stored on `app.state` (or a dict) so every request can reach it.' },
      { from: 'lifespan', to: 'server', label: 'yield → ready', detail: 'The code before `yield` finished, so the server reports “Application startup complete” and starts accepting traffic. A readiness probe can now succeed.' },
      { from: 'clients', to: 'app', label: 'POST /predict ×1000', detail: 'Many requests arrive. Each handler reads `request.app.state.model` and calls `predict()` — the model is **shared**, never reloaded.' },
      { from: 'app', to: 'clients', label: 'predictions in ms', detail: 'Inference with an already-loaded scikit-learn model typically takes milliseconds.' },
      { from: 'server', to: 'lifespan', label: 'shutdown → after yield', detail: 'On shutdown the code after `yield` runs: release the model, close connections. Note: with `--workers 4`, **each worker process** runs lifespan and holds its own copy of the model in memory.' },
    ],
  },

  'background-tasks': {
    type: 'sequence',
    title: 'Responding first, working afterwards',
    caption: 'BackgroundTasks run after the response is sent — the user doesn’t wait.',
    actors: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
      { id: 'route', label: 'POST /signup', icon: 'Route', color: 'emerald' },
      { id: 'bg', label: 'BackgroundTasks', icon: 'Clock', color: 'violet' },
      { id: 'email', label: 'Email service', icon: 'Mail', color: 'amber' },
    ],
    steps: [
      { from: 'client', to: 'route', label: 'POST /signup', detail: 'A user signs up. Saving the user is fast; sending the welcome email takes ~1–2 s.' },
      { from: 'route', to: 'bg', label: 'add_task(send_welcome, email)', detail: 'Instead of sending the email now, the route **schedules** it with `background_tasks.add_task(...)`. Nothing runs yet.' },
      { from: 'route', to: 'client', label: '201 Created (fast!)', detail: 'The response is sent immediately. The user sees “Account created” without waiting for the email.' },
      { from: 'bg', to: 'email', label: 'send_welcome(...)', detail: 'Only **after** the response is sent does Starlette run the task, in the same process. Sync functions run in the threadpool; async ones on the event loop.' },
      { from: 'email', to: 'bg', label: 'sent', detail: 'Limitations: if the process crashes or restarts, the task is lost; there are no retries or result tracking. For heavy or critical jobs use a task queue (Celery, ARQ, RQ) with a separate worker.' },
    ],
  },

  websocket: {
    type: 'sequence',
    title: 'A WebSocket conversation',
    caption: 'One long-lived, two-way connection instead of many request/response pairs.',
    actors: [
      { id: 'browser', label: 'Browser', icon: 'Monitor', color: 'sky' },
      { id: 'server', label: 'FastAPI /ws', icon: 'Zap', color: 'emerald' },
    ],
    steps: [
      { from: 'browser', to: 'server', label: 'GET /ws Upgrade: websocket', detail: 'The connection starts as a normal HTTP request asking to **upgrade** the protocol.', payload: 'GET /ws HTTP/1.1\nUpgrade: websocket\nConnection: Upgrade' },
      { from: 'server', to: 'browser', label: '101 Switching Protocols', detail: '`await websocket.accept()` completes the handshake. From now on the TCP connection stays open.' },
      { from: 'browser', to: 'server', label: 'send_text("hello")', detail: 'Either side can send a message at any time — no new request needed.' },
      { from: 'server', to: 'browser', label: 'send_text("echo: hello")', detail: 'The server loop `while True: data = await websocket.receive_text()` handles each message as it arrives.' },
      { from: 'server', to: 'browser', label: 'push: "new order!"', detail: 'The server can **push** data without being asked — ideal for chat, live dashboards, real-time predictions and notifications.' },
      { from: 'browser', to: 'server', label: 'close', detail: 'When the client disconnects, `receive_text()` raises `WebSocketDisconnect`; catch it to clean up (remove the client from a connection manager).' },
    ],
  },

  'error-flow': {
    type: 'sequence',
    title: 'How an error travels through FastAPI',
    caption: 'Three different failures and who turns them into a response.',
    actors: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
      { id: 'validation', label: 'Validation (Pydantic)', icon: 'ShieldCheck', color: 'violet' },
      { id: 'route', label: 'Your route', icon: 'FunctionSquare', color: 'amber' },
      { id: 'handlers', label: 'Exception handlers', icon: 'LifeBuoy', color: 'rose' },
    ],
    steps: [
      { from: 'client', to: 'validation', label: 'GET /items/abc', detail: 'The path expects an integer.' },
      { from: 'validation', to: 'handlers', label: 'RequestValidationError', detail: 'Validation fails **before** your function runs. FastAPI raises `RequestValidationError`.', error: true },
      { from: 'handlers', to: 'client', label: '422 {detail: [...]}', detail: 'The default handler converts it to a 422 response listing every problem. You can override it with `@app.exception_handler(RequestValidationError)`.', error: true },
      { from: 'client', to: 'route', label: 'GET /items/999', detail: 'Valid input, but item 999 doesn’t exist.' },
      { from: 'route', to: 'handlers', label: 'raise HTTPException(404)', detail: 'Your code raises `HTTPException`. Execution of the function stops immediately.', error: true },
      { from: 'handlers', to: 'client', label: '404 {detail: "Item not found"}', detail: 'The HTTPException handler turns it into JSON with the status code you chose.', error: true },
      { from: 'client', to: 'route', label: 'GET /items/1', detail: 'A bug in your code divides by zero.' },
      { from: 'route', to: 'handlers', label: 'ZeroDivisionError', detail: 'An **unexpected** exception. If you registered a catch-all handler it runs; otherwise Starlette’s ServerErrorMiddleware handles it.', error: true },
      { from: 'handlers', to: 'client', label: '500 Internal Server Error', detail: 'The client gets a generic 500 (never the traceback in production); the full traceback goes to your **logs** for debugging.', error: true },
    ],
  },
};
