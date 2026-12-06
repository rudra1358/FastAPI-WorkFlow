import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm03',
  number: 3,
  title: 'Introduction to FastAPI',
  shortTitle: 'FastAPI Intro',
  tagline: 'What FastAPI is, how it is built, and when it is (and is not) the right tool.',
  description:
    'FastAPI is a modern Python *web framework* — a library that turns your Python functions into an API that other programs can call over HTTP. You describe your data with ordinary **type hints**, and FastAPI uses them to validate requests, convert data to JSON and write interactive documentation for you.\n\nThis module opens the hood before you write real projects. You will meet the parts FastAPI is built on — **ASGI** (the contract between server and app), **Uvicorn** (the server), **Starlette** (the web toolkit) and **Pydantic** (the data validator) — and see a raw ASGI app with no framework at all.\n\nYou will also compare FastAPI honestly with Flask, Django, Django REST Framework and Node.js Express. FastAPI is excellent for APIs, but it is not always the best choice — knowing the trade-offs is part of being a professional.\n\nNext, in Module 4, you will install everything and run your first app.',
  icon: 'Zap',
  color: 'emerald',
  difficulty: 'beginner',
  dependsOn: ['m01', 'm02'],
  outcomes: [
    'Explain in plain words what FastAPI is and what problems it solves',
    'Describe the request path Client → Uvicorn → ASGI → FastAPI → Starlette/Pydantic → your code',
    'Write and test a raw ASGI application without any framework',
    'Explain the difference between ASGI and WSGI',
    'Choose between FastAPI, Flask, Django, DRF and Express for a given project using honest trade-offs',
    'List the main FastAPI features: automatic docs, type validation, serialization, async support',
  ],
  groups: [
    { id: 'm03-intro', title: 'What & why', description: 'What FastAPI is and why so many teams pick it.' },
    { id: 'm03-compare', title: 'Comparisons', description: 'FastAPI vs Flask, Django, Django REST Framework and Express — honest trade-offs.' },
    { id: 'm03-internals', title: 'How it works inside', description: 'ASGI, Uvicorn, Starlette and Pydantic — the pieces under FastAPI.' },
    { id: 'm03-features', title: 'Features', description: 'Automatic docs, validation, serialization and where the performance really comes from.' },
  ],
  visual: {
    type: 'custom',
    title: 'The FastAPI architecture',
    caption: 'Client → Uvicorn → ASGI → FastAPI → Starlette / Pydantic → your code → response.',
    component: 'fastapi-architecture',
  },
};

export default mod;
