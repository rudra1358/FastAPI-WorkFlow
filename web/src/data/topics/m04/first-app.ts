import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'create-main-py',
    moduleId: 'm04',
    groupId: 'm04-first-app',
    title: 'Creating main.py',
    summary: 'Create the Python file that holds your FastAPI application — the entry point the server will import.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['install-fastapi'],
    related: ['fastapi-app-object', 'first-endpoint', 'project-structure'],
    keywords: ['main.py', 'entry point', 'new file', 'touch', 'New-Item'],
    learningObjectives: [
      'Create main.py from the terminal or editor',
      'Understand why the file name matters for running the server',
    ],
    what:
      '`main.py` is a normal Python file (a *module*) in your project root. By convention it contains the FastAPI `app` object, so it is the **entry point** — the file the server imports first.',
    why:
      'The server needs to know where your app lives. `fastapi dev main.py` and `uvicorn main:app` both point at this file. Using the conventional name means tools and teammates find it immediately.',
    how:
      'Create an empty file named `main.py` in the project folder (from the terminal or your editor), then paste in the minimal app shown below. Python file names become module names: `main.py` → module `main`.',
    when:
      'At the start of a project. Later (Module 7) you will move to an `app/` package with `app/main.py`, routers and more files.',
    where:
      'Nearly every FastAPI tutorial and small service has a `main.py` at the root (or `app/main.py` in larger projects).',
    analogy:
      'main.py is the front door of your house: visitors (the server) always enter here first, and from there they can reach every other room (module).',
    explanation: [
      {
        heading: 'File-name rules',
        body: '- Use lowercase letters, numbers and underscores: `main.py`, `app_main.py`.\n- Do **not** name files after libraries: `fastapi.py`, `pydantic.py`, `uvicorn.py` will shadow the real packages.\n- No spaces or hyphens in Python module names (`my-app.py` cannot be imported as a module).',
      },
    ],
    syntax: 'Windows (PowerShell):  New-Item main.py\nWindows (cmd):         type nul > main.py\nmacOS/Linux:           touch main.py',
    examples: [
      {
        id: 'create-main-commands',
        title: 'Create the file from the terminal',
        language: 'powershell',
        description: 'Windows PowerShell version; the macOS/Linux equivalent is `touch main.py`. You can also just create it in VS Code (File → New File).',
        code: `New-Item main.py
code main.py   # open it in VS Code`,
        outputNote: 'Illustrative — New-Item prints a short table describing the new empty file.',
      },
      {
        id: 'create-main-content',
        title: 'Minimal content of main.py',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI!"}`,
        lineByLine: [
          { lines: '1', text: 'Import the FastAPI class from the installed package.' },
          { lines: '3', text: 'Create the application object (next topic).' },
          { lines: '6-8', text: 'Your first endpoint (explained in “Creating the First Endpoint”).' },
        ],
        run: 'fastapi dev main.py',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saving as `main.py.txt` (Windows hides known extensions).',
        why: 'The server cannot find `main.py`.',
        fix: 'Enable “File name extensions” in Explorer’s View menu, or create the file from the terminal/editor.',
      },
      {
        mistake: 'Naming it `fastapi.py`.',
        why: '`from fastapi import FastAPI` imports your own file → `ImportError: cannot import name \'FastAPI\'`.',
        fix: 'Rename to `main.py` and delete any `__pycache__` folder.',
      },
    ],
    bestPractices: [
      'Keep main.py small: create the app and include routers; put logic in other modules as the project grows.',
      'Save files as UTF-8.',
    ],
    realWorld:
      'In a production repository you will often see `app/main.py` that only creates the app, adds middleware, and includes routers from `app/routers/*.py` — the same idea, scaled up.',
    quiz: [
      {
        question: 'What module name does `main.py` become?',
        options: ['main.py', 'main', 'Main', 'app'],
        answer: 1,
        explanation: 'The module name is the file name without .py.',
      },
      {
        question: 'Why is `fastapi.py` a bad file name?',
        options: ['Too long', 'It shadows the fastapi library', 'Windows forbids it', 'It is reserved by Uvicorn'],
        answer: 1,
        explanation: 'Python would import your file instead of the library.',
      },
      {
        question: 'Which command creates an empty file on macOS/Linux?',
        options: ['mkdir main.py', 'touch main.py', 'cd main.py', 'pip main.py'],
        answer: 1,
        explanation: 'touch creates the file if it does not exist.',
      },
    ],
  },
  {
    id: 'fastapi-app-object',
    moduleId: 'm04',
    groupId: 'm04-first-app',
    title: 'Understanding app = FastAPI()',
    summary: 'The FastAPI instance is your whole application: it stores routes, settings and docs, and it is the ASGI callable the server runs.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['create-main-py', 'python-classes-oop'],
    related: ['first-endpoint', 'how-fastapi-works', 'automatic-docs', 'application-factory'],
    keywords: ['FastAPI()', 'app instance', 'application object', 'title', 'version'],
    learningObjectives: [
      'Explain what the `app` object is and what it stores',
      'Pass common constructor options (title, description, version)',
      'Explain why the variable name matters for `uvicorn main:app`',
    ],
    what:
      '`app = FastAPI()` creates an **instance** (an object) of the `FastAPI` class and stores it in the variable `app`. This object *is* your application. It holds:\n- the list of **routes** (added by `@app.get`, `@app.post`, …),\n- **settings** such as title, version and docs URLs,\n- middleware, exception handlers and state.\n\nIt is also an **ASGI callable**, so Uvicorn can call it for each request.',
    why:
      'Everything needs one central place to register routes and configuration. Decorators like `@app.get("/")` are *methods of this object* — that is how your functions get attached to the app.',
    how:
      '1. Python runs `main.py` top to bottom when it is imported.\n2. `FastAPI(...)` builds an empty app (plus the built-in docs routes).\n3. Each `@app.get(...)` decorator adds a route to `app.routes`.\n4. Uvicorn imports `main`, reads the attribute `app`, and calls it for every request.',
    when:
      'Exactly once per application. Larger projects split routes across files with `APIRouter` but still have one `FastAPI()` object.',
    whenNot:
      'Do not create a new `FastAPI()` in every file — routes registered on another instance will not be served. Use `APIRouter` (Module 7).',
    where:
      'Top of every FastAPI entry file. In bigger apps it is often created by a function (`create_app()`, the “application factory” pattern).',
    analogy:
      'The `app` object is the switchboard of an office: every phone line (route) is plugged into it, and the operator (Uvicorn) connects incoming calls through it.',
    explanation: [
      {
        heading: 'Useful constructor options',
        body: '- `title`, `description`, `version` — shown in the docs.\n- `docs_url`, `redoc_url`, `openapi_url` — move or disable the docs.\n- `lifespan` — startup/shutdown logic (Module 14).\n- `root_path` — when running behind a proxy under a sub-path.',
      },
      {
        heading: 'The name `app` is a convention, not a rule',
        body: 'If you write `api = FastAPI()`, run it with `uvicorn main:api`. `fastapi dev` auto-detects common names (`app`, `api`) in the file.',
      },
    ],
    syntax: 'app = FastAPI(title="My API", description="...", version="0.1.0")',
    examples: [
      {
        id: 'app-object-inspect',
        title: 'Configure and inspect the app object',
        language: 'python',
        filename: 'main.py',
        description: 'Create an app with metadata, add one route, and print what the object contains.',
        code: `from fastapi import FastAPI

app = FastAPI(
    title="Todo API",
    description="My first FastAPI project.",
    version="0.1.0",
)


@app.get("/")
def read_root():
    return {"app": app.title, "version": app.version}


print(type(app))
print(app.title, app.version)
print(app.docs_url, app.redoc_url, app.openapi_url)
print([route.path for route in app.routes])
print(callable(app))`,
        lineByLine: [
          { lines: '3-7', text: 'Create the app with metadata shown on the docs page.' },
          { lines: '10-12', text: 'A route registered on this app object; it can read the app’s own settings.' },
          { lines: '15-19', text: 'Inspect the object: its class, settings, registered routes, and that it can be called (ASGI).' },
        ],
        run: 'python main.py',
        output: `<class 'fastapi.applications.FastAPI'>
Todo API 0.1.0
/docs /redoc /openapi.json
['/openapi.json', '/docs', '/docs/oauth2-redirect', '/redoc', '/']
True`,
        outputNote: 'Real output (FastAPI 0.165). GET / on this app returns {"app":"Todo API","version":"0.1.0"}.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`Attribute "app" not found in module "main"`.',
        why: 'The variable has a different name (e.g. `api`) or was never created at module level.',
        fix: 'Match the command to the name: `uvicorn main:api`, or rename the variable to `app`.',
      },
      {
        mistake: 'Creating the app inside an `if __name__ == "__main__":` block.',
        why: 'When Uvicorn imports the module, that block does not run, so there is no `app`.',
        fix: 'Create `app` at the top level of the module.',
      },
    ],
    bestPractices: [
      'One FastAPI instance per service; split routes with APIRouter.',
      'Set title/description/version from the start — your docs look professional immediately.',
    ],
    realWorld:
      'A payments service creates `app = FastAPI(title="Payments API", version=settings.version, docs_url=None if settings.is_prod else "/docs")`, hiding docs in production while keeping them in staging.',
    quiz: [
      {
        question: 'What is `app` in `app = FastAPI()`?',
        options: ['A function', 'An instance of the FastAPI class — the application', 'A module', 'A string'],
        answer: 1,
        explanation: 'It is the object that stores routes and settings.',
      },
      {
        question: 'You wrote `api = FastAPI()` in main.py. Correct Uvicorn command?',
        options: ['uvicorn main:app', 'uvicorn main:api', 'uvicorn api:main', 'uvicorn main.py'],
        answer: 1,
        explanation: 'module:variable.',
      },
      {
        question: 'Where do routes added by `@app.get` go?',
        options: ['A database', '`app.routes`', 'A file', 'Uvicorn’s config'],
        answer: 1,
        explanation: 'The app object keeps a list of routes.',
      },
    ],
  },
  {
    id: 'first-endpoint',
    moduleId: 'm04',
    groupId: 'm04-first-app',
    title: 'Creating the First Endpoint',
    summary: 'Use @app.get("/") on a function that returns a dict — FastAPI turns it into a JSON endpoint.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['fastapi-app-object', 'python-decorators', 'what-is-an-endpoint'],
    related: ['run-dev-server', 'get-requests', 'path-parameters', 'fastapi-endpoints'],
    keywords: ['first endpoint', 'hello world', '@app.get', 'path operation', 'route'],
    learningObjectives: [
      'Write a GET endpoint with a decorator',
      'Explain what happens to the returned dict',
      'Add a second endpoint with a path and query parameter',
    ],
    what:
      'An **endpoint** (FastAPI calls it a *path operation*) is a combination of an HTTP **method** (GET, POST, …) and a **path** (`/`, `/items/5`) handled by one Python function.\n\n`@app.get("/")` is a *decorator*: it registers the function below it as the handler for `GET /`.',
    why:
      'This is the smallest unit of an API. Every feature you build later — users, orders, predictions — is a set of endpoints like this one.',
    how:
      '1. `@app.get("/")` tells the app: “when a GET request for `/` arrives, call `read_root`”.\n2. The function returns a Python dict.\n3. FastAPI converts it to JSON, sets `content-type: application/json` and status 200.\n4. Requests for other paths get 404; other methods on `/` get 405.',
    when:
      'Your first step in any new app — a root or health endpoint is a quick way to check that the server runs.',
    where:
      'Many real services keep a `GET /` or `GET /health` endpoint that returns a small JSON status for load balancers and monitoring.',
    analogy:
      'An endpoint is a labelled counter at a post office: “Parcels – GET /”. Each counter has one clerk (function) who knows how to handle that request.',
    explanation: [
      {
        heading: 'Anatomy',
        body: '```text\n@app.get("/items/{item_id}")      ← method + path\ndef read_item(item_id: int, q: str | None = None):   ← handler with typed params\n    return {"item_id": item_id, "q": q}            ← dict → JSON\n```',
      },
      {
        heading: 'def or async def?',
        body: 'Both work. Use plain `def` until you learn async (Module 13); FastAPI runs it in a thread pool so it does not block the server.',
      },
    ],
    syntax: '@app.get("/path")\ndef function_name():\n    return {"key": "value"}',
    examples: [
      {
        id: 'first-endpoint-app',
        title: 'Root endpoint + an item endpoint',
        language: 'python',
        filename: 'main.py',
        description: 'The classic first FastAPI app from the official tutorial, slightly simplified.',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI!"}


@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "q": q}`,
        lineByLine: [
          { lines: '6-8', text: 'GET / → returns a greeting dict.' },
          { lines: '11', text: '`{item_id}` is a path parameter (Module 5).' },
          { lines: '12', text: '`item_id: int` is converted/validated; `q` is an optional query parameter (default None).' },
          { lines: '13', text: 'Both values go back in the JSON. `None` becomes `null`.' },
        ],
        executionSteps: [
          'GET / → route matched → read_root() → {"message": ...} → 200.',
          'GET /items/5?q=pen → item_id="5" converted to 5, q="pen" → 200.',
          'GET /items/five → conversion fails → 422.',
          'POST / → path exists but only GET is registered → 405.',
          'GET /missing → no route → 404.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /\nGET /items/5\nGET /items/5?q=pen\nGET /items/five\nPOST /\nGET /missing',
        output: `GET /               → 200 {"message":"Hello, FastAPI!"}
GET /items/5        → 200 {"item_id":5,"q":null}
GET /items/5?q=pen  → 200 {"item_id":5,"q":"pen"}
GET /items/five     → 422 {"detail":[{"type":"int_parsing","loc":["path","item_id"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"five"}]}
POST /              → 405 {"detail":"Method Not Allowed"}
GET /missing        → 404 {"detail":"Not Found"}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting the `@` or writing `@app.get` without parentheses/path.',
        why: 'The function is never registered → 404.',
        fix: 'Write `@app.get("/path")` directly above the function.',
      },
      {
        mistake: 'Two functions with the same name.',
        why: 'The second definition replaces the first Python name; operation IDs in the docs clash and warnings appear.',
        fix: 'Give every endpoint function a unique, descriptive name.',
      },
      {
        mistake: 'Returning non-JSON-friendly objects (e.g. a file handle or custom class).',
        why: 'FastAPI cannot serialise them → 500 error.',
        fix: 'Return dicts, lists, Pydantic models or a Response class.',
      },
    ],
    bestPractices: [
      'Name handlers after what they do: `read_root`, `read_item`, `create_user`.',
      'Return dicts/models, not strings of JSON.',
      'Add a simple health endpoint to every service.',
    ],
    realWorld:
      'Kubernetes checks `GET /health` on each FastAPI pod every few seconds; if it stops returning 200, the pod is restarted automatically.',
    quiz: [
      {
        question: 'What does `@app.get("/")` do?',
        options: ['Runs the function immediately', 'Registers the function as the handler for GET /', 'Sends a GET request', 'Creates the app'],
        answer: 1,
        explanation: 'Decorators register; the function runs later when a request arrives.',
      },
      {
        question: 'What status does `POST /` get when only `@app.get("/")` exists?',
        options: ['200', '404', '405', '422'],
        answer: 2,
        explanation: '405 Method Not Allowed: the path exists, the method does not.',
      },
      {
        question: 'A handler returns `{"q": None}`. What JSON is sent?',
        options: ['{"q": None}', '{"q": null}', '{}', '{"q": ""}'],
        answer: 1,
        explanation: 'Python None becomes JSON null.',
      },
    ],
    challenge: {
      title: 'Add a /health endpoint',
      description: 'Add `GET /health` returning `{"status": "ok"}` to your first app.',
      hints: ['Copy the read_root pattern.', 'Use a unique function name.'],
      solution: `@app.get("/health")
def health():
    return {"status": "ok"}`,
    },
  },
  {
    id: 'run-dev-server',
    moduleId: 'm04',
    groupId: 'm04-run',
    title: 'Running the Development Server',
    summary: 'Start your app with `fastapi dev main.py` or `uvicorn main:app --reload`, and read what the terminal tells you.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['first-endpoint', 'uvicorn'],
    related: ['host-and-port', 'auto-reload', 'access-localhost', 'production-servers'],
    keywords: ['fastapi dev', 'uvicorn main:app', '--reload', 'fastapi run', 'start server'],
    learningObjectives: [
      'Run the app with both `fastapi dev` and `uvicorn main:app --reload`',
      'Explain the `main:app` import string',
      'Know the difference between `fastapi dev` and `fastapi run`',
    ],
    what:
      'The **development server** is Uvicorn running your app on your own computer with developer-friendly settings (auto-reload, listening only locally). Two ways to start it:\n- `fastapi dev main.py` — the FastAPI CLI (recommended, comes with `fastapi[standard]`).\n- `uvicorn main:app --reload` — call Uvicorn directly.',
    why:
      'Your code only becomes a reachable API when a server runs it. During development you want it to restart automatically on every save and to be reachable only from your machine.',
    how:
      '**`fastapi dev main.py`** finds the `app` object in `main.py`, then starts Uvicorn with `--reload` on `127.0.0.1:8000`.\n\n**`uvicorn main:app --reload`** — the import string `main:app` means: *import the module `main` (file `main.py`) and use the attribute `app` inside it*. For `app/main.py` it becomes `app.main:app`.\n\n**`fastapi run main.py`** is the production variant: no reload, listens on `0.0.0.0` (all interfaces).\n\nStop the server with **CTRL+C**.',
    when:
      'Every time you work on the API locally.',
    whenNot:
      'Never use `fastapi dev` / `--reload` in production — use `fastapi run` or Uvicorn with workers (Module 16).',
    where:
      'Local development, coding sessions, live demos.',
    analogy:
      'Like running a play in rehearsal mode: the director (reloader) restarts the scene every time the script changes, and the doors are closed to the public (127.0.0.1).',
    explanation: [
      {
        heading: 'fastapi dev vs uvicorn --reload vs fastapi run',
        body: '- `fastapi dev main.py` — reload ON, host `127.0.0.1`, port 8000, finds `app` automatically.\n- `uvicorn main:app --reload` — the same behaviour, more explicit; works without fastapi-cli.\n- `fastapi run main.py` — reload OFF, host `0.0.0.0`, for production/containers.\n\nAll three accept `--port` and `--host`.',
      },
    ],
    syntax: 'fastapi dev main.py\nuvicorn main:app --reload\nfastapi run main.py          # production mode',
    examples: [
      {
        id: 'fastapi-dev-output',
        title: '`fastapi dev main.py` (Windows PowerShell, cmd, macOS, Linux)',
        language: 'bash',
        description: 'Run inside the activated venv, in the folder containing main.py. Then open http://127.0.0.1:8000 in a browser.',
        code: 'fastapi dev main.py',
        output: ` ⚡️ Starting FastAPI in development mode

 🐍 Using import string: main:app

 🌐 Server started at http://127.0.0.1:8000
    Documentation at http://127.0.0.1:8000/docs

  Logs:

INFO:     Will watch for changes in these directories: ['/home/asha/code/fastapi-demo']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [2018] using WatchFiles
INFO:     Started server process [2023]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     127.0.0.1:41020 - "GET / HTTP/1.1" 200 OK`,
        outputNote: 'Real output from FastAPI CLI 0.0.34 (folder path shortened; it was captured on another port and shown as 8000). In an interactive terminal the header is colourful and boxed. On Windows the watched path looks like C:\\Users\\...\\fastapi-demo.',
      },
      {
        id: 'uvicorn-reload-output',
        title: '`uvicorn main:app --reload`',
        language: 'bash',
        code: 'uvicorn main:app --reload',
        output: `INFO:     Will watch for changes in these directories: ['/home/asha/code/fastapi-demo']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [2310] using WatchFiles
INFO:     Started server process [2312]
INFO:     Waiting for application startup.
INFO:     Application startup complete.`,
        outputNote: 'Real Uvicorn 0.55 output (path shortened). Process ids will differ.',
      },
      {
        id: 'fastapi-run-output',
        title: '`fastapi run main.py` (production mode, for comparison)',
        language: 'bash',
        code: 'fastapi run main.py',
        output: ` ⚡️ Starting FastAPI in production mode

 🐍 Using import string: main:app

 🌐 Server started at http://0.0.0.0:8000
    Documentation at http://0.0.0.0:8000/docs

  Logs:

INFO:     Started server process [29214]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)`,
        outputNote: 'Real output (captured on another port, shown as 8000). Notice: no reloader, and host 0.0.0.0.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`ERROR: Error loading ASGI app. Could not import module "main".`',
        why: 'You are not in the folder containing main.py, or the file name is different.',
        fix: '`cd` into the project folder; check `dir` / `ls` shows main.py.',
      },
      {
        mistake: '`ERROR: Error loading ASGI app. Attribute "ap" not found in module "main".`',
        why: 'The part after the colon must be the exact variable name.',
        fix: '`uvicorn main:app`.',
      },
      {
        mistake: '`uvicorn main.py` (with .py).',
        why: 'Uvicorn expects a module import string, not a file path.',
        fix: '`uvicorn main:app` (fastapi dev, by contrast, takes the file path `main.py`).',
      },
      {
        mistake: '`fastapi: command not found` / not recognized.',
        why: 'fastapi-cli is not installed in the active venv, or the venv is not activated.',
        fix: 'Activate the venv; `pip install "fastapi[standard]"`.',
      },
    ],
    bestPractices: [
      'Use `fastapi dev` while learning; know the `uvicorn module:app` form for everything else.',
      'Keep the server terminal visible — the log line for each request is valuable feedback.',
      'Stop servers with CTRL+C before starting new ones to avoid “address already in use”.',
    ],
    realWorld:
      'A developer runs `fastapi dev app/main.py` in one terminal and a React dev server in another; the frontend calls `http://127.0.0.1:8000/api/...` and both reload on every save.',
    quiz: [
      {
        question: 'In `uvicorn main:app`, what does `main` refer to?',
        options: ['The function name', 'The module (file main.py)', 'The folder', 'The host'],
        answer: 1,
        explanation: 'module:attribute.',
      },
      {
        question: 'Which command should NOT be used in production?',
        options: ['fastapi run main.py', 'fastapi dev main.py', 'uvicorn main:app --workers 4', 'gunicorn -k uvicorn.workers.UvicornWorker main:app'],
        answer: 1,
        explanation: '`fastapi dev` enables reload and is meant for development.',
      },
      {
        question: 'For a file at `app/main.py` with `app = FastAPI()`, the Uvicorn import string is…',
        options: ['app/main.py:app', 'app.main:app', 'main:app', 'app:main'],
        answer: 1,
        explanation: 'Folders become dotted package paths.',
      },
    ],
  },
  {
    id: 'host-and-port',
    moduleId: 'm04',
    groupId: 'm04-run',
    title: 'Understanding Host and Port',
    summary: '--host decides WHO can reach your server (127.0.0.1 = only you, 0.0.0.0 = the network); --port decides WHICH door it listens on.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['run-dev-server', 'localhost-and-ports'],
    related: ['access-localhost', 'uvicorn', 'docker-basics'],
    keywords: ['host', 'port', '0.0.0.0', '127.0.0.1', '--host', '--port', 'address already in use'],
    learningObjectives: [
      'Explain the difference between 127.0.0.1 and 0.0.0.0',
      'Change the port with --port',
      'Fix the “address already in use” error',
    ],
    what:
      '- A **host** (here: the *bind address*) is the network interface the server listens on.\n  - `127.0.0.1` (*localhost*, the *loopback* address): only programs on **this computer** can connect. Default for `fastapi dev` and Uvicorn.\n  - `0.0.0.0`: listen on **all** network interfaces — other devices on your network (phone, colleague’s laptop) or the outside of a Docker container can connect.\n- A **port** is a number (0–65535) identifying a specific service on a machine. FastAPI’s dev default is **8000**.',
    why:
      'Listening only on 127.0.0.1 is safer during development — nobody else on the café Wi-Fi can call your unfinished API. Containers and servers need 0.0.0.0 so traffic from outside the container/machine can reach the app. Ports let many services run on one machine without clashing.',
    how:
      '`--host` and `--port` are passed to Uvicorn:\n```text\nfastapi dev main.py --host 0.0.0.0 --port 8080\nuvicorn main:app --reload --host 0.0.0.0 --port 8080\n```\nOnly one process can listen on a given host:port at a time; a second one fails with “address already in use”.',
    when:
      '- Default `127.0.0.1:8000` for normal development.\n- `--host 0.0.0.0` to test from a phone on the same Wi-Fi, or inside Docker.\n- `--port 8001` when 8000 is busy or you run several services.',
    whenNot:
      'Do not expose `0.0.0.0` on untrusted networks with an unfinished, unauthenticated API. Ports below 1024 (e.g. 80) need admin/root rights on many systems — use them only in containers or behind a proxy.',
    where:
      'Dockerfiles (`fastapi run --port 80` binds 0.0.0.0 inside the container), microservices on different ports (8000, 8001, 8002), mobile app testing over LAN.',
    analogy:
      'The host is which **building entrance** is open (only the private staff door 127.0.0.1, or every entrance 0.0.0.0). The port is the **apartment number** inside the building.',
    explanation: [
      {
        heading: '0.0.0.0 is a listen address, not a browse address',
        body: 'When the log says `Uvicorn running on http://0.0.0.0:8000`, open `http://127.0.0.1:8000` (same machine) or `http://<your-LAN-IP>:8000` (another device). Find your LAN IP with `ipconfig` (Windows) or `ipconfig getifaddr en0` (macOS) / `hostname -I` (Linux). Your OS firewall may ask for permission.',
      },
      {
        heading: 'Finding what uses a port',
        body: '- Windows (PowerShell): `Get-NetTCPConnection -LocalPort 8000` (look at OwningProcess), or `netstat -ano | findstr :8000`.\n- macOS/Linux: `lsof -i :8000`.\nThen stop that process, or simply pick another port.',
      },
    ],
    syntax: 'fastapi dev main.py --host 0.0.0.0 --port 8080\nuvicorn main:app --host 127.0.0.1 --port 8001 --reload',
    examples: [
      {
        id: 'host-0000',
        title: 'Listen on all interfaces',
        language: 'bash',
        description: 'Same command on Windows PowerShell/cmd and macOS/Linux.',
        code: 'uvicorn main:app --reload --host 0.0.0.0 --port 8000',
        output: `INFO:     Will watch for changes in these directories: ['/home/asha/code/fastapi-demo']
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [2310] using WatchFiles
INFO:     Started server process [2312]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     127.0.0.1:42554 - "GET / HTTP/1.1" 200 OK`,
        outputNote: 'Real Uvicorn 0.55 output (captured on another port, shown as 8000; path shortened). The last line is a request from the same machine via 127.0.0.1.',
      },
      {
        id: 'port-in-use',
        title: 'Port already in use',
        language: 'bash',
        description: 'Starting a second server on a port that is taken.',
        code: `uvicorn main:app --port 8000   # while another server already uses 8000
uvicorn main:app --port 8001   # fix: pick a free port`,
        output: 'ERROR:    [Errno 98] error while attempting to bind on address (\'127.0.0.1\', 8000): address already in use',
        outputNote: 'Real Linux output (captured on another port, shown as 8000). On Windows the message mentions [WinError 10048] “Only one usage of each socket address ... is normally permitted”.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Typing `http://0.0.0.0:8000` in the browser.',
        why: '0.0.0.0 means “all interfaces” for listening; as a destination it does not work reliably (especially on Windows).',
        fix: 'Browse to `http://127.0.0.1:8000` or `http://localhost:8000`.',
      },
      {
        mistake: 'App in Docker unreachable from the host.',
        why: 'It listens on 127.0.0.1 inside the container, which is only the container’s own loopback.',
        fix: 'Use `--host 0.0.0.0` (or `fastapi run`, which defaults to it) and publish the port (`-p 8000:8000`).',
      },
      {
        mistake: 'Phone cannot reach the dev server.',
        why: 'Server is on 127.0.0.1, or the firewall blocks the port.',
        fix: 'Use `--host 0.0.0.0`, allow the firewall prompt, and use the computer’s LAN IP.',
      },
    ],
    bestPractices: [
      'Develop on 127.0.0.1; switch to 0.0.0.0 only when needed.',
      'Give each local service its own fixed port and document it.',
      'Never rely on “nobody knows the port” as security.',
    ],
    realWorld:
      'A mobile developer tests a Flutter app on a real phone. They run `fastapi dev main.py --host 0.0.0.0`, find the laptop’s IP `192.168.1.23` with `ipconfig`, and point the app at `http://192.168.1.23:8000`.',
    quiz: [
      {
        question: 'Who can reach a server listening on 127.0.0.1?',
        options: ['Anyone on the internet', 'Only programs on the same computer', 'Devices on the same Wi-Fi', 'Nobody'],
        answer: 1,
        explanation: '127.0.0.1 is the loopback interface.',
      },
      {
        question: 'Which host must a server inside Docker usually bind to?',
        options: ['127.0.0.1', '0.0.0.0', 'localhost', '255.255.255.255'],
        answer: 1,
        explanation: 'Traffic arrives from outside the container’s loopback.',
      },
      {
        question: '“address already in use” means…',
        options: ['Your code has a bug', 'Another process already listens on that host:port', 'Python is outdated', 'The firewall is off'],
        answer: 1,
        explanation: 'Stop the other process or choose another port.',
      },
    ],
  },
  {
    id: 'auto-reload',
    moduleId: 'm04',
    groupId: 'm04-run',
    title: 'Auto Reload',
    summary: 'In dev mode the server watches your files and restarts itself on every save — and recovers once you fix a syntax error.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['run-dev-server'],
    related: ['host-and-port', 'uvicorn', 'production-servers'],
    keywords: ['--reload', 'hot reload', 'watchfiles', 'restart on change'],
    learningObjectives: [
      'Explain how --reload works (reloader process + server process)',
      'Read the reload log lines',
      'Know why reload is development-only',
    ],
    what:
      '**Auto reload** (`--reload`, always on in `fastapi dev`) makes the server restart automatically whenever a watched `.py` file changes, so your latest code is live without pressing CTRL+C and restarting.',
    why:
      'You save a file dozens of times an hour. Restarting by hand is slow and easy to forget — leading to “why is my change not working?” moments.',
    how:
      '1. Uvicorn starts a **reloader process** that watches the project folder (using the *watchfiles* library).\n2. The reloader starts a separate **server process** that actually runs your app.\n3. When a file changes, the reloader logs `WatchFiles detected changes in \'main.py\'. Reloading...`, stops the server process gracefully, and starts a new one that re-imports your code.\n4. If the new code has an error (e.g. a syntax error), the server process crashes with a traceback; the reloader keeps watching and starts again as soon as you save a fix.',
    when:
      'Always during local development.',
    whenNot:
      'Production: reload wastes resources, can restart at the wrong moment, and is incompatible with `--workers`. Also, in-memory data (like a dict “database”) is reset on every reload.',
    where:
      'Every local dev session; Docker Compose dev setups mount the code folder and run with `--reload`.',
    analogy:
      'Like a live-preview text editor: you type, and the preview refreshes itself.',
    explanation: [
      {
        heading: 'In-memory data disappears on reload',
        body: 'Each reload starts a brand-new Python process. A list or dict you use as a fake database is recreated empty. That is expected — real data belongs in a database (Module 9).',
      },
      {
        heading: 'Watching extra folders/files',
        body: '`uvicorn main:app --reload --reload-dir app --reload-include "*.yaml"` lets you control what is watched.',
      },
    ],
    syntax: 'uvicorn main:app --reload\nfastapi dev main.py          # reload is on by default',
    examples: [
      {
        id: 'reload-log',
        title: 'What a reload looks like (including a syntax error)',
        language: 'text',
        description: 'Server running with reload; we save a change, then save a broken line, then fix it.',
        code: `uvicorn main:app --reload
# 1) edit main.py and save
# 2) add the broken line  def broken(:  and save
# 3) remove it and save`,
        output: `INFO:     Started reloader process [29465] using WatchFiles
INFO:     Started server process [29467]
INFO:     Application startup complete.
WARNING:  WatchFiles detected changes in 'main.py'. Reloading...
INFO:     Shutting down
INFO:     Waiting for application shutdown.
INFO:     Application shutdown complete.
INFO:     Finished server process [29467]
Process SpawnProcess-2:
Traceback (most recent call last):
  ...
  File "/home/asha/code/fastapi-demo/main.py", line 9
    def broken(:
               ^
SyntaxError: invalid syntax
WARNING:  WatchFiles detected changes in 'main.py'. Reloading...
INFO:     Started server process [29521]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     127.0.0.1:33800 - "GET / HTTP/1.1" 200 OK`,
        outputNote: 'Real Uvicorn 0.55 log, shortened (the long traceback is cut with "..."). While the syntax error was present, requests failed to connect; after the fix the server came back on its own.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking the server is “frozen” after a syntax error.',
        why: 'The server process crashed; the reloader is waiting for the next save.',
        fix: 'Read the traceback in the terminal, fix the file, save.',
      },
      {
        mistake: 'Using `--reload` together with `--workers 4`.',
        why: 'Uvicorn prints `WARNING: "workers" flag is ignored when reloading is enabled.` — you silently get one process.',
        fix: 'Dev: `--reload`. Production: `--workers N` without reload.',
      },
      {
        mistake: 'Putting the venv in a watched folder with heavy file activity outside `.venv`.',
        why: 'Unnecessary reloads (Uvicorn ignores common folders, but custom layouts may trigger it).',
        fix: 'Use `--reload-dir` to limit watching to your source folder.',
      },
    ],
    bestPractices: [
      'Keep the server terminal visible so you notice reload errors immediately.',
      'Use a real database (even SQLite) when you want data to survive reloads.',
    ],
    realWorld:
      'In a Docker Compose development setup, the source folder is mounted into the container and the command is `uvicorn app.main:app --reload --host 0.0.0.0`, so edits on the laptop instantly reload the app inside the container.',
    quiz: [
      {
        question: 'Which library does Uvicorn use to detect file changes (with [standard])?',
        options: ['watchfiles', 'pydantic', 'httpx', 'jinja2'],
        answer: 0,
        explanation: 'The log says “using WatchFiles”.',
      },
      {
        question: 'Why does your in-memory list empty after saving a file?',
        options: ['A bug in FastAPI', 'Reload starts a fresh process', 'The browser cache', 'Pydantic resets it'],
        answer: 1,
        explanation: 'Module-level data is recreated on import.',
      },
      {
        question: 'Is `--reload` recommended in production?',
        options: ['Yes', 'No', 'Only with Docker', 'Only on Windows'],
        answer: 1,
        explanation: 'It is a development convenience.',
      },
    ],
  },
  {
    id: 'access-localhost',
    moduleId: 'm04',
    groupId: 'm04-run',
    title: 'Accessing localhost',
    summary: 'Call your running API from a browser, curl or PowerShell at http://127.0.0.1:8000 (a.k.a. http://localhost:8000).',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['run-dev-server', 'localhost-and-ports'],
    related: ['swagger-ui', 'host-and-port', 'what-is-a-url'],
    keywords: ['localhost', '127.0.0.1', 'curl', 'Invoke-RestMethod', 'browser'],
    learningObjectives: [
      'Open your API in a browser',
      'Call it from the terminal on Windows and Linux/macOS',
      'Read status codes and headers',
    ],
    what:
      '**localhost** is a special hostname that always means “this computer” and resolves to `127.0.0.1` (IPv4) or `::1` (IPv6). With the dev server running, your API lives at `http://127.0.0.1:8000` — equally `http://localhost:8000`.',
    why:
      'Before any frontend or deployment exists, you need to see what your API returns. A browser, curl or PowerShell lets you check responses instantly.',
    how:
      '- **Browser**: open `http://127.0.0.1:8000/` — you see the raw JSON. Browsers only send GET requests from the address bar.\n- **curl** (macOS/Linux, also `curl.exe` on Windows 10+): `curl -i http://127.0.0.1:8000/` (`-i` shows status and headers).\n- **PowerShell**: `Invoke-RestMethod http://127.0.0.1:8000/` parses JSON into an object; `Invoke-WebRequest` shows status/headers.\n- **Swagger UI** at `/docs` lets you send any method (next topics).',
    when:
      'After every change — a quick request confirms the endpoint works.',
    where:
      'Local development and debugging; later, the same commands work against staging or production URLs.',
    analogy:
      'Calling your own phone number from your landline — the call never leaves the house.',
    explanation: [
      {
        heading: 'PowerShell gotcha: curl is an alias',
        body: 'In Windows PowerShell 5.1, `curl` is an alias for `Invoke-WebRequest`, which uses different options. Type **`curl.exe`** to run the real curl that ships with Windows 10/11.',
      },
      {
        heading: 'localhost vs 127.0.0.1',
        body: 'They normally mean the same thing. If `localhost` is slow or fails (it may try IPv6 `::1` first while the server listens on IPv4 only), use `127.0.0.1`.',
      },
    ],
    syntax: 'curl -i http://127.0.0.1:8000/\nInvoke-RestMethod http://127.0.0.1:8000/',
    examples: [
      {
        id: 'curl-localhost',
        title: 'macOS / Linux (curl)',
        language: 'bash',
        code: 'curl -i http://127.0.0.1:8000/',
        output: `HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 19:52:39 GMT
server: uvicorn
content-length: 29
content-type: application/json

{"message":"Hello, FastAPI!"}`,
        outputNote: 'Real response from Uvicorn 0.55 running the first app (captured on another port). The date header will differ.',
      },
      {
        id: 'powershell-localhost',
        title: 'Windows PowerShell',
        language: 'powershell',
        code: `Invoke-RestMethod http://127.0.0.1:8000/
curl.exe -i http://127.0.0.1:8000/`,
        output: `message
-------
Hello, FastAPI!`,
        outputNote: 'Illustrative/typical: Invoke-RestMethod prints the JSON as a PowerShell object table. `curl.exe -i` prints the same raw response as the Linux example.',
      },
    ],
    commonMistakes: [
      {
        mistake: '“This site can’t be reached / connection refused”.',
        why: 'The server is not running, crashed (check the terminal), or runs on another port.',
        fix: 'Look at the server terminal; use the URL it prints.',
      },
      {
        mistake: 'Using `https://` for the dev server.',
        why: 'The dev server speaks plain HTTP.',
        fix: 'Use `http://127.0.0.1:8000`.',
      },
      {
        mistake: 'Testing POST endpoints in the browser address bar.',
        why: 'The address bar only sends GET → 405 Method Not Allowed.',
        fix: 'Use `/docs`, curl or PowerShell for other methods.',
      },
    ],
    bestPractices: [
      'Use `curl -i` to see status codes and headers, not just the body.',
      'Keep a small set of saved requests (curl commands, an .http file, or a tool like Bruno/Postman).',
    ],
    realWorld:
      'Before opening a pull request, a developer runs the app locally and pastes `curl -i` results for new endpoints into the PR description as proof they work.',
    quiz: [
      {
        question: 'What IP address does localhost normally resolve to (IPv4)?',
        options: ['0.0.0.0', '127.0.0.1', '192.168.0.1', '8.8.8.8'],
        answer: 1,
        explanation: '127.0.0.1 is the IPv4 loopback address.',
      },
      {
        question: 'In Windows PowerShell 5.1, how do you call the real curl program?',
        options: ['curl', 'curl.exe', 'wget', 'Invoke-Curl'],
        answer: 1,
        explanation: '`curl` is an alias for Invoke-WebRequest there.',
      },
      {
        question: 'What does `curl -i` add?',
        options: ['Insecure mode', 'Response status line and headers', 'Interactive mode', 'IPv6'],
        answer: 1,
        explanation: '-i includes the response headers in the output.',
      },
    ],
  },
];
