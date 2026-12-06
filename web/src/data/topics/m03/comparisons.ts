import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'fastapi-vs-flask',
    moduleId: 'm03',
    groupId: 'm03-compare',
    title: 'FastAPI vs Flask',
    summary: 'Two lightweight Python frameworks: Flask is minimal and mature; FastAPI adds typing, validation, docs and async on ASGI.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi', 'why-fastapi'],
    related: ['fastapi-vs-django', 'asgi-vs-wsgi', 'fastapi-vs-django-rest-framework'],
    keywords: ['flask', 'microframework', 'comparison', 'wsgi', 'which framework'],
    learningObjectives: [
      'Compare FastAPI and Flask on validation, docs, async, ecosystem and maturity',
      'Pick the better fit for a given project and justify the choice',
    ],
    what:
      '**Flask** (2010) is a *micro-framework*: a tiny core (routing, requests, responses, templates) that you extend with plugins. **FastAPI** (2018) is also small, but it is built around type hints, Pydantic validation, automatic OpenAPI docs and the async ASGI standard.',
    why:
      'They look similar — both use decorators like `@app.get("/")` — so beginners often ask which to learn. The answer depends on what you build.',
    how:
      '- **Flask** runs on **WSGI** servers (Gunicorn, Waitress). A request occupies a worker thread/process until it finishes.\n- **FastAPI** runs on **ASGI** servers (Uvicorn). `async def` endpoints let one process wait on many requests at once.\n- Flask reads data through the global `request` object; FastAPI reads data from typed function parameters.',
    when:
      'Choose **FastAPI** for JSON APIs, microservices, ML model serving, and anything needing strict input validation and auto docs.\n\nChoose **Flask** for small server-rendered websites (Jinja templates, forms), when you depend on a specific Flask extension, or when your team already knows Flask well.',
    whenNot:
      'Do not switch an existing, healthy Flask app to FastAPI without a concrete reason (async I/O, validation pain, documentation needs).',
    where:
      'Flask powers many older internal tools, dashboards and small sites. FastAPI is now the default for new Python API services and ML backends.',
    analogy:
      'Flask is a plain notebook — write anything, any way. FastAPI is a notebook with pre-printed forms — less freedom, but every page is filled in correctly and indexed automatically.',
    explanation: [
      {
        heading: 'Trade-off table',
        body: '- **Request validation** — FastAPI: built in (Pydantic). Flask: manual or extension (marshmallow, pydantic via flask-pydantic).\n- **API docs** — FastAPI: automatic `/docs` + `/redoc`. Flask: extension (flask-smorest, flasgger).\n- **Async** — FastAPI: native ASGI, `async def` everywhere. Flask: `async def` views allowed (2.0+), but on WSGI each request still holds a worker.\n- **Server-rendered HTML** — Flask: excellent (Jinja2 built in). FastAPI: possible with Jinja2Templates, but not the focus.\n- **Ecosystem & maturity** — Flask: larger and older, more tutorials and extensions. FastAPI: younger but very active.\n- **Learning curve** — Flask: slightly simpler at first. FastAPI: requires type hints (which you should learn anyway).\n- **Dependency injection** — FastAPI: `Depends`. Flask: globals (`g`, `current_app`).\n- **Performance for I/O-heavy APIs** — FastAPI usually handles more concurrent waiting requests per process; for CPU-bound work both are limited by Python.',
      },
      {
        heading: 'Rule of thumb',
        body: '> Building an **API**? Start with FastAPI. Building a small **website** with HTML forms? Flask (or Django) is often simpler.',
      },
    ],
    syntax: '# Flask\n@app.get("/users/<int:user_id>")\ndef get_user(user_id): ...\n\n# FastAPI\n@app.get("/users/{user_id}")\ndef get_user(user_id: int): ...',
    examples: [
      {
        id: 'flask-vs-fastapi-routes',
        title: 'The same route in both frameworks',
        language: 'python',
        filename: 'compare.py',
        description: 'Path parameters look slightly different. In Flask the type goes in the URL rule (`<int:user_id>`); in FastAPI it goes in the type hint. FastAPI also documents the parameter automatically.',
        code: `# ---------- Flask ----------
from flask import Flask

flask_app = Flask(__name__)


@flask_app.get("/users/<int:user_id>")
def flask_get_user(user_id):
    return {"user_id": user_id}


# ---------- FastAPI ----------
from fastapi import FastAPI

api = FastAPI()


@api.get("/users/{user_id}")
def fastapi_get_user(user_id: int):
    return {"user_id": user_id}`,
        lineByLine: [
          { lines: '7-9', text: 'Flask: `<int:user_id>` is a URL converter. A non-integer simply does not match → 404.' },
          { lines: '17-19', text: 'FastAPI: `{user_id}` in the path + `int` type hint. A non-integer matches the route but fails validation → 422 with an explanation.' },
        ],
        request: 'GET /users/7\nGET /users/abc',
        output: `Flask   GET /users/7   → 200 {"user_id":7}
Flask   GET /users/abc → 404 (HTML "Not Found" page)
FastAPI GET /users/7   → 200 {"user_id":7}
FastAPI GET /users/abc → 422 {"detail":[{"type":"int_parsing","loc":["path","user_id"],...}]}`,
        outputNote: 'Status codes are real; the long 422 body is shortened with "..." for readability.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Believing Flask cannot do async at all.',
        why: 'Flask 2.0+ supports `async def` views, but it still runs on WSGI, so it does not gain the same concurrency as an ASGI framework.',
        fix: 'Say: "Flask supports async views; FastAPI is async-native on ASGI."',
      },
      {
        mistake: 'Copying Flask habits such as a global `request` object into FastAPI.',
        why: 'FastAPI gives you data as typed parameters; using raw requests skips validation and docs.',
        fix: 'Declare path, query and body parameters with types; use `Request` only for rare low-level needs.',
      },
    ],
    bestPractices: [
      'Decide based on the project type (API vs website), not on popularity.',
      'Whichever you pick, validate input — Flask users should add a validation library.',
    ],
    realWorld:
      'A company keeps its 8-year-old Flask admin dashboard (HTML pages, Flask-Login) untouched, but builds its new public REST API in FastAPI so partners get validated endpoints and a Swagger page.',
    quiz: [
      {
        question: 'Which statement is accurate?',
        options: ['Flask cannot use async def at all', 'FastAPI is ASGI-native; Flask runs on WSGI', 'Flask generates Swagger docs automatically', 'FastAPI requires Django'],
        answer: 1,
        explanation: 'Flask allows async views (2.0+) but runs on WSGI; FastAPI is built on ASGI.',
      },
      {
        question: 'A team needs a small website with HTML forms and Jinja templates, no public API. Best default?',
        options: ['FastAPI', 'Flask', 'Express', 'None — write raw ASGI'],
        answer: 1,
        explanation: 'Server-rendered HTML is Flask’s home ground; FastAPI is optimised for APIs.',
      },
      {
        question: 'What does Flask return for `GET /users/abc` with rule `/users/<int:user_id>`?',
        options: ['422', '404', '500', '200'],
        answer: 1,
        explanation: 'The int converter does not match "abc", so no route matches → 404. FastAPI matches then fails validation → 422.',
      },
    ],
  },
  {
    id: 'fastapi-vs-django',
    moduleId: 'm03',
    groupId: 'm03-compare',
    title: 'FastAPI vs Django',
    summary: 'Django is a "batteries-included" full-stack framework; FastAPI is a focused API framework. Different tools for different jobs.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi'],
    related: ['fastapi-vs-django-rest-framework', 'fastapi-vs-flask', 'asgi-vs-wsgi'],
    keywords: ['django', 'batteries included', 'orm', 'admin', 'full stack'],
    learningObjectives: [
      'Explain what "batteries included" means for Django',
      'List what Django gives you that FastAPI does not, and vice versa',
      'Choose between them for a given project',
    ],
    what:
      '**Django** (2005) is a *full-stack*, "batteries-included" framework: it ships an ORM (database layer), migrations, an admin panel, user accounts and sessions, forms, templates and security middleware. **FastAPI** ships only the API layer and lets you choose the rest.',
    why:
      'Django optimises for building a *complete website* quickly with one set of conventions. FastAPI optimises for building *APIs* with strict typing and validation. Knowing the difference saves you from fighting your framework.',
    how:
      '- Django uses a project/app structure, `models.py` for the database, `views.py` for logic, `urls.py` for routes, and runs on WSGI or ASGI.\n- FastAPI is a single `FastAPI()` object; you add SQLAlchemy/SQLModel for databases, Alembic for migrations, and your own auth.',
    when:
      'Choose **Django** for content-heavy sites, e-commerce shops, CMS, internal admin tools, and teams that want one standard way of doing everything.\n\nChoose **FastAPI** for standalone APIs, microservices, ML model serving, async-heavy services (WebSockets, many outbound calls), and when the frontend is a separate React/mobile app.',
    whenNot:
      'Do not pick FastAPI and then rebuild Django’s admin, auth and ORM by hand — if you need all of those, Django is likely the faster path.',
    where:
      'Instagram and many CMS/e-commerce sites are famous Django users. FastAPI dominates new ML/AI backends and lightweight microservices.',
    analogy:
      'Django is a fully furnished apartment: move in today, but the furniture is chosen for you. FastAPI is an empty, well-built apartment: you pick every piece, which takes longer but fits you exactly.',
    explanation: [
      {
        heading: 'Trade-off table',
        body: '- **Scope** — Django: full stack (ORM, admin, auth, templates, forms). FastAPI: API layer only.\n- **Database** — Django: built-in ORM + migrations. FastAPI: bring your own (SQLAlchemy + Alembic, SQLModel).\n- **Admin panel** — Django: automatic, excellent. FastAPI: none built in.\n- **Validation & API docs** — Django: forms/serializers via DRF; docs via extra packages. FastAPI: built in from type hints.\n- **Async** — Django: async views and ASGI supported, but the ORM is still largely sync-first. FastAPI: async-native.\n- **Structure** — Django: strong conventions. FastAPI: free-form (you design it — see Module 7).\n- **Learning curve** — Django: bigger framework to learn. FastAPI: small core, but you must assemble pieces.\n- **Best for** — Django: websites, CMS, shops, admin-heavy apps. FastAPI: APIs, microservices, ML serving.',
      },
      {
        heading: 'They can live together',
        body: 'Many companies run Django for the main website and admin, and FastAPI for a separate high-throughput API or ML service. They can even share the same PostgreSQL database.',
      },
    ],
    syntax: '# Django (views.py + urls.py)\ndef get_user(request, user_id): ...\npath("users/<int:user_id>/", get_user)\n\n# FastAPI\n@app.get("/users/{user_id}")\ndef get_user(user_id: int): ...',
    examples: [
      {
        id: 'django-vs-fastapi-view',
        title: 'A JSON endpoint in Django vs FastAPI',
        language: 'python',
        filename: 'compare_django.py',
        description: 'In plain Django, a view gets the raw `request` and returns a `JsonResponse`; routes live in a separate `urls.py`. In FastAPI the route, validation and docs live on the function.',
        code: `# ---------- Django: views.py ----------
from django.http import JsonResponse


def get_user(request, user_id):
    return JsonResponse({"user_id": user_id})

# ---------- Django: urls.py ----------
from django.urls import path

urlpatterns = [path("users/<int:user_id>/", get_user)]


# ---------- FastAPI: main.py ----------
from fastapi import FastAPI

app = FastAPI()


@app.get("/users/{user_id}")
def get_user_api(user_id: int):
    return {"user_id": user_id}`,
        lineByLine: [
          { lines: '5-6', text: 'Django views always receive `request` first; you build the JSON response yourself.' },
          { lines: '11', text: 'Django keeps the URL table in `urls.py`, separate from the view.' },
          { lines: '20-22', text: 'FastAPI declares the route with a decorator; the type hint gives validation and docs.' },
        ],
        outputNote: 'Illustrative snippet showing code style only; the Django part needs a full Django project (settings, manage.py) to run, so no output is shown.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saying "FastAPI is better than Django" in general.',
        why: 'They solve different problems. Django’s admin, ORM and auth save months on the right project.',
        fix: 'Compare against the project’s needs, not in the abstract.',
      },
      {
        mistake: 'Assuming Django cannot do async.',
        why: 'Django supports async views and ASGI deployment; the gap is mainly the ORM and ecosystem maturity for async.',
        fix: 'State it precisely: Django supports async; FastAPI is async-first.',
      },
    ],
    bestPractices: [
      'Need admin + ORM + auth + HTML quickly? Start with Django.',
      'Need a typed JSON API or ML service with a separate frontend? Start with FastAPI.',
      'It is fine to use both in one system, split by responsibility.',
    ],
    realWorld:
      'A news website uses Django for articles, editors, and the admin panel. Its recommendation model is served by a separate FastAPI service at `/recommendations/{user_id}`, called by the Django site and the mobile app.',
    quiz: [
      {
        question: 'What does "batteries included" mean for Django?',
        options: ['It runs on battery-powered devices', 'It ships ORM, admin, auth, forms and templates built in', 'It only works with SQLite', 'It needs no Python'],
        answer: 1,
        explanation: 'Django bundles most things a website needs; FastAPI leaves those choices to you.',
      },
      {
        question: 'Which project fits FastAPI best?',
        options: ['A blog with an admin panel for editors', 'An ML model prediction API used by a mobile app', 'A CMS with user sign-up pages', 'A static marketing page'],
        answer: 1,
        explanation: 'A typed JSON API with a separate client is FastAPI’s core use case.',
      },
      {
        question: 'What must you add yourself in FastAPI that Django provides?',
        options: ['Routing', 'Request validation', 'An admin panel and an ORM', 'JSON responses'],
        answer: 2,
        explanation: 'FastAPI has routing, validation and JSON built in, but no ORM or admin panel.',
      },
    ],
  },
  {
    id: 'fastapi-vs-django-rest-framework',
    moduleId: 'm03',
    groupId: 'm03-compare',
    title: 'FastAPI vs Django REST Framework',
    summary: 'DRF adds a powerful API layer to Django (serializers, viewsets, permissions); FastAPI builds APIs from type hints without Django.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['fastapi-vs-django'],
    related: ['fastapi-vs-django', 'pydantic-role', 'automatic-docs'],
    keywords: ['drf', 'django rest framework', 'serializers', 'viewsets'],
    learningObjectives: [
      'Explain what DRF adds on top of Django',
      'Compare DRF serializers with Pydantic models',
      'Decide when DRF is the better choice',
    ],
    what:
      '**Django REST Framework (DRF)** is a popular library that adds REST API features to Django: *serializers* (validation + conversion, similar to Pydantic models), *viewsets* (CRUD endpoints in a few lines), *routers*, authentication and permission classes, and a browsable API.',
    why:
      'If you compare "FastAPI vs Django" for APIs, the fair comparison is really **FastAPI vs Django + DRF**, because that is how most Django teams build APIs.',
    how:
      '- **DRF**: define a Django model → a `ModelSerializer` → a `ModelViewSet` → register it on a router. You get list/create/retrieve/update/delete endpoints almost automatically, wired to the Django ORM.\n- **FastAPI**: define Pydantic models and write each endpoint function yourself (often with SQLAlchemy). More explicit, more control, a bit more code for plain CRUD.',
    when:
      'Choose **DRF** when you already use Django (or need its admin/ORM), want fast CRUD on database models, and value its mature permission system.\n\nChoose **FastAPI** for API-only services, heavy async I/O, ML serving, or when you want type-hint-driven code and built-in OpenAPI docs.',
    whenNot:
      'Do not add DRF to a project that has no other reason to use Django; do not pick FastAPI if you will spend weeks rebuilding what DRF viewsets give you for free on top of an existing Django app.',
    where:
      'DRF is extremely common in Django shops and established startups. FastAPI is common for newer services and ML/AI platforms.',
    analogy:
      'DRF is a car factory line for one brand (Django): very fast if you build that brand’s cars. FastAPI is a skilled mechanic’s workshop: builds any vehicle, one careful part at a time.',
    explanation: [
      {
        heading: 'Trade-off table',
        body: '- **Requires Django** — DRF: yes. FastAPI: no.\n- **Validation** — DRF: serializers (class-based, runtime). FastAPI: Pydantic models from type hints (Rust-powered core).\n- **CRUD speed** — DRF: `ModelViewSet` gives full CRUD in a few lines. FastAPI: you write each endpoint (or use helper libraries).\n- **Docs** — DRF: browsable API built in; OpenAPI via drf-spectacular. FastAPI: OpenAPI + Swagger + ReDoc built in.\n- **Auth & permissions** — DRF: rich built-in classes. FastAPI: building blocks (`Depends`, OAuth2 helpers) you assemble.\n- **Async** — DRF: mostly synchronous. FastAPI: async-native.\n- **Editor/type support** — DRF: limited typing. FastAPI: strong typing everywhere.',
      },
    ],
    syntax: '# DRF\nclass BookSerializer(serializers.ModelSerializer):\n    class Meta:\n        model = Book\n        fields = ["id", "title"]\n\n# FastAPI\nclass Book(BaseModel):\n    id: int\n    title: str',
    examples: [
      {
        id: 'drf-vs-fastapi-schema',
        title: 'Serializer vs Pydantic model',
        language: 'python',
        filename: 'compare_drf.py',
        description: 'Both define the shape of the data an API accepts and returns. DRF serializers are tied to Django models; Pydantic models are plain Python classes.',
        code: `# ---------- DRF ----------
from rest_framework import serializers, viewsets
from .models import Book  # a Django ORM model


class BookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Book
        fields = ["id", "title", "price"]


class BookViewSet(viewsets.ModelViewSet):  # list/create/retrieve/update/delete
    queryset = Book.objects.all()
    serializer_class = BookSerializer


# ---------- FastAPI ----------
from pydantic import BaseModel


class BookOut(BaseModel):
    id: int
    title: str
    price: float`,
        lineByLine: [
          { lines: '6-9', text: 'DRF reads field types from the Django model automatically.' },
          { lines: '12-14', text: 'A ModelViewSet generates all five CRUD endpoints for the model — DRF’s biggest productivity win.' },
          { lines: '20-23', text: 'FastAPI: a standalone typed class. You then write each endpoint explicitly.' },
        ],
        outputNote: 'Illustrative snippet; the DRF part needs a Django project with a `Book` model, so no output is shown.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Comparing FastAPI against plain Django for building APIs.',
        why: 'Most Django APIs use DRF, which closes much of the gap (serializers, docs, permissions).',
        fix: 'Compare FastAPI with Django + DRF.',
      },
      {
        mistake: 'Assuming FastAPI gives automatic CRUD like DRF viewsets.',
        why: 'FastAPI is explicit: you write each endpoint.',
        fix: 'Budget time for CRUD endpoints, or keep DRF if you are already on Django.',
      },
    ],
    bestPractices: [
      'Already on Django? DRF is usually the pragmatic choice for its APIs.',
      'Greenfield API with no HTML/admin needs? FastAPI is usually simpler and faster to type-check.',
    ],
    realWorld:
      'An online-learning platform built on Django uses DRF for its course and enrolment APIs (reusing Django models and permissions). Its new video-transcription service, which waits on many external calls, is written in FastAPI.',
    quiz: [
      {
        question: 'What is a DRF serializer most similar to in FastAPI?',
        options: ['A router', 'A Pydantic model', 'Uvicorn', 'A middleware'],
        answer: 1,
        explanation: 'Both validate input and convert data for output.',
      },
      {
        question: 'Which DRF feature gives full CRUD endpoints with very little code?',
        options: ['ModelViewSet', 'Depends', 'APIRouter', 'BaseModel'],
        answer: 0,
        explanation: 'ModelViewSet + router generates list/create/retrieve/update/delete.',
      },
      {
        question: 'Which is true?',
        options: ['DRF works without Django', 'FastAPI requires Django', 'DRF requires Django', 'Both require Flask'],
        answer: 2,
        explanation: 'DRF is a Django add-on.',
      },
    ],
  },
  {
    id: 'fastapi-vs-express',
    moduleId: 'm03',
    groupId: 'm03-compare',
    title: 'FastAPI vs Node.js Express',
    summary: 'Express is the classic minimal JavaScript web framework; FastAPI is its typed Python counterpart. Language and ecosystem usually decide.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-fastapi'],
    related: ['fastapi-vs-flask', 'fastapi-performance', 'what-is-asgi'],
    keywords: ['express', 'node.js', 'javascript', 'typescript', 'nodejs'],
    learningObjectives: [
      'Compare Express and FastAPI in validation, typing, async model and ecosystem',
      'Explain why the language/ecosystem is often the deciding factor',
    ],
    what:
      '**Express** is a minimal web framework for **Node.js** (JavaScript/TypeScript on the server). Like FastAPI, it maps URLs to handler functions. Unlike FastAPI, it has no built-in validation or docs — you add libraries such as zod/Joi and swagger-jsdoc.',
    why:
      'Many teams choose between a Python backend and a JavaScript backend. Knowing the trade-offs helps you pick the right one, especially if your team also writes the frontend in JavaScript.',
    how:
      '- **Node.js** runs one *event loop* (single thread) and is asynchronous by default — every I/O call is non-blocking.\n- **FastAPI** also uses an event loop (via Uvicorn/asyncio) for `async def` endpoints, and runs plain `def` endpoints in a thread pool.\n- Both handle many concurrent I/O-bound requests well; both struggle with heavy CPU work in the request path.',
    when:
      'Choose **FastAPI** when your team writes Python, you need Python libraries (pandas, scikit-learn, PyTorch, LLM SDKs), or you want validation and docs built in.\n\nChoose **Express** (or newer Node frameworks such as Fastify/NestJS) when your team is JavaScript/TypeScript-first and wants one language across frontend and backend.',
    whenNot:
      'Do not choose a language you do not know just for benchmark numbers — productivity and maintainability matter far more.',
    where:
      'Express runs huge numbers of Node.js backends; FastAPI is especially strong where Python’s data/ML ecosystem is needed.',
    analogy:
      'Choosing between them is like choosing between two equally good kitchens in different countries — the deciding factor is which language your cooks speak and which ingredients (libraries) are available locally.',
    explanation: [
      {
        heading: 'Trade-off table',
        body: '- **Language** — Express: JavaScript/TypeScript. FastAPI: Python.\n- **Validation** — Express: add a library (zod, Joi, express-validator). FastAPI: built in (Pydantic).\n- **API docs** — Express: add libraries, often hand-written. FastAPI: automatic OpenAPI + Swagger UI.\n- **Async model** — Express: async by default (Node event loop). FastAPI: `async def` on an event loop, `def` in a thread pool.\n- **ML/data libraries** — Express: limited. FastAPI: the whole Python ecosystem.\n- **Full-stack JS** — Express: share code/types with a JS frontend. FastAPI: generate a TS client from OpenAPI instead.\n- **Raw speed** — both are fast enough for most APIs; benchmarks vary with setup and rarely decide real projects.',
      },
    ],
    syntax: '// Express\napp.get("/users/:userId", (req, res) => res.json({ userId: Number(req.params.userId) }));\n\n# FastAPI\n@app.get("/users/{user_id}")\ndef get_user(user_id: int): return {"user_id": user_id}',
    examples: [
      {
        id: 'express-route',
        title: 'The same endpoint in Express',
        language: 'javascript',
        filename: 'server.js',
        description: 'An Express route with a path parameter. Notice the manual conversion and validation — Express treats every parameter as a string.',
        code: `const express = require("express");
const app = express();

app.get("/users/:userId", (req, res) => {
  const userId = Number(req.params.userId); // manual conversion
  if (Number.isNaN(userId)) {
    return res.status(400).json({ error: "userId must be a number" });
  }
  res.json({ userId });
});

app.listen(3000, () => console.log("Listening on http://localhost:3000"));`,
        lineByLine: [
          { lines: '4', text: '`:userId` marks the path parameter (FastAPI uses `{user_id}`).' },
          { lines: '5-8', text: 'Manual conversion and validation — FastAPI does this from the `int` type hint.' },
          { lines: '12', text: 'Express starts its own HTTP server; FastAPI relies on Uvicorn.' },
        ],
        run: 'node server.js',
        outputNote: 'Illustrative JavaScript (not executed in this course environment). Equivalent FastAPI code: `@app.get("/users/{user_id}")` with `user_id: int`.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Picking Node.js "because it is async" and Python "because it is slow".',
        why: 'FastAPI is also async; for I/O-bound APIs both perform well. The database is usually the bottleneck.',
        fix: 'Decide by team skills and needed libraries.',
      },
      {
        mistake: 'Forgetting validation in Express.',
        why: 'Express does not validate input; unchecked data causes bugs and security issues.',
        fix: 'Always add a schema validator (zod, Joi) in Express.',
      },
    ],
    bestPractices: [
      'Need Python’s ML/data libraries? FastAPI is the natural fit.',
      'Mixed teams can use FastAPI and generate TypeScript clients from `/openapi.json`.',
    ],
    realWorld:
      'A company’s web frontend team uses Express for a small backend-for-frontend layer, while the data team exposes model predictions through a FastAPI service that Express calls internally.',
    quiz: [
      {
        question: 'What is the strongest reason to pick FastAPI over Express for an ML service?',
        options: ['Express cannot serve JSON', 'Direct access to Python ML libraries', 'Node.js has no event loop', 'Express needs Django'],
        answer: 1,
        explanation: 'The model and its preprocessing usually live in Python libraries.',
      },
      {
        question: 'How does Express validate request data by default?',
        options: ['With Pydantic', 'It does not — you add a library', 'With OpenAPI', 'With type hints'],
        answer: 1,
        explanation: 'Express is minimal; validation comes from libraries like zod or Joi.',
      },
      {
        question: 'In Express, what type is `req.params.userId`?',
        options: ['number', 'string', 'boolean', 'It depends on the type hint'],
        answer: 1,
        explanation: 'URL parts are strings; you convert them yourself.',
      },
    ],
  },
];
