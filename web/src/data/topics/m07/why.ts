import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'why-project-structure',
    moduleId: 'm07',
    groupId: 'm07-why',
    title: 'Why Large Applications Need Structure',
    summary: 'As an API grows, one big file becomes impossible to read, test and share — a clear structure gives every piece of code an obvious home.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['first-endpoint', 'python-modules-packages'],
    related: ['single-vs-multi-file', 'project-structure', 'apirouter', 'separating-business-logic'],
    keywords: ['project structure', 'organisation', 'maintainability', 'separation of concerns', 'scaling a codebase'],
    learningObjectives: [
      'List the concrete problems of a growing single-file app',
      'Explain "separation of concerns" in simple words',
      'Know what a good structure gives a team',
    ],
    what:
      '**Project structure** is how you split your application’s code into files and folders. A good structure follows **separation of concerns**: each file has one kind of job (handling HTTP, describing data, talking to the database, applying business rules, reading configuration).',
    why:
      'In a 2 000-line `main.py`:\n- you scroll forever to find the endpoint you need;\n- two developers edit the same file and get **merge conflicts** all the time;\n- database code, validation and business rules are tangled, so changing one breaks another;\n- you cannot test the business rules without starting the web app;\n- secrets and settings are hard-coded and differ between laptop and server.\n\nA structure solves these by giving every piece of code an obvious place.',
    how:
      '1. Group endpoints by **feature/resource** into routers (`users`, `items`, `orders`).\n2. Separate by **responsibility** into layers: routers → services → repositories/db, with schemas and models describing data.\n3. Put cross-cutting things (settings, security helpers) in `core/`.\n4. Wire everything together in a small entry point (`main.py`) — ideally with a `create_app()` factory.',
    when: 'Start structuring as soon as your app has more than one resource, a database, or more than one developer — usually after the first 5–10 endpoints.',
    whenNot: 'For a tutorial, a quick prototype or a single-endpoint ML demo, one file is simpler and perfectly fine. Do not create 12 empty folders on day one.',
    where: 'Every production FastAPI service; the official FastAPI "Bigger Applications" docs and the full-stack FastAPI template use this approach.',
    analogy: 'A small kitchen drawer can hold everything. A restaurant kitchen has stations — prep, grill, desserts, washing — so many cooks can work at the same time without bumping into each other. Folders are your stations.',
    explanation: [
      {
        heading: 'Signs it is time to split',
        body: '- `main.py` is longer than ~300 lines\n- You have imports at the top you no longer understand\n- The same database query is copy-pasted in several endpoints\n- You cannot write a test without a running server\n- Your teammate and you keep editing the same file',
      },
      {
        heading: 'Two ways to split (and real projects use both)',
        body: '- **By layer**: `routers/`, `schemas/`, `models/`, `services/` (classic, used in this module).\n- **By feature**: `users/` (router.py, schemas.py, service.py), `orders/`… (scales well for very large apps / modular monoliths).\n\nBoth follow the same rule: one responsibility per file.',
      },
    ],
    examples: [
      {
        id: 'structure-before-after',
        title: 'Before and after',
        language: 'text',
        description: 'The same features, first in one file, then in a structured package.',
        code: `BEFORE                          AFTER
main.py  (1 800 lines)          app/
  settings + secrets              main.py            # 30 lines: create_app()
  DB engine + session             core/config.py     # settings
  12 SQLAlchemy models            db/session.py      # engine, get_db
  30 Pydantic schemas             models/            # tables
  45 endpoints                    schemas/           # Pydantic models
  business rules inline           services/          # business rules
                                  repositories/      # queries
                                  routers/           # endpoints, grouped by feature
                                tests/`,
      },
    ],
    commonMistakes: [
      { mistake: 'Over-engineering a tiny project with many layers.', why: 'Five files to add one endpoint slows learning and prototyping.', fix: 'Start simple; extract layers when the pain appears.' },
      { mistake: 'Splitting files but keeping everything coupled (routers import each other, services import FastAPI).', why: 'You get many files with all the old problems.', fix: 'Respect directions: routers → services → repositories; never the other way.' },
    ],
    bestPractices: [
      'One responsibility per file; one resource per router.',
      'Keep `main.py` tiny — it should only assemble the app.',
      'Make the structure predictable so a new teammate finds things without asking.',
    ],
    realWorld: 'A startup’s MVP API began as one `main.py`. When the team grew to five developers, merge conflicts on that file happened daily. Splitting into routers per feature and a service layer eliminated the conflicts and made it possible to unit-test pricing rules without HTTP.',
    quiz: [
      { question: 'What does "separation of concerns" mean?', options: ['Each developer has their own repository', 'Each file/module has one kind of responsibility', 'Frontend and backend are separate', 'Code is split into many tiny functions'], answer: 1, explanation: 'Each piece of code focuses on one job (HTTP, data access, rules…).' },
      { question: 'Which is NOT a typical problem of a huge single-file app?', options: ['Merge conflicts', 'Hard-to-test business logic', 'Slower Python execution', 'Difficulty finding code'], answer: 2, explanation: 'File layout does not change execution speed; it affects maintainability.' },
      { question: 'When is a single file perfectly fine?', options: ['A production banking API', 'A prototype or tutorial with a few endpoints', 'A team of ten developers', 'Never'], answer: 1, explanation: 'Small, short-lived or learning projects do not need layers.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'single-vs-multi-file',
    moduleId: 'm07',
    groupId: 'm07-why',
    title: 'Single-file vs Multi-file Applications',
    summary: 'Compare one main.py with a package of modules — what changes in imports, running the app and testing.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['why-project-structure', 'python-modules-packages'],
    related: ['project-structure', 'application-entry-point', 'apirouter'],
    keywords: ['single file', 'multi file', 'package', '__init__.py', 'absolute imports', 'fastapi dev app/main.py'],
    learningObjectives: [
      'Recognise the trade-offs of single-file and multi-file apps',
      'Understand packages, __init__.py and absolute imports',
      'Run a multi-file app correctly',
    ],
    what:
      'A **single-file application** keeps the app object, models and all endpoints in one `main.py`. A **multi-file application** is a Python **package** (a folder with `__init__.py`, e.g. `app/`) whose modules import each other, with routes spread over several APIRouter files.',
    why: 'Knowing both lets you choose: single file for speed of learning and demos, multi-file for maintainability. It also explains the most common beginner error after splitting: `ModuleNotFoundError: No module named \'app\'`.',
    how:
      'Moving from one to many files:\n1. Create a folder `app/` with an empty `__init__.py` (this makes it a package).\n2. Move pieces into modules: `app/schemas/item.py`, `app/routers/items.py`…\n3. Use **absolute imports** from the package root: `from app.schemas.item import ItemCreate`.\n4. Run from the **project root** (the folder that contains `app/`): `fastapi dev app/main.py` or `uvicorn app.main:app --reload`.',
    when: 'Single file: learning, prototypes, a small ML model demo. Multi-file: anything with a database, auth, several resources or a team.',
    whenNot: 'Do not split just to have many files — a 120-line app split into 10 files is harder to read.',
    where: 'FastAPI docs start single-file and then show "Bigger Applications - Multiple Files"; production projects are always multi-file.',
    explanation: [
      {
        heading: 'Trade-offs at a glance',
        body: '**Single file** — ✅ zero setup, everything visible, easy to share · ❌ grows messy, hard to test parts, conflicts.\n\n**Multi-file** — ✅ clear responsibilities, reusable pieces, testable services, parallel work · ❌ more files/imports to understand, needs a consistent convention.',
      },
      {
        heading: 'Imports in a package',
        body: '- Absolute: `from app.core.config import get_settings` — clear and recommended.\n- Relative: `from ..core.config import get_settings` — works inside the package, but harder to read.\n\nWhichever you choose, start the server from the project root so that `app` is importable.',
      },
    ],
    examples: [
      {
        id: 'single-file-app',
        title: 'The single-file version',
        language: 'python',
        filename: 'main.py',
        description: 'Everything in one place: app, schema, "database" and endpoints. Great for learning — this is what we will split up.',
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

ITEMS: dict[int, dict] = {}


class ItemIn(BaseModel):
    name: str
    price: float


@app.post("/items", status_code=201)
def create_item(item: ItemIn):
    item_id = len(ITEMS) + 1
    ITEMS[item_id] = {"id": item_id, **item.model_dump()}
    return ITEMS[item_id]


@app.get("/items/{item_id}")
def read_item(item_id: int):
    if item_id not in ITEMS:
        raise HTTPException(status_code=404, detail="Item not found")
    return ITEMS[item_id]`,
        lineByLine: [
          { lines: '4', text: 'The app object.' },
          { lines: '6', text: 'A dict acting as the database.' },
          { lines: '9-11', text: 'The request schema.' },
          { lines: '14-24', text: 'Endpoints with storage logic mixed in.' },
        ],
        run: 'fastapi dev main.py',
        request: 'POST /items {"name": "Pen", "price": 10}\nGET /items/1',
        output: `{'id': 1, 'name': 'Pen', 'price': 10.0}
{'id': 1, 'name': 'Pen', 'price': 10.0}`,
        outputNote: 'Responses captured with TestClient.',
      },
      {
        id: 'multi-file-run',
        title: 'Running the multi-file version',
        language: 'bash',
        description: 'Run from the project root — the folder that contains app/. Output captured from the example shop project in this module.',
        code: `cd shop            # project root (contains app/ and .env)
fastapi dev app/main.py
# or: uvicorn app.main:app --reload`,
        output: ` ⚡️ Starting FastAPI in development mode

 🐍 Using import string: app.main:app

 🌐 Server started at http://127.0.0.1:8000
    Documentation at http://127.0.0.1:8000/docs

  Logs:

INFO:     Will watch for changes in these directories: ['/home/you/shop']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [30729] using WatchFiles
INFO:     Started server process [30750]
INFO:     Waiting for application startup.
INFO:     Application startup complete.`,
        outputNote: 'Real output (fastapi-cli with FastAPI 0.165); we ran it on another port and shortened the path. Process ids will differ.',
      },
    ],
    commonMistakes: [
      { mistake: '`ModuleNotFoundError: No module named \'app\'`.', why: 'The server was started from inside `app/` (or another folder), so Python cannot find the `app` package.', fix: 'Run from the project root: `fastapi dev app/main.py`.' },
      { mistake: 'Circular imports (routers/items.py imports main.py, which imports routers/items.py).', why: 'Python cannot finish loading either module.', fix: 'Never import `main.py` from other modules; share things via `core/` or `dependencies.py`.' },
      { mistake: 'Forgetting `__init__.py` files.', why: 'Some tools (and older Python setups, pytest discovery) treat folders without it inconsistently.', fix: 'Add an empty `__init__.py` to every package folder.' },
    ],
    bestPractices: [
      'Use absolute imports from the `app` package.',
      'Keep `main.py` as the only place that knows about all routers.',
      'Split when it hurts, not before — but split before it hurts a lot.',
    ],
    realWorld: 'A data-science team shipped their first model as a 60-line single-file FastAPI app. When they added authentication, a database for prediction logs and a second model, they moved to an `app/` package with routers per model — the original endpoint code moved almost unchanged into `routers/predict.py`.',
    quiz: [
      { question: 'From which folder should you run `fastapi dev app/main.py`?', options: ['Inside app/', 'The project root that contains app/', 'Your home directory', 'Any folder'], answer: 1, explanation: 'The `app` package must be importable from the current directory.' },
      { question: 'What makes a folder a regular Python package?', options: ['A main.py file', 'An __init__.py file', 'A requirements.txt', 'A .env file'], answer: 1, explanation: '__init__.py marks a folder as a package.' },
      { question: 'What is the uvicorn import string for an `app` object in app/main.py?', options: ['app/main.py:app', 'app.main:app', 'main:app.app', 'app:main'], answer: 1, explanation: 'module path with dots, then a colon and the variable name.' },
    ],
  },
];
