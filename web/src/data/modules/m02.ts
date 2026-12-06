import type { Module } from '../../types/content';

const mod: Module = {
  id: "m02",
  number: 2,
  title: "Python Prerequisites for FastAPI",
  shortTitle: "Python Prereqs",
  tagline: "Exactly the Python you need to read and write FastAPI code - nothing more.",
  description: `FastAPI is "just Python" - but it leans heavily on a few Python features that beginners often skip: **type hints**, **decorators**, **classes**, **\`async\`/\`await\`** and **virtual environments**. If those feel shaky, FastAPI code looks like magic. Once they are clear, FastAPI becomes obvious.

This module teaches only what FastAPI actually uses. Every topic ends with a **"Where this shows up in FastAPI"** section, so you always see *why* you are learning it.

Most examples are pure standard-library Python and can be run right here in your browser. The async examples need a real Python installation; their real output is shown.`,
  icon: "Code2",
  color: "amber",
  difficulty: "beginner",
  dependsOn: [],
  outcomes: [
    "Use Python's core data types and collections the way API code does (dicts and lists of dicts everywhere)",
    "Write functions with defaults, keyword arguments, *args/**kwargs and type hints",
    "Build a decorator from scratch and explain what @app.get(...) really does",
    "Create classes, use inheritance, and recognise how Pydantic models build on that",
    "Handle errors with try/except and raise your own exceptions",
    "Organise code in modules and packages, and manage dependencies with venv and pip",
    "Read configuration from environment variables",
    "Explain async/await and the event loop, and why blocking calls hurt async code",
  ],
  groups: [
    {
      id: "m02-basics",
      title: "Data and control flow",
      description: "Variables, types, collections, conditions, loops and comprehensions - the raw material of every request handler.",
    },
    {
      id: "m02-functions",
      title: "Functions, decorators and classes",
      description: "How Python packages behaviour: functions, flexible arguments, lambdas, decorators and object-oriented code.",
    },
    {
      id: "m02-errors-io",
      title: "Errors, files and configuration",
      description: "Handling failures, reading and writing files, and configuring apps with environment variables.",
    },
    {
      id: "m02-project",
      title: "Modules, packages and tooling",
      description: "Splitting code across files, importing it, and isolating dependencies with venv and pip.",
    },
    {
      id: "m02-types-async",
      title: "Type hints and async",
      description: "The two features FastAPI is built on: type hints (validation, docs) and async/await (concurrency).",
    },
  ],
  visual: {
    type: "pipeline",
    title: "From Python feature to FastAPI feature",
    caption: "Each Python concept in this module powers a specific part of FastAPI.",
    stages: [
      {
        id: "types",
        label: "Type hints",
        icon: "Tags",
        color: "violet",
        detail: "`item_id: int` tells FastAPI to convert and validate the value, and to document it in /docs.",
        output: "def read(item_id: int)",
      },
      {
        id: "deco",
        label: "Decorators",
        icon: "AtSign",
        color: "amber",
        detail: "`@app.get('/items')` is a decorator that registers your function as the handler for a URL.",
        output: "@app.get('/items')",
      },
      {
        id: "classes",
        label: "Classes",
        icon: "Box",
        color: "sky",
        detail: "Pydantic models are classes; inheritance lets you share fields between UserCreate and UserPublic.",
        output: "class Item(BaseModel)",
      },
      {
        id: "exceptions",
        label: "Exceptions",
        icon: "AlertTriangle",
        color: "rose",
        detail: "`raise HTTPException(404)` is an ordinary Python exception that FastAPI turns into an HTTP response.",
        output: "raise HTTPException(...)",
      },
      {
        id: "async",
        label: "async / await",
        icon: "Timer",
        color: "emerald",
        detail: "`async def` endpoints let one server process wait on many slow I/O operations at the same time.",
        output: "async def read(): ...",
      },
    ],
  },
};

export default mod;
