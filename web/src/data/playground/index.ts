/**
 * Playground starter programs. Each .py file was executed and its HTTP behaviour verified
 * (FastAPI 0.165 + httpx ASGITransport, the same mechanism the in-browser console uses).
 */
import helloApi from './hello_api.py?raw';
import todoCrud from './todo_crud.py?raw';
import authDependency from './auth_dependency.py?raw';
import mlPredictApi from './ml_predict_api.py?raw';
import pydanticScript from './pydantic_script.py?raw';

export interface PlaygroundRequest {
  method: string;
  path: string;
  body?: string;
  headers?: Record<string, string>;
  note?: string;
}

export interface PlaygroundExample {
  id: string;
  title: string;
  description: string;
  code: string;
  kind: 'script' | 'app';
  /** Suggested requests to try (app examples). */
  requests?: PlaygroundRequest[];
}

export const PLAYGROUND_EXAMPLES: PlaygroundExample[] = [
  {
    id: 'hello-api',
    title: 'Hello FastAPI',
    description: 'Your first two endpoints: a fixed route and a route with a path parameter plus an optional query parameter.',
    code: helloApi,
    kind: 'app',
    requests: [
      { method: 'GET', path: '/' },
      { method: 'GET', path: '/greet/Asha?excited=true' },
      { method: 'GET', path: '/openapi.json', note: 'the auto-generated API schema' },
    ],
  },
  {
    id: 'todo-crud',
    title: 'CRUD with Pydantic',
    description: 'Create, list, update and delete todos stored in a dictionary. Try sending an empty title to see a 422.',
    code: todoCrud,
    kind: 'app',
    requests: [
      { method: 'POST', path: '/todos', body: '{"title": "Learn FastAPI"}' },
      { method: 'POST', path: '/todos', body: '{"title": ""}', note: 'invalid → 422' },
      { method: 'GET', path: '/todos' },
      { method: 'PATCH', path: '/todos/1' },
      { method: 'GET', path: '/todos?done=true' },
      { method: 'DELETE', path: '/todos/1' },
    ],
  },
  {
    id: 'auth-dependency',
    title: 'Dependency: current user',
    description: 'A dependency reads the Authorization header and returns the user — or stops the request with 401.',
    code: authDependency,
    kind: 'app',
    requests: [
      { method: 'GET', path: '/me', note: 'no token → 401' },
      { method: 'GET', path: '/me', headers: { Authorization: 'Bearer secret-token-asha' } },
      { method: 'GET', path: '/public' },
    ],
  },
  {
    id: 'ml-predict',
    title: 'ML prediction API (scikit-learn)',
    description: 'Lifespan loads a model once, Pydantic validates features, the pipeline predicts. Takes a few seconds the first time (downloads NumPy, pandas, scikit-learn into your browser).',
    code: mlPredictApi,
    kind: 'app',
    requests: [
      { method: 'POST', path: '/predict', body: '{"age": 30, "income": 50000, "experience": 5}' },
      { method: 'POST', path: '/predict', body: '{"age": 45, "income": 120000, "experience": 20}' },
      { method: 'POST', path: '/predict', body: '{"age": 12, "income": -1, "experience": 5}', note: 'invalid → 422' },
    ],
  },
  {
    id: 'pydantic-script',
    title: 'Pydantic validation (script)',
    description: 'A plain Python script: validate data with a Pydantic model and print the results.',
    code: pydanticScript,
    kind: 'script',
  },
];
