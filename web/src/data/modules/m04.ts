import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm04',
  number: 4,
  title: 'Environment Setup and First Application',
  shortTitle: 'Setup & First App',
  tagline: 'Install Python and FastAPI, write main.py, run the server and explore the automatic docs.',
  description:
    'Time to get your hands dirty. In this module you set up a clean, professional Python workspace and run your first FastAPI application — on **Windows (PowerShell / cmd)** and on **Linux / macOS**. Every command is shown for both.\n\nYou will create a project folder, isolate its packages in a **virtual environment**, install `fastapi[standard]`, record dependencies in `requirements.txt`, write `main.py`, and start a development server with `fastapi dev` or `uvicorn main:app --reload`.\n\nFinally you will open your API in the browser, try it in **Swagger UI**, read it in **ReDoc**, and look at the raw **OpenAPI** JSON FastAPI generates. Module 5 then builds real endpoints on top of this setup.',
  icon: 'Terminal',
  color: 'teal',
  difficulty: 'beginner',
  dependsOn: ['m03'],
  outcomes: [
    'Install Python and check its version on Windows, macOS and Linux',
    'Create, activate and deactivate a virtual environment (including the PowerShell execution-policy fix)',
    'Install FastAPI with the [standard] extras and explain what they add',
    'Write and run a first FastAPI app with `fastapi dev` and `uvicorn main:app --reload`',
    'Explain host, port, 127.0.0.1 vs 0.0.0.0 and auto-reload',
    'Use Swagger UI, ReDoc and /openapi.json to explore and test an API',
  ],
  groups: [
    { id: 'm04-python', title: 'Python & project folder', description: 'Install Python, check the version, create a project folder and a virtual environment.' },
    { id: 'm04-install', title: 'Installing packages', description: 'Install FastAPI and Uvicorn, and track dependencies in requirements.txt.' },
    { id: 'm04-first-app', title: 'Your first app', description: 'Create main.py, understand app = FastAPI(), and write the first endpoint.' },
    { id: 'm04-run', title: 'Running the server', description: 'Start the dev server, understand host/port, auto-reload and localhost.' },
    { id: 'm04-docs', title: 'Interactive docs', description: 'Swagger UI, ReDoc and the OpenAPI schema behind them.' },
  ],
  visual: {
    type: 'custom',
    title: 'How a FastAPI app starts and runs',
    caption: 'From typing `fastapi dev main.py` to serving the first request.',
    component: 'app-startup',
  },
};

export default mod;
