import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'swagger-ui',
    moduleId: 'm04',
    groupId: 'm04-docs',
    title: 'Swagger UI (/docs)',
    summary: 'An interactive web page, generated from your code, where you can read and try every endpoint of your API.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['run-dev-server', 'automatic-docs'],
    related: ['redoc', 'openapi-schema', 'access-localhost'],
    keywords: ['swagger', '/docs', 'try it out', 'interactive docs', 'swagger_ui_parameters'],
    learningObjectives: [
      'Open Swagger UI and find your endpoints',
      'Send requests with “Try it out” and read the response',
      'Customise the docs URL and basic Swagger UI settings',
    ],
    what:
      '**Swagger UI** is an open-source web interface that reads an OpenAPI schema and shows every endpoint as an expandable block. FastAPI serves it at **`/docs`** (e.g. `http://127.0.0.1:8000/docs`). Each block shows the method, path, parameters, request body schema, possible responses — and a **“Try it out”** button that sends real requests to your running server.',
    why:
      'You can test GET, POST, PUT, DELETE… without writing a client or installing tools, and frontend developers can see exactly what to send and what comes back.',
    how:
      '1. The browser loads `/docs` — a small HTML page from FastAPI.\n2. The page downloads Swagger UI’s JavaScript/CSS from a CDN.\n3. Swagger UI fetches `/openapi.json` and renders it.\n4. “Try it out” → fill in parameters → **Execute**: the browser sends a real HTTP request to your API and displays the **curl command**, the **request URL**, the **response code**, **body** and **headers**.',
    when:
      'Constantly during development; for manual testing; when sharing an API with teammates.',
    whenNot:
      'Not a replacement for automated tests (Module 15). For private production APIs you may disable or protect it.',
    where:
      'Every FastAPI project. Many companies expose `/docs` on internal/staging environments for QA and frontend teams.',
    analogy:
      'Swagger UI is a remote control with labelled buttons for your API: press a button (Execute) and see what the TV (server) does.',
    explanation: [
      {
        heading: 'Tour of the page',
        body: '- **Header**: title, version and description from `FastAPI(...)`, plus a link to `/openapi.json`.\n- **Operations**: coloured by method (GET blue, POST green, PUT orange, DELETE red), grouped by `tags`.\n- **Parameters / Request body**: required fields marked with `*`; types and constraints shown.\n- **Responses**: documented status codes and example bodies.\n- **Schemas**: all Pydantic models at the bottom.',
      },
      {
        heading: 'Customising',
        body: '```python\napp = FastAPI(\n    docs_url="/api-docs",                      # move it\n    swagger_ui_parameters={"defaultModelsExpandDepth": -1},  # hide the Schemas section\n)\n```\n`docs_url=None` disables it. Swagger UI needs internet access to load its assets from cdn.jsdelivr.net unless you self-host them.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'What happens when you press Execute',
      actors: [
        { id: 'you', label: 'You', icon: 'User', color: 'sky' },
        { id: 'browser', label: 'Swagger UI (browser)', icon: 'Globe', color: 'emerald' },
        { id: 'api', label: 'FastAPI app', icon: 'Server', color: 'violet' },
      ],
      steps: [
        { from: 'browser', to: 'api', label: 'GET /openapi.json', detail: 'When /docs loads, Swagger UI downloads the schema to know your endpoints.' },
        { from: 'api', to: 'browser', label: '200 schema', detail: 'FastAPI returns the generated OpenAPI JSON; Swagger UI renders it.' },
        { from: 'you', to: 'browser', label: 'Try it out → Execute', detail: 'You fill in item_id = 5 and q = pen.' },
        { from: 'browser', to: 'api', label: 'GET /items/5?q=pen', detail: 'A real HTTP request from your browser to your server.' },
        { from: 'api', to: 'browser', label: '200 {"item_id":5,"q":"pen"}', detail: 'Swagger UI shows the curl command, request URL, status, body and headers.' },
      ],
    },
    syntax: 'http://127.0.0.1:8000/docs\napp = FastAPI(docs_url="/docs", swagger_ui_parameters={...})',
    examples: [
      {
        id: 'swagger-try-it',
        title: 'Try it out on the first app',
        language: 'text',
        description: 'With the first app running (`fastapi dev main.py`), open /docs, expand **GET /items/{item_id}**, click **Try it out**, enter `item_id = 5`, `q = pen`, press **Execute**. Swagger UI shows:',
        code: `Curl
curl -X 'GET' \\
  'http://127.0.0.1:8000/items/5?q=pen' \\
  -H 'accept: application/json'

Request URL
http://127.0.0.1:8000/items/5?q=pen`,
        request: 'GET http://127.0.0.1:8000/items/5?q=pen',
        output: `Code: 200
Response body:
{
  "item_id": 5,
  "q": "pen"
}
Response headers:
 content-length: 23
 content-type: application/json
 server: uvicorn`,
        outputNote: 'The response body and headers are what the server really returns for this request (verified with TestClient/curl); the panel layout is described, not a screenshot. Swagger UI also shows a date header.',
      },
      {
        id: 'swagger-customise',
        title: 'Move /docs and tweak Swagger UI',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI(
    docs_url="/api-docs",
    swagger_ui_parameters={"defaultModelsExpandDepth": -1, "tryItOutEnabled": True},
)
client = TestClient(app)
print(client.get("/docs").status_code, client.get("/api-docs").status_code)`,
        lineByLine: [
          { lines: '5', text: 'Serve Swagger UI at /api-docs instead of /docs.' },
          { lines: '6', text: 'Hide the Schemas section and open every operation in “Try it out” mode.' },
          { lines: '9', text: 'The old URL now returns 404; the new one 200.' },
        ],
        run: 'python main.py',
        output: '404 200',
        outputNote: 'Real output (FastAPI 0.165). The parameters are written into the generated HTML as SwaggerUIBundle options.',
      },
    ],
    commonMistakes: [
      {
        mistake: '/docs shows a blank page.',
        why: 'No internet (CDN assets cannot load), or a browser extension/corporate proxy blocks cdn.jsdelivr.net.',
        fix: 'Check the browser console; allow the CDN or self-host the assets.',
      },
      {
        mistake: 'Changes to endpoints do not appear in /docs.',
        why: 'The server did not reload (crashed or not in dev mode) or the browser cached the page.',
        fix: 'Check the server terminal; refresh the page.',
      },
      {
        mistake: 'Treating a green 200 in Swagger as “fully tested”.',
        why: 'One manual call does not cover edge cases.',
        fix: 'Write automated tests with TestClient/pytest.',
      },
    ],
    bestPractices: [
      'Use tags, summaries and examples so /docs is easy to navigate.',
      'Copy the generated curl command into bug reports.',
      'Decide deliberately whether /docs is public in production.',
    ],
    realWorld:
      'A QA engineer tests a new `POST /orders` endpoint entirely from /docs on the staging server, then copies the curl command of a failing case into a Jira ticket for the developer.',
    quiz: [
      {
        question: 'What does Swagger UI load to know your endpoints?',
        options: ['main.py', '/openapi.json', 'requirements.txt', 'The database'],
        answer: 1,
        explanation: 'It renders the OpenAPI schema.',
      },
      {
        question: 'What does “Execute” do?',
        options: ['Simulates a response', 'Sends a real HTTP request to your running API', 'Runs your tests', 'Restarts the server'],
        answer: 1,
        explanation: 'It is a real request — POST/DELETE will really change data.',
      },
      {
        question: 'How do you disable Swagger UI?',
        options: ['Delete /docs folder', 'FastAPI(docs_url=None)', 'pip uninstall swagger', 'It cannot be disabled'],
        answer: 1,
        explanation: 'Setting docs_url to None removes the route.',
      },
    ],
  },
  {
    id: 'redoc',
    moduleId: 'm04',
    groupId: 'm04-docs',
    title: 'ReDoc (/redoc)',
    summary: 'A clean, read-only, three-panel documentation page generated from the same OpenAPI schema.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['swagger-ui'],
    related: ['swagger-ui', 'openapi-schema', 'automatic-docs'],
    keywords: ['redoc', '/redoc', 'api reference', 'documentation page'],
    learningObjectives: [
      'Open ReDoc and compare it with Swagger UI',
      'Know when ReDoc is the better choice',
    ],
    what:
      '**ReDoc** is another open-source viewer for OpenAPI schemas. FastAPI serves it at **`/redoc`**. It shows a navigation menu on the left, detailed descriptions in the middle and request/response samples on the right. Unlike Swagger UI it is **read-only** — there is no “Try it out”.',
    why:
      'ReDoc is optimised for *reading*: long descriptions, nested schemas and many endpoints are easier to browse. It is a good “reference manual” for API consumers.',
    how:
      'FastAPI returns a tiny HTML page containing `<redoc spec-url="/openapi.json">` and a script tag loading ReDoc from a CDN. ReDoc fetches the schema and renders it.',
    when:
      'Sharing documentation with external partners or non-developers; reviewing your API design.',
    whenNot:
      'When you need to send test requests — use Swagger UI.',
    where:
      'Public API reference pages; internal developer portals.',
    analogy:
      'Swagger UI is a test-drive; ReDoc is the glossy brochure.',
    explanation: [
      {
        heading: 'Swagger UI vs ReDoc',
        body: '- **Interactive**: Swagger UI yes; ReDoc no.\n- **Layout**: Swagger UI — collapsible list; ReDoc — three panels with search.\n- **Best for**: Swagger UI — developers testing; ReDoc — readers and partners.\n- **URL**: `/docs` vs `/redoc`; change with `redoc_url=...` or disable with `redoc_url=None`.',
      },
    ],
    syntax: 'http://127.0.0.1:8000/redoc\napp = FastAPI(redoc_url="/reference")',
    examples: [
      {
        id: 'redoc-html',
        title: 'What /redoc actually returns',
        language: 'html',
        description: 'Fetching /redoc from the first app returns this HTML (shortened). Everything else is done in the browser by ReDoc’s JavaScript.',
        code: `<!DOCTYPE html>
<html>
<head>
<title>FastAPI - ReDoc</title>
<meta charset="utf-8"/>
...
</head>
<body>
<noscript>
    ReDoc requires Javascript to function. Please enable it to browse the documentation.
</noscript>
<redoc spec-url="/openapi.json"></redoc>
<script src="https://cdn.jsdelivr.net/npm/redoc@2/bundles/redoc.standalone.js"> </script>
</body>
</html>`,
        request: 'GET http://127.0.0.1:8000/redoc',
        output: '200 text/html; charset=utf-8',
        outputNote: 'Real response (FastAPI 0.165), HTML shortened with "...". The page title uses the app title ("FastAPI" by default).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Looking for a “Try it out” button in ReDoc.',
        why: 'ReDoc is read-only.',
        fix: 'Use /docs for interactive testing.',
      },
      {
        mistake: 'Blank page offline.',
        why: 'ReDoc’s script comes from a CDN.',
        fix: 'Connect to the internet or self-host the bundle.',
      },
    ],
    bestPractices: [
      'Write good docstrings and model descriptions — ReDoc displays them prominently.',
      'Share /redoc links with partners and /docs links with developers.',
    ],
    realWorld:
      'A SaaS company publishes its public API reference by rendering its FastAPI `openapi.json` with ReDoc on a docs subdomain.',
    quiz: [
      {
        question: 'What is the main difference between ReDoc and Swagger UI?',
        options: ['ReDoc uses XML', 'ReDoc is read-only; Swagger UI can send requests', 'ReDoc needs Django', 'There is none'],
        answer: 1,
        explanation: 'ReDoc is documentation-only.',
      },
      {
        question: 'Where does ReDoc get its content?',
        options: ['main.py directly', '/openapi.json', 'README.md', 'A database'],
        answer: 1,
        explanation: '`<redoc spec-url="/openapi.json">`.',
      },
      {
        question: 'How do you move ReDoc to /reference?',
        options: ['FastAPI(redoc_url="/reference")', 'Rename a file', '@app.get("/reference")', 'It cannot be moved'],
        answer: 0,
        explanation: 'redoc_url controls the route.',
      },
    ],
  },
  {
    id: 'openapi-schema',
    moduleId: 'm04',
    groupId: 'm04-docs',
    title: 'OpenAPI Documentation (/openapi.json)',
    summary: 'The machine-readable JSON description of your API that powers /docs and /redoc — read the real schema of your first app.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['first-endpoint', 'what-is-json'],
    related: ['automatic-docs', 'swagger-ui', 'redoc', 'pydantic-role'],
    keywords: ['openapi', 'openapi.json', 'schema', 'json schema', 'operationId', 'specification'],
    learningObjectives: [
      'Explain what the OpenAPI specification is',
      'Read the main parts of /openapi.json: info, paths, parameters, responses, components',
      'Get the schema from code with app.openapi()',
    ],
    what:
      '**OpenAPI** is an industry-standard format (formerly “Swagger specification”) for describing HTTP APIs in JSON or YAML. FastAPI generates an **OpenAPI 3.1** document for your app and serves it at **`/openapi.json`**. Swagger UI and ReDoc are just viewers of this file.',
    why:
      'Because the schema is machine-readable, tools can use it to generate client libraries (TypeScript, Java, Swift…), mock servers, tests, and API gateway configs. It is also a precise contract between backend and frontend teams.',
    how:
      'At the first request to `/openapi.json`, FastAPI calls `app.openapi()`, which walks all routes and builds:\n- `openapi` — the spec version (`3.1.0`);\n- `info` — title and version;\n- `paths` — each path and method with `summary`, `operationId`, `parameters` (`in`: path/query/header/cookie, `required`, `schema`), `requestBody`, `responses`;\n- `components.schemas` — reusable JSON Schemas (your Pydantic models plus FastAPI’s `HTTPValidationError`).\n\nThe result is cached on `app.openapi_schema`.',
    when:
      'Whenever another program needs to understand your API: code generators, contract tests, API gateways, documentation portals, LLM tool definitions.',
    where:
      'Frontend teams run `openapi-typescript` or `openapi-generator` against `/openapi.json` to get typed clients; API gateways import it to create routes.',
    analogy:
      'If your API is a building, the OpenAPI file is the architectural blueprint — Swagger UI and ReDoc are two different artists’ drawings of that blueprint.',
    explanation: [
      {
        heading: 'Reading the first app’s schema',
        body: '- `"summary": "Read Item"` comes from the function name `read_item`.\n- `"operationId": "read_item_items__item_id__get"` — unique id (function + path + method), used by client generators.\n- `item_id`: `"in": "path"`, `"required": true`, `"type": "integer"` — from `item_id: int`.\n- `q`: `"in": "query"`, `"required": false`, `anyOf [string, null]` — from `q: str | None = None`.\n- `"422"` response was added automatically because the endpoint has parameters that can fail validation.\n- `"schema": {}` for 200 means “any JSON” — because no response model was declared. Add one to document the output.',
      },
      {
        heading: 'Getting the schema in code',
        body: '```python\nimport json\nfrom main import app\nprint(json.dumps(app.openapi(), indent=2))\n```\nHandy for saving the schema to a file in CI and diffing it to catch breaking changes.',
      },
    ],
    syntax: 'GET /openapi.json\nschema = app.openapi()',
    examples: [
      {
        id: 'openapi-first-app',
        title: 'The real /openapi.json of the first app',
        language: 'python',
        filename: 'show_schema.py',
        description: 'The app has `GET /` and `GET /items/{item_id}` (see “Creating the First Endpoint”). We fetch the schema with TestClient and pretty-print it.',
        code: `import json

from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI!"}


@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "q": q}


client = TestClient(app)
print(json.dumps(client.get("/openapi.json").json(), indent=2))`,
        lineByLine: [
          { lines: '6-16', text: 'The first app.' },
          { lines: '19-20', text: 'Request /openapi.json in memory and pretty-print it.' },
        ],
        run: 'python show_schema.py',
        request: 'GET /openapi.json',
        output: `{
  "openapi": "3.1.0",
  "info": {
    "title": "FastAPI",
    "version": "0.1.0"
  },
  "paths": {
    "/": {
      "get": {
        "summary": "Read Root",
        "operationId": "read_root__get",
        "responses": {
          "200": {
            "description": "Successful Response",
            "content": {
              "application/json": {
                "schema": {}
              }
            }
          }
        }
      }
    },
    "/items/{item_id}": {
      "get": {
        "summary": "Read Item",
        "operationId": "read_item_items__item_id__get",
        "parameters": [
          {
            "name": "item_id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer",
              "title": "Item Id"
            }
          },
          {
            "name": "q",
            "in": "query",
            "required": false,
            "schema": {
              "anyOf": [
                {
                  "type": "string"
                },
                {
                  "type": "null"
                }
              ],
              "title": "Q"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Successful Response",
            "content": {
              "application/json": {
                "schema": {}
              }
            }
          },
          "422": {
            "description": "Validation Error",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/HTTPValidationError"
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "HTTPValidationError": {
        "properties": {
          "detail": {
            "items": {
              "$ref": "#/components/schemas/ValidationError"
            },
            "type": "array",
            "title": "Detail"
          }
        },
        "type": "object",
        "title": "HTTPValidationError"
      },
      "ValidationError": {
        "properties": {
          "loc": {
            "items": {
              "anyOf": [
                {
                  "type": "string"
                },
                {
                  "type": "integer"
                }
              ]
            },
            "type": "array",
            "title": "Location"
          },
          "msg": {
            "type": "string",
            "title": "Message"
          },
          "type": {
            "type": "string",
            "title": "Error Type"
          },
          "input": {
            "title": "Input"
          },
          "ctx": {
            "type": "object",
            "title": "Context"
          }
        },
        "type": "object",
        "required": [
          "loc",
          "msg",
          "type"
        ],
        "title": "ValidationError"
      }
    }
  }
}`,
        outputNote: 'Real, complete output captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Editing the generated JSON by hand.',
        why: 'It is regenerated from code; manual edits are lost.',
        fix: 'Change the code (types, docstrings, `responses=...`), or customise via `app.openapi` override for advanced cases.',
      },
      {
        mistake: 'Ignoring `"schema": {}` responses.',
        why: 'Clients cannot know the response shape; generated clients get `any` types.',
        fix: 'Declare response models / return types (Module 5).',
      },
    ],
    bestPractices: [
      'Declare response models so the schema documents outputs, not just inputs.',
      'Commit a snapshot of openapi.json in CI to detect breaking API changes.',
      'Use meaningful function names — they become summaries and operationIds.',
    ],
    realWorld:
      'A frontend team runs `npx openapi-typescript http://localhost:8000/openapi.json -o api.d.ts` after each backend change, so TypeScript immediately flags any field that was renamed on the server.',
    quiz: [
      {
        question: 'Which OpenAPI version does current FastAPI generate?',
        options: ['2.0', '3.0.0', '3.1.0', '4.0'],
        answer: 2,
        explanation: 'The real output shows "openapi": "3.1.0".',
      },
      {
        question: 'Where does `"summary": "Read Item"` come from?',
        options: ['A config file', 'The function name read_item', 'The path', 'The docstring'],
        answer: 1,
        explanation: 'Without an explicit summary FastAPI title-cases the function name.',
      },
      {
        question: 'Why does `/items/{item_id}` document a 422 response but `/` does not?',
        options: ['Random', 'Only endpoints with parameters/body can fail validation', '/ is a GET', '422 is only for POST'],
        answer: 1,
        explanation: 'read_root has no inputs, so it cannot produce validation errors.',
      },
    ],
  },
];
