# FastAPI Workflow Navigator

An interactive learning website that teaches **FastAPI from zero to production**, then shows how to **serve machine-learning models** with it.

The whole course is laid out as one connected map. You can click any concept to open a lesson that covers:
- what it is, why it exists, how it works, when to use it and when not to;
- an animation of the process;
- code you can step through line by line, and often run in the browser;
- common mistakes, a quiz and a challenge.

| | |
|---|---|
| **18 modules, 468 topics** | From "what is a backend?" up to architecture, plus a full *FastAPI for ML & AI* module (125 topics). 655 code examples in total |
| **Workflow map** | Zoomable dependency graph of every topic, with search, filters and prerequisite highlighting |
| **Code playground** | Real Python (Pyodide/WebAssembly) in the browser. It can start a FastAPI app and send it HTTP requests |
| **15 projects** | 4 backend projects (CRUD → auth → e-commerce → production), 10 ML serving projects and a 26-step notebook-to-API workshop, each with its own passing test suite |
| **Progress** | Saved in `localStorage`, with continue-where-you-stopped, export/import and reset |

## Repository layout

```
web/                    The website (React + TypeScript + Vite)
  src/data/             ALL course content, kept separate from the UI
    modules/mXX.ts        one file per module (title, groups, outcomes, visual)
    topics/mXX/*.ts       topics, grouped by module
    projects/*.ts         project walkthroughs (source code is imported from /examples)
    visuals/              data for the step-by-step animations
    playground/           starter programs for the code playground
  src/components/       UI building blocks (workflow map, visuals, code blocks…)
  src/pages/            one file per route
  src/lib/              progress store, search, Pyodide runner, theme
  scripts/qa-content.mjs  content integrity checker
examples/
  projects/             backend projects (each has its own README, tests, Dockerfile)
  ml/                   ML serving projects (train.py → saved model → FastAPI app)
```

## Run the website

You need Node.js 20 or newer.

```bash
cd web
npm install
npm run dev          # http://localhost:5173
```

Other commands:

```bash
npm run build        # type-check + production build into web/dist
npm run preview      # serve the production build
npm run qa           # check content: broken prerequisite ids, empty groups, unknown icons…
```

`web/dist` is a static site. Any static host works: Cloudflare Pages, Netlify, GitHub Pages or Vercel. The `public/_redirects` file sends every route to `index.html` so deep links work.

### Deploy to GitHub Pages (works on mobile)

`npm run build:static` builds a version with `#/` URLs and relative asset paths. It works from any sub-folder and on hosts that have no rewrite rules.

The workflow `.github/workflows/pages.yml` builds and publishes it on every push. Turn it on once:

1. Open the repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Go to **Actions → Deploy site to GitHub Pages → Run workflow**, or push a commit.

The site is then served at `https://<user>.github.io/<repo>/`.

Progress is saved per browser. To move it between devices, use **Progress → Copy progress**, then **Paste progress** on the other device.

## Run an example project

Each folder in `examples/` is a standalone project with its own `README.md`. A typical run looks like this:

```bash
cd examples/projects/task-api
python -m venv .venv
.venv\Scripts\activate             # Windows PowerShell
# source .venv/bin/activate        # macOS / Linux
pip install -r requirements.txt
pytest -q
fastapi dev app/main.py            # http://127.0.0.1:8000/docs
```

ML projects need a model before the API can serve it, so train one first with `python train.py`. Trained model files (`*.joblib`) are git-ignored and rebuilt by that script.

## How the code was verified

- The Python examples and projects were run against **FastAPI 0.165, Starlette 1.10, Pydantic 2.14, SQLAlchemy 2.1, scikit-learn 1.9 and Python 3.13**.
- Every output shown in a lesson is the captured output of that run.
- When output could not be captured here (Windows-only commands, real cloud deploys, browser-only JavaScript), the lesson labels it as illustrative.
- In-browser runs use Pyodide 314 (Python 3.14 with FastAPI 0.136 and Pydantic 2.12). The playground patches FastAPI's thread pool to run inline, because WebAssembly has no threads. Everything else behaves like a normal FastAPI app.

## Adding content

1. Create or edit a file in `web/src/data/topics/<module>/`. Topics are picked up automatically, so there is no list to update.
2. Use the `Topic` type in `web/src/types/content.ts`. `web/src/data/EXAMPLE_TOPIC.md` explains every field.
3. Run `npm run qa` and `npm run build`.
