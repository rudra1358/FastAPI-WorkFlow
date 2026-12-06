import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'ci-cd-basics',
    moduleId: 'm16',
    groupId: 'm16-cicd-ops',
    title: 'CI/CD: Continuous Integration and Delivery',
    summary: 'Automatically test, build and deploy every change so releases become boring and safe.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['pytest-basics', 'docker-basics'],
    related: ['github-actions-ci', 'environment-separation', 'dockerfile', 'secrets-management'],
    keywords: ['ci', 'cd', 'continuous integration', 'continuous delivery', 'continuous deployment', 'pipeline', 'rollback', 'blue-green', 'canary'],
    learningObjectives: [
      'Define CI, continuous delivery and continuous deployment',
      'Describe the stages of a typical FastAPI pipeline',
      'Explain rollbacks, rolling, blue-green and canary deployments',
    ],
    what:
      '- **Continuous Integration (CI)**: every push or pull request is automatically checked: install dependencies, lint, run tests, build the Docker image. Broken changes are caught within minutes, before merging.\n- **Continuous Delivery (CD)**: every change that passes CI is packaged and *ready* to deploy (e.g. an image in a registry); a human clicks "deploy".\n- **Continuous Deployment**: the same, but deploys to production automatically.\n\nThe automated sequence of steps is called a **pipeline**.',
    why:
      'Manual deploys ("SSH in, git pull, restart") are slow, easy to get wrong and hard to repeat. A pipeline makes every release identical, records who deployed what, runs the tests nobody remembers to run, and lets small changes ship many times a day with little risk.',
    how:
      'A typical pipeline (see the visual):\n1. Developer pushes a branch and opens a pull request.\n2. CI runs lint + tests (often with a real Postgres service container).\n3. On merge to `main`, the Docker image is built and tagged with the commit SHA, then pushed to a registry.\n4. CD deploys it to **staging**; smoke tests hit `/health` and a few key endpoints.\n5. Promotion to **production** (manual approval or automatic), using a safe rollout strategy.\n6. Monitoring watches error rates; if they jump, roll back to the previous image tag.',
    when:
      'From the first project that more than one person touches, or that has real users. Even a solo project benefits from tests running on every push.',
    whenNot:
      'Do not build a complex multi-stage release process for a weekend prototype; one workflow that runs tests is enough to start.',
    where:
      'GitHub Actions, GitLab CI, CircleCI, Jenkins, Azure Pipelines, Google Cloud Build, AWS CodePipeline. Deployment tools like Argo CD watch a Git repo and sync Kubernetes ("GitOps").',
    analogy:
      'A car factory assembly line with quality checkpoints. Each car (commit) passes the same inspections in the same order; a faulty one is pulled off the line before it reaches a customer.',
    explanation: [
      {
        heading: 'Rollout strategies',
        body: '- **Rolling update**: replace instances a few at a time (default on most platforms).\n- **Blue-green**: run the new version (green) next to the old (blue), switch all traffic at once, keep blue for instant rollback.\n- **Canary**: send a small percentage (say 5 %) of traffic to the new version, watch metrics, then increase.\n- **Rollback**: redeploy the previous image tag. Easy only if images are immutable and tagged by version/SHA.',
      },
      {
        heading: 'Database migrations in pipelines',
        body: 'Run `alembic upgrade head` as a separate pipeline step (or a platform pre-deploy command) **before** new code starts. Write migrations that are backwards compatible (add columns first, remove old ones in a later release), so old and new code can run side by side during a rolling update.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'The full deployment workflow',
      caption: 'From a commit on your laptop to a monitored production release.',
      stages: [
        { id: 'dev', label: 'Local development', icon: 'Laptop', color: 'sky', detail: 'Write code, run `fastapi dev` and `pytest` locally. Commit on a feature branch.' },
        { id: 'push', label: 'Push / pull request', icon: 'GitBranch', color: 'slate', detail: 'git push to GitHub opens or updates a pull request; this triggers the CI workflow.', output: 'on: pull_request' },
        { id: 'ci', label: 'CI: lint + test', icon: 'FlaskConical', color: 'emerald', detail: 'GitHub Actions installs dependencies, runs ruff and pytest. A red check blocks merging.', output: '42 passed in 3.1s' },
        { id: 'build', label: 'Build image', icon: 'Box', color: 'cyan', detail: 'After merge to main, docker build creates an image tagged with the commit SHA.', output: 'ghcr.io/acme/api:3f9c2e1' },
        { id: 'registry', label: 'Push to registry', icon: 'Package', color: 'violet', detail: 'The image is pushed to GHCR/ECR/Artifact Registry so platforms can pull it.' },
        { id: 'staging', label: 'Deploy to staging', icon: 'TestTube', color: 'amber', detail: 'Migrations run, the new version starts, smoke tests call /health and key endpoints.' },
        { id: 'prod', label: 'Deploy to production', icon: 'Rocket', color: 'orange', detail: 'After approval (or automatically), a rolling/canary rollout replaces old instances.' },
        { id: 'monitor', label: 'Monitor & roll back', icon: 'Activity', color: 'rose', detail: 'Dashboards and alerts watch errors and latency. If they spike, redeploy the previous tag.' },
      ],
    },
    examples: [
      {
        id: 'pipeline-stages-text',
        title: 'A pipeline described as stages',
        language: 'text',
        code: `pull_request  -> lint, unit tests, integration tests (Postgres service)
push to main  -> tests again, build image, push ghcr.io/acme/api:<sha>
              -> deploy <sha> to staging, run migrations, smoke test
manual gate   -> deploy <sha> to production (rolling), watch dashboards
on alert      -> redeploy previous <sha> (rollback)`,
        description: 'The next topic implements the first two lines as a real GitHub Actions workflow.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Deploying from a developer laptop.',
        why: 'Untracked local changes reach production; nobody can reproduce the build.',
        fix: 'Only deploy images built by CI from a commit in the repo.',
      },
      {
        mistake: 'Ignoring flaky tests ("just re-run it").',
        why: 'People stop trusting CI and real failures slip through.',
        fix: 'Fix or quarantine flaky tests quickly.',
      },
    ],
    bestPractices: [
      'Keep CI fast (minutes): cache dependencies and Docker layers.',
      'Protect `main`: require passing checks and review before merge.',
      'Tag images by commit SHA; deploy the same image to staging and production.',
      'Automate rollback and practise it.',
    ],
    realWorld:
      'A fintech team merges about 20 pull requests a day. Each merge produces an image that goes to staging automatically; production deploys are canaries at 5 % for 15 minutes with automatic rollback if the error rate rises above 1 %.',
    quiz: [
      {
        question: 'Continuous Delivery vs Continuous Deployment?',
        options: ['Identical terms', 'Delivery keeps every change ready to deploy (manual trigger); Deployment releases automatically', 'Delivery is for mobile apps only', 'Deployment skips tests'],
        answer: 1,
        explanation: 'The difference is the final automatic production release.',
      },
      {
        question: 'What makes rollback easy?',
        options: ['Using the latest tag', 'Immutable images tagged by version/SHA', 'Editing code on the server', 'Deleting old images'],
        answer: 1,
        explanation: 'You can redeploy an exact previous image.',
      },
      {
        question: 'A canary deployment…',
        options: ['Sends a small share of traffic to the new version first', 'Deletes the old version immediately', 'Runs only on weekends', 'Skips monitoring'],
        answer: 0,
        explanation: 'Canaries limit the blast radius of a bad release.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'github-actions-ci',
    moduleId: 'm16',
    groupId: 'm16-cicd-ops',
    title: 'GitHub Actions for FastAPI',
    summary: 'A real workflow: checkout, set up Python, install, lint, pytest, then build the Docker image.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['ci-cd-basics', 'pytest-basics', 'testclient', 'dockerfile'],
    related: ['secrets-management', 'docker-compose', 'environment-separation'],
    keywords: ['github actions', 'workflow', '.github/workflows', 'ci.yml', 'actions/checkout', 'actions/setup-python', 'build-push-action', 'jobs', 'steps', 'runs-on', 'secrets'],
    learningObjectives: [
      'Read and write a workflow file: triggers, jobs, steps',
      'Run pytest on every push and pull request',
      'Build a Docker image after tests pass, with layer caching',
      'Validate workflow YAML locally and use secrets correctly',
    ],
    what:
      '**GitHub Actions** is GitHub’s built-in automation. You add YAML files in `.github/workflows/`; each **workflow** has **triggers** (`on: push`), one or more **jobs** (each runs on a fresh virtual machine called a *runner*, e.g. `ubuntu-latest`), and each job has **steps**: either shell commands (`run:`) or reusable **actions** (`uses: actions/checkout@v6`).',
    why:
      'It is free for public repositories (with usage limits for private ones; check current pricing), lives next to your code, and shows a green check or red cross on every pull request, so broken code cannot sneak into `main`.',
    how:
      '1. A push/PR event matches the `on:` triggers.\n2. GitHub starts a runner VM for each job (jobs run in parallel unless `needs:` orders them).\n3. Steps run top to bottom: check out code → install Python → install dependencies (cached) → lint → test.\n4. If any step exits non-zero, the job fails and the PR shows a red cross.\n5. The `docker` job `needs: test`, so it only runs if tests passed; it builds the image using the GitHub Actions cache for layers.',
    when:
      'Every repository hosted on GitHub that has tests (and if it has no tests, add one `/health` test and start here).',
    whenNot:
      'Do not put long-lived cloud keys in workflows if you can use OIDC; do not run deploy steps on `pull_request` from forks (they cannot access secrets, by design).',
    where:
      '`.github/workflows/ci.yml` in nearly every open-source Python project.',
    explanation: [
      {
        heading: 'Expressions and secrets',
        body: '`${{ ... }}` is GitHub’s expression syntax: `${{ github.sha }}` is the commit id; `${{ secrets.REGISTRY_TOKEN }}` reads an encrypted secret you add under *Settings → Secrets and variables → Actions*. Secrets are masked (`***`) in logs.',
      },
      {
        heading: 'Testing against a real Postgres',
        body: 'Jobs can start **service containers**:\n```yaml\n    services:\n      postgres:\n        image: postgres:17\n        env:\n          POSTGRES_PASSWORD: postgres\n        ports: ["5432:5432"]\n        options: >-\n          --health-cmd pg_isready --health-interval 5s --health-retries 10\n```\nThen set `DATABASE_URL: postgresql+psycopg://postgres:postgres@localhost:5432/postgres` for the test step.',
      },
      {
        heading: 'Pushing and deploying (next step)',
        body: 'To publish the image, log in with `docker/login-action` (for GHCR the built-in `GITHUB_TOKEN` with `packages: write` permission works), set `push: true`, and add a deploy job (e.g. `gcloud run deploy --image ...`, `aws ecs update-service`, or the platform’s deploy hook). Prefer OIDC (`permissions: id-token: write`) to authenticate to clouds without stored keys.',
      },
      {
        heading: 'Action versions',
        body: 'We use `actions/checkout@v6`, `actions/setup-python@v6`, `docker/setup-buildx-action@v3` and `docker/build-push-action@v6`, the current major versions when this was written. Check each action’s Marketplace page for the latest major version; Dependabot can keep them updated automatically.',
      },
    ],
    examples: [
      {
        id: 'ci-workflow',
        title: '.github/workflows/ci.yml',
        language: 'yaml',
        filename: '.github/workflows/ci.yml',
        code: `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the code
        uses: actions/checkout@v6

      - name: Set up Python
        uses: actions/setup-python@v6
        with:
          python-version: "3.13"
          cache: pip

      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt -r requirements-dev.txt

      - name: Lint
        run: ruff check .

      - name: Run tests
        env:
          ENVIRONMENT: test
          DATABASE_URL: sqlite:///./test.db
          SECRET_KEY: ci-only-not-a-real-secret
        run: pytest -q

  docker:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build image (no push)
        uses: docker/build-push-action@v6
        with:
          context: .
          push: false
          tags: myapi:\${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max`,
        lineByLine: [
          { lines: '1', text: 'Display name in the Actions tab.' },
          { lines: '3-7', text: 'Triggers: pushes to main and pull requests targeting main.' },
          { lines: '9-10', text: 'Least privilege: the automatic GITHUB_TOKEN can only read the repo.' },
          { lines: '13-14', text: 'Job `test` runs on a fresh Ubuntu VM.' },
          { lines: '16-17', text: 'Download your repository into the runner.' },
          { lines: '19-23', text: 'Install Python 3.13 and cache pip downloads between runs (keyed on your requirements files).' },
          { lines: '25-28', text: 'Install app + dev dependencies (pytest, ruff, httpx…). `|` starts a multi-line script.' },
          { lines: '30-31', text: 'Fail fast on lint errors.' },
          { lines: '33-38', text: 'Run tests with test-only configuration. These are fake values, not secrets.' },
          { lines: '40-42', text: 'Second job; `needs: test` makes it wait for tests to pass.' },
          { lines: '46-47', text: 'Buildx enables BuildKit features such as cache export.' },
          { lines: '49-56', text: 'Build the Dockerfile, tag with the commit SHA, do not push, and reuse/save layer cache in the GitHub Actions cache.' },
        ],
        executionSteps: [
          'You push to a branch with an open PR targeting main.',
          'GitHub starts the `test` job on ubuntu-latest.',
          'Checkout → Python 3.13 → pip install (cache hit makes this fast) → ruff → pytest.',
          'If all pass, the `docker` job starts and builds the image.',
          'Both jobs green → the PR shows a green check and can be merged.',
        ],
        run: 'python validate.py   # parses the workflow with PyYAML\npytest -q',
        output: `top-level keys: ['name', True, 'permissions', 'jobs']
jobs: ['test', 'docker']
- test: 5 steps, needs=None
- docker: 3 steps, needs=test

.                                                                        [100%]
1 passed in 0.23s`,
        outputNote: 'Real local output: YAML validated with PyYAML 6, then the project’s test run. Notice `True` instead of "on": YAML 1.1 parsers treat the bare word `on` as a boolean. GitHub reads it correctly; it only matters if your own scripts parse workflows. We could not run the workflow on GitHub’s servers from here.',
      },
      {
        id: 'validate-workflow',
        title: 'Validate workflow YAML locally',
        language: 'python',
        filename: 'validate.py',
        code: `import yaml

with open(".github/workflows/ci.yml") as f:
    workflow = yaml.safe_load(f)

print("top-level keys:", list(workflow))
print("jobs:", list(workflow["jobs"]))
for name, job in workflow["jobs"].items():
    print(f"- {name}: {len(job['steps'])} steps, needs={job.get('needs')}")`,
        lineByLine: [
          { lines: '1', text: 'PyYAML (`pip install pyyaml`).' },
          { lines: '3-4', text: '`safe_load` parses YAML into Python dicts/lists and raises an error with a line number on bad indentation.' },
          { lines: '6-9', text: 'Print the structure as a sanity check.' },
        ],
        description: 'A syntax error (e.g. bad indentation) raises `yaml.YAMLError` with the line number before you push. For full semantic checks use `actionlint`.',
      },
      {
        id: 'ci-test-file',
        title: 'The test the workflow runs',
        language: 'python',
        filename: 'tests/test_health.py',
        code: `from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}`,
        output: `.                                                                        [100%]
1 passed in 0.23s`,
        outputNote: 'Real pytest 9.2 output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Tabs or inconsistent indentation in the YAML.',
        why: 'YAML forbids tabs for indentation; the workflow fails to load.',
        fix: 'Use 2 spaces; validate locally with PyYAML or actionlint.',
      },
      {
        mistake: 'Printing secrets or writing them into files that are uploaded as artifacts.',
        why: 'Masking only covers exact matches in logs; artifacts are downloadable.',
        fix: 'Pass secrets only via `env:` to the steps that need them.',
      },
      {
        mistake: 'Using `actions/checkout@main` or unpinned third-party actions.',
        why: 'A changed or compromised action runs with access to your repo.',
        fix: 'Pin major versions for official actions and commit SHAs for third-party ones.',
      },
    ],
    bestPractices: [
      'Cache pip and Docker layers to keep CI under a few minutes.',
      'Set minimal `permissions:` per workflow.',
      'Require the CI check in branch protection rules.',
      'Add a matrix (`python-version: ["3.12", "3.13"]`) for libraries that support several versions.',
    ],
    realWorld:
      'An open-source FastAPI library runs this workflow on every PR from contributors. Maintainers only review code that is already green, and a separate release workflow publishes to PyPI when a tag is pushed.',
    quiz: [
      {
        question: 'What does `needs: test` do?',
        options: ['Installs pytest', 'Runs this job only after the test job succeeds', 'Skips tests', 'Runs both jobs on one VM'],
        answer: 1,
        explanation: 'It creates a dependency between jobs.',
      },
      {
        question: 'How do you read an encrypted repository secret?',
        options: ['$SECRET_NAME', '${{ secrets.SECRET_NAME }}', 'os.secret()', 'It is impossible'],
        answer: 1,
        explanation: 'The secrets context.',
      },
      {
        question: 'Why does PyYAML show `True` as a top-level key?',
        options: ['The file is broken', 'YAML 1.1 treats the bare word `on` as boolean true', 'GitHub renamed it', 'A Python bug'],
        answer: 1,
        explanation: 'GitHub’s parser handles it; just be aware when scripting.',
      },
    ],
    challenge: {
      title: 'Add a Postgres service',
      description: 'Extend the `test` job so integration tests run against PostgreSQL 17 started as a service container, with DATABASE_URL pointing to it.',
      hints: ['`services:` goes at the job level, next to `runs-on`.', 'Map `5432:5432` and use `localhost` in the URL.', 'Add a health-cmd so tests start only when Postgres is ready.'],
      solution: `  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready
          --health-interval 5s
          --health-timeout 3s
          --health-retries 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-python@v6
        with:
          python-version: "3.13"
          cache: pip
      - run: pip install -r requirements.txt -r requirements-dev.txt
      - name: Run tests
        env:
          DATABASE_URL: postgresql+psycopg://postgres:postgres@localhost:5432/test_db
        run: pytest -q`,
      solutionExplanation: 'GitHub starts the service container before the steps and waits for its health check. Because the job runs directly on the VM, the published port is reachable at localhost.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'production-logging',
    moduleId: 'm16',
    groupId: 'm16-cicd-ops',
    title: 'Logging in Production',
    summary: 'Structured JSON logs to stdout, the right log levels, and a request log line for every call.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['custom-middleware', 'python-exceptions'],
    related: ['logging-architecture', 'production-monitoring', 'observability-opentelemetry', 'health-checks'],
    keywords: ['logging', 'json logs', 'structured logging', 'log levels', 'stdout', 'structlog', 'loguru', 'formatter', 'request log'],
    learningObjectives: [
      'Explain why production logs should be structured (JSON) and go to stdout',
      'Use log levels correctly (DEBUG, INFO, WARNING, ERROR, CRITICAL)',
      'Write a JSON formatter and a request-logging middleware',
      'Know what never to log',
    ],
    what:
      'A **log** is a timestamped record of something that happened in your app: a request, an error, a payment. **Structured logging** writes each record as machine-readable data (usually one **JSON** object per line) instead of free text, so tools can search and aggregate fields like `status=500` or `path=/orders`.\n\n**Log levels** mark importance: `DEBUG` (detailed developer info) < `INFO` (normal events) < `WARNING` (unexpected but handled) < `ERROR` (an operation failed) < `CRITICAL` (the app may not continue).',
    why:
      'In production you cannot attach a debugger or watch a terminal. Logs are how you answer "what happened at 03:12 for user 42?". Plain text is hard to search across millions of lines and many instances; JSON fields can be filtered and graphed in tools like Grafana Loki, Elasticsearch/OpenSearch, Datadog, Google Cloud Logging or AWS CloudWatch.',
    how:
      '1. Configure Python’s `logging` once at startup: a handler that writes to **stdout**, a formatter that outputs JSON, and a level from config (`LOG_LEVEL`).\n2. Code logs events with `logger.info("...", extra={...})` to add fields.\n3. A middleware logs one line per request: method, path, status, duration.\n4. The container platform captures stdout and ships it to a log store (twelve-factor: "treat logs as event streams"; the app never manages log files).\n5. Records below the configured level (e.g. DEBUG in production) are dropped cheaply.',
    when:
      'Every deployed app. Use INFO in production, DEBUG temporarily when investigating.',
    whenNot:
      'Logs are not metrics: do not log every cache hit to count them; use a counter metric. Do not log inside tight loops.',
    where:
      'Libraries such as **structlog**, **python-json-logger** and **loguru** make this easier; the standard library is enough to start, as shown below.',
    explanation: [
      {
        heading: 'Never log these',
        body: '- Passwords, tokens, API keys, full `Authorization` headers\n- Full credit card numbers, government IDs\n- Whole request bodies by default (they may contain any of the above)\n\nLog **identifiers** (user_id, order_id, request_id) instead of personal data, and check your local data protection rules (e.g. GDPR).',
      },
      {
        heading: 'Logging exceptions',
        body: 'Inside an `except` block use `logger.exception("payment failed")`. It logs at ERROR level *with the traceback*, which our formatter puts into an `exception` field. Unhandled exceptions in FastAPI are already logged by Uvicorn; add your own handler to include request context.',
      },
      {
        heading: 'Uvicorn’s own logs',
        body: 'Uvicorn logs to the `uvicorn.error` and `uvicorn.access` loggers. In production many teams disable the access log (`--no-access-log`) and emit their own structured request log (like the middleware below) so all lines share one JSON format. To format Uvicorn’s logs too, pass `--log-config logging.json` (a `dictConfig`).',
      },
    ],
    examples: [
      {
        id: 'json-logging-middleware',
        title: 'JSON logs + request logging middleware',
        language: 'python',
        filename: 'jsonlog.py',
        code: `import json
import logging
import sys
import time
from datetime import datetime, timezone

from fastapi import FastAPI, Request


class JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        log = {
            "time": datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        # Extra structured fields passed with logger.info(..., extra={...})
        for key in ("method", "path", "status", "duration_ms"):
            if hasattr(record, key):
                log[key] = getattr(record, key)
        if record.exc_info:
            log["exception"] = self.formatException(record.exc_info)
        return json.dumps(log)


handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JSONFormatter())
logger = logging.getLogger("app")
logger.setLevel(logging.INFO)  # from an env var in real apps
logger.addHandler(handler)

app = FastAPI()


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    logger.info(
        "request finished",
        extra={
            "method": request.method,
            "path": request.url.path,
            "status": response.status_code,
            "duration_ms": round((time.perf_counter() - start) * 1000, 2),
        },
    )
    return response


@app.get("/orders/{order_id}")
def get_order(order_id: int):
    logger.debug("this DEBUG line is hidden at INFO level")
    if order_id == 0:
        logger.warning("suspicious order id requested")
    return {"order_id": order_id}`,
        lineByLine: [
          { lines: '10-24', text: 'A custom formatter turning each LogRecord into one JSON line: time (UTC ISO 8601), level, logger name, message, plus optional extra fields and the traceback if present.' },
          { lines: '19-21', text: '`extra={...}` values become attributes on the record; we copy known keys into the JSON.' },
          { lines: '27-31', text: 'Send logs to stdout with our formatter. Level INFO hides DEBUG lines.' },
          { lines: '36-50', text: 'Middleware: measure the duration, call the endpoint, then log one structured line per request.' },
          { lines: '53-58', text: 'Endpoint logging at DEBUG (hidden) and WARNING (shown).' },
        ],
        executionSteps: [
          'GET /orders/42 enters the middleware; a timer starts.',
          'The endpoint runs; its DEBUG line is filtered out by the INFO level.',
          'The middleware logs "request finished" with method/path/status/duration as JSON.',
          'For /orders/0 the endpoint also logs a WARNING before the request line.',
        ],
        run: 'python jsonlog_test.py   # TestClient calls /orders/42 and /orders/0',
        output: `{"time": "2026-12-05T19:58:13.512079+00:00", "level": "INFO", "logger": "app", "message": "request finished", "method": "GET", "path": "/orders/42", "status": 200, "duration_ms": 1.71}
{"time": "2026-12-05T19:58:13.517108+00:00", "level": "WARNING", "logger": "app", "message": "suspicious order id requested"}
{"time": "2026-12-05T19:58:13.517616+00:00", "level": "INFO", "logger": "app", "message": "request finished", "method": "GET", "path": "/orders/0", "status": 200, "duration_ms": 1.18}`,
        outputNote: 'Real output; times and durations differ on each run.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `print()` for logging.',
        why: 'No levels, no timestamps, no structure, cannot be filtered or silenced.',
        fix: 'Use `logging` (or structlog) with a JSON formatter.',
      },
      {
        mistake: 'Writing log files inside the container.',
        why: 'Files disappear with the container and fill the disk.',
        fix: 'Log to stdout/stderr and let the platform collect them.',
      },
      {
        mistake: 'Logging with f-strings containing sensitive objects (`logger.info(f"login {user_data}")`).',
        why: 'Passwords or tokens inside the object end up in logs.',
        fix: 'Log selected safe fields only.',
      },
    ],
    bestPractices: [
      'One JSON object per line, UTC timestamps, consistent field names.',
      'Include a request ID in every line (see m17 *Logging Architecture*).',
      'Make the level configurable via environment variable.',
      'Set retention policies in the log store; logs cost money.',
    ],
    realWorld:
      'During an outage an engineer queries the log store for `level=ERROR AND path="/checkout"` over the last 15 minutes, groups by `status`, and sees all failures started right after a deploy, then rolls back.',
    quiz: [
      {
        question: 'Why JSON logs instead of plain text?',
        options: ['They are shorter', 'Fields can be searched, filtered and aggregated by tools', 'Python requires it', 'They are encrypted'],
        answer: 1,
        explanation: 'Structured data is queryable.',
      },
      {
        question: 'With level INFO, which call is dropped?',
        options: ['logger.error()', 'logger.warning()', 'logger.info()', 'logger.debug()'],
        answer: 3,
        explanation: 'DEBUG is below INFO.',
      },
      {
        question: 'Where should a containerised app write logs?',
        options: ['/var/log/app.log inside the container', 'stdout/stderr', 'The database', 'A Git repo'],
        answer: 1,
        explanation: 'The platform collects standard output.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'production-monitoring',
    moduleId: 'm16',
    groupId: 'm16-cicd-ops',
    title: 'Monitoring and Metrics',
    summary: 'Measure request rate, errors and latency with Prometheus metrics, dashboards and alerts.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['production-logging', 'custom-middleware'],
    related: ['health-checks', 'observability-opentelemetry', 'performance-optimization', 'logging-architecture'],
    keywords: ['monitoring', 'metrics', 'prometheus', 'grafana', 'RED method', 'latency', 'p95', 'p99', 'alerting', 'sentry', 'uptime', 'SLO'],
    learningObjectives: [
      'Explain metrics vs logs and the RED method (Rate, Errors, Duration)',
      'Expose Prometheus metrics from FastAPI with low-cardinality labels',
      'Understand percentiles (p95/p99) and alerting on symptoms',
      'Know common tools: Prometheus/Grafana, cloud monitoring, Sentry, uptime checks',
    ],
    what:
      '**Monitoring** means continuously measuring your system and being alerted when something is wrong. **Metrics** are numbers over time: requests per second, error percentage, 95th-percentile latency, CPU, memory, database connections. Unlike logs (individual events), metrics are cheap aggregates ideal for dashboards and alerts.\n\nThe **RED method** for request-driven services: **R**ate (requests/s), **E**rrors (failed requests/s or %), **D**uration (latency distribution).',
    why:
      'Users should not be the ones telling you the API is down or slow. Metrics show trends (latency creeping up after a release), alerts wake someone when error rates spike, and dashboards make capacity decisions data-driven.',
    how:
      '1. The app records metrics in memory: a **counter** for requests (labelled by method, route template and status) and a **histogram** for durations.\n2. It exposes them at `/metrics` in Prometheus text format.\n3. **Prometheus** (or a cloud agent) scrapes `/metrics` every ~15 s and stores time series.\n4. **Grafana** dashboards graph rate, error % and p95 latency.\n5. **Alert rules** fire on symptoms users feel, e.g. "5xx rate > 2 % for 5 minutes" or "p95 > 800 ms", notifying Slack, email or PagerDuty.\n6. Separately: **error tracking** (Sentry) groups exceptions with stack traces, and **uptime checks** call `/health` from outside every minute.',
    when:
      'From the first production deploy: at least an uptime check and error tracking; add metrics dashboards as traffic grows.',
    whenNot:
      'Do not label metrics with unbounded values (user IDs, raw URLs like `/items/7`): every unique label combination creates a new time series and can overload Prometheus ("cardinality explosion").',
    where:
      'Prometheus + Grafana (open source, also as managed services), Datadog, New Relic, Google Cloud Monitoring, AWS CloudWatch, Azure Monitor; Sentry for errors; UptimeRobot/Better Stack/Checkly for uptime. OpenTelemetry can export the same metrics to any of them (m17).',
    explanation: [
      {
        heading: 'Percentiles, not averages',
        body: 'An average of 100 ms can hide that 5 % of users wait 3 seconds. **p95 latency** = 95 % of requests were faster than this value. Track p50 (typical), p95 and p99 (worst-case experience). Histograms make percentile calculation possible.',
      },
      {
        heading: 'Labels: use the route template',
        body: 'Use `request.scope["route"].path` (`/items/{item_id}`) as the label, not `request.url.path` (`/items/1`, `/items/2`, …). The demo below proves the template is available in middleware after `call_next`.',
      },
      {
        heading: 'Ready-made instrumentation',
        body: 'Packages like `prometheus-fastapi-instrumentator` add these metrics in two lines; OpenTelemetry instrumentation (m17) gives metrics *and* traces. Writing it by hand once, as below, shows what they do.',
      },
    ],
    examples: [
      {
        id: 'prometheus-metrics',
        title: 'Prometheus metrics middleware',
        language: 'python',
        filename: 'metrics_app.py',
        code: `import time

from fastapi import FastAPI, Request
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from starlette.responses import Response

REQUESTS = Counter(
    "http_requests_total", "Total HTTP requests", ["method", "route", "status"]
)
LATENCY = Histogram(
    "http_request_duration_seconds", "Request latency", ["route"],
    buckets=(0.05, 0.1, 0.5, 1.0),
)

app = FastAPI()


@app.middleware("http")
async def record_metrics(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    route = request.scope.get("route")
    route_path = route.path if route else "unmatched"  # "/items/{item_id}", not "/items/7"
    REQUESTS.labels(request.method, route_path, response.status_code).inc()
    LATENCY.labels(route_path).observe(time.perf_counter() - start)
    return response


@app.get("/items/{item_id}")
def read_item(item_id: int):
    return {"item_id": item_id}


@app.get("/metrics", include_in_schema=False)
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)`,
        lineByLine: [
          { lines: '4', text: '`prometheus-client` is the official Python library (`pip install prometheus-client`).' },
          { lines: '7-9', text: 'A counter only goes up; labels split it by method, route and status.' },
          { lines: '10-13', text: 'A histogram counts observations into latency buckets, enabling percentiles in Prometheus.' },
          { lines: '19-26', text: 'Middleware times each request and records both metrics after the response is produced.' },
          { lines: '22-23', text: 'After routing, Starlette stores the matched route in the scope; its `.path` is the template, which keeps label cardinality low.' },
          { lines: '34-36', text: 'Expose metrics in Prometheus text format; hidden from the OpenAPI docs.' },
        ],
        run: 'python metrics_test.py   # 3 good requests, 1 invalid (/items/abc), then prints matching lines of /metrics',
        output: `http_requests_total{method="GET",route="/items/{item_id}",status="200"} 3.0
http_requests_total{method="GET",route="/items/{item_id}",status="422"} 1.0
http_request_duration_seconds_count{route="/items/{item_id}"} 4.0`,
        outputNote: 'Real output (prometheus-client, FastAPI 0.165). Four requests to different item ids collapse into one route label. With several workers, each process has its own counters; prometheus-client has a multiprocess mode for that, or scrape each instance separately.',
      },
      {
        id: 'alert-rule',
        title: 'A Prometheus alert rule on error rate',
        language: 'yaml',
        filename: 'alerts.yml',
        code: `groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status=~"5.."}[5m]))
            / sum(rate(http_requests_total[5m])) > 0.02
        for: 5m
        labels:
          severity: page
        annotations:
          summary: "More than 2% of requests are failing"`,
        description: 'Fires when over 2 % of requests return 5xx for five minutes straight. Illustrative: needs a running Prometheus + Alertmanager.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Alerting on causes ("CPU > 80 %") instead of symptoms.',
        why: 'High CPU may be harmless; meanwhile real user-facing errors might not trigger anything.',
        fix: 'Page on user-visible symptoms (errors, latency, availability); use resource metrics for diagnosis.',
      },
      {
        mistake: 'Using the raw URL path as a label.',
        why: 'Millions of unique series exhaust memory in the metrics backend.',
        fix: 'Use the route template.',
      },
      {
        mistake: 'Too many noisy alerts.',
        why: 'People start ignoring them ("alert fatigue").',
        fix: 'Few, actionable alerts with clear runbooks.',
      },
    ],
    bestPractices: [
      'Track RED metrics per route plus saturation (CPU, memory, DB pool usage).',
      'Define SLOs (e.g. 99.9 % of requests succeed, p95 < 300 ms) and alert on them.',
      'Add Sentry (or similar) for exception tracking from day one.',
      'Monitor from outside too: an uptime check on `/health`.',
    ],
    realWorld:
      'After a release, the Grafana p95 latency panel for `/search` jumps from 120 ms to 900 ms. The alert pages the on-call engineer, who sees a missing database index in the new query and rolls back within minutes.',
    quiz: [
      {
        question: 'What does RED stand for?',
        options: ['Redis, Elastic, Docker', 'Rate, Errors, Duration', 'Read, Edit, Delete', 'Requests, Endpoints, Databases'],
        answer: 1,
        explanation: 'The three key signals for request-driven services.',
      },
      {
        question: 'Why use `/items/{item_id}` as the label instead of `/items/7`?',
        options: ['It looks nicer', 'To keep label cardinality bounded', 'Prometheus forbids numbers', 'For security'],
        answer: 1,
        explanation: 'Each unique label value creates a new time series.',
      },
      {
        question: 'p95 latency of 400 ms means…',
        options: ['Average is 400 ms', '95 % of requests took 400 ms or less', '95 requests took 400 ms', 'The slowest request took 400 ms'],
        answer: 1,
        explanation: 'Percentile definition.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'health-checks',
    moduleId: 'm16',
    groupId: 'm16-cicd-ops',
    title: 'Health Checks: Liveness vs Readiness',
    summary: '/health says "the process is alive"; /ready says "I can serve traffic right now, including my database".',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['first-endpoint', 'database-sessions'],
    related: ['docker-compose', 'production-monitoring', 'load-balancing', 'lifespan-events'],
    keywords: ['health check', 'liveness', 'readiness', 'startup probe', '/health', '/ready', '/healthz', 'kubernetes probes', '503'],
    learningObjectives: [
      'Explain liveness vs readiness and what each one triggers',
      'Implement fast `/health` and dependency-checking `/ready` endpoints',
      'Return 503 when not ready and avoid restart loops',
    ],
    what:
      'A **health check** is an endpoint that platforms call repeatedly to decide what to do with an instance:\n\n- **Liveness** (`/health`, `/healthz`, `/livez`): "Is the process alive and responsive?" If it fails repeatedly, the platform **restarts** the container. It should check *nothing external*.\n- **Readiness** (`/ready`, `/readyz`): "Can I handle requests right now?" It checks critical dependencies (database, maybe Redis). If it fails, the load balancer **stops sending traffic** to this instance (but does not kill it) until it recovers.\n- Kubernetes also has a **startup probe** for slow-starting apps (e.g. loading an ML model).',
    why:
      'Without health checks, a deploy can send traffic to an instance that has not finished starting, and a stuck process keeps receiving requests forever. Separating liveness and readiness prevents a classic outage: if the database blips and *liveness* checks the DB, the platform restarts **every** instance at once, making things worse.',
    how:
      '1. `/health` returns 200 immediately if the event loop can answer.\n2. `/ready` runs a tiny query (`SELECT 1`) with a short timeout; success → 200, failure → **503 Service Unavailable**.\n3. The platform polls both (e.g. every 10 s). Configured thresholds (e.g. 3 failures) avoid reacting to a single slow response.\n4. During shutdown you can make `/ready` fail first so the load balancer drains traffic before the process stops.',
    when:
      'Every deployed service. On simple PaaS platforms with a single health-check setting, point it at `/health` (or `/ready` if you want deploys to wait for the database).',
    whenNot:
      'Do not check *every* downstream service in readiness: if an optional recommendation API is down, your instance can still serve most traffic. Do not do heavy work in checks; they run constantly.',
    where:
      'Kubernetes `livenessProbe`/`readinessProbe`, AWS ALB target group health checks, Docker `HEALTHCHECK`, Compose `healthcheck`, Render/Railway health check path, Cloud Run startup/liveness probes.',
    analogy:
      'A shop worker. Liveness: are they conscious? (If not, call an ambulance = restart.) Readiness: is the till working and are they back from break? (If not, put up a "this counter is closed" sign = stop sending customers, but nobody calls an ambulance.)',
    explanation: [
      {
        heading: 'Startup probes and slow model loading',
        body: 'If startup takes long (e.g. loading a 2 GB ML model in lifespan), a liveness probe may kill the container before it is ready. Kubernetes offers a `startupProbe` that runs first; other platforms have an initial delay / grace period setting. Until startup succeeds, liveness and readiness are not evaluated.',
      },
      {
        heading: 'Graceful shutdown and draining',
        body: 'On SIGTERM, a well-behaved instance can start failing `/ready` so the load balancer stops sending new requests, while in-flight requests finish. Uvicorn’s `--timeout-graceful-shutdown` limits how long it waits.',
      },
    ],
    examples: [
      {
        id: 'liveness-readiness',
        title: 'Liveness and readiness endpoints',
        language: 'python',
        filename: 'health_app.py',
        code: `from fastapi import FastAPI, Response, status
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError

engine = create_engine("sqlite:///./app.db")

app = FastAPI()


@app.get("/health", tags=["ops"])
def liveness():
    """Liveness: is the process alive and able to answer? No external calls."""
    return {"status": "alive"}


@app.get("/ready", tags=["ops"])
def readiness(response: Response):
    """Readiness: can we actually serve traffic? Check critical dependencies."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except OperationalError:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "not ready", "database": "unreachable"}
    return {"status": "ready", "database": "ok"}`,
        lineByLine: [
          { lines: '5', text: 'Any SQLAlchemy engine; in production a PostgreSQL URL from settings.' },
          { lines: '10-13', text: 'Liveness does no I/O. If this cannot answer, the process is truly stuck.' },
          { lines: '16-25', text: 'Readiness opens a connection and runs `SELECT 1`. A connection failure becomes 503 with a helpful body.' },
        ],
        executionSteps: [
          'Load balancer calls GET /ready every 10 s.',
          'The endpoint borrows a connection and runs SELECT 1.',
          'Success → 200 → instance stays in rotation.',
          'Failure → 503 → instance removed from rotation (not restarted) until it passes again.',
        ],
        run: 'python health_test.py   # calls both endpoints, then points the engine at an impossible path',
        output: `200 {'status': 'alive'}
200 {'status': 'ready', 'database': 'ok'}
200 {'status': 'alive'}
503 {'status': 'not ready', 'database': 'unreachable'}`,
        outputNote: 'Real TestClient output. When the database broke, liveness stayed 200 (no pointless restart) while readiness returned 503. The *Docker Compose* topic shows the same with real Postgres/Redis containers.',
      },
      {
        id: 'k8s-probes',
        title: 'How a platform uses them (Kubernetes)',
        language: 'yaml',
        code: `livenessProbe:
  httpGet: { path: /health, port: 8000 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet: { path: /ready, port: 8000 }
  periodSeconds: 5
  failureThreshold: 2`,
        description: 'Illustrative container spec fragment. Other platforms have equivalent settings (ALB target group health check path, Render health check path, Docker HEALTHCHECK).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Checking the database in the liveness probe.',
        why: 'A short database outage makes every instance fail liveness, so all are restarted simultaneously, causing a full outage and a thundering herd on recovery.',
        fix: 'Liveness = process only; dependencies go in readiness.',
      },
      {
        mistake: 'Health endpoint behind authentication or rate limiting.',
        why: 'The platform gets 401/429 and marks healthy instances as dead.',
        fix: 'Keep health routes public (they reveal nothing sensitive) and exclude them from rate limits.',
      },
      {
        mistake: 'Readiness check without a timeout.',
        why: 'A hung database makes the check hang too, piling up requests.',
        fix: 'Use connection/statement timeouts (e.g. `connect_args={"connect_timeout": 2}` for psycopg).',
      },
    ],
    bestPractices: [
      'Keep checks fast (milliseconds) and side-effect free.',
      'Return 503 (not 500) for "not ready".',
      'Exclude health checks from access logs/metrics to reduce noise.',
      'Use a startup probe or longer initial delay for slow model loading.',
    ],
    realWorld:
      'During a 40-second database failover, readiness checks failed and the load balancer briefly returned 503s, but no containers were restarted. When the new primary came up, all instances became ready again within one check interval.',
    quiz: [
      {
        question: 'A failing liveness check typically causes…',
        options: ['Traffic removal only', 'A container restart', 'A database backup', 'Nothing'],
        answer: 1,
        explanation: 'Liveness failures trigger restarts.',
      },
      {
        question: 'Which status should /ready return when the DB is unreachable?',
        options: ['200', '404', '503', '302'],
        answer: 2,
        explanation: '503 Service Unavailable signals temporary inability.',
      },
      {
        question: 'Why should liveness not check the database?',
        options: ['Databases do not support SELECT 1', 'A DB outage would restart all instances at once', 'It is too secure', 'FastAPI forbids it'],
        answer: 1,
        explanation: 'Restarts do not fix the database and make recovery harder.',
      },
    ],
  },
];
