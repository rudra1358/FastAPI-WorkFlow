import type { Topic } from '../../../types/content';

/*
 * m18 — 18.8 MLOps with FastAPI (group m18-mlops).
 * Python examples were executed (MLflow 3.18, scipy, prometheus_client 0.26, pandera 0.36,
 * sklearn 1.9.1). Dockerfiles, GitHub Actions YAML and Grafana setup were NOT executed.
 */

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'mlops-overview',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'MLOps Overview: What Happens After model.fit()',
    summary: 'MLOps is the set of practices that take a model from a notebook to a reliable, monitored, regularly improved production service. See the whole lifecycle and where FastAPI fits.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['ml-arch-complete-implementation'],
    related: ['ml-model-lifecycle', 'mlflow-model-registry', 'data-drift', 'docker-ml-api', 'ml-cicd', 'prometheus-grafana-monitoring'],
    keywords: ['MLOps', 'lifecycle', 'DevOps', 'monitoring', 'registry', 'retraining', 'deployment', 'reproducibility'],
    learningObjectives: [
      'Describe the MLOps lifecycle from data to retraining',
      'Explain why ML systems fail differently from normal software',
      'Map each lifecycle stage to a concrete tool and a topic in this section',
    ],
    what: '**MLOps** (Machine Learning Operations) applies DevOps ideas — automation, version control, testing, monitoring — to machine learning. Besides code, ML systems have two more things that change: **data** and **models**. MLOps makes all three reproducible, testable and observable.\n\nThe lifecycle: **data → validation → training → evaluation → registry → packaging (Docker) → deployment (FastAPI) → monitoring → retraining** — and round again.',
    why: 'A model that scored 0.87 AUC in a notebook can silently decay to 0.56 in production (you will see exactly that in `model-performance-monitoring`) because the world changes. Normal software does not get worse on its own; ML software does. Without MLOps you only notice when a business metric collapses.',
    how: '1. **Track experiments** (params, metrics, artifacts) — MLflow.\n2. **Validate data** before training and at inference — Pydantic, pandera.\n3. **Register models** with versions and aliases (`@champion`) — MLflow Model Registry.\n4. **Package** API + model in a Docker image.\n5. **Deploy** behind FastAPI with health checks; release gradually (canary).\n6. **Log & monitor** predictions, latency, drift, real accuracy — Prometheus, Grafana, logs.\n7. **Retrain** on fresh data when monitoring says so — automated by CI/CD pipelines.',
    when: 'As soon as a model is used by anyone besides you. Start small: versioned artifacts, logging and a drift check already give 80% of the value.',
    whenNot: 'Do not build a full platform (Kubeflow, feature stores) for a single student project — adopt practices step by step as pain appears.',
    where: 'Every company running models in production: banks (credit risk), telecoms (churn), e-commerce (recommendations), healthcare (triage).',
    analogy: 'Launching a model is like opening a restaurant, not cooking one great meal. You need suppliers checked (data validation), recipes written down (experiment tracking), a hygiene inspection (tests), opening procedures (deployment) and daily tasting (monitoring) — and you update the menu when tastes change (retraining).',
    explanation: [
      {
        heading: 'Three things change: code, data, model',
        body: '```text\nArtifact   Versioned with         Tested by                    Monitored by\n---------  ---------------------  ---------------------------  ---------------------------\nCode       git                    unit tests, API tests        error rates, latency\nData       snapshots / DVC / SQL  schema checks (pandera)      drift (PSI, KS)\nModel      registry (MLflow)      quality gates, behaviour     real accuracy, outputs\n```',
      },
      {
        heading: 'Training code vs inference code',
        body: 'Throughout this section, examples are labelled:\n- **TRAINING CODE** — runs offline (laptop, CI, scheduled job) and produces an artifact.\n- **INFERENCE CODE** — the FastAPI service that loads the artifact and answers requests.\n- **MONITORING CODE** — reads logs/metrics and decides if something is wrong.\nKeeping them separate is the most important architectural habit in MLOps.',
      },
      {
        heading: 'Maturity levels (practical)',
        body: '- **Level 0:** notebook → joblib file copied to a server by hand.\n- **Level 1:** scripted training pipeline, registry, Docker, CI tests, logging, drift reports.\n- **Level 2:** automated retraining triggered by monitoring, canary releases, feature stores.\nMost teams aim for level 1. This section teaches level 1 with pointers to level 2.',
      },
    ],
    visual: { type: 'custom', title: 'The MLOps lifecycle', caption: 'Click each stage: what happens there, which tool is typical, and what can go wrong.', component: 'mlops-lifecycle' },
    examples: [
      {
        id: 'mlops-map',
        title: 'Lifecycle stage → tool → topic in this section',
        language: 'text',
        code: `Stage                    Typical tools                      Topic
-----------------------  ---------------------------------  ------------------------------
Experiment tracking      MLflow, Weights & Biases           mlflow-model-registry
Model registry/versions  MLflow Registry, cloud registries  mlflow-model-registry
Artifacts                joblib/skops/ONNX + metadata       model-artifact-management
Pipelines                Python scripts, Airflow, Prefect   training-inference-pipelines
Data validation          Pydantic, pandera, GX              ml-data-validation
Serving                  FastAPI + Uvicorn                  (sections 18.1-18.7)
Packaging                Docker (CPU / CUDA images)         docker-ml-api
Release                  canary, A/B, rollback              ab-testing-canary-rollback
Logging                  structured JSON logs               prediction-logging
Metrics                  Prometheus + Grafana               prometheus-grafana-monitoring
Quality monitoring       ground-truth joins                 model-performance-monitoring
Drift                    PSI, KS test, Evidently            data-drift, concept-drift-retraining
Automation               GitHub Actions, GitLab CI          ml-cicd
Scaling / GPUs           workers, queues, Triton, cloud     gpu-inference-scaling`,
      },
    ],
    commonMistakes: [
      { mistake: 'Treating deployment as the finish line.', why: 'Models decay as data changes.', fix: 'Plan monitoring and retraining from day one.' },
      { mistake: 'Mixing training and inference code in one script.', why: 'Hard to test, slow startup, training dependencies in production.', fix: 'Separate pipelines; share only feature code.' },
      { mistake: 'Adopting a heavyweight platform first.', why: 'Lots of complexity before value.', fix: 'Versioned artifacts + logging + drift checks first.' },
    ],
    bestPractices: [
      'Version code, data references and models together.',
      'Automate the path from training to deployment with gates.',
      'Monitor inputs, outputs and real accuracy — not just CPU and errors.',
    ],
    realWorld: 'A telecom churn model was retrained by hand once a year. After adding a scheduled pipeline, a registry and weekly drift reports, the team detected a pricing change within a week and shipped a retrained model in two days instead of discovering the problem in the annual review.',
    quiz: [
      { question: 'What makes ML systems different from normal software in production?', options: ['They are written in Python', 'They can degrade without code changes because data changes', 'They cannot be tested', 'They do not need servers'], answer: 1, explanation: 'Data and the world change; models decay.' },
      { question: 'Which three things does MLOps version?', options: ['Code, data, model', 'Only code', 'Only models', 'Servers, networks, users'], answer: 0, explanation: 'All three determine behaviour.' },
      { question: 'Monitoring an ML API should include...', options: ['Only CPU usage', 'Inputs (drift), outputs and real accuracy as well as latency/errors', 'Only HTTP status codes', 'Nothing after launch'], answer: 1, explanation: 'Model-specific signals matter.' },
    ],
  },

  {
    id: 'ml-model-lifecycle',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'The Model Lifecycle: Stages, Owners and Hand-offs',
    summary: 'Follow one model through development, staging, production, monitoring and retirement — and learn what each stage hands to the next.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['mlops-overview'],
    related: ['mlflow-model-registry', 'training-inference-pipelines', 'ab-testing-canary-rollback', 'model-versioning'],
    keywords: ['lifecycle', 'staging', 'production', 'champion', 'challenger', 'retirement', 'model card'],
    learningObjectives: [
      'Name the stages of a model\'s life',
      'Know which artifact moves between stages',
      'Understand champion/challenger terminology',
    ],
    what: 'A model\'s life: **develop** (experiments) → **validate** (offline evaluation, review) → **stage** (deployed to a test environment) → **release** (canary → full production, becomes the *champion*) → **monitor** → **retrain / replace** by a *challenger* → **retire** (archived but kept for audits).',
    why: 'Clear stages make it obvious who approves what, which model is live, and how to go back. Without them, "which model is in production?" becomes a hard question.',
    how: '- Each trained model gets a **version** in a registry.\n- **Aliases** mark roles: `@champion` (serving), `@challenger` (being tested).\n- Promotion = moving an alias, not copying files.\n- The FastAPI service loads "whatever is `@champion`" — so releasing and rolling back do not need code changes.\n- Every version keeps metadata: data snapshot, metrics, owner, intended use (a short **model card**).',
    when: 'Any model maintained over time or by more than one person.',
    whenNot: 'One-off analyses that never serve predictions.',
    where: 'Regulated industries require it (audit trails for credit, insurance, health models).',
    analogy: 'A drug going through lab tests, clinical trials, approval, market surveillance and eventual withdrawal — each stage with its own checks and paperwork.',
    explanation: [
      {
        heading: 'What moves between stages',
        body: '```text\nStage        Input                       Output (hand-off)\n-----------  --------------------------  ---------------------------------------\nDevelop      data snapshot, ideas        tracked runs (params, metrics)\nValidate     best runs                   registered version + evaluation report\nStage        version N                   integration tests passed in staging\nRelease      version N @challenger       canary metrics OK -> alias @champion\nMonitor      live traffic                drift/performance reports, alerts\nRetrain      fresh labelled data         version N+1 (back to Validate)\nRetire       old version                 archived artifact + metadata (audit)\n```',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'One model version from idea to retirement',
      stages: [
        { id: 'dev', label: 'Develop', icon: 'FlaskConical', color: 'sky', detail: 'Notebook and scripts; every experiment tracked with params and metrics.', output: 'runs in MLflow' },
        { id: 'val', label: 'Validate', icon: 'ShieldCheck', color: 'violet', detail: 'Offline metrics vs the quality gate, fairness and behaviour tests, peer review.', output: 'churn-classifier v3' },
        { id: 'stage', label: 'Staging', icon: 'Boxes', color: 'amber', detail: 'Docker image deployed to a test environment; API and load tests.', output: 'image churn-api:1.3.0' },
        { id: 'rel', label: 'Release', icon: 'Rocket', color: 'emerald', detail: 'Canary 10% → 50% → 100%; alias moves to the new version.', output: '@champion -> v3' },
        { id: 'mon', label: 'Monitor', icon: 'Activity', color: 'orange', detail: 'Latency, errors, drift, real accuracy once outcomes arrive.', output: 'alerts / weekly report' },
        { id: 'retire', label: 'Retrain / retire', icon: 'Archive', color: 'pink', detail: 'A challenger replaces the champion; the old version is archived for audits.', output: 'v3 archived, v4 @champion' },
      ],
    },
    examples: [
      {
        id: 'model-card',
        title: 'A minimal model card stored next to each version',
        language: 'yaml',
        filename: 'MODEL_CARD.yaml',
        code: `name: churn-classifier
version: 3
owner: retention-analytics team
intended_use: rank existing customers by churn risk for retention calls
not_for: credit decisions, pricing individual customers
training_data: customers snapshot 2026-11-01 (120k rows), label = churned within 90 days
metrics: {roc_auc: 0.865, accuracy: 0.79, test_rows: 400}
known_limits: few customers with tenure > 60 months; recalibrate after price changes
approved_by: lead DS, 2026-11-20`,
        outputNote: 'Illustrative template (not executed).',
      },
    ],
    commonMistakes: [
      { mistake: 'Overwriting model.joblib on the server.', why: 'No history, no rollback.', fix: 'Versioned registry entries and aliases.' },
      { mistake: 'Deleting old versions.', why: 'Audits and rollbacks need them.', fix: 'Archive instead.' },
    ],
    bestPractices: [
      'Promote by moving aliases; never edit a released version.',
      'Write a short model card for every production version.',
      'Define who may promote a model to production.',
    ],
    realWorld: 'An insurer keeps every pricing model version for seven years with its data snapshot reference and approval record, because regulators can ask why a specific premium was quoted.',
    quiz: [
      { question: 'What does "champion" mean?', options: ['The newest model', 'The model currently serving production traffic', 'The biggest model', 'A test model'], answer: 1, explanation: 'Challengers compete to replace it.' },
      { question: 'Best way to promote a model?', options: ['Copy files over the old ones', 'Move a registry alias to the new version', 'Edit code constants', 'Email the team'], answer: 1, explanation: 'Aliases make release/rollback a pointer change.' },
    ],
  },

  {
    id: 'mlflow-model-registry',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Experiment Tracking and the Model Registry with MLflow',
    summary: 'Log params and metrics for every training run, register models as numbered versions, mark the best with an alias, and let FastAPI load models:/name@champion.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    prerequisites: ['ml-model-lifecycle', 'model-versioning'],
    related: ['model-artifact-management', 'ab-testing-canary-rollback', 'ml-cicd', 'model-version-switching'],
    keywords: ['MLflow', 'experiment tracking', 'model registry', 'alias', 'champion', 'log_model', 'models:/', 'skops', 'signature'],
    learningObjectives: [
      'Track runs with mlflow.start_run, log_params, log_metrics',
      'Register a model version with log_model(registered_model_name=...)',
      'Promote with aliases and load models:/name@alias in FastAPI',
    ],
    what: '**MLflow** is an open-source MLOps tool with two parts used here:\n- **Tracking** — every training run records parameters, metrics and the model file, so you can compare runs instead of losing them in notebook cells.\n- **Model Registry** — named models with numbered **versions** (1, 2, 3 …) and **aliases** such as `champion`. Serving code loads `models:/churn-classifier@champion`.\n\n(Part 1 explained versioning ideas in `model-versioning`; this topic implements them with a registry.)',
    why: '"Which hyper-parameters gave the 0.865 model?" and "Which model is in production?" should have one-click answers. The registry turns release and rollback into moving a pointer.',
    how: '1. `pip install mlflow` and `mlflow.set_tracking_uri("sqlite:///mlflow.db")` (a team uses an MLflow server URL).\n2. Wrap each training in `with mlflow.start_run():` → `log_params`, `log_metrics`.\n3. `mlflow.sklearn.log_model(pipe, name="model", registered_model_name="churn-classifier", signature=...)` creates a new version.\n4. Compare runs (`mlflow ui` or `search_runs`), then `client.set_registered_model_alias(name, "champion", version)`.\n5. FastAPI lifespan: `mlflow.sklearn.load_model("models:/churn-classifier@champion")`.',
    when: 'As soon as you train more than a couple of variants, or more than one person trains models.',
    whenNot: 'Tiny projects can start with a folder per version + metadata.json (`model-artifact-management`); move to MLflow when that becomes painful.',
    where: 'Data-science teams of any size; also built into Databricks and available as a managed service on major clouds.',
    analogy: 'A lab notebook (tracking) plus a library catalogue (registry): every experiment is written down, and the catalogue says which edition of a book is the current one on the shelf.',
    explanation: [
      {
        heading: 'MLflow 3 and skops',
        body: 'MLflow 3 saves scikit-learn models with **skops** (a safer format than pickle). For tree models it asks you to confirm the internal types you trust — because you trained the model yourself: `skops_trusted_types=["sklearn.tree._tree.Tree"]`. Without it, `log_model` stops with an "untrusted types" error (we hit exactly that while preparing this example).',
      },
      {
        heading: 'Windows tip',
        body: 'Everything here runs on Windows. Start the UI with `mlflow ui --backend-store-uri sqlite:///mlflow.db` and open http://127.0.0.1:5000 to compare runs visually.',
      },
    ],
    examples: [
      {
        id: 'mlflow-train',
        title: 'TRAINING CODE — track three candidates and register each',
        language: 'python',
        filename: 'mlflow_train.py',
        description: '`churn_data.py` provides `make_data()`, `NUMERIC` and `CATEGORICAL` (the same synthetic churn data as the complete implementation in 18.5).',
        code: `"""TRAINING CODE - track experiments and register the best model with MLflow."""
import mlflow
from mlflow.models import infer_signature
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from churn_data import CATEGORICAL, NUMERIC, make_data

mlflow.set_tracking_uri("sqlite:///mlflow.db")      # local file DB; a server URL in a team
mlflow.set_experiment("churn")

df = make_data()
X, y = df[NUMERIC + CATEGORICAL], df["churned"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)

candidates = {
    "logreg_C1": LogisticRegression(C=1.0, max_iter=1000),
    "logreg_C0.1": LogisticRegression(C=0.1, max_iter=1000),
    "forest_200": RandomForestClassifier(n_estimators=200, min_samples_leaf=5, random_state=0),
}
for run_name, model in candidates.items():
    with mlflow.start_run(run_name=run_name):
        pipe = Pipeline([
            ("preprocess", ColumnTransformer([("num", StandardScaler(), NUMERIC),
                                              ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL)])),
            ("model", model),
        ]).fit(X_tr, y_tr)
        proba = pipe.predict_proba(X_te)[:, 1]
        mlflow.log_params({"algorithm": type(model).__name__, **{k: v for k, v in model.get_params().items()
                                                              if k in ("C", "n_estimators", "min_samples_leaf")}})
        mlflow.log_metrics({"accuracy": accuracy_score(y_te, proba >= 0.5), "roc_auc": roc_auc_score(y_te, proba)})
        mlflow.sklearn.log_model(pipe, name="model", signature=infer_signature(X_te, proba),
                                 input_example=X_te.head(2), registered_model_name="churn-classifier",
                                 # MLflow 3 saves sklearn models with skops (safer than pickle) and asks
                                 # you to confirm tree internals you trust because YOU trained them:
                                 skops_trusted_types=["sklearn.tree._tree.Tree"])

runs = mlflow.search_runs(order_by=["metrics.roc_auc DESC"])
print(runs[["tags.mlflow.runName", "params.algorithm", "metrics.accuracy", "metrics.roc_auc"]].round(3).to_string(index=False))`,
        lineByLine: [
          { lines: '14-15', text: 'Where runs are stored (a local SQLite file) and which experiment they belong to.' },
          { lines: '21-25', text: 'Three candidate models to compare.' },
          { lines: '27', text: 'Each candidate gets its own tracked run.' },
          { lines: '34-36', text: 'Log parameters and test metrics.' },
          { lines: '37-41', text: 'Log the fitted pipeline with an input signature and example, and register it as a new version of churn-classifier.' },
          { lines: '43-44', text: 'Query runs sorted by ROC AUC.' },
        ],
        run: 'pip install mlflow\npython mlflow_train.py',
        output: `tags.mlflow.runName       params.algorithm  metrics.accuracy  metrics.roc_auc
          logreg_C1     LogisticRegression              0.79            0.865
        logreg_C0.1     LogisticRegression              0.79            0.864
         forest_200 RandomForestClassifier              0.78            0.853`,
        outputNote: 'Real output with MLflow 3.18 (registry log lines such as "Created version 1" omitted).',
      },
      {
        id: 'mlflow-promote',
        title: 'RELEASE STEP — set the champion alias',
        language: 'python',
        filename: 'promote.py',
        code: `"""RELEASE STEP - point the 'champion' alias at the best registered version."""
import mlflow
from mlflow import MlflowClient

mlflow.set_tracking_uri("sqlite:///mlflow.db")
client = MlflowClient()
best = None
for mv in client.search_model_versions("name='churn-classifier'"):
    auc = client.get_run(mv.run_id).data.metrics["roc_auc"]
    print(f"version {mv.version}: roc_auc={auc:.3f}")
    if best is None or auc > best[1]:
        best = (mv.version, auc)
client.set_registered_model_alias("churn-classifier", "champion", best[0])
print("champion ->", client.get_model_version_by_alias("churn-classifier", "champion").version)`,
        lineByLine: [
          { lines: '8-12', text: 'Look at every registered version and its run\'s ROC AUC.' },
          { lines: '13', text: 'Move the champion alias — this IS the release (and also the rollback mechanism).' },
        ],
        output: `version 3: roc_auc=0.853
version 2: roc_auc=0.864
version 1: roc_auc=0.865
champion -> 1`,
        outputNote: 'Real output. In a real team the promotion also requires review and the quality gate in CI.',
      },
      {
        id: 'mlflow-serve',
        title: 'INFERENCE CODE — FastAPI serves @champion',
        language: 'python',
        filename: 'serve_mlflow.py',
        code: `"""INFERENCE CODE - FastAPI loads whatever version the registry calls 'champion'."""
import os
from contextlib import asynccontextmanager
from typing import Literal

import mlflow
import pandas as pd
from fastapi import FastAPI, Request
from mlflow import MlflowClient
from pydantic import BaseModel, Field

MODEL_NAME, ALIAS = "churn-classifier", os.getenv("MODEL_ALIAS", "champion")


@asynccontextmanager
async def lifespan(app: FastAPI):
    mlflow.set_tracking_uri(os.getenv("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db"))
    mv = MlflowClient().get_model_version_by_alias(MODEL_NAME, ALIAS)
    app.state.model = mlflow.sklearn.load_model(f"models:/{MODEL_NAME}@{ALIAS}")
    app.state.model_version = mv.version
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@app.post("/predict")
def predict(c: Customer, request: Request):
    p = float(request.app.state.model.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
    return {"churn_probability": round(p, 3), "model": f"{MODEL_NAME} v{request.app.state.model_version} (@{ALIAS})"}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        print(c.post("/predict", json={"tenure_months": 2, "monthly_charges": 95.5,
                                       "support_calls": 4, "contract": "month-to-month"}).json())`,
        lineByLine: [
          { lines: '12', text: 'Model name and alias; the alias can be overridden by an environment variable (e.g. challenger in staging).' },
          { lines: '17-20', text: 'At startup: resolve the alias to a version number (for responses/logs) and load the model once.' },
          { lines: '36-37', text: 'Predict and report exactly which version answered.' },
        ],
        output: `{'churn_probability': 0.987, 'model': 'churn-classifier v1 (@champion)'}`,
        outputNote: 'Real output. Moving the alias and restarting (or reloading) the API switches models without code changes.',
      },
    ],
    commonMistakes: [
      { mistake: 'Loading `models:/churn-classifier/latest` in production.', why: '"Latest" is whatever was trained last, not what was approved.', fix: 'Load an alias like @champion.' },
      { mistake: 'Training in notebooks without tracking.', why: 'You cannot reproduce the best model.', fix: 'Wrap runs in mlflow.start_run().' },
      { mistake: 'Loading from the registry on every request.', why: 'Slow network/disk access per call.', fix: 'Load once in the lifespan.' },
    ],
    bestPractices: [
      'Log data version/snapshot id as a param or tag.',
      'Log a signature and input example so inputs are documented.',
      'Use aliases for roles (champion, challenger) and keep version numbers immutable.',
      'Return the model version in API responses and logs.',
    ],
    realWorld: 'A retail data-science team runs ~200 experiments per month in a shared MLflow server. A model is promoted by moving the `champion` alias after review; the FastAPI pods pick it up on their next rolling restart, and rollback is moving the alias back.',
    quiz: [
      { question: 'What does `registered_model_name` in log_model do?', options: ['Names the run', 'Creates a new version of a registered model', 'Deploys to the cloud', 'Deletes old versions'], answer: 1, explanation: 'Each call creates version N+1.' },
      { question: 'Why load `@champion` instead of a version number in FastAPI?', options: ['Faster', 'Release and rollback become alias moves, no code change', 'Required by MLflow', 'Smaller files'], answer: 1, explanation: 'The alias decouples code from versions.' },
      { question: 'Why did MLflow 3 need skops_trusted_types for the forest?', options: ['A bug', 'skops asks you to confirm non-standard types you trust', 'Forests cannot be saved', 'To compress the model'], answer: 1, explanation: 'Safer loading than pickle.' },
    ],
  },

  {
    id: 'model-artifact-management',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Model Artifact Management: Versioned Folders, Metadata and Checksums',
    summary: 'Store each released model in an immutable versioned folder with metadata (features, metrics, library versions) and a SHA-256 checksum the API verifies before loading.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['model-artifacts', 'model-metadata'],
    related: ['mlflow-model-registry', 'docker-ml-api', 'pickle-for-models'],
    keywords: ['artifact', 'metadata.json', 'checksum', 'sha256', 'immutable', 'object storage', 'S3'],
    learningObjectives: [
      'Lay out artifacts as name/version folders',
      'Save metadata including library versions and a checksum',
      'Verify artifacts at load time and refuse overwrites',
    ],
    what: 'A **model artifact** is the file(s) produced by training (pipeline, weights, tokenizer, label map). **Artifact management** means storing them so that every version is findable, unchangeable and verifiable: `artifacts/churn/1.1.0/model.joblib` + `metadata.json`.',
    why: 'A model trained with sklearn 1.9 may load incorrectly in another version; a half-downloaded file loads garbage or crashes; an overwritten file destroys rollback. Metadata and checksums catch these before users do.',
    how: '1. Folder per version; `mkdir(exist_ok=False)` refuses to overwrite.\n2. Save the model, then `metadata.json` with features, metrics, Python/sklearn versions and the file\'s SHA-256.\n3. Upload the folder to object storage (S3, Azure Blob, GCS) or the registry.\n4. Inference side: recompute SHA-256 and compare; warn on library version mismatch.',
    when: 'Whenever models are moved between machines (CI → storage → container).',
    whenNot: 'If you already use MLflow, it stores artifacts and metadata for you — still verify library versions.',
    where: 'Any deployment pipeline that downloads models at build time or startup.',
    analogy: 'Medicine packaging: batch number (version), ingredient list (metadata) and a tamper seal (checksum).',
    explanation: [
      {
        heading: 'Security reminder',
        body: 'joblib/pickle files can execute code when loaded (see `pickle-for-models`). Only load artifacts from your own pipeline, and the checksum proves the file is the one your pipeline produced.',
      },
    ],
    examples: [
      {
        id: 'artifact-save-load',
        title: 'TRAINING CODE (save) + INFERENCE CODE (verified load)',
        language: 'python',
        filename: 'artifacts.py',
        code: `"""TRAINING CODE (end of training) - save a model artifact WITH its metadata + checksum."""
import hashlib
import json
import platform
from datetime import datetime, timezone
from pathlib import Path

import joblib
import sklearn

from churn_data import CATEGORICAL, NUMERIC  # noqa: F401  (same features as training)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def save_artifact(pipeline, version: str, metrics: dict, out_dir: str = "artifacts") -> Path:
    folder = Path(out_dir) / "churn" / version              # artifacts/churn/1.1.0/
    folder.mkdir(parents=True, exist_ok=False)                # never overwrite a released version
    model_path = folder / "model.joblib"
    joblib.dump(pipeline, model_path)
    meta = {
        "name": "churn", "version": version,
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": NUMERIC + CATEGORICAL, "metrics": metrics,
        "python": platform.python_version(), "sklearn": sklearn.__version__,
        "sha256": sha256_file(model_path),
    }
    (folder / "metadata.json").write_text(json.dumps(meta, indent=2))
    return folder


def load_artifact(folder: Path):
    """INFERENCE side: verify before you trust."""
    meta = json.loads((folder / "metadata.json").read_text())
    if sha256_file(folder / "model.joblib") != meta["sha256"]:
        raise RuntimeError("Checksum mismatch: model file is corrupted or was tampered with")
    if meta["sklearn"] != sklearn.__version__:
        print(f"WARNING: trained with sklearn {meta['sklearn']}, running {sklearn.__version__}")
    return joblib.load(folder / "model.joblib"), meta


if __name__ == "__main__":
    import shutil
    shutil.rmtree("artifacts", ignore_errors=True)
    pipe = joblib.load("churn_v1.joblib")["pipeline"]
    folder = save_artifact(pipe, "1.1.0", {"test_accuracy": 0.79})
    print(sorted(p.name for p in folder.iterdir()))
    print((folder / "metadata.json").read_text())
    model, meta = load_artifact(folder)
    print("loaded", meta["name"], meta["version"], "OK")
    with (folder / "model.joblib").open("ab") as f:
        f.write(b"x")                                        # simulate a corrupted download
    try:
        load_artifact(folder)
    except RuntimeError as e:
        print("ERROR:", e)
    try:
        save_artifact(pipe, "1.1.0", {})
    except FileExistsError:
        print("ERROR: version 1.1.0 already exists - bump the version instead of overwriting")`,
        lineByLine: [
          { lines: '14-19', text: 'Stream the file through SHA-256 in 1 MB blocks (works for large models).' },
          { lines: '23-24', text: 'One folder per version; exist_ok=False makes released versions immutable.' },
          { lines: '27-34', text: 'Metadata: features, metrics, library versions and the checksum.' },
          { lines: '38-45', text: 'Inference side: verify the checksum, warn on library mismatch, then load.' },
          { lines: '57-58', text: 'Simulate a corrupted download by appending one byte.' },
        ],
        output: `['metadata.json', 'model.joblib']
{
  "name": "churn",
  "version": "1.1.0",
  "created_at": "2026-12-06T05:10:01+00:00",
  "features": [
    "tenure_months",
    "monthly_charges",
    "support_calls",
    "contract"
  ],
  "metrics": {
    "test_accuracy": 0.79
  },
  "python": "3.13.18",
  "sklearn": "1.9.1",
  "sha256": "bb0559bd26a8dd3f45e1cb3f1c47d1bf90cea7a2fd51cd4d2bd40314572ee4a1"
}
loaded churn 1.1.0 OK
ERROR: Checksum mismatch: model file is corrupted or was tampered with
ERROR: version 1.1.0 already exists - bump the version instead of overwriting`,
        outputNote: 'Real output; created_at and sha256 differ per run.',
      },
    ],
    commonMistakes: [
      { mistake: 'A single `model.joblib` that is replaced on each training.', why: 'No rollback, no audit trail.', fix: 'Immutable versioned folders.' },
      { mistake: 'Not recording library versions.', why: 'Silent errors or crashes after upgrades.', fix: 'Store and check versions; pin them in requirements.' },
      { mistake: 'Committing large model files to git.', why: 'Bloated repositories.', fix: 'Object storage, registry, Git LFS or DVC.' },
    ],
    bestPractices: [
      'Use semantic versions or registry version numbers consistently.',
      'Bake the artifact into the Docker image or download it at startup with checksum verification.',
      'Keep training data references in metadata.',
    ],
    realWorld: 'A fintech downloads models from S3 when containers start. After a network glitch produced a truncated file, the checksum check stopped the container from starting with a broken model; the orchestrator retried and the next download succeeded.',
    quiz: [
      { question: 'What does the checksum protect against?', options: ['Slow predictions', 'Corrupted or tampered files', 'Data drift', 'Overfitting'], answer: 1, explanation: 'A changed file has a different hash.' },
      { question: 'Why record the sklearn version?', options: ['Licensing', 'Models may not load or behave correctly across versions', 'Speed', 'Docs only'], answer: 1, explanation: 'Pin and check library versions.' },
    ],
  },

  {
    id: 'training-inference-pipelines',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Training Pipelines vs Inference Pipelines',
    summary: 'Turn training into a scripted, repeatable pipeline (ingest → validate → train → evaluate → gate → package) and keep the inference pipeline small, fast and consistent with it.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['mlops-overview', 'training-serving-skew'],
    related: ['ml-data-validation', 'ml-cicd', 'model-artifact-management', 'concept-drift-retraining'],
    keywords: ['training pipeline', 'inference pipeline', 'quality gate', 'reproducible', 'Airflow', 'Prefect', 'batch', 'online'],
    learningObjectives: [
      'Structure training as small functions with a quality gate',
      'Explain what belongs in the inference pipeline',
      'Know batch vs online inference and orchestration tools',
    ],
    what: '- A **training pipeline** is an automated sequence that turns raw data into a released artifact: ingest → validate → train → evaluate → **gate** → package/register. It runs offline (CI, scheduler).\n- An **inference pipeline** turns one request (or a batch) into predictions: validate input → the *same* preprocessing → model → postprocess. It runs in FastAPI (online) or as a scheduled batch job.',
    why: 'Manual training is not reproducible and cannot be automated for retraining. Keeping preprocessing inside one sklearn `Pipeline` artifact used by both sides prevents training-serving skew (`training-serving-skew`).',
    how: '1. Write each step as a function that raises on failure.\n2. The **quality gate** compares metrics with an agreed threshold; failing it stops the release (non-zero exit code → CI turns red).\n3. Package the fitted pipeline + metrics.\n4. Run the script in CI or on a schedule; orchestrators (Airflow, Prefect, Dagster) add retries, scheduling and UIs for bigger pipelines.',
    when: 'Any model that is retrained more than once.',
    whenNot: 'Exploratory notebooks — but move code into the pipeline once a model is going to production.',
    where: 'Nightly retraining jobs, CI-triggered training, batch scoring jobs that write predictions to a database.',
    analogy: 'A factory assembly line with a final inspection station: anything that fails inspection never reaches the shop.',
    explanation: [
      {
        heading: 'Online vs batch inference',
        body: '- **Online** (FastAPI): one request → one answer in milliseconds; needs low latency and high availability.\n- **Batch**: score millions of rows every night and write results to a table; latency does not matter, throughput does. Many systems use both: batch for the daily list, online for real-time decisions.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'Training pipeline with a quality gate',
      caption: 'Any red step stops the release.',
      stages: [
        { id: 'ingest', label: 'Ingest', icon: 'Database', color: 'sky', detail: 'Pull a data snapshot (SQL, data lake).', output: '3000 rows' },
        { id: 'validate', label: 'Validate', icon: 'ShieldCheck', color: 'violet', detail: 'Schema, missing values, label balance.', output: 'ok' },
        { id: 'train', label: 'Train', icon: 'Brain', color: 'pink', detail: 'Fit preprocessing + model as one Pipeline.', output: 'fitted pipeline' },
        { id: 'evaluate', label: 'Evaluate', icon: 'BarChart3', color: 'amber', detail: 'Metrics on held-out data.', output: "{'roc_auc': 0.868}" },
        { id: 'gate', label: 'Quality gate', icon: 'ShieldAlert', color: 'orange', detail: 'roc_auc must be ≥ 0.80, else exit with an error.', output: 'passed' },
        { id: 'package', label: 'Package', icon: 'Package', color: 'emerald', detail: 'Save artifact + metrics; register/upload.', output: 'build/model.joblib' },
      ],
    },
    examples: [
      {
        id: 'train-pipeline',
        title: 'TRAINING CODE — a scripted pipeline with a gate',
        language: 'python',
        filename: 'train_pipeline.py',
        code: `"""TRAINING PIPELINE - every step is a function; any step can stop the release."""
import json
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from churn_data import CATEGORICAL, NUMERIC, make_data

MIN_ROC_AUC = 0.80                    # quality gate agreed with the business
OUT = Path("build")


def ingest() -> pd.DataFrame:
    return make_data(n=3000, seed=7)                       # real life: SQL query / data lake export


def validate(df: pd.DataFrame) -> pd.DataFrame:
    problems = []
    if df[NUMERIC].isna().any().any():
        problems.append("missing numeric values")
    if not df["contract"].isin(["month-to-month", "one-year", "two-year"]).all():
        problems.append("unknown contract type")
    if not 0.05 < df["churned"].mean() < 0.95:
        problems.append("label balance looks broken")
    if problems:
        raise ValueError(f"data validation failed: {problems}")
    return df


def train(df: pd.DataFrame):
    X, y = df[NUMERIC + CATEGORICAL], df["churned"]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)
    pipe = Pipeline([("preprocess", ColumnTransformer([("num", StandardScaler(), NUMERIC),
                                                       ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL)])),
                     ("model", LogisticRegression(max_iter=1000))]).fit(X_tr, y_tr)
    return pipe, X_te, y_te


def evaluate(pipe, X_te, y_te) -> dict:
    return {"roc_auc": round(roc_auc_score(y_te, pipe.predict_proba(X_te)[:, 1]), 3), "test_rows": len(y_te)}


def gate(metrics: dict) -> None:
    if metrics["roc_auc"] < MIN_ROC_AUC:
        raise SystemExit(f"QUALITY GATE FAILED: roc_auc {metrics['roc_auc']} < {MIN_ROC_AUC}")


def package(pipe, metrics: dict) -> None:
    OUT.mkdir(exist_ok=True)
    joblib.dump({"pipeline": pipe, "version": sys.argv[1] if len(sys.argv) > 1 else "dev",
                 "features": NUMERIC + CATEGORICAL, "metrics": metrics}, OUT / "model.joblib")
    (OUT / "metrics.json").write_text(json.dumps(metrics))


if __name__ == "__main__":
    df = validate(ingest());           print(f"1-2. ingested + validated {len(df)} rows")
    pipe, X_te, y_te = train(df);      print("3.   trained")
    metrics = evaluate(pipe, X_te, y_te); print(f"4.   evaluated: {metrics}")
    gate(metrics);                     print(f"5.   gate passed (>= {MIN_ROC_AUC})")
    package(pipe, metrics);            print(f"6.   packaged -> {OUT / 'model.joblib'}")`,
        lineByLine: [
          { lines: '17', text: 'The quality threshold agreed with the business.' },
          { lines: '25-35', text: 'Data validation step: collect problems and stop the pipeline if any.' },
          { lines: '38-44', text: 'Training: preprocessing and model fitted together as one artifact.' },
          { lines: '51-53', text: 'Gate: SystemExit with a message gives a non-zero exit code, which fails CI.' },
          { lines: '56-60', text: 'Package the artifact (version from the command line) and metrics.' },
        ],
        run: 'python train_pipeline.py 1.2.0',
        output: `1-2. ingested + validated 3000 rows
3.   trained
4.   evaluated: {'roc_auc': 0.868, 'test_rows': 600}
5.   gate passed (>= 0.8)
6.   packaged -> build/model.joblib`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      { mistake: 'Preprocessing in training code duplicated by hand in the API.', why: 'Skew: the model sees different features in production.', fix: 'One fitted Pipeline artifact used by both.' },
      { mistake: 'No gate.', why: 'A broken retrain (bad data) is deployed automatically.', fix: 'Fail the pipeline on poor metrics.' },
      { mistake: 'Random seeds and data snapshots not fixed.', why: 'Runs are not reproducible.', fix: 'Record seeds and snapshot ids.' },
    ],
    bestPractices: [
      'Make every step a pure function that can be tested.',
      'Compare the new model with the current champion, not just a fixed threshold.',
      'Store pipeline outputs (metrics, artifacts) where CI and the registry can read them.',
    ],
    realWorld: 'An e-commerce team retrains a ranking model every Sunday with an Airflow DAG. Twice a year the gate fails (e.g. a broken upstream table) and the old model simply stays in production while the data team fixes the source.',
    quiz: [
      { question: 'What does a quality gate do?', options: ['Speeds up training', 'Stops the release if metrics are below a threshold', 'Encrypts the model', 'Monitors latency'], answer: 1, explanation: 'Fails the pipeline.' },
      { question: 'Best way to avoid training-serving skew?', options: ['Re-implement preprocessing in the API', 'Ship preprocessing + model as one fitted pipeline', 'Use bigger models', 'Retrain daily'], answer: 1, explanation: 'Same code path for both.' },
    ],
  },

  {
    id: 'ml-data-validation',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Data Validation Pipelines: Pydantic, pandera and Great Expectations',
    summary: 'Validate single requests with Pydantic and whole DataFrames with pandera schemas (types, ranges, uniqueness, categories) — and know where Great Expectations fits.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['ml-feature-validation'],
    related: ['training-inference-pipelines', 'csv-batch-inference', 'data-drift'],
    keywords: ['data validation', 'pandera', 'DataFrameSchema', 'Great Expectations', 'schema', 'lazy', 'failure_cases', 'coerce'],
    learningObjectives: [
      'Choose between request-level and dataset-level validation',
      'Write a pandera DataFrameSchema with checks',
      'Collect all failures with lazy=True',
    ],
    what: '- **Pydantic** validates **one record** at a time — perfect for API requests (part 1: `ml-feature-validation`).\n- **pandera** validates **whole DataFrames** with a schema: column types, ranges, allowed values, uniqueness, cross-column checks. Ideal for training data, CSV batches and pipeline steps.\n- **Great Expectations (GX)** is a larger framework for data-quality "expectations" with HTML data docs, often used by data-engineering teams on warehouses.',
    why: 'Garbage in, garbage out: a training table with negative tenures or a new category silently produces a worse model. Validating before training (and on batch uploads) catches upstream problems early.',
    how: '1. `import pandera.pandas as pa` (pandera ≥ 0.24 style).\n2. Define `pa.DataFrameSchema({...columns...}, checks=..., strict=True, coerce=True)`.\n3. `schema.validate(df)` returns the (coerced) DataFrame or raises.\n4. `lazy=True` collects **all** errors into `err.failure_cases` — a DataFrame you can log or return.',
    when: 'Training pipelines, batch scoring inputs, data-engineering hand-offs.',
    whenNot: 'Single JSON requests — Pydantic already does it with better FastAPI integration.',
    where: 'Before every training run; on uploaded files; between pipeline stages owned by different teams.',
    analogy: 'Airport security: Pydantic checks each passenger\'s passport at the gate; pandera checks the full passenger list before the flight.',
    explanation: [
      {
        heading: 'pandera vs Great Expectations',
        body: '```text\n                pandera                         Great Expectations\nStyle           Python schema next to code      expectation suites + config\nBest for        DS pipelines, unit tests        data-platform checks, data docs\nLearning curve  small                           larger\n```\nStart with pandera in Python projects; meet GX when a data-engineering team already uses it.',
      },
    ],
    examples: [
      {
        id: 'pandera-schema',
        title: 'TRAINING + BATCH CODE — a pandera schema',
        language: 'python',
        filename: 'validate_data.py',
        code: `"""TRAINING + BATCH CODE - validate a whole DataFrame against a schema with pandera."""
import pandas as pd
import pandera.pandas as pa

customer_schema = pa.DataFrameSchema(
    {
        "customer_id": pa.Column(str, unique=True),
        "tenure_months": pa.Column(int, pa.Check.in_range(0, 600)),
        "monthly_charges": pa.Column(float, pa.Check.gt(0)),
        "support_calls": pa.Column(int, pa.Check.ge(0)),
        "contract": pa.Column(str, pa.Check.isin(["month-to-month", "one-year", "two-year"])),
        "churned": pa.Column(int, pa.Check.isin([0, 1]), required=False),
    },
    checks=pa.Check(lambda df: df["monthly_charges"].mean() < 500, error="average bill looks wrong"),
    strict=True,             # unexpected columns are an error
    coerce=True,             # "12" -> 12 where possible
)

good = pd.DataFrame({"customer_id": ["C1", "C2"], "tenure_months": ["3", "40"],
                     "monthly_charges": [80.0, 35.5], "support_calls": [2, 0],
                     "contract": ["month-to-month", "two-year"]})
print(customer_schema.validate(good).dtypes.to_dict())

bad = pd.DataFrame({"customer_id": ["C1", "C1", "C3"], "tenure_months": [3, -5, 10],
                    "monthly_charges": [80.0, 35.5, 0.0], "support_calls": [2, 0, 1],
                    "contract": ["month-to-month", "weekly", "one-year"]})
try:
    customer_schema.validate(bad, lazy=True)          # lazy=True: collect ALL problems
except pa.errors.SchemaErrors as err:
    print(err.failure_cases[["column", "check", "index", "failure_case"]].to_string(index=False))`,
        lineByLine: [
          { lines: '3', text: 'The pandas-specific pandera API.' },
          { lines: '7-12', text: 'Per-column rules: type, uniqueness, ranges, allowed categories; the label is optional (absent at inference).' },
          { lines: '14', text: 'A whole-table check.' },
          { lines: '15-16', text: 'strict: unknown columns fail; coerce: convert "3" to 3 when possible.' },
          { lines: '22', text: 'Valid data passes and comes back with proper dtypes.' },
          { lines: '28-30', text: 'lazy=True collects every failure into a table.' },
        ],
        run: 'pip install pandera\npython validate_data.py',
        output: `{'customer_id': <StringDtype(na_value=nan)>, 'tenure_months': dtype('int64'), 'monthly_charges': dtype('float64'), 'support_calls': dtype('int64'), 'contract': <StringDtype(na_value=nan)>}
         column                                            check  index failure_case
    customer_id                                 field_uniqueness      0           C1
    customer_id                                 field_uniqueness      1           C1
  tenure_months                                 in_range(0, 600)      1           -5
monthly_charges                                  greater_than(0)      2          0.0
       contract isin(['month-to-month', 'one-year', 'two-year'])      1       weekly`,
        outputNote: 'Real output (pandera 0.36, pandas 3.1 — strings use the new StringDtype).',
      },
    ],
    commonMistakes: [
      { mistake: 'Validating only in the API, never the training data.', why: 'Bad training data produces bad models.', fix: 'Validate in the training pipeline too.' },
      { mistake: 'Stopping at the first error.', why: 'Fix-one-rerun cycles.', fix: 'lazy=True.' },
      { mistake: 'Different rules in the API and the pipeline.', why: 'Inconsistency.', fix: 'Share allowed values/ranges from one module.' },
    ],
    bestPractices: [
      'Keep schemas in version control next to the model code.',
      'Fail training on schema errors; report batch-upload errors per row.',
      'Combine schema checks with drift checks (distribution changes are not schema errors).',
    ],
    realWorld: 'After an upstream system started sending tenure in days instead of months, the pandera range check (0–600) failed the nightly training run instead of producing a broken model.',
    quiz: [
      { question: 'Best tool to validate a 100k-row training DataFrame?', options: ['Pydantic per row', 'pandera schema', 'print()', 'FastAPI'], answer: 1, explanation: 'Vectorised DataFrame checks.' },
      { question: 'What does lazy=True do?', options: ['Skips validation', 'Collects all failures before raising', 'Validates in background', 'Caches results'], answer: 1, explanation: 'Full failure report.' },
    ],
  },

  {
    id: 'prediction-logging',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Prediction Logging: Structured JSON Logs with Request IDs',
    summary: 'Write one JSON log line per prediction with request id, model version, features (no personal data), output and latency — the raw material for debugging, monitoring and retraining.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['production-logging', 'ml-prediction-endpoint'],
    related: ['prediction-history-database', 'model-performance-monitoring', 'data-drift', 'prometheus-grafana-monitoring'],
    keywords: ['logging', 'structured logs', 'JSON', 'request id', 'X-Request-ID', 'PII', 'stdout'],
    learningObjectives: [
      'Log predictions as structured JSON',
      'Propagate a request id between client, API and logs',
      'Exclude personal data from logs',
    ],
    what: '**Prediction logging** records every prediction as one machine-readable JSON line: `request_id`, `model_version`, `features`, `output`, `latency_ms`. Log platforms (Loki, ELK, CloudWatch, Datadog) collect stdout from containers and make them searchable.',
    why: 'When a customer asks "why was I flagged?", you search the request id. Monitoring jobs read the same logs to compute drift and, joined with outcomes, real accuracy. Logs are also the cheapest way to collect future training data.',
    how: '1. A logger writing plain messages to **stdout** (containers).\n2. Request id: reuse the client\'s `X-Request-ID` or generate one; return it in the response header.\n3. `model_dump(exclude={"email"})` — log features, never personal data.\n4. `logger.info(json.dumps({...}))`.',
    when: 'Every production ML endpoint.',
    whenNot: 'Do not log raw images/documents or secrets; log references (hashes, storage keys) instead. At very high volume, sample logs.',
    where: 'All production APIs; required for audits in regulated domains.',
    analogy: 'A flight data recorder: compact, structured, always on — invaluable after something goes wrong.',
    explanation: [
      {
        heading: 'Logs vs database history',
        body: 'Logs are cheap, append-only and handled by the platform; a database table (`prediction-history-database`) supports queries and feedback updates. Many teams log everything and store selected fields (or join outcomes) in a warehouse for analysis.',
      },
    ],
    examples: [
      {
        id: 'json-prediction-log',
        title: 'INFERENCE CODE — JSON log line per prediction',
        language: 'python',
        filename: 'pred_logging.py',
        code: `"""INFERENCE CODE - one structured (JSON) log line per prediction."""
import json
import logging
import sys
import time
import uuid
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, Request, Response
from pydantic import BaseModel, Field

logger = logging.getLogger("predictions")
handler = logging.StreamHandler(sys.stdout)          # containers: log to stdout, platform collects it
handler.setFormatter(logging.Formatter("%(message)s"))
logger.addHandler(handler)
logger.setLevel(logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    art = joblib.load("churn_v1.joblib")
    app.state.pipeline, app.state.version = art["pipeline"], art["version"]
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]
    email: str | None = None                          # personal data: must NOT be logged


@app.post("/predict")
def predict(c: Customer, request: Request, response: Response):
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
    features = c.model_dump(exclude={"email"})        # log features, never PII
    t = time.perf_counter()
    p = float(request.app.state.pipeline.predict_proba(pd.DataFrame([features]))[0, 1])
    logger.info(json.dumps({
        "event": "prediction", "request_id": request_id,
        "model_version": request.app.state.version, "features": features,
        "churn_probability": round(p, 4), "latency_ms": round((time.perf_counter() - t) * 1000, 2),
    }))
    response.headers["X-Request-ID"] = request_id     # client can quote it in bug reports
    return {"request_id": request_id, "churn_probability": round(p, 3)}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        r = c.post("/predict", headers={"X-Request-ID": "req-42"},
                   json={"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4,
                         "contract": "month-to-month", "email": "asha@example.com"})
        print(r.json(), r.headers["x-request-id"])`,
        lineByLine: [
          { lines: '15-19', text: 'A logger that prints plain messages to stdout, where container platforms collect them.' },
          { lines: '37', text: 'An optional personal field in the request.' },
          { lines: '42', text: 'Reuse the caller\'s request id or create one.' },
          { lines: '43', text: 'Exclude personal data before logging.' },
          { lines: '46-50', text: 'One JSON object per line: easy to search and to load into pandas later.' },
          { lines: '51', text: 'Return the id so clients can quote it.' },
        ],
        output: `{"event": "prediction", "request_id": "req-42", "model_version": "1.0.0", "features": {"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"}, "churn_probability": 0.9872, "latency_ms": 55.99}
{'request_id': 'req-42', 'churn_probability': 0.987} req-42`,
        outputNote: 'Real output — note the e-mail address is not in the log line. latency_ms varies.',
      },
    ],
    commonMistakes: [
      { mistake: 'Free-text logs like "predicted 0.98 for user".', why: 'Hard to parse and aggregate.', fix: 'JSON fields.' },
      { mistake: 'Logging personal data or secrets.', why: 'Privacy breaches, compliance issues.', fix: 'Exclude/pseudonymise.' },
      { mistake: 'No model version in logs.', why: 'Cannot compare versions or debug.', fix: 'Always include it.' },
    ],
    bestPractices: [
      'Log to stdout in containers; let the platform ship logs.',
      'Use the same request id across services (tracing).',
      'Define a retention period and sampling for high volume.',
    ],
    realWorld: 'A support agent pastes the request id from an error screen; the ML engineer finds the exact features and model version in seconds and reproduces the prediction locally.',
    quiz: [
      { question: 'Why JSON logs?', options: ['Smaller', 'Machine-searchable fields for monitoring and debugging', 'Required by Python', 'Faster models'], answer: 1, explanation: 'Structured data is easy to query.' },
      { question: 'What should NOT be logged?', options: ['Model version', 'Latency', 'E-mail addresses and secrets', 'Request id'], answer: 2, explanation: 'Avoid personal data.' },
    ],
  },

  {
    id: 'model-performance-monitoring',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Model Performance Monitoring with Delayed Ground Truth',
    summary: 'Join logged predictions with real outcomes when they arrive and track precision, recall and ROC AUC per week — with an alert threshold that triggers retraining.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['prediction-logging', 'prediction-probabilities'],
    related: ['prediction-history-database', 'data-drift', 'concept-drift-retraining', 'prometheus-grafana-monitoring'],
    keywords: ['performance monitoring', 'ground truth', 'delayed labels', 'precision', 'recall', 'roc_auc', 'weekly', 'alert'],
    learningObjectives: [
      'Join predictions with outcomes',
      'Compute metrics per time window',
      'Use proxy signals while labels are delayed',
    ],
    what: '**Performance monitoring** measures how good the model really is in production by comparing its predictions with the true outcomes (did the customer actually churn?). Outcomes often arrive **weeks later**, so metrics are computed per time window once labels exist.',
    why: 'Latency and error dashboards can be green while the model is wrong half the time. Only real outcomes tell you the model has decayed.',
    how: '1. Store predictions with id, timestamp, model version (logs or DB).\n2. Collect outcomes (feedback endpoint, CRM export) and join by id.\n3. Group by week; compute precision, recall, ROC AUC, positive rate.\n4. Alert when a metric crosses a threshold → investigate / retrain.\n5. While labels are missing, watch **proxies**: input drift (`data-drift`), output distribution, positive rate.',
    when: 'Any model whose outcomes can be observed eventually.',
    whenNot: 'Labels that never arrive (e.g. rejected loan applicants) — rely on drift, proxies and periodic manual labelling.',
    where: 'Churn (outcome after 90 days), fraud (chargebacks after weeks), demand forecasts (sales next week).',
    analogy: 'A weather forecaster checking every week how many forecasts were right — you only know after the day has passed.',
    explanation: [
      {
        heading: 'Reading the result',
        body: 'The simulated model starts at ROC AUC 0.876 and slowly degrades to ~0.56–0.65. The alert column flags weeks below 0.75. Notice week 2026-11-02 bounced back to 0.759 — metrics are noisy with ~120 labelled rows per week, so alert on **sustained** drops (e.g. two weeks in a row) to avoid false alarms. The last week has only 14 rows — too few to trust.',
      },
    ],
    examples: [
      {
        id: 'weekly-metrics',
        title: 'MONITORING CODE — weekly metrics from predictions + outcomes',
        language: 'python',
        filename: 'perf_monitor.py',
        code: `"""MONITORING CODE - join logged predictions with ground truth, track metrics per week."""
import numpy as np
import pandas as pd
from sklearn.metrics import precision_score, recall_score, roc_auc_score

rng = np.random.default_rng(0)
n = 1200
log = pd.DataFrame({
    "prediction_id": range(n),
    "ts": pd.date_range("2026-10-05", periods=n, freq="85min"),   # ~10 weeks of traffic
    "churn_probability": rng.uniform(0, 1, n).round(3),
})
# ground truth arrives later (did the customer actually leave?). Quality slowly degrades:
week = (log.ts - log.ts.min()).dt.days // 7
noise = 0.15 + 0.06 * week                                  # model gets worse every week
log["actual_churned"] = (rng.uniform(size=n) < np.clip(log.churn_probability + rng.normal(0, noise), 0, 1)).astype(int)

log["predicted"] = (log.churn_probability >= 0.5).astype(int)
weekly = log.groupby(log.ts.dt.to_period("W").dt.start_time).apply(
    lambda g: pd.Series({
        "n": len(g),
        "positive_rate": g.predicted.mean(),
        "precision": precision_score(g.actual_churned, g.predicted, zero_division=0),
        "recall": recall_score(g.actual_churned, g.predicted, zero_division=0),
        "roc_auc": roc_auc_score(g.actual_churned, g.churn_probability),
    }), include_groups=False).round(3)
weekly["alert"] = np.where(weekly.roc_auc < 0.75, "RETRAIN?", "")
print(weekly.to_string())`,
        lineByLine: [
          { lines: '8-12', text: 'Stand-in for the prediction log: id, timestamp and predicted probability.' },
          { lines: '14-16', text: 'Simulated ground truth that becomes noisier every week (the world changes).' },
          { lines: '19-26', text: 'Group by calendar week and compute metrics for each group.' },
          { lines: '27', text: 'Flag weeks below the agreed ROC AUC.' },
        ],
        output: `                n  positive_rate  precision  recall  roc_auc     alert
ts
2026-10-05  119.0          0.571      0.794   0.871    0.876
2026-10-12  119.0          0.538      0.641   0.732    0.801
2026-10-19  118.0          0.559      0.727   0.750    0.790
2026-10-26  119.0          0.555      0.697   0.719    0.748  RETRAIN?
2026-11-02  118.0          0.517      0.656   0.741    0.759
2026-11-09  119.0          0.429      0.765   0.527    0.712  RETRAIN?
2026-11-16  119.0          0.479      0.772   0.667    0.736  RETRAIN?
2026-11-23  118.0          0.559      0.652   0.623    0.663  RETRAIN?
2026-11-30  119.0          0.504      0.583   0.593    0.630  RETRAIN?
2026-12-07  118.0          0.508      0.633   0.613    0.648  RETRAIN?
2026-12-14   14.0          0.500      0.571   0.667    0.562  RETRAIN?`,
        outputNote: 'Real output on simulated data.',
      },
    ],
    commonMistakes: [
      { mistake: 'Monitoring only infrastructure metrics.', why: 'A wrong model returns 200 OK quickly.', fix: 'Track real quality.' },
      { mistake: 'Alerting on single noisy weeks.', why: 'Alert fatigue.', fix: 'Minimum sample sizes and sustained drops.' },
      { mistake: 'Not storing prediction ids.', why: 'Outcomes cannot be joined.', fix: 'Return and log ids.' },
    ],
    bestPractices: [
      'Compare metrics per model version and per segment (e.g. contract type).',
      'Show sample size next to every metric.',
      'Automate the weekly report; escalate to retraining when thresholds are crossed.',
    ],
    realWorld: 'A fraud team computes weekly precision once chargebacks arrive (≈ 6 weeks). Meanwhile they watch the daily alert rate as a proxy; a sudden doubling triggered an investigation that found a new merchant category.',
    quiz: [
      { question: 'Why are churn model metrics computed with a delay?', options: ['Slow servers', 'Outcomes (did they churn?) arrive weeks later', 'Privacy', 'Pandas is slow'], answer: 1, explanation: 'Ground truth is delayed.' },
      { question: 'What to watch while labels are missing?', options: ['Nothing', 'Input drift and output distribution', 'Only CPU', 'Git commits'], answer: 1, explanation: 'Proxies give early warning.' },
    ],
  },

  {
    id: 'data-drift',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Data Drift Detection: PSI and the Kolmogorov–Smirnov Test',
    summary: 'Detect when production inputs no longer look like the training data, using the Population Stability Index and the KS test — implemented, verified, and exposed as a FastAPI monitoring endpoint.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    prerequisites: ['prediction-logging'],
    related: ['concept-drift-retraining', 'model-performance-monitoring', 'ml-data-validation'],
    keywords: ['data drift', 'covariate shift', 'PSI', 'Population Stability Index', 'KS test', 'ks_2samp', 'p-value', 'Evidently'],
    learningObjectives: [
      'Explain data drift with examples',
      'Compute PSI from reference and current samples and interpret its thresholds',
      'Use the KS test and understand why tiny p-values appear with big samples',
      'Expose drift for live traffic through an API endpoint',
    ],
    what: '**Data drift** (covariate shift) means the distribution of model **inputs** in production differs from the training data — e.g. prices rose, a new marketing campaign brings younger customers, a sensor was recalibrated. The model was never trained on that region of data, so its predictions become unreliable.\n\nTwo common measures:\n- **PSI (Population Stability Index)** — bins the training feature into 10 quantile bins, compares the share of production values per bin: `PSI = Σ (cur% − ref%) · ln(cur% / ref%)`. Rule of thumb: **< 0.1 no shift, 0.1–0.25 moderate, > 0.25 significant**.\n- **KS test** (Kolmogorov–Smirnov, `scipy.stats.ks_2samp`) — measures the largest gap between two cumulative distributions and gives a p-value: small p → "these samples probably come from different distributions".',
    why: 'Drift is the earliest warning sign you get — available immediately, without waiting for ground truth. It tells you *which* feature changed, which speeds up diagnosis.',
    how: '1. Save a **reference sample** of training inputs with the model.\n2. Keep a **window** of recent production inputs (logs or an in-memory deque).\n3. Per numeric feature compute PSI (and optionally KS); per categorical feature compare category shares.\n4. Report status per feature (ok / warning / drift); alert on drift.\n5. Investigate: real-world change? upstream bug? Then retrain or fix the data source.',
    when: 'Every production model, daily or weekly (or per window of N requests).',
    whenNot: 'Do not auto-retrain on every drift alert — drift in an unimportant feature may not hurt accuracy; check performance or proxies first.',
    where: 'Credit scoring (PSI is a banking standard), demand forecasting, churn, any model exposed to changing behaviour.',
    analogy: 'A tailor who made suits for last year\'s measurements: if customers have changed size (drift), the suits will not fit even though the tailor did nothing wrong.',
    explanation: [
      {
        heading: 'PSI vs KS on the same data (verified)',
        body: 'Look at the "small shift (+3)" row below: PSI says **0.054 — no meaningful shift**, while KS gives **p = 7.65e-09 — highly significant**. Both are right: with 5000 vs 1000 samples, KS detects even tiny differences. PSI measures *how big* the shift is; KS tells you whether *any* shift is statistically detectable. In practice: use PSI (or KS statistic, not only p) for alerts, p-values as supporting evidence.',
      },
      {
        heading: 'Wider distribution, same mean',
        body: 'The "new customer mix (wider)" case has almost the same mean (69.9 → 71.5) but PSI 0.534. Watching only averages would miss it; distribution measures catch it.',
      },
      {
        heading: 'Discrete features',
        body: 'In the API demo `support_calls` (small integers) shows PSI 0.0 although it is fine here — but beware: quantile bins on a feature with few distinct values collapse into few bins. For counts and categories compare **category shares** directly (same PSI formula, one bin per value).',
      },
      {
        heading: 'Tools',
        body: 'Libraries such as **Evidently**, **NannyML** and **whylogs** produce drift reports and dashboards with many tests. Implementing PSI yourself first (15 lines) makes those reports understandable.',
      },
    ],
    examples: [
      {
        id: 'psi-ks',
        title: 'MONITORING CODE — PSI and KS on four scenarios',
        language: 'python',
        filename: 'drift.py',
        code: `"""MONITORING CODE - detect data drift with PSI and the KS test."""
import numpy as np
from scipy.stats import ks_2samp


def psi(reference: np.ndarray, current: np.ndarray, bins: int = 10) -> float:
    """Population Stability Index. Bins come from the REFERENCE (training) data."""
    edges = np.quantile(reference, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf                 # catch values outside the training range
    ref_pct = np.histogram(reference, edges)[0] / len(reference)
    cur_pct = np.histogram(current, edges)[0] / len(current)
    ref_pct, cur_pct = np.clip(ref_pct, 1e-6, None), np.clip(cur_pct, 1e-6, None)  # avoid log(0)
    return float(np.sum((cur_pct - ref_pct) * np.log(cur_pct / ref_pct)))


def drift_report(name: str, reference: np.ndarray, current: np.ndarray) -> None:
    value = psi(reference, current)
    ks = ks_2samp(reference, current)
    level = "none" if value < 0.1 else "moderate" if value < 0.25 else "SIGNIFICANT"
    print(f"{name:28s} mean {reference.mean():6.1f} -> {current.mean():6.1f} | "
          f"PSI {value:5.3f} ({level:11s}) | KS p-value {ks.pvalue:.3g}")


if __name__ == "__main__":
    rng = np.random.default_rng(0)
    train_charges = rng.normal(70, 15, 5000)              # what the model saw in training

    drift_report("same distribution", train_charges, rng.normal(70, 15, 1000))
    drift_report("small shift (+3)", train_charges, rng.normal(73, 15, 1000))
    drift_report("price increase (+15)", train_charges, rng.normal(85, 15, 1000))
    drift_report("new customer mix (wider)", train_charges, rng.normal(70, 30, 1000))`,
        lineByLine: [
          { lines: '8', text: 'Bin edges from the reference (training) data: 10 quantile bins with ~10% each.' },
          { lines: '9', text: 'Open-ended outer bins catch production values outside the training range.' },
          { lines: '10-11', text: 'Share of values per bin in reference and current data.' },
          { lines: '12', text: 'Avoid log(0) for empty bins.' },
          { lines: '13', text: 'The PSI formula.' },
          { lines: '18', text: 'Two-sample KS test from scipy.' },
          { lines: '19', text: 'Map PSI to the usual levels.' },
          { lines: '26-31', text: 'Training data vs four simulated production months.' },
        ],
        run: 'python drift.py',
        output: `same distribution            mean   69.9 ->   70.2 | PSI 0.010 (none       ) | KS p-value 0.379
small shift (+3)             mean   69.9 ->   73.2 | PSI 0.054 (none       ) | KS p-value 7.65e-09
price increase (+15)         mean   69.9 ->   85.0 | PSI 0.895 (SIGNIFICANT) | KS p-value 1.48e-110
new customer mix (wider)     mean   69.9 ->   71.5 | PSI 0.534 (SIGNIFICANT) | KS p-value 4.16e-29`,
        outputNote: 'Real output (numpy seed 0, scipy).',
      },
      {
        id: 'drift-endpoint',
        title: 'INFERENCE + MONITORING — /monitoring/drift over a sliding window',
        language: 'python',
        filename: 'drift_api.py',
        code: `"""INFERENCE + MONITORING - the API remembers recent inputs and reports drift."""
from collections import deque
from contextlib import asynccontextmanager

import numpy as np
from fastapi import FastAPI, Request
from pydantic import BaseModel

from churn_data import make_data
from drift import psi

NUMERIC = ["tenure_months", "monthly_charges", "support_calls"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    train = make_data()                                     # in reality: a reference sample saved at training time
    app.state.reference = {c: train[c].to_numpy(dtype=float) for c in NUMERIC}
    app.state.recent = {c: deque(maxlen=2000) for c in NUMERIC}   # sliding window of live inputs
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int
    monthly_charges: float
    support_calls: int
    contract: str


@app.post("/predict")
def predict(c: Customer, request: Request):
    for col in NUMERIC:
        request.app.state.recent[col].append(getattr(c, col))  # remember what we were asked
    return {"ok": True}                                      # (model call omitted to keep focus)


@app.get("/monitoring/drift")
def drift(request: Request, min_samples: int = 200):
    out = {}
    for col in NUMERIC:
        live = np.array(request.app.state.recent[col], dtype=float)
        if len(live) < min_samples:
            out[col] = {"status": "not enough data", "samples": len(live)}
            continue
        value = psi(request.app.state.reference[col], live)
        out[col] = {"psi": round(value, 3), "samples": len(live),
                    "status": "ok" if value < 0.1 else "warning" if value < 0.25 else "drift"}
    return out


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    rng = np.random.default_rng(1)
    with TestClient(app) as c:
        print(c.get("/monitoring/drift").json())
        # live traffic: new customers (short tenure) with higher prices after a price change
        for _ in range(500):
            c.post("/predict", json={"tenure_months": int(rng.integers(1, 12)),
                                     "monthly_charges": float(rng.uniform(60, 140)),
                                     "support_calls": int(rng.poisson(1.5)), "contract": "month-to-month"})
        print(c.get("/monitoring/drift").json())`,
        lineByLine: [
          { lines: '17-19', text: 'Reference distributions from training, and a bounded window (deque) of the latest 2000 live values per feature.' },
          { lines: '35-36', text: 'Every prediction request also records its inputs.' },
          { lines: '40-51', text: 'The drift endpoint: not enough data yet, or PSI per feature with a status.' },
          { lines: '58-64', text: 'Before traffic, then after 500 requests from short-tenure customers with higher prices.' },
        ],
        output: `{'tenure_months': {'status': 'not enough data', 'samples': 0}, 'monthly_charges': {'status': 'not enough data', 'samples': 0}, 'support_calls': {'status': 'not enough data', 'samples': 0}}
{'tenure_months': {'psi': 10.63, 'samples': 500, 'status': 'drift'}, 'monthly_charges': {'psi': 4.234, 'samples': 500, 'status': 'drift'}, 'support_calls': {'psi': 0.0, 'samples': 500, 'status': 'ok'}}`,
        outputNote: 'Real output. The window lives in one process; with several workers compute drift from shared logs instead.',
      },
    ],
    commonMistakes: [
      { mistake: 'Using KS p-values alone for alerts on large samples.', why: 'Everything becomes "significant".', fix: 'Use effect sizes (PSI, KS statistic) with thresholds.' },
      { mistake: 'Building bins from production data.', why: 'The reference changes every time.', fix: 'Fix bins from the training reference.' },
      { mistake: 'Comparing means only.', why: 'Misses changes in spread/shape.', fix: 'Compare distributions.' },
      { mistake: 'Retraining automatically on any drift.', why: 'Drift in irrelevant features wastes effort; drift from bugs gets baked into the model.', fix: 'Investigate first.' },
    ],
    bestPractices: [
      'Save a reference sample alongside every model version.',
      'Report drift per feature, weighted by feature importance.',
      'Monitor the prediction distribution too (output drift).',
      'Keep minimum sample sizes before computing drift.',
    ],
    realWorld: 'Banks routinely compute PSI for credit-score inputs every month; a PSI above 0.25 on income after a tax-rule change triggered a model review before approval rates moved.',
    quiz: [
      { question: 'PSI of 0.30 means...', options: ['No shift', 'Moderate shift', 'Significant shift', 'Perfect model'], answer: 2, explanation: '> 0.25 is significant.' },
      { question: 'Why did KS give p = 7.65e-09 for a tiny +3 shift?', options: ['A bug', 'Large samples make even tiny differences statistically significant', 'PSI was wrong', 'Wrong bins'], answer: 1, explanation: 'Significance is not effect size.' },
      { question: 'Where should PSI bin edges come from?', options: ['Production data', 'Reference (training) data', 'Random', 'Equal width 0-100'], answer: 1, explanation: 'Fixed reference bins.' },
      { question: 'What is data drift?', options: ['The model file changed', 'Input distribution differs from training data', 'The API got slower', 'Labels are wrong'], answer: 1, explanation: 'Covariate shift.' },
    ],
  },

  {
    id: 'concept-drift-retraining',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Concept Drift and Model Retraining Strategies',
    summary: 'Concept drift: inputs look the same but the relationship to the target changes. See it break a model while PSI stays flat, then choose a retraining strategy (scheduled, triggered, continual).',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['data-drift', 'model-performance-monitoring'],
    related: ['training-inference-pipelines', 'ab-testing-canary-rollback', 'ml-cicd', 'model-version-switching'],
    keywords: ['concept drift', 'retraining', 'scheduled retraining', 'triggered retraining', 'sliding window', 'backtesting'],
    learningObjectives: [
      'Distinguish data drift from concept drift',
      'Show why input monitoring alone can miss concept drift',
      'Choose a retraining strategy and data window',
    ],
    what: '**Concept drift** means `P(target | inputs)` changes: the same customer profile now has a different churn likelihood (a competitor launched a cheaper plan, fraudsters changed tactics). Inputs may look identical, so **data-drift checks stay green** while accuracy collapses.\n\n**Retraining** fits the model on newer data. Strategies:\n- **Scheduled** — every week/month (simple, predictable).\n- **Triggered** — when performance or drift crosses a threshold.\n- **Continual/online** — incremental updates (rare for classical ML APIs).',
    why: 'Models encode yesterday\'s world. Without a retraining strategy, every model eventually becomes harmful.',
    how: '1. Detect: performance monitoring (needs labels) or proxies.\n2. Build a new training set: recent window (e.g. last 6 months) or all data with recent rows weighted higher.\n3. Run the training pipeline with the quality gate.\n4. Compare challenger vs champion on the **same recent** holdout (backtest).\n5. Release with canary; keep rollback ready.',
    when: 'Scheduled retraining for most business models; triggered retraining when labels arrive fast enough to measure.',
    whenNot: 'Do not retrain blindly on data affected by a bug or a one-off event (e.g. an outage week) — exclude or label it.',
    where: 'Fraud (tactics change weekly), recommendations (tastes), demand (seasons, promotions), churn (market changes).',
    analogy: 'A map of a city: the streets (inputs) are the same, but the traffic rules changed (concept). The old route advice is now wrong although the map looks identical.',
    explanation: [
      {
        heading: 'The experiment',
        body: 'A model learned "expensive plans churn" (Jan/Feb accuracy 0.78/0.77). In March the market changes: price matters less; in April the relationship reverses. The **input PSI stays ~0.01** (prices have the same distribution) while accuracy drops to **0.59** and then **0.29** — worse than a coin flip. Only performance monitoring catches this.',
      },
      {
        heading: 'Data window choices',
        body: '- **All history** — stable, but slow to adapt.\n- **Sliding window** (last N months) — adapts, but forgets rare patterns.\n- **Weighted** — all data, recent rows weighted more (sklearn `sample_weight`).\nBacktest options on recent data before choosing.',
      },
    ],
    examples: [
      {
        id: 'concept-drift-demo',
        title: 'MONITORING CODE — concept drift with flat input PSI',
        language: 'python',
        filename: 'concept_drift.py',
        code: `"""MONITORING CODE - concept drift: inputs look the same, but the RIGHT answer changed."""
import numpy as np
from sklearn.linear_model import LogisticRegression

from drift import psi

rng = np.random.default_rng(0)


def world(n: int, price_sensitivity: float):
    charges = rng.normal(70, 15, n)
    p_churn = 1 / (1 + np.exp(-price_sensitivity * (charges - 70) / 15))
    return charges.reshape(-1, 1), (rng.uniform(size=n) < p_churn).astype(int)


X_old, y_old = world(5000, price_sensitivity=2.0)       # 2025: expensive plans churn
model = LogisticRegression().fit(X_old, y_old)

for month, sens in [("Jan", 2.0), ("Feb", 2.0), ("Mar", 0.5), ("Apr", -1.0)]:
    X_new, y_new = world(1000, price_sensitivity=sens)   # a competitor changes the market
    acc = (model.predict(X_new) == y_new).mean()
    print(f"{month}: input PSI = {psi(X_old.ravel(), X_new.ravel()):.3f}  |  accuracy = {acc:.2f}")`,
        lineByLine: [
          { lines: '10-13', text: 'A synthetic world: charges always ~N(70, 15); churn probability depends on price_sensitivity (the concept).' },
          { lines: '16-17', text: 'Train in a world where expensive plans churn.' },
          { lines: '19-22', text: 'Each month: same input distribution, possibly different concept; measure PSI and accuracy.' },
        ],
        output: `Jan: input PSI = 0.005  |  accuracy = 0.78
Feb: input PSI = 0.016  |  accuracy = 0.77
Mar: input PSI = 0.013  |  accuracy = 0.59
Apr: input PSI = 0.016  |  accuracy = 0.29`,
        outputNote: 'Real output.',
      },
    ],
    commonMistakes: [
      { mistake: 'Relying only on input drift.', why: 'Concept drift is invisible to it.', fix: 'Monitor real performance when labels arrive.' },
      { mistake: 'Deploying a retrained model without comparison.', why: 'Could be worse than the champion.', fix: 'Backtest and canary.' },
      { mistake: 'Retraining on contaminated data.', why: 'Bugs become "knowledge".', fix: 'Validate data first.' },
    ],
    bestPractices: [
      'Start with scheduled retraining + gates; add triggers later.',
      'Keep the retraining pipeline fully automated and tested.',
      'Record which data window produced each version.',
    ],
    realWorld: 'During a sudden shift in shopping behaviour, many demand-forecasting models failed because the relationship between season and sales changed overnight. Teams with automated retraining on short windows recovered in days.',
    quiz: [
      { question: 'Concept drift is...', options: ['A change in P(inputs)', 'A change in P(target | inputs)', 'A slower API', 'A new model version'], answer: 1, explanation: 'The relationship changes.' },
      { question: 'In the experiment, why did PSI stay low while accuracy fell to 0.29?', options: ['PSI is broken', 'Inputs had the same distribution; only the relationship changed', 'Too few samples', 'Wrong model'], answer: 1, explanation: 'Input monitoring cannot see concept drift.' },
      { question: 'A safe retraining release includes...', options: ['Overwriting the champion', 'Gate, comparison with champion, canary, rollback plan', 'No tests', 'Manual copy'], answer: 1, explanation: 'Treat retraining like any release.' },
    ],
  },

  {
    id: 'ab-testing-canary-rollback',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'A/B Testing, Canary Deployments and Rollback for Models',
    summary: 'Route a stable share of users to a candidate model with a hash bucket, increase it gradually (10% → 50% → 100%), compare results, and roll back instantly by setting the share to 0%.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['model-selection-endpoints', 'mlflow-model-registry'],
    related: ['model-version-switching', 'model-performance-monitoring', 'prediction-logging', 'ml-cicd'],
    keywords: ['A/B testing', 'canary', 'rollback', 'shadow deployment', 'traffic splitting', 'hash bucket', 'champion', 'challenger'],
    learningObjectives: [
      'Split traffic deterministically by user id',
      'Run a canary rollout and a rollback through an admin endpoint',
      'Differentiate A/B tests, canary and shadow deployments',
    ],
    what: '- **A/B test** — two models serve different users at the same time (e.g. 50/50) to measure which gives better *business* results.\n- **Canary** — a new model gets a small share (1–10%) first; if errors/metrics look fine, the share grows to 100%.\n- **Shadow** — the new model receives copies of requests but its answers are only logged, never returned.\n- **Rollback** — instantly return all traffic to the previous model.',
    why: 'Offline metrics never fully predict production behaviour. Gradual exposure limits the damage if a new model misbehaves and gives real evidence before a full switch.',
    how: '1. Load both versions (stable + candidate).\n2. `bucket = sha256(user_id) % 100` — the same user always lands in the same bucket (consistent experience, clean comparison).\n3. `bucket < candidate_percent` → candidate, else stable.\n4. Return and log `model_version` with every prediction.\n5. An admin endpoint (protected) changes the percentage: 10 → 50 → 100, or 0 for rollback.',
    when: 'Every model release that affects users or money.',
    whenNot: 'Tiny internal tools; or when traffic is too low to compare (then use shadow mode + offline evaluation).',
    where: 'Recommendation systems, pricing, fraud, search ranking.',
    analogy: 'A restaurant testing a new recipe on a few tables first; if diners like it, it goes on the menu — if not, the old recipe is back tonight.',
    explanation: [
      {
        heading: 'Why hash, not random?',
        body: '`random() < 0.1` sends the same user to different models on each request — confusing for users and impossible to evaluate per user. Hashing the user id makes the assignment **sticky** (user-7 got v1 twice below) and evenly distributed (905/95 at 10%, 491/509 at 50%).',
      },
      {
        heading: 'Production notes',
        body: 'The routing table here lives in `app.state` (one process). In production keep it in a config store/Redis or use your gateway/service mesh (Kubernetes Ingress, Istio, cloud load balancers) to split traffic between two deployments. Measure business metrics per version from the logs before increasing the share.',
      },
    ],
    examples: [
      {
        id: 'canary-router',
        title: 'INFERENCE CODE — hash-based A/B/canary routing with rollback',
        language: 'python',
        filename: 'rollout.py',
        code: `"""INFERENCE CODE - A/B testing, canary rollout and instant rollback in one FastAPI app."""
import hashlib
import os
from collections import Counter
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "change-me")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.models = {"v1": joblib.load("churn_v1.joblib")["pipeline"],     # stable (champion)
                        "v2": joblib.load("churn_v2.joblib")["pipeline"]}     # candidate (challenger)
    app.state.routing = {"stable": "v1", "candidate": "v2", "candidate_percent": 10}
    app.state.served = Counter()
    yield


app = FastAPI(lifespan=lifespan)


def bucket(user_id: str) -> int:
    """Same user -> same bucket (0-99) every time: a stable, fair split."""
    return int(hashlib.sha256(user_id.encode()).hexdigest(), 16) % 100


class Customer(BaseModel):
    user_id: str
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@app.post("/predict")
def predict(c: Customer, request: Request):
    r = request.app.state.routing
    version = r["candidate"] if bucket(c.user_id) < r["candidate_percent"] else r["stable"]
    X = pd.DataFrame([c.model_dump(exclude={"user_id"})])
    p = float(request.app.state.models[version].predict_proba(X)[0, 1])
    request.app.state.served[version] += 1
    return {"model_version": version, "churn_probability": round(p, 3)}   # log version for analysis!


def require_admin(x_admin_token: Annotated[str, Header()]):
    if x_admin_token != ADMIN_TOKEN:
        raise HTTPException(403, "Admin only")


class Routing(BaseModel):
    stable: Literal["v1", "v2"]
    candidate: Literal["v1", "v2"]
    candidate_percent: int = Field(ge=0, le=100)


@app.put("/admin/routing", dependencies=[Depends(require_admin)])
def set_routing(routing: Routing, request: Request):
    request.app.state.routing = routing.model_dump()     # canary 10% -> 50% -> 100%, or rollback to 0%
    request.app.state.served.clear()
    return request.app.state.routing


@app.get("/admin/served", dependencies=[Depends(require_admin)])
def served(request: Request):
    return dict(request.app.state.served)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    base = {"tenure_months": 12, "monthly_charges": 70.0, "support_calls": 1, "contract": "one-year"}
    admin = {"X-Admin-Token": "change-me"}
    with TestClient(app) as c:
        print("user-7 twice:", [c.post("/predict", json={**base, "user_id": "user-7"}).json() for _ in range(2)])
        for step in [10, 50, 0]:                         # canary 10% -> 50% -> ROLLBACK
            c.put("/admin/routing", headers=admin, json={"stable": "v1", "candidate": "v2", "candidate_percent": step})
            for i in range(1000):
                c.post("/predict", json={**base, "user_id": f"user-{i}"})
            print(f"candidate_percent={step:3d} -> served {c.get('/admin/served', headers=admin).json()}")
        print(c.put("/admin/routing", headers={"X-Admin-Token": "guess"}, json={"stable": "v2", "candidate": "v2", "candidate_percent": 0}).status_code)`,
        lineByLine: [
          { lines: '18-20', text: 'Load stable and candidate models; start with a 10% canary.' },
          { lines: '28-30', text: 'Deterministic bucket 0–99 from the user id.' },
          { lines: '44', text: 'Routing decision per request.' },
          { lines: '48', text: 'Always return/log which version answered.' },
          { lines: '51-53', text: 'A simple admin guard (use real auth in production).' },
          { lines: '62-66', text: 'Change the rollout percentage — this is also the rollback switch.' },
          { lines: '79-85', text: 'Demo: stickiness, canary 10% → 50% → rollback to 0%, wrong admin token.' },
        ],
        output: `user-7 twice: [{'model_version': 'v1', 'churn_probability': 0.516}, {'model_version': 'v1', 'churn_probability': 0.516}]
candidate_percent= 10 -> served {'v1': 905, 'v2': 95}
candidate_percent= 50 -> served {'v1': 491, 'v2': 509}
candidate_percent=  0 -> served {'v1': 1000}
403`,
        outputNote: 'Real output with two churn model versions (v1 logistic regression, v2 an alternative candidate).',
      },
    ],
    commonMistakes: [
      { mistake: 'Random per-request routing.', why: 'Users flip between models; results are not comparable.', fix: 'Hash a stable id.' },
      { mistake: 'Not logging model version.', why: 'Cannot compare A vs B.', fix: 'Log it with every prediction.' },
      { mistake: 'Rollback requires a redeploy.', why: 'Slow under pressure.', fix: 'Keep the previous model loaded and switch by config.' },
    ],
    bestPractices: [
      'Define success metrics and stop criteria before starting.',
      'Increase exposure in steps with a waiting period.',
      'Use shadow mode for risky models before any user sees them.',
      'Automate rollback when error rates or key metrics cross limits.',
    ],
    realWorld: 'A streaming service exposes a new recommendation model to 5% of users, compares watch time per version for a week, ramps to 50%, then 100%. When one release increased errors on smart-TV clients, they set the canary to 0% within a minute.',
    quiz: [
      { question: 'Why hash the user id for routing?', options: ['Security', 'Sticky, evenly distributed assignment', 'Faster models', 'Smaller logs'], answer: 1, explanation: 'Same user → same model.' },
      { question: 'Shadow deployment means...', options: ['The new model serves 100%', 'The new model sees requests but its answers are only logged', 'No logging', 'Running at night'], answer: 1, explanation: 'No user impact.' },
      { question: 'Fastest rollback in the example?', options: ['Retrain', 'Set candidate_percent to 0', 'Delete the model file', 'Restart the laptop'], answer: 1, explanation: 'A config change.' },
    ],
  },

  {
    id: 'prometheus-grafana-monitoring',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Observability: Prometheus Metrics and Grafana Dashboards for ML APIs',
    summary: 'Expose counters and histograms on /metrics — predictions by outcome, model latency, probability distribution — scrape them with Prometheus and chart them in Grafana.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['prediction-logging', 'health-checks'],
    related: ['model-performance-monitoring', 'data-drift', 'docker-ml-api', 'ml-rate-limiting-usage'],
    keywords: ['observability', 'Prometheus', 'Grafana', '/metrics', 'Counter', 'Histogram', 'Gauge', 'PromQL', 'logs', 'metrics', 'traces'],
    learningObjectives: [
      'Name the three pillars of observability',
      'Instrument an ML endpoint with prometheus_client',
      'Write basic PromQL for rate and latency percentiles',
    ],
    what: '**Observability** = being able to understand what a system is doing from its outputs:\n- **Logs** — individual events (`prediction-logging`).\n- **Metrics** — numbers over time (requests/s, latency, churn-rate of predictions).\n- **Traces** — the path of one request through services (OpenTelemetry).\n\n**Prometheus** periodically *scrapes* (pulls) the `/metrics` endpoint of your API and stores time series. **Grafana** draws dashboards and alerts from them.',
    why: 'Logs answer "what happened to request X?"; metrics answer "is the system healthy right now, and how has it changed this week?". For ML, metrics on the **output distribution** are an early drift signal.',
    how: '1. `pip install prometheus-client`.\n2. Define metrics once at module level: `Counter` (only goes up), `Histogram` (distribution in buckets), `Gauge` (up and down).\n3. Update them in the endpoint: `with LATENCY.time():`, `CHURN_SCORE.observe(p)`, `PREDICTIONS.labels(...).inc()`.\n4. Expose `generate_latest()` on `/metrics`.\n5. Prometheus scrapes it; Grafana queries with PromQL.',
    when: 'Every production service.',
    whenNot: 'High-cardinality labels (user ids, raw feature values) — they explode the number of time series. Keep labels to small fixed sets (model_version, outcome).',
    where: 'Kubernetes clusters, Docker Compose stacks, managed Prometheus/Grafana in the cloud.',
    analogy: 'A car dashboard: speed (requests/s), engine temperature (latency), fuel (resources) — and for ML, a gauge showing whether the passengers (inputs) are the ones the car was designed for.',
    explanation: [
      {
        heading: 'Useful PromQL for an ML API',
        body: '```text\n# predictions per second by outcome (last 5 minutes)\nsum by (outcome) (rate(predictions_total[5m]))\n\n# 95th percentile model latency\nhistogram_quantile(0.95, sum by (le) (rate(prediction_latency_seconds_bucket[5m])))\n\n# share of predictions above 0.5 - an output-drift signal\n1 - sum(rate(churn_probability_bucket{le="0.5"}[1h])) / sum(rate(churn_probability_count[1h]))\n```',
      },
      {
        heading: 'Multiple workers',
        body: 'Each Uvicorn worker process has its own metric values. Use prometheus_client\'s multiprocess mode (`PROMETHEUS_MULTIPROC_DIR`) or run one worker per container and let Prometheus scrape every container.',
      },
      {
        heading: 'Existing helpers',
        body: 'Packages like `prometheus-fastapi-instrumentator` add generic HTTP metrics (requests, status codes, latency per route) in two lines; add your ML-specific metrics on top.',
      },
    ],
    examples: [
      {
        id: 'prom-metrics',
        title: 'INFERENCE CODE — ML metrics on /metrics',
        language: 'python',
        filename: 'metrics_api.py',
        code: `"""INFERENCE CODE - expose Prometheus metrics for an ML API."""
import time
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, Request, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Gauge, Histogram, generate_latest
from pydantic import BaseModel, Field

PREDICTIONS = Counter("predictions_total", "Predictions served", ["model_version", "outcome"])
LATENCY = Histogram("prediction_latency_seconds", "Time spent inside the model",
                    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0))
CHURN_SCORE = Histogram("churn_probability", "Distribution of predicted probabilities",
                        buckets=(0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0))
MODEL_INFO = Gauge("model_loaded_timestamp_seconds", "When the model was loaded", ["model_version"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    art = joblib.load("churn_v1.joblib")
    app.state.pipeline, app.state.version = art["pipeline"], art["version"]
    MODEL_INFO.labels(art["version"]).set(time.time())
    yield


app = FastAPI(lifespan=lifespan)


class Customer(BaseModel):
    tenure_months: int = Field(ge=0)
    monthly_charges: float = Field(gt=0)
    support_calls: int = Field(ge=0)
    contract: Literal["month-to-month", "one-year", "two-year"]


@app.post("/predict")
def predict(c: Customer, request: Request):
    version = request.app.state.version
    with LATENCY.time():                                       # observes the duration automatically
        p = float(request.app.state.pipeline.predict_proba(pd.DataFrame([c.model_dump()]))[0, 1])
    CHURN_SCORE.observe(p)                                     # watch the OUTPUT distribution too
    PREDICTIONS.labels(version, "churn" if p >= 0.5 else "stay").inc()
    return {"churn_probability": round(p, 3)}


@app.get("/metrics", include_in_schema=False)
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        for b in [{"tenure_months": 2, "monthly_charges": 95.5, "support_calls": 4, "contract": "month-to-month"},
                  {"tenure_months": 60, "monthly_charges": 30.0, "support_calls": 0, "contract": "two-year"},
                  {"tenure_months": 12, "monthly_charges": 70.0, "support_calls": 1, "contract": "one-year"}]:
            c.post("/predict", json=b)
        text = c.get("/metrics").text
        keep = ("predictions_total{", "prediction_latency_seconds_count", "prediction_latency_seconds_sum",
                "prediction_latency_seconds_bucket{le=\\"0.01\\"", "churn_probability_bucket{le=\\"0.5\\"",
                "churn_probability_count", "# HELP predictions_total", "# TYPE predictions_total")
        print("\\n".join(l for l in text.splitlines() if l.startswith(keep)))`,
        lineByLine: [
          { lines: '12', text: 'Counter with two low-cardinality labels.' },
          { lines: '13-14', text: 'Histogram for model latency with buckets suited to milliseconds.' },
          { lines: '15-16', text: 'Histogram of predicted probabilities: the output distribution over time.' },
          { lines: '17', text: 'Gauge recording when (and which) model was loaded.' },
          { lines: '41-44', text: 'Time the model call, record the score and count the outcome.' },
          { lines: '48-50', text: 'The Prometheus text format endpoint (hidden from /docs).' },
        ],
        output: `# HELP predictions_total Predictions served
# TYPE predictions_total counter
predictions_total{model_version="1.0.0",outcome="churn"} 2.0
predictions_total{model_version="1.0.0",outcome="stay"} 1.0
prediction_latency_seconds_bucket{le="0.01"} 2.0
prediction_latency_seconds_count 3.0
prediction_latency_seconds_sum 0.05914712399999189
churn_probability_bucket{le="0.5"} 1.0
churn_probability_count 3.0`,
        outputNote: 'Real output (selected lines of /metrics after 3 predictions; the latency sum varies per run).',
      },
      {
        id: 'prom-compose',
        title: 'Prometheus + Grafana next to the API (Docker Compose)',
        language: 'yaml',
        filename: 'docker-compose.monitoring.yml',
        code: `services:
  api:
    build: .
    ports: ["8000:8000"]
  prometheus:
    image: prom/prometheus
    volumes: ["./prometheus.yml:/etc/prometheus/prometheus.yml"]
    ports: ["9090:9090"]
  grafana:
    image: grafana/grafana
    ports: ["3000:3000"]          # add Prometheus (http://prometheus:9090) as a data source

# prometheus.yml
# scrape_configs:
#   - job_name: churn-api
#     scrape_interval: 15s
#     static_configs:
#       - targets: ["api:8000"]`,
        outputNote: 'Not executed in this course environment (needs Docker). Open Prometheus on :9090 and Grafana on :3000.',
      },
    ],
    commonMistakes: [
      { mistake: 'Labels with user ids or raw inputs.', why: 'Millions of time series; Prometheus runs out of memory.', fix: 'Small fixed label sets.' },
      { mistake: 'Creating metric objects inside the endpoint.', why: 'Duplicate registration errors.', fix: 'Define at module level.' },
      { mistake: 'Only HTTP metrics, no model metrics.', why: 'Misses model behaviour changes.', fix: 'Add output distribution and per-version counts.' },
    ],
    bestPractices: [
      'Alert on symptoms users feel (latency p95, error rate) and on model signals (output shift).',
      'Include model_version as a label to compare releases.',
      'Correlate metrics, logs and traces through request ids.',
    ],
    realWorld: 'A team noticed in Grafana that the share of "high risk" predictions jumped from 12% to 35% within an hour of a frontend release. The new form sent monthly charges in cents; the alert fired long before any ground truth existed.',
    quiz: [
      { question: 'Prometheus collects metrics by...', options: ['Receiving pushes from every request', 'Scraping /metrics periodically', 'Reading log files', 'Querying the database'], answer: 1, explanation: 'Pull model.' },
      { question: 'Which metric type fits latency?', options: ['Counter', 'Histogram', 'Gauge only', 'String'], answer: 1, explanation: 'Buckets allow percentiles.' },
      { question: 'Why avoid user_id as a label?', options: ['Privacy only', 'High cardinality explodes the number of time series', 'Not allowed in Python', 'Slower JSON'], answer: 1, explanation: 'Each label value = a new series.' },
    ],
  },

  {
    id: 'docker-ml-api',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Docker for ML APIs: CPU (slim) vs CUDA Base Images',
    summary: 'Package the FastAPI service and its model in a Docker image: slim CPU images for sklearn/XGBoost, CUDA runtime images for GPU PyTorch, with caching, non-root users and health checks.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['docker-basics', 'dockerfile', 'model-artifact-management'],
    related: ['ml-cicd', 'gpu-inference-scaling', 'prometheus-grafana-monitoring', 'workers-model-memory'],
    keywords: ['Docker', 'Dockerfile', 'python slim', 'CUDA', 'nvidia', '--gpus all', 'image size', 'torch CPU wheel', '.dockerignore'],
    learningObjectives: [
      'Write a production Dockerfile for a CPU model API',
      'Know when and how to use a CUDA base image',
      'Keep ML images small and builds fast',
    ],
    what: 'A **Docker image** bundles Python, libraries, your FastAPI code and the model artifact so the service runs identically on your laptop, CI and the cloud. For ML the main decision is the **base image**:\n- **CPU:** `python:3.12-slim` (~50 MB base) — sklearn, XGBoost, LightGBM, small PyTorch models with the **CPU-only torch wheel**.\n- **GPU:** an NVIDIA **CUDA runtime** image (e.g. `nvidia/cuda:<version>-cudnn-runtime-ubuntu…`) or an official PyTorch CUDA runtime image — several GB, needs an NVIDIA GPU + driver on the host and `docker run --gpus all`.',
    why: '"Works on my machine" is the classic ML deployment failure: different numpy/sklearn versions, missing system libraries (libgomp for LightGBM, libGL for OpenCV). Containers freeze the environment; orchestrators (Kubernetes, cloud run services) deploy containers.',
    how: '1. Pin dependencies in `requirements.txt` (same versions as training!).\n2. Copy `requirements.txt` first, install, *then* copy code → Docker caches the slow install layer.\n3. Copy the model artifact (or download it at startup with checksum verification).\n4. Run as a non-root user; add a HEALTHCHECK hitting `/health`.\n5. Start with `fastapi run` / `uvicorn` and a worker count that fits memory (each worker loads the model).',
    when: 'Any deployment beyond your own laptop.',
    whenNot: 'Do not use CUDA images for sklearn models — gigabytes of unused GPU libraries. Do not bake secrets (API keys) into images; pass them as environment variables at runtime.',
    where: 'Every modern deployment target: Kubernetes, AWS ECS/App Runner, Google Cloud Run, Azure Container Apps, Hugging Face Spaces (Docker), a VM with Docker Compose.',
    analogy: 'A shipping container: whatever is inside (Python, libraries, model) travels unchanged from the factory (your laptop) to any port (cloud).',
    explanation: [
      {
        heading: 'Image size matters',
        body: '```text\nBase / contents                               Typical size\n--------------------------------------------  ------------\npython:3.12-slim + sklearn + fastapi          ~400-500 MB\n+ torch CPU wheel                             ~1 GB\nCUDA runtime + torch GPU                      5-10 GB\n```\nRough orders of magnitude; they vary by versions. Large images mean slow builds, pushes and cold starts — choose CPU unless you really need a GPU.',
      },
      {
        heading: 'Your RTX 3050 laptop (Windows)',
        body: 'Docker Desktop with the WSL2 backend can pass an NVIDIA GPU into Linux containers when a recent NVIDIA Windows driver is installed (`docker run --gpus all ...`). For learning, start with the CPU image — the churn/digits/text models in this module all run comfortably on CPU. Use the GPU image only for models that clearly benefit (larger transformers, image models) and fit in 6 GB VRAM.',
      },
      {
        heading: 'Model inside the image or downloaded?',
        body: '- **Baked in:** simplest, immutable, image version = model version. Rebuild for each new model.\n- **Downloaded at startup** (registry/S3): one image serves many model versions; needs network + checksum verification + a readiness check until loaded.',
      },
    ],
    examples: [
      {
        id: 'dockerfile-cpu',
        title: 'Dockerfile — CPU model API (sklearn / XGBoost / small torch)',
        language: 'dockerfile',
        filename: 'Dockerfile',
        code: `FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PIP_NO_CACHE_DIR=1

# system libraries some ML packages need (LightGBM/XGBoost use OpenMP)
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \\
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1) dependencies first -> this slow layer is cached when only code changes
COPY requirements.txt .
RUN pip install -r requirements.txt
# for PyTorch on CPU, install the small CPU-only wheel instead of the CUDA one:
# RUN pip install torch --index-url https://download.pytorch.org/whl/cpu

# 2) code and model artifact
COPY app/ app/
COPY models/ models/

# 3) never run as root
RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \\
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"

# each worker loads its own copy of the model - size workers to RAM
CMD ["fastapi", "run", "app/main.py", "--port", "8000", "--workers", "2"]`,
        lineByLine: [
          { lines: '1', text: 'Small Debian-based Python image — ideal for CPU inference.' },
          { lines: '3-5', text: 'No .pyc files, unbuffered logs (appear immediately), no pip cache in the image.' },
          { lines: '8-9', text: 'OpenMP runtime needed by LightGBM/XGBoost; clean apt lists to save space.' },
          { lines: '14-15', text: 'Install dependencies before copying code, so code edits do not reinstall everything.' },
          { lines: '17', text: 'CPU-only PyTorch wheel: hundreds of MB instead of several GB.' },
          { lines: '20-21', text: 'Application code and the versioned model artifact.' },
          { lines: '24-25', text: 'A non-root user limits damage if the app is compromised.' },
          { lines: '28-29', text: 'Container health check against the API\'s /health endpoint.' },
          { lines: '32', text: 'Production server command with two worker processes.' },
        ],
        run: 'docker build -t churn-api:1.0.0 .\ndocker run -p 8000:8000 churn-api:1.0.0',
        outputNote: 'Not executed in this course environment (no Docker daemon). The app code it packages is the verified complete implementation from 18.5.',
      },
      {
        id: 'dockerfile-gpu',
        title: 'Dockerfile — GPU (CUDA) image for PyTorch models',
        language: 'dockerfile',
        filename: 'Dockerfile.gpu',
        code: `# Pick a current CUDA *runtime* tag that matches your PyTorch build (see Docker Hub nvidia/cuda)
FROM nvidia/cuda:12.6.3-cudnn-runtime-ubuntu24.04

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv \\
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" PYTHONUNBUFFERED=1

WORKDIR /app
COPY requirements-gpu.txt .
# CUDA-enabled torch wheel matching the CUDA version above
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cu126 \\
    && pip install --no-cache-dir -r requirements-gpu.txt

COPY app/ app/
COPY models/ models/
RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
# ONE worker per GPU: several workers would each load the model into the same VRAM
CMD ["fastapi", "run", "app/main.py", "--port", "8000", "--workers", "1"]`,
        lineByLine: [
          { lines: '2', text: '"runtime" images contain CUDA libraries needed to run (not compile) GPU code; "devel" images are larger.' },
          { lines: '4-7', text: 'Ubuntu-based image: install Python and use a virtual environment.' },
          { lines: '12-13', text: 'Install the torch wheel built for the same CUDA major version.' },
          { lines: '22', text: 'One worker per GPU to avoid duplicating the model in limited VRAM (6 GB on an RTX 3050).' },
        ],
        run: 'docker build -f Dockerfile.gpu -t vision-api:gpu .\ndocker run --gpus all -p 8000:8000 vision-api:gpu',
        outputNote: 'Not executed (requires Docker and an NVIDIA GPU). Image tags and the PyTorch CUDA index URL change over time — check the current ones before building.',
      },
      {
        id: 'dockerignore',
        title: '.dockerignore — keep the build context small',
        language: 'text',
        filename: '.dockerignore',
        code: `.venv/
__pycache__/
*.ipynb
.ipynb_checkpoints/
data/raw/
mlruns/
.git/
.env`,
        outputNote: 'Prevents datasets, notebooks, git history and secrets from being sent to the Docker build or copied into the image.',
      },
    ],
    commonMistakes: [
      { mistake: 'Using a CUDA image for a scikit-learn model.', why: 'GBs of useless libraries, slow deploys.', fix: 'python:slim.' },
      { mistake: '`pip install torch` in a CPU image.', why: 'Pulls the large CUDA build.', fix: 'Use the CPU wheel index.' },
      { mistake: 'COPY . . before installing requirements.', why: 'Every code change reinstalls all packages.', fix: 'Copy requirements first.' },
      { mistake: 'Different library versions in training and the image.', why: 'Model loading errors or silent differences.', fix: 'Pin the same versions; record them in metadata.' },
      { mistake: 'Many workers with a big model.', why: 'Out of memory (RAM or VRAM).', fix: 'Size workers to memory; one per GPU.' },
    ],
    bestPractices: [
      'Tag images with the app version and model version.',
      'Scan images for vulnerabilities in CI.',
      'Expose /health (liveness) and readiness that waits for the model to load.',
      'Pass configuration and secrets via environment variables at runtime.',
    ],
    realWorld: 'A team cut their image from 7 GB to 900 MB by switching a CPU-served PyTorch text classifier from a CUDA base image to python:slim with the CPU wheel. Deploys went from 6 minutes to under 1 minute and cold starts on their serverless platform became acceptable.',
    quiz: [
      { question: 'Best base image for a scikit-learn API?', options: ['nvidia/cuda devel', 'python:3.12-slim', 'ubuntu full + conda', 'windows server'], answer: 1, explanation: 'Small and sufficient.' },
      { question: 'Why copy requirements.txt before the code?', options: ['Security', 'Docker layer caching skips reinstalling when only code changes', 'Required syntax', 'Smaller image'], answer: 1, explanation: 'Faster builds.' },
      { question: 'What flag gives a container access to NVIDIA GPUs?', options: ['--cuda', '--gpus all', '--privileged only', '-p 8000'], answer: 1, explanation: 'Requires the NVIDIA container toolkit / Docker Desktop GPU support.' },
    ],
  },

  {
    id: 'gpu-inference-scaling',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'Scalability, GPU Inference and Cloud Deployment for ML APIs',
    summary: 'Scale from one laptop process to many: workers and replicas for CPU models, batching and model servers for GPUs, autoscaling and managed cloud options — with realistic advice for small budgets.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['cpu-bound-inference', 'docker-ml-api'],
    related: ['celery-ml-task-queues', 'workers-model-memory', 'local-llm-serving', 'onnx-model-export'],
    keywords: ['scalability', 'GPU', 'CUDA', 'replicas', 'autoscaling', 'Kubernetes', 'Triton', 'TorchServe', 'vLLM', 'dynamic batching', 'cloud', 'serverless', 'quantization'],
    learningObjectives: [
      'Choose between vertical scaling, workers, replicas and queues',
      'Know when a GPU helps and how to use it efficiently',
      'Compare cloud deployment options for ML APIs',
    ],
    what: '**Scalability** is handling more traffic by adding resources. Levers for ML APIs:\n- **Workers** — several Uvicorn processes per machine (use all CPU cores).\n- **Replicas** — several containers behind a load balancer; **autoscaling** adds/removes replicas by CPU, latency or queue length.\n- **Queues** — absorb spikes for slow jobs (`celery-ml-task-queues`).\n- **GPUs** — massively parallel processors that speed up deep-learning inference, *especially with batches*.\n- **Model servers** — NVIDIA **Triton**, **TorchServe**, and for LLMs **vLLM** / **TGI**: specialised for GPU batching and multi-model hosting, with FastAPI as the business API in front.',
    why: 'A single process serves maybe tens to hundreds of small predictions per second. Product launches, batch jobs and LLM features need more — but GPUs and clusters cost money, so scale with the cheapest lever that works.',
    how: '1. **Optimise first:** batch requests, use `def` endpoints, smaller/quantized models, ONNX Runtime (`onnx-model-export`).\n2. **Scale up on one machine:** workers = cores (memory permitting).\n3. **Scale out:** stateless containers (model loaded at startup, no in-memory sessions) + load balancer + autoscaling.\n4. **GPU:** move the model with `.to("cuda")`, keep tensors on the GPU, batch requests (dynamic batching collects requests for a few ms), one process per GPU.\n5. **Managed platforms:** serverless containers (Cloud Run, Azure Container Apps, AWS App Runner/Lambda for small models), Kubernetes for full control, managed endpoints (SageMaker, Vertex AI, Azure ML) for MLOps integration; Hugging Face Spaces / Inference Endpoints for demos and HF models.',
    when: 'When measurements show the bottleneck: CPU saturated (add workers/replicas), latency dominated by deep-learning compute (GPU), spiky long jobs (queue).',
    whenNot: 'GPUs for sklearn/XGBoost on small inputs (data transfer overhead, idle cost); Kubernetes for a single small service (a serverless container is simpler).',
    where: 'Image and speech services (GPU), recommendation APIs (many CPU replicas), LLM features (GPU model servers or hosted APIs).',
    analogy: 'A bakery: first organise the kitchen better (optimise), then hire more bakers (workers), open more branches (replicas), and buy an industrial oven (GPU) only for products that need it — and bake in trays (batches), not one roll at a time.',
    explanation: [
      {
        heading: 'Realistic advice for a 6 GB RTX 3050 laptop',
        body: '- Classical ML (sklearn, XGBoost, LightGBM): **CPU**. Fast enough, simpler.\n- Small transformers (DistilBERT, MiniLM embeddings), image classifiers (ResNet-18/50): CPU for learning; GPU gives a nice speed-up and fits easily.\n- LLMs: 3–8B parameter models **quantized to 4 bits** via Ollama/llama.cpp fit in ~2–5 GB VRAM (`local-llm-serving`). Larger models → hosted APIs.\n- Check with `torch.cuda.is_available()` and fall back to CPU automatically.',
      },
      {
        heading: 'Why batching matters even more on GPUs',
        body: 'A GPU has thousands of cores; one input uses a fraction of them. Processing 32 inputs in one forward pass costs little more than 1. On CPU we measured a 13× speed-up from batching a small network (see `serving-pytorch-models`); on GPUs the effect is usually larger. Model servers implement **dynamic batching** automatically.',
      },
      {
        heading: 'Stateless services scale',
        body: 'Anything stored in `app.state` per process (rate-limit counters, job dicts, drift windows, A/B routing) breaks when you add replicas. Move shared state to Redis/DB, logs to the platform, and keep containers interchangeable.',
      },
    ],
    examples: [
      {
        id: 'device-selection',
        title: 'INFERENCE CODE — pick GPU if available, batch inputs, no gradients',
        language: 'python',
        code: `import torch

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

@asynccontextmanager
async def lifespan(app: FastAPI):
    model = torch.load("models/classifier.pt", map_location=DEVICE, weights_only=False)
    model.eval().to(DEVICE)
    if DEVICE.type == "cuda":
        model.half()                        # FP16: half the VRAM, faster on most GPUs
    app.state.model = model
    yield

@app.post("/predict/batch")
def predict_batch(batch: Batch, request: Request):
    x = torch.tensor(batch.rows, dtype=torch.float32, device=DEVICE)
    if DEVICE.type == "cuda":
        x = x.half()
    with torch.inference_mode():            # no gradient bookkeeping
        probs = request.app.state.model(x).softmax(dim=1)
    return {"device": DEVICE.type, "probabilities": probs.float().cpu().tolist()}`,
        lineByLine: [
          { lines: '3', text: 'Use the GPU when present (your RTX 3050), otherwise CPU — the same code runs everywhere.' },
          { lines: '7-10', text: 'Load directly onto the device; FP16 halves memory on GPUs.' },
          { lines: '16', text: 'Create the input tensor directly on the device (avoid extra copies).' },
          { lines: '19-20', text: 'inference_mode disables autograd; the whole batch runs in one forward pass.' },
          { lines: '21', text: 'Move results back to CPU and convert to plain Python lists for JSON.' },
        ],
        outputNote: 'Pattern excerpt (Batch schema and app setup as in `serving-pytorch-models`); the CPU path is verified there. The CUDA path was not executed (no GPU in the course sandbox).',
      },
      {
        id: 'k8s-scaling',
        title: 'Kubernetes: replicas, resource limits and autoscaling (sketch)',
        language: 'yaml',
        filename: 'deployment.yaml',
        code: `apiVersion: apps/v1
kind: Deployment
metadata: {name: churn-api}
spec:
  replicas: 3
  selector: {matchLabels: {app: churn-api}}
  template:
    metadata: {labels: {app: churn-api}}
    spec:
      containers:
        - name: api
          image: registry.example.com/churn-api:1.3.0
          ports: [{containerPort: 8000}]
          resources:
            requests: {cpu: "1", memory: "1Gi"}
            limits: {memory: "2Gi"}          # GPU pods add: nvidia.com/gpu: 1
          readinessProbe: {httpGet: {path: /health, port: 8000}}
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: {name: churn-api}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: churn-api}
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: {name: cpu, target: {type: Utilization, averageUtilization: 70}}`,
        outputNote: 'Illustrative manifest (not executed). Managed alternatives like Cloud Run or Azure Container Apps give similar autoscaling with much less configuration.',
      },
    ],
    commonMistakes: [
      { mistake: 'Buying GPUs before profiling.', why: 'The bottleneck may be preprocessing, I/O or async misuse.', fix: 'Measure first; batch and optimise.' },
      { mistake: 'Several workers per GPU, each loading the model.', why: 'VRAM exhausted.', fix: 'One process per GPU, or a model server with batching.' },
      { mistake: 'Per-process state with multiple replicas.', why: 'Inconsistent behaviour.', fix: 'Shared stores (Redis/DB).' },
      { mistake: 'Leaving GPU instances running idle.', why: 'High cost.', fix: 'Autoscale to zero or use queues/batch jobs.' },
    ],
    bestPractices: [
      'Load-test (Locust, k6) before launch; know your requests/s per replica.',
      'Autoscale on latency or queue length for ML workloads, not only CPU.',
      'Keep FastAPI as a thin gateway in front of GPU model servers for large models.',
      'Consider hosted APIs for LLMs unless data privacy or cost at scale says otherwise.',
    ],
    realWorld: 'An image-moderation startup moved from 12 CPU replicas to 2 GPU replicas running Triton with dynamic batching behind a FastAPI gateway; latency dropped from 400 ms to 60 ms and monthly cost fell by a third. Their sklearn-based spam scorer stayed on cheap CPU replicas.',
    quiz: [
      { question: 'First step when an ML API is too slow?', options: ['Buy GPUs', 'Measure and optimise (batching, def endpoints, smaller models)', 'Rewrite in Java', 'Add Kubernetes'], answer: 1, explanation: 'Find the bottleneck first.' },
      { question: 'Why does batching help GPUs so much?', options: ['Less memory', 'Many inputs use the GPU\'s parallel cores in one pass', 'It disables gradients', 'JSON is faster'], answer: 1, explanation: 'One input underuses the GPU.' },
      { question: 'What breaks when you add replicas?', options: ['Pydantic', 'In-process state like rate-limit counters and job dicts', 'HTTPS', 'Docker'], answer: 1, explanation: 'Move state to shared stores.' },
      { question: 'An LLM on a 6 GB laptop GPU is realistic when...', options: ['It is a 70B FP16 model', 'It is a small (3-8B) model quantized to 4 bits', 'Never', 'Using sklearn'], answer: 1, explanation: 'Quantization shrinks memory needs.' },
    ],
  },

  {
    id: 'ml-cicd',
    moduleId: 'm18',
    groupId: 'm18-mlops',
    title: 'CI/CD for ML APIs: Tests, Quality Gates and Automated Deployment',
    summary: 'Automate checks on every pull request — unit and API tests, data validation, training with a quality gate, behavioural model tests — then build and push the Docker image and deploy.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['training-inference-pipelines', 'docker-ml-api', 'testing-post-endpoints'],
    related: ['mlflow-model-registry', 'ab-testing-canary-rollback', 'ml-data-validation', 'testclient', 'github-actions-ci'],
    keywords: ['CI/CD', 'GitHub Actions', 'pytest', 'quality gate', 'behavioural tests', 'continuous training', 'Docker build', 'deployment'],
    learningObjectives: [
      'Write model-quality tests that run in CI',
      'Structure a CI pipeline: test → train/gate → build → deploy',
      'Explain continuous training (CT) in addition to CI/CD',
    ],
    what: '- **CI (Continuous Integration)** — on every push/PR, automatically run tests so broken code never merges.\n- **CD (Continuous Delivery/Deployment)** — automatically build the Docker image and deploy (to staging, then production) after checks pass.\n- **CT (Continuous Training)** — ML-specific: scheduled or triggered retraining runs the training pipeline, gates the model and registers it.\n\nFor ML APIs the tests include **model tests**: metrics above the gate, outputs are valid probabilities, unknown categories don\'t crash, and **behavioural tests** (domain expectations such as "more support calls → higher churn risk").',
    why: 'Manual releases are slow and error-prone; ML adds new ways to break (bad data, worse model, version mismatch). Automated gates catch them before users do and make releases boring — which is good.',
    how: '1. Unit + API tests with pytest and TestClient (`testclient`).\n2. Training pipeline step (`train_pipeline.py`) — exits non-zero if the quality gate fails.\n3. Model-quality tests against the freshly built artifact.\n4. Build the Docker image, tag with the git SHA, push to a registry.\n5. Deploy to staging → smoke test → production (canary).\n6. Schedule (cron) the same workflow for continuous training.',
    when: 'Any project with more than one contributor or any production deployment.',
    whenNot: 'Do not train huge models on free CI runners — trigger training on dedicated infrastructure and let CI evaluate/register the result.',
    where: 'GitHub Actions, GitLab CI, Azure DevOps, Jenkins; ML-specific: MLflow, Kubeflow Pipelines, Vertex/SageMaker Pipelines.',
    analogy: 'An airport\'s pre-flight checklist done by machines on every flight: fuel (dependencies), instruments (tests), weight (model quality) — the plane does not take off if any check fails.',
    explanation: [
      {
        heading: 'Behavioural tests',
        body: 'Metrics can stay high while the model learns something absurd. Behavioural tests encode domain knowledge: **invariance** (changing an irrelevant feature should not change the output much), **directional expectations** (more complaints → more churn risk), and **minimum functionality** (obvious cases are classified correctly).',
      },
    ],
    examples: [
      {
        id: 'model-quality-tests',
        title: 'CI TESTS — model quality and behaviour (verified)',
        language: 'python',
        filename: 'test_model_quality.py',
        code: `"""CI TESTS - run on every pull request: pytest -q test_model_quality.py"""
import joblib
import pandas as pd
import pytest

ART = joblib.load("build/model.joblib")
PIPE = ART["pipeline"]


def row(**over):
    base = {"tenure_months": 12, "monthly_charges": 70.0, "support_calls": 1, "contract": "one-year"}
    return pd.DataFrame([{**base, **over}])


def test_metrics_meet_gate():
    assert ART["metrics"]["roc_auc"] >= 0.80


def test_output_is_a_probability():
    p = PIPE.predict_proba(row())[0, 1]
    assert 0.0 <= p <= 1.0


def test_unknown_category_does_not_crash():
    PIPE.predict_proba(row(contract="weekly"))     # handle_unknown="ignore" must be set


@pytest.mark.parametrize("calls_low, calls_high", [(0, 5), (1, 8)])
def test_more_support_calls_means_more_risk(calls_low, calls_high):
    """Behavioural test: domain knowledge says complaints increase churn."""
    low = PIPE.predict_proba(row(support_calls=calls_low))[0, 1]
    high = PIPE.predict_proba(row(support_calls=calls_high))[0, 1]
    assert high > low`,
        lineByLine: [
          { lines: '6-7', text: 'Load the artifact produced by the training pipeline in the previous CI step.' },
          { lines: '10-12', text: 'Helper: a typical customer row with selected fields overridden.' },
          { lines: '15-16', text: 'The quality gate as a test.' },
          { lines: '19-21', text: 'Output contract: a valid probability.' },
          { lines: '24-25', text: 'Robustness: an unseen category must not crash (handle_unknown="ignore").' },
          { lines: '28-33', text: 'Behavioural, directional test with parametrize: more support calls must increase risk.' },
        ],
        run: 'python train_pipeline.py\npytest -q test_model_quality.py',
        output: `.....                                                                    [100%]
5 passed in 1.03s`,
        outputNote: 'Real output (runs after train_pipeline.py created build/model.joblib).',
      },
      {
        id: 'github-actions',
        title: 'GitHub Actions workflow — test, train with gate, build image',
        language: 'yaml',
        filename: '.github/workflows/ml-api.yml',
        code: `name: ml-api
on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: "0 3 * * 1"        # continuous training: every Monday 03:00 UTC

jobs:
  test-train-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
          cache: pip
      - run: pip install -r requirements.txt -r requirements-dev.txt

      - name: API unit tests
        run: pytest -q tests/

      - name: Train + quality gate (fails the job if roc_auc < 0.80)
        run: python train_pipeline.py \${{ github.sha }}

      - name: Model quality and behaviour tests
        run: pytest -q test_model_quality.py

      - name: Build Docker image
        if: github.ref == 'refs/heads/main'
        run: docker build -t ghcr.io/\${{ github.repository }}/churn-api:\${{ github.sha }} .

      # next steps (omitted): log in to the registry, push, deploy to staging,
      # smoke-test /health and /predict, then canary to production`,
        lineByLine: [
          { lines: '2-7', text: 'Run on PRs, on pushes to main, and on a weekly schedule (continuous training).' },
          { lines: '13-18', text: 'Check out code, set up Python with pip caching, install dependencies.' },
          { lines: '20-21', text: 'Normal API tests (TestClient).' },
          { lines: '23-24', text: 'The training pipeline; its quality gate exits non-zero on a bad model, failing the job.' },
          { lines: '26-27', text: 'Model tests against the new artifact.' },
          { lines: '29-31', text: 'Only on main: build an image tagged with the commit SHA.' },
        ],
        outputNote: 'Not executed here (requires GitHub). Action versions change over time — check the current major versions. The Python steps it runs were executed above.',
      },
    ],
    commonMistakes: [
      { mistake: 'Only testing the API code, not the model.', why: 'A worse model ships with green CI.', fix: 'Quality gate + model tests.' },
      { mistake: 'Training huge models inside CI runners.', why: 'Timeouts and cost.', fix: 'Train elsewhere; CI evaluates and registers.' },
      { mistake: 'Deploying straight to 100% after CI.', why: 'CI cannot predict real traffic.', fix: 'Staging + canary.' },
      { mistake: 'Untagged `latest` images.', why: 'Cannot tell what is deployed or roll back.', fix: 'Tag with git SHA / version.' },
    ],
    bestPractices: [
      'Keep tests fast; use small data samples in CI.',
      'Fail on data validation and quality gates, not just exceptions.',
      'Store secrets in the CI secret store, never in the repository.',
      'Record the git SHA, data snapshot and model version together.',
    ],
    realWorld: 'A team\'s weekly continuous-training job failed the gate after a data-pipeline bug duplicated rows. CI went red, nothing was deployed, the champion kept serving, and the data team fixed the bug before Monday\'s business review.',
    quiz: [
      { question: 'What is CT in MLOps?', options: ['Container testing', 'Continuous Training: automated retraining with gates', 'Cloud tooling', 'Code translation'], answer: 1, explanation: 'Retraining as a pipeline.' },
      { question: 'A directional behavioural test checks...', options: ['That code compiles', 'That outputs move in the expected direction when an input changes', 'Image size', 'API latency'], answer: 1, explanation: 'Domain expectations.' },
      { question: 'How does the quality gate fail a GitHub Actions job?', options: ['By printing a warning', 'By exiting with a non-zero code', 'By sending an e-mail', 'It cannot'], answer: 1, explanation: 'Non-zero exit = failed step.' },
    ],
  },
];
