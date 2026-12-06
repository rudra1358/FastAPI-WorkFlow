import type { Project } from '../../types/content';

import rootReadme from '../../../../examples/ml/ml-workshop/README.md?raw';
import generateDataPy from '../../../../examples/ml/ml-workshop/data/generate_data.py?raw';
import workshopPy from '../../../../examples/ml/ml-workshop/notebook/workshop.py?raw';
import runCellsPy from '../../../../examples/ml/ml-workshop/notebook/run_cells.py?raw';
import notebookReqs from '../../../../examples/ml/ml-workshop/requirements-notebook.txt?raw';
import apiReadme from '../../../../examples/ml/ml-workshop/api/README.md?raw';
import apiReqs from '../../../../examples/ml/ml-workshop/api/requirements.txt?raw';
import apiDevReqs from '../../../../examples/ml/ml-workshop/api/requirements-dev.txt?raw';
import configPy from '../../../../examples/ml/ml-workshop/api/app/config.py?raw';
import featuresPy from '../../../../examples/ml/ml-workshop/api/app/features.py?raw';
import modelPy from '../../../../examples/ml/ml-workshop/api/app/model.py?raw';
import schemasPy from '../../../../examples/ml/ml-workshop/api/app/schemas.py?raw';
import monitoringPy from '../../../../examples/ml/ml-workshop/api/app/monitoring.py?raw';
import mainPy from '../../../../examples/ml/ml-workshop/api/app/main.py?raw';
import clientPy from '../../../../examples/ml/ml-workshop/api/client.py?raw';
import conftestPy from '../../../../examples/ml/ml-workshop/api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/ml-workshop/api/tests/test_api.py?raw';
import indexHtml from '../../../../examples/ml/ml-workshop/api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/ml-workshop/api/Dockerfile?raw';
import pytestIni from '../../../../examples/ml/ml-workshop/api/pytest.ini?raw';

const project: Project = {
  id: 'ml-workshop',
  title: 'Workshop: From Jupyter Notebook to Deployed ML App',
  track: 'ml',
  level: 'intermediate',
  levelLabel: 'Intermediate (complete practical workshop)',
  icon: 'Presentation',
  color: 'violet',
  summary:
    'The complete ML-to-FastAPI practical workshop in 26 steps: load and clean a messy loan dataset, engineer features, compare five algorithms, save one pipeline, serve it from a separate FastAPI project, test it, containerise it, deploy it, connect a frontend and monitor it.',
  objective:
    'Walk the full path a real ML feature takes — from the first pd.read_csv in a notebook to a monitored API used by a web page — and understand why each step exists. Every code step was run; every output below is real unless it is explicitly marked as illustrative (browser, cloud).',
  features: [
    'Synthetic but realistic loan applications (5,060 rows) with missing values, messy text, impossible values and 60 duplicates',
    'Notebook as a VS Code/Jupyter "# %%" script (notebook/workshop.py) with real outputs for every cell',
    'Five algorithms compared with 5-fold cross-validation, GridSearchCV on the winner, honest test-set evaluation',
    'One saved Pipeline: feature engineering → imputation (with missing indicators) → scaling / one-hot → LogisticRegression',
    'A separate FastAPI project (api/) with lifespan loading, Pydantic schemas, text normalisation and strict validation',
    'Request-ID + timing middleware, logging, a JSON 500 handler and an in-process /monitoring/metrics endpoint',
    'Python requests client run against a real uvicorn server; HTML frontend configurable with ?api=…',
    '13 pytest tests that re-run the real notebook into a temp folder; Dockerfile honouring $PORT; Render deployment guide',
  ],
  techStack: ['Jupyter / VS Code cells', 'pandas 3', 'scikit-learn 1.9', 'joblib', 'FastAPI 0.165', 'Pydantic 2', 'uvicorn', 'requests', 'pytest', 'Docker', 'Render'],
  prerequisites: ['training-in-notebook', 'separating-training-inference-code', 'saving-preprocessing-pipelines', 'loading-models-lifespan', 'ml-input-schemas', 'ml-error-handling-status-codes'],
  architecture: {
    type: 'pipeline',
    title: 'The 26 steps as one flow',
    caption: 'Left half: training (notebook). Right half: serving (api/). The saved pipeline is the only thing that crosses the line.',
    stages: [
      { id: 'data', label: '1–2 Load + EDA', icon: 'Table', color: 'sky', detail: 'Read the CSV, inspect types, missing values, duplicates, target balance and simple group statistics.', output: '(5060, 13), 60 duplicates, 520 missing credit scores' },
      { id: 'clean', label: '3–4 Clean + features', icon: 'Wand2', color: 'amber', detail: 'Drop duplicates, normalise text, turn impossible values into NaN, add loan_to_income / monthly_payment / debt_to_income.' },
      { id: 'train', label: '5–6 Train + select', icon: 'FlaskConical', color: 'orange', detail: 'Five algorithms with 5-fold CV, GridSearchCV on the best, final test metrics.', output: 'logistic_regression, test ROC-AUC 0.7784' },
      { id: 'save', label: '7–8 Pipeline + save', icon: 'Package', color: 'violet', detail: 'One Pipeline object from raw columns to probability; joblib + metadata.json into api/models/.' },
      { id: 'api', label: '9–17 FastAPI', icon: 'Server', color: 'emerald', detail: 'Separate project: lifespan loading, schemas, validation, POST /predict returning JSON.' },
      { id: 'test', label: '18–22 Test + harden', icon: 'ShieldCheck', color: 'teal', detail: 'Swagger, requests, frontend, error handling + logging, automated tests.' },
      { id: 'ship', label: '23–26 Ship + watch', icon: 'Rocket', color: 'rose', detail: 'Dockerfile, deployment, frontend pointed at the deployed URL, monitoring.' },
    ],
  },
  folderStructure: `ml-workshop/
├── README.md
├── requirements-notebook.txt
├── data/
│   ├── generate_data.py           # synthetic, deliberately messy dataset (seed 2024)
│   └── loan_applications.csv      # generated (gitignored)
├── notebook/
│   ├── workshop.py                # STEPS 1-8 as "# %%" cells
│   └── run_cells.py               # runs cells in order, prints each output
└── api/                           # STEPS 9-26: a separate serving project
    ├── app/
    │   ├── __init__.py
    │   ├── config.py              # Settings: MODEL_DIR, CORS_ORIGINS, LOG_LEVEL
    │   ├── features.py            # shared feature engineering (used inside the pipeline)
    │   ├── model.py               # load_model() -> LoanModel
    │   ├── schemas.py             # LoanApplication, LoanDecision, ErrorResponse
    │   ├── monitoring.py          # in-process Metrics
    │   └── main.py                # lifespan, middleware, handlers, endpoints
    ├── models/loan_approval/1.0.0/  # model.joblib + metadata.json (written by the notebook)
    ├── tests/ (conftest.py, test_api.py)
    ├── frontend/index.html
    ├── client.py                  # step 19
    ├── requirements.txt / requirements-dev.txt
    ├── pytest.ini
    └── Dockerfile`,
  steps: [
    {
      id: 'step-01',
      title: 'Step 1 — Load a dataset',
      body: 'Install the notebook environment (`pip install -r requirements-notebook.txt`), open `notebook/workshop.py` in VS Code and click **Run Cell** above each `# %%` marker (or run `python notebook/run_cells.py`). The first cell generates `data/loan_applications.csv` if it does not exist — a **synthetic** dataset made by a seeded script — and loads it with pandas. Paths are computed from the file location so the notebook works from any folder.',
      code: [{ language: 'python', filename: 'notebook/workshop.py (cell 1, excerpt)', code: `if not DATA_PATH.exists():                      # create the synthetic CSV on first run
    sys.path.insert(0, str(ROOT / "data"))
    from generate_data import generate
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    generate().to_csv(DATA_PATH, index=False)

df = pd.read_csv(DATA_PATH)
print(df.shape)
print(df.head())` }],
      output: `(5060, 13)
  applicant_id   age  annual_income employment_type  employment_years  credit_score  loan_amount  loan_term_months  \\
0      A104504  45.0        76100.0         retired              17.6         730.0      11400.0                36
1      A103309  41.0        56500.0        Salaried              15.3         567.0      12800.0                48
2      A103040  28.0        66700.0        salaried               7.2           NaN      21600.0                36
3      A103178  59.0        10000.0      unemployed              30.5         533.0      20900.0                24
4      A100801  30.0        97500.0        salaried               2.5         728.0      27600.0                12

         loan_purpose home_ownership  monthly_debt  previous_defaults  approved
0    home_improvement           rent         189.0                  0         1
1    home_improvement           rent         854.0                  1         0
...`,
    },
    {
      id: 'step-02',
      title: 'Step 2 — Perform EDA',
      body: '**Exploratory data analysis** means looking before modelling. Already in five rows we saw "Salaried" next to "salaried". The EDA cell checks types, missing values, duplicates, the target balance (63% approved — mildly imbalanced, accuracy is still meaningful but we will also watch ROC-AUC), summary statistics (min age **-1**, max age **250**, negative incomes!) and a simple relationship: more previous defaults → lower approval rate.',
      code: [{ language: 'python', filename: 'cell 2 (excerpt)', code: `print("Missing values per column:\\n", df.isna().sum()[df.isna().sum() > 0], "\\n")
print("Duplicated rows:", df.duplicated().sum(), "\\n")
print("Target balance:\\n", df["approved"].value_counts(normalize=True).round(3), "\\n")
print(df[["age", "annual_income", "credit_score", "loan_amount", "monthly_debt"]].describe().round(1))
print("Approval rate by previous_defaults:\\n", df.groupby("previous_defaults")["approved"].mean().round(3))` }],
      output: `Missing values per column:
 employment_years    406
credit_score        520
home_ownership      161
dtype: int64

Duplicated rows: 60

Target balance:
 approved
1    0.632
0    0.368

          age  annual_income  credit_score  loan_amount  monthly_debt
count  5060.0         5060.0        4540.0       5060.0        5060.0
mean     45.2        57287.6         668.7      17541.8         499.6
min      -1.0       -42000.0         384.0        800.0           3.0
max     250.0       260900.0         850.0     167500.0        3316.0

employment_type values:
 salaried 2692, self_employed 948, retired 337, unemployed 327, Salaried 171, " salaried" 168, SALARIED 146, ...

Approval rate by previous_defaults:
0    0.668
1    0.532
2    0.408
3    0.250`,
    },
    {
      id: 'step-03',
      title: 'Step 3 — Clean and preprocess the data',
      body: 'Two kinds of fixes:\n\n- **Data errors** we fix once, in pandas: drop exact duplicates, normalise text (`strip().lower()`), turn impossible ages and non-positive incomes into NaN, drop the few rows with no income.\n- **Legitimately missing values** (no credit history, unknown home ownership) we do **not** fill here. They will be imputed **inside the pipeline**, because new API requests can be missing them too.\n\nAny cleaning that new data also needs must be repeated at serving time — here, the text normalisation is re-implemented as a Pydantic validator in step 14.',
      code: [{ language: 'python', filename: 'cell 3', code: `clean = df.drop_duplicates().copy()
clean["employment_type"] = clean["employment_type"].str.strip().str.lower()
clean.loc[~clean["age"].between(18, 100), "age"] = np.nan
clean.loc[clean["annual_income"] <= 0, "annual_income"] = np.nan
clean = clean.dropna(subset=["annual_income"])` }],
      output: `rows before: 5060  after: 4996
employment_type now: ['retired', 'salaried', 'self_employed', 'unemployed']
Missing values left (imputed inside the pipeline):
 age                   6
employment_years    402
credit_score        517
home_ownership      159`,
    },
    {
      id: 'step-04',
      title: 'Step 4 — Perform feature engineering',
      body: 'Lenders think in ratios, so we add three: `monthly_payment = loan_amount / term`, `loan_to_income` and `debt_to_income` (all monthly debts incl. the new loan, as a share of income). The function lives in **`api/app/features.py`** and the notebook imports it from there. Reason: it will be a step *inside* the saved pipeline, and pickle stores only a reference (`app.features.add_loan_features`). If it were defined in a notebook cell, the API could not load the model.\n\n`debt_to_income` turns out to be the strongest single signal (correlation -0.341), stronger than credit score.',
      code: [{ language: 'python', filename: 'api/app/features.py', code: featuresPy }],
      output: `       loan_to_income  monthly_payment  debt_to_income
count        4996.000         4996.000        4996.000
mean            0.400          668.955           0.320
...
Correlation with approval:
loan_to_income      -0.246
monthly_payment     -0.180
debt_to_income      -0.341
credit_score         0.295
previous_defaults   -0.168`,
    },
    {
      id: 'step-05',
      title: 'Step 5 — Train multiple ML algorithms',
      body: 'Every candidate is wrapped in the **same** preprocessing pipeline, so the comparison is fair and leak-free: imputation and scaling are fitted inside each CV fold. `SimpleImputer(add_indicator=True)` also adds "was missing" columns — having no credit score can itself be informative. We compare five algorithms with 5-fold cross-validation on the training split only (the test split stays untouched).',
      code: [{ language: 'python', filename: 'cell 5 (excerpt)', code: `def make_pipeline(model) -> Pipeline:
    numeric = Pipeline([("impute", SimpleImputer(strategy="median", add_indicator=True)),
                        ("scale", StandardScaler())])
    categorical = Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                            ("onehot", OneHotEncoder(handle_unknown="ignore"))])
    preprocess = ColumnTransformer([("num", numeric, NUMERIC + ENGINEERED),
                                    ("cat", categorical, CATEGORICAL)])
    return Pipeline([("features", FunctionTransformer(add_loan_features)),
                     ("preprocess", preprocess),
                     ("model", model)])` }],
      output: `                     roc_auc      f1  accuracy
logistic_regression   0.8047  0.8184    0.7540
gradient_boosting     0.7950  0.8136    0.7477
random_forest         0.7873  0.8091    0.7365
knn                   0.7678  0.8088    0.7220
decision_tree         0.7498  0.7895    0.7147`,
    },
    {
      id: 'step-06',
      title: 'Step 6 — Evaluate and select the best model',
      body: 'Logistic regression wins on CV ROC-AUC (our engineered ratios make the problem fairly linear). `GridSearchCV` tunes its regularisation `C`, then we evaluate **once** on the held-out test set. Test ROC-AUC (0.778) is a bit below CV (0.805) — normal variation, and an honest number. The classification report shows the model is better at recognising approvals (recall 0.864) than rejections (0.523): worth explaining to stakeholders, and a reason a lender might later tune the threshold.',
      output: `Best by CV ROC-AUC: logistic_regression
Best params: {'model__C': 0.1}  CV ROC-AUC: 0.805
Test metrics: {'roc_auc': 0.7784, 'accuracy': 0.739}
[[192 175]
 [ 86 547]]
              precision    recall  f1-score   support

    rejected      0.691     0.523     0.595       367
    approved      0.758     0.864     0.807       633

    accuracy                          0.739      1000
   macro avg      0.724     0.694     0.701      1000
weighted avg      0.733     0.739     0.730      1000`,
    },
    {
      id: 'step-07',
      title: 'Step 7 — Create a reusable preprocessing and prediction pipeline',
      body: '`search.best_estimator_` is already the complete recipe: **raw columns in → probability out**. Feature engineering, imputation, scaling, encoding and the model are one object. Proof: an applicant with **no credit score** (None) is handled without any manual preprocessing.',
      output: `Pipeline(steps=[('features', FunctionTransformer(func=<function add_loan_features at 0x...>)),
                ('preprocess', ColumnTransformer(transformers=[('num', Pipeline(steps=[('impute', SimpleImputer(add_indicator=True, strategy='median')), ('scale', StandardScaler())]), [... 11 numeric columns ...]),
                                                              ('cat', Pipeline(steps=[('impute', SimpleImputer(strategy='most_frequent')), ('onehot', OneHotEncoder(handle_unknown='ignore'))]), ['employment_type', 'loan_purpose', 'home_ownership'])])),
                ('model', LogisticRegression(C=0.1, max_iter=1000))])
P(approved) for a new applicant with NO credit score: 0.7378`,
    },
    {
      id: 'step-08',
      title: 'Step 8 — Save the complete trained pipeline',
      body: 'We save two files into the **API project**: `model.joblib` (the whole pipeline) and `metadata.json` (feature order, allowed categories, threshold, CV + test metrics, training approval rate, library versions). Then we reload the file and assert it predicts identically — cheap insurance against a broken artifact.',
      code: [{ language: 'python', filename: 'cell 8 (excerpt)', code: `out_dir = MODEL_ROOT / "loan_approval" / version
joblib.dump(final_model, out_dir / "model.joblib")
(out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2))
reloaded = joblib.load(out_dir / "model.joblib")
assert np.allclose(reloaded.predict_proba(X_test), final_model.predict_proba(X_test))` }],
      output: `Saved: ['metadata.json', 'model.joblib']
Reloaded pipeline gives identical predictions`,
    },
    {
      id: 'step-09',
      title: 'Step 9 — Create a separate FastAPI project',
      body: 'The notebook is for exploring; the API is for serving. They have different dependencies, different lifecycles and different people may own them. `api/` is its own project with its own requirements and tests. It contains **no training code and no dataset** — only `app/`, the artifact in `models/`, tests, a frontend and a Dockerfile. `app/features.py` is the one piece of code shared with training.',
      code: [{ language: 'bash', code: `cd api
python -m venv .venv
.venv\\Scripts\\Activate.ps1        # macOS/Linux: source .venv/bin/activate` }],
    },
    {
      id: 'step-10',
      title: 'Step 10 — Install the necessary dependencies',
      body: 'Serving dependencies go in `requirements.txt` (what the Docker image installs); test tools go in `requirements-dev.txt`. **Pin scikit-learn to the same version as the notebook** — a pickled pipeline is only guaranteed to load with the version that created it.',
      code: [
        { language: 'text', filename: 'api/requirements.txt', code: apiReqs },
        { language: 'bash', code: 'pip install -r requirements-dev.txt' },
      ],
      output: 'Successfully installed fastapi-0.165.2 scikit-learn-1.9.1 ... (illustrative; exact list depends on your machine)',
    },
    {
      id: 'step-11',
      title: 'Step 11 — Load the trained model using FastAPI lifespan',
      body: 'The `lifespan` function runs once before the server accepts requests: it configures logging, loads the pipeline + metadata into `app.state.model` and creates the metrics object. If the files are missing, the app **fails at startup** with a clear message rather than failing on the first user request. Endpoints get the model through a small `get_model` dependency (easy to override in tests).',
      code: [{ language: 'python', filename: 'api/app/main.py (excerpt)', code: `@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = Settings()
    logging.basicConfig(level=cfg.log_level,
                        format="%(asctime)s %(levelname)s %(name)s %(message)s")
    app.state.model = load_model(cfg.model_dir)
    app.state.metrics = Metrics()
    yield
    logger.info("Shutting down")` }],
      output: `INFO:     Waiting for application startup.
2026-12-06 04:46:08,386 INFO loan_api Loaded model 1.0.0 (logistic_regression)
INFO:     Application startup complete.`,
    },
    {
      id: 'step-12',
      title: 'Step 12 — Create Pydantic input and output schemas',
      body: '`LoanApplication` mirrors the **raw** training columns (not the engineered ones — the pipeline computes those). Optional fields (`credit_score`, `employment_years`, `home_ownership`) default to `None` and are imputed by the pipeline. `LoanDecision` is the response contract; `ErrorResponse` documents the 500 body in OpenAPI.',
      code: [{ language: 'python', filename: 'api/app/schemas.py', code: schemasPy }],
    },
    {
      id: 'step-13',
      title: 'Step 13 — Create a POST /predict endpoint',
      body: '`@app.post("/predict", response_model=LoanDecision)` registers the route. The function parameters tell FastAPI everything: `application: LoanApplication` → read and validate the JSON body; `model: ModelDep` → inject the loaded model; `request: Request` → access the request id. It is a plain `def` because scikit-learn is CPU-bound; FastAPI runs it in a worker thread.',
      code: [{ language: 'python', filename: 'api/app/main.py (excerpt)', code: `@app.post("/predict", response_model=LoanDecision,
          responses={500: {"model": ErrorResponse}})
def predict(application: LoanApplication, model: ModelDep, request: Request) -> LoanDecision:
    ...` }],
    },
    {
      id: 'step-14',
      title: 'Step 14 — Validate user input',
      body: 'Validation happens **before** your function runs. Ranges reject impossible values (the same ones we cleaned in step 3), `Literal` restricts categories and loan terms, `extra="forbid"` rejects unknown fields, and a `field_validator(mode="before")` repeats the step-3 text cleaning so `" Salaried "` is accepted as `"salaried"`. Every problem is reported at once with its location.',
      output: `POST /predict {"age": 15, "loan_term_months": 30, ...} -> 422
{"detail": [{"type": "greater_than_equal", "loc": ["body", "age"], "msg": "Input should be greater than or equal to 18", "input": 15, "ctx": {"ge": 18}},
            {"type": "literal_error", "loc": ["body", "loan_term_months"], "msg": "Input should be 12, 24, 36, 48 or 60", "input": 30, "ctx": {"expected": "12, 24, 36, 48 or 60"}}]}`,
    },
    {
      id: 'step-15',
      title: 'Step 15 — Apply the saved preprocessing pipeline',
      body: 'Build a one-row DataFrame from the validated input and select the columns **in the training order stored in metadata.json**. That is all the "preprocessing" the API does — no manual scaling, encoding or imputing, so there is nothing to drift away from training (no training-serving skew).',
      code: [{ language: 'python', code: `X = pd.DataFrame([application.model_dump()])[model.features]` }],
    },
    {
      id: 'step-16',
      title: 'Step 16 — Generate a prediction',
      body: '`predict_proba` returns `[[P(rejected), P(approved)]]`; column 1 is the approval probability. The decision uses the threshold stored in metadata (0.5) so it can be changed by retraining/metadata without touching code. The prediction is counted for monitoring and logged with its request id.',
      code: [{ language: 'python', code: `probability = round(float(model.pipeline.predict_proba(X)[0, 1]), 4)
approved = probability >= model.threshold
request.app.state.metrics.record_prediction(approved)` }],
    },
    {
      id: 'step-17',
      title: 'Step 17 — Return the prediction as JSON',
      body: 'Returning a `LoanDecision` object lets FastAPI validate and serialise it with the `response_model`. Clients always get the same four fields. Real responses from the test client:',
      code: [{ language: 'python', code: `return LoanDecision(approved=approved, approval_probability=probability,
                    threshold=model.threshold, model_version=model.version)` }],
      output: `strong applicant  -> 200 {"approved": true, "approval_probability": 0.9691, "threshold": 0.5, "model_version": "1.0.0"}
risky applicant   -> 200 {"approved": false, "approval_probability": 0.0, "threshold": 0.5, "model_version": "1.0.0"}
missing credit score / employment years / home ownership
                  -> 200 {"approved": true, "approval_probability": 0.8554, "threshold": 0.5, "model_version": "1.0.0"}`,
    },
    {
      id: 'step-18',
      title: 'Step 18 — Test using Swagger UI',
      body: 'Start the server with `fastapi dev app/main.py` and open **http://127.0.0.1:8000/docs**.\n\n1. Expand **POST /predict** → **Try it out**. The example body from `json_schema_extra` is pre-filled.\n2. Click **Execute**. Under *Server response* you see code 200, the JSON body and the `x-request-id` response header.\n3. Change `"credit_score": 710` to `900` and execute again → 422 with the message below.\n4. Set `"credit_score": null` → still 200 (imputed).\n5. Scroll down to **Schemas** to see `LoanApplication` with every range and allowed value.\n\nSwagger UI is a browser tool, so it was not run here; the response shown is what the same request returns from the test client.',
      code: [{ language: 'bash', code: 'fastapi dev app/main.py\n# open http://127.0.0.1:8000/docs' }],
      output: `(illustrative of the Swagger "Server response" panel)
Code 200
Response body: {"approved": true, "approval_probability": 0.8366, "threshold": 0.5, "model_version": "1.0.0"}
Response headers: content-type: application/json; x-request-id: 3f9c2a7d1b04 ...`,
    },
    {
      id: 'step-19',
      title: 'Step 19 — Test using Python requests',
      body: '`client.py` is what another backend service or a data scientist would write. It calls the **running** server over real HTTP. To produce the output below we started `uvicorn app.main:app` in the background (on port 8765 in our environment; the script uses 8000), ran the client, read the server log, and stopped the server. Note the 422 is handled as data, and `X-Request-ID` comes back in the headers — quote it when reporting a problem.',
      code: [
        { language: 'bash', code: '# terminal 1\nuvicorn app.main:app --port 8000\n# terminal 2\npython client.py' },
        { language: 'python', filename: 'api/client.py', code: clientPy },
      ],
      output: `GET /health -> 200 {'status': 'ok', 'model_version': '1.0.0'}
POST /predict -> 200 {'approved': True, 'approval_probability': 0.8366, 'threshold': 0.5, 'model_version': '1.0.0'} | X-Request-ID: d955c6fe1046
POST /predict (invalid) -> 422 Input should be less than or equal to 850
income= 20000: approved=True  probability=0.6523
income= 52000: approved=True  probability=0.8366
income=120000: approved=True  probability=0.9047
GET /monitoring/metrics -> {'uptime_seconds': 1.2, 'requests': 7, 'errors_5xx': 0, 'avg_latency_ms': 10.2, 'predictions': 4, 'approval_rate': 1.0, 'training_approval_rate': 0.6327}

--- server log (excerpt) ---
2026-12-06 04:46:09,529 INFO loan_api prediction request_id=d955c6fe1046 probability=0.8366 approved=True
2026-12-06 04:46:09,530 INFO loan_api request_id=d955c6fe1046 method=POST path=/predict status=200 latency_ms=40.9
INFO:     127.0.0.1:49010 - "POST /predict HTTP/1.1" 200 OK
2026-12-06 04:46:09,534 INFO loan_api request_id=93b018602f54 method=POST path=/predict status=422 latency_ms=1.9`,
    },
    {
      id: 'step-20',
      title: 'Step 20 — Connect a React or HTML frontend',
      body: 'We use plain HTML + `fetch()` (the same `fetch` call works inside a React component\'s submit handler). The page converts form strings to numbers, turns empty optional fields into `null`, and handles three outcomes: 200 (decision), 422 (field messages), other errors (shows the request id). Serve it from a local web server so the browser sends an allowed **CORS** origin (`http://localhost:5500`).',
      code: [
        { language: 'bash', code: 'python -m http.server 5500 --directory frontend\n# open http://localhost:5500' },
        { language: 'javascript', filename: 'frontend/index.html (excerpt)', code: `const response = await fetch(\`\${API_URL}/predict\`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});
const data = await response.json();` },
      ],
    },
    {
      id: 'step-21',
      title: 'Step 21 — Add error handling and logging',
      body: 'Three layers:\n\n1. **Expected errors** — invalid input → 422 automatically (step 14).\n2. **Unexpected errors** — a global `@app.exception_handler(Exception)` logs the full stack trace **server-side** and returns a clean JSON 500 with the request id, never internal details.\n3. **Logging** — an HTTP middleware gives every request an id (or reuses the client\'s `X-Request-ID`), measures latency, logs one line per request and echoes the id in the response header.\n\nThe test suite forces a failure with a broken model to prove the 500 shape.',
      code: [{ language: 'python', filename: 'api/app/main.py (excerpt)', code: `@app.exception_handler(Exception)
async def unhandled_error(request: Request, exc: Exception) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    logger.exception("Unhandled error request_id=%s", request_id)  # full trace in the LOG only
    return JSONResponse(status_code=500, content={
        "detail": "Internal error while processing the request", "request_id": request_id})` }],
      output: `(from test_unexpected_error_returns_clean_500)
500 {"detail": "Internal error while processing the request", "request_id": "req-1"}`,
    },
    {
      id: 'step-22',
      title: 'Step 22 — Write automated tests',
      body: 'The tests are self-contained: a session fixture **runs the real notebook script** with `WORKSHOP_MODEL_ROOT` / `WORKSHOP_DATA_PATH` pointing to a temp folder, so CI retrains from scratch and also proves the notebook still runs. Tests cover health, behaviour (strong vs risky applicant), imputation of missing optionals, text normalisation, six invalid inputs, the request-id header, the clean 500 and the monitoring counters.',
      code: [
        { language: 'python', filename: 'api/tests/conftest.py', code: conftestPy },
        { language: 'bash', code: 'cd api\npytest -q' },
      ],
      output: '.............                                                            [100%]\n13 passed in 15.07s',
    },
    {
      id: 'step-23',
      title: 'Step 23 — Create a Dockerfile',
      body: 'The image contains only what serving needs: dependencies, `app/` and `models/`. It runs as a non-root user and reads the `PORT` variable that most platforms set (default 8000). Build after the notebook has produced `models/`.',
      code: [
        { language: 'dockerfile', filename: 'api/Dockerfile', code: dockerfile },
        { language: 'bash', code: 'docker build -t loan-api .\ndocker run -p 8000:8000 loan-api\ncurl http://localhost:8000/health' },
      ],
      output: `{"status":"ok","model_version":"1.0.0"}
(illustrative — Docker was not available in this environment)`,
    },
    {
      id: 'step-24',
      title: 'Step 24 — Deploy the API',
      body: 'Example with **Render** (Railway, Fly.io, Google Cloud Run or Azure Container Apps work the same way with a Dockerfile). Check current pricing and free-tier limits.\n\n1. Push the repo to GitHub. `api/models/` is gitignored: for this workshop either commit the small artifact (`git add -f api/models`) or download it from storage/a model registry during the build.\n2. Render → **New → Web Service** → pick the repo → **Root Directory**: `examples/ml/ml-workshop/api` (or wherever `api/` lives) → **Runtime: Docker**.\n3. **Health Check Path**: `/health`.\n4. **Environment**: `CORS_ORIGINS=["https://your-frontend.example.com"]`, optionally `LOG_LEVEL=INFO`.\n5. Deploy and open `https://<your-service>.onrender.com/docs`.\n\nNot executed here (no cloud access); the URL below is a placeholder.',
      output: `(illustrative)
==> Building with Dockerfile ...
==> Deploying...
INFO:     Uvicorn running on http://0.0.0.0:10000
==> Your service is live at https://loan-api-xxxx.onrender.com`,
    },
    {
      id: 'step-25',
      title: 'Step 25 — Connect the deployed API to the frontend',
      body: 'The page reads its API address from the URL, so the same file works locally and in production:\n\n- Local: `http://localhost:5500/` → uses `http://127.0.0.1:8000`\n- Production: `https://your-frontend.example.com/?api=https://loan-api-xxxx.onrender.com`\n\nHost `frontend/index.html` on any static host (Netlify, GitHub Pages, Render Static Site). Then add that exact origin to the API\'s `CORS_ORIGINS` — otherwise the browser blocks the response even though the API answered.',
      code: [{ language: 'javascript', code: `const API_URL = new URLSearchParams(location.search).get("api") || "http://127.0.0.1:8000";` }],
      output: '(illustrative) Browser shows: "Likely APPROVED - probability 83.7% (model 1.0.0)"',
    },
    {
      id: 'step-26',
      title: 'Step 26 — Monitor the deployed application',
      body: 'Monitoring answers "is it up, is it fast, is it still sensible?".\n\n- **Up**: the platform calls `/health`; add an external uptime check (e.g. UptimeRobot) too.\n- **Fast / failing**: every request logs status + latency; `/monitoring/metrics` exposes request count, 5xx errors and average latency since startup.\n- **Sensible**: it also reports the live **approval rate** next to the **training approval rate** (0.6327). A big gap is a hint of **data drift** (different applicants) or an upstream bug.\n- **Next level**: export metrics to Prometheus/Grafana or your cloud\'s monitoring, ship logs to a log service, store predictions (see the fraud project) and later compare them with real repayment outcomes.\n\nThe counters are per process and reset on restart — fine for learning, not a replacement for a real metrics system.',
      code: [{ language: 'bash', code: 'curl https://loan-api-xxxx.onrender.com/monitoring/metrics' }],
      output: `(real output from the local run in step 19)
{"uptime_seconds": 1.2, "requests": 7, "errors_5xx": 0, "avg_latency_ms": 10.2, "predictions": 4, "approval_rate": 1.0, "training_approval_rate": 0.6327}`,
    },
  ],
  files: [
    { path: 'README.md', language: 'text', code: rootReadme, explanation: 'Workshop overview and layout.' },
    { path: 'requirements-notebook.txt', language: 'text', code: notebookReqs, explanation: 'Training/exploration dependencies (same scikit-learn version as the API).' },
    { path: 'data/generate_data.py', language: 'python', code: generateDataPy, explanation: 'Seeded synthetic loan applications with deliberate dirt: missing values, messy text, impossible values, duplicates.' },
    { path: 'notebook/workshop.py', language: 'python', code: workshopPy, explanation: 'Steps 1–8 as "# %%" cells: load, EDA, clean, features, 5-model CV, GridSearch + test, pipeline, save. Paths and output folders can be overridden by environment variables (used by the tests).' },
    { path: 'notebook/run_cells.py', language: 'python', code: runCellsPy, explanation: 'Runs the notebook cells in order and prints each cell\'s output with a header — how the outputs on this page were produced.' },
    { path: 'api/README.md', language: 'text', code: apiReadme, explanation: 'How to run, test and containerise the serving project.' },
    { path: 'api/requirements.txt', language: 'text', code: apiReqs, explanation: 'Serving dependencies (installed in Docker).' },
    { path: 'api/requirements-dev.txt', language: 'text', code: apiDevReqs, explanation: 'Adds pytest, httpx and requests for development.' },
    { path: 'api/app/config.py', language: 'python', code: configPy, explanation: 'Settings from environment variables.' },
    { path: 'api/app/features.py', language: 'python', code: featuresPy, explanation: 'Shared feature engineering; referenced by the pickled pipeline, imported by the notebook.' },
    { path: 'api/app/model.py', language: 'python', code: modelPy, explanation: 'Fail-fast loader with version check.' },
    { path: 'api/app/schemas.py', language: 'python', code: schemasPy, explanation: 'Validated input (ranges, Literal, optional fields, text normalisation) and output schemas.' },
    { path: 'api/app/monitoring.py', language: 'python', code: monitoringPy, explanation: 'Thread-safe in-process counters for requests, errors, latency and approval rate.' },
    { path: 'api/app/main.py', language: 'python', code: mainPy, explanation: 'Lifespan, CORS, request-id/logging middleware, global error handler, /health, /model/info, /predict, /monitoring/metrics.' },
    { path: 'api/client.py', language: 'python', code: clientPy, explanation: 'Step 19 requests client.' },
    { path: 'api/tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Runs the real notebook into a temp folder once per session.' },
    { path: 'api/tests/test_api.py', language: 'python', code: testApiPy, explanation: '13 tests: behaviour, imputation, normalisation, validation, request ids, 500 handler, metrics.' },
    { path: 'api/pytest.ini', language: 'ini', code: pytestIni, explanation: 'Test discovery and import path.' },
    { path: 'api/frontend/index.html', language: 'html', code: indexHtml, explanation: 'Form + fetch; API address configurable with ?api=.' },
    { path: 'api/Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Slim, non-root serving image honouring $PORT.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Liveness + model version (use as the platform health check).', response: '{"status": "ok", "model_version": "1.0.0"}' },
    {
      method: 'GET',
      path: '/model/info',
      description: 'Feature order, allowed categories, threshold and test metrics.',
      response: `{"model_name": "loan_approval", "model_version": "1.0.0", "algorithm": "logistic_regression",
 "features": ["age", "annual_income", "employment_years", "credit_score", "loan_amount", "loan_term_months", "monthly_debt", "previous_defaults", "employment_type", "loan_purpose", "home_ownership"],
 "categories": {"employment_type": ["retired", "salaried", "self_employed", "unemployed"], "loan_purpose": ["business", "car", "debt_consolidation", "education", "home_improvement"], "home_ownership": ["mortgage", "own", "rent"]},
 "decision_threshold": 0.5, "metrics_test": {"roc_auc": 0.7784, "accuracy": 0.739}, "trained_at": "..."}`,
    },
    {
      method: 'POST',
      path: '/predict',
      description: 'Approval decision for one application. Optional: credit_score, employment_years, home_ownership.',
      request: `{"age": 34, "annual_income": 52000, "employment_type": "salaried", "employment_years": 6,
 "credit_score": 710, "loan_amount": 15000, "loan_term_months": 36, "loan_purpose": "car",
 "home_ownership": "rent", "monthly_debt": 300, "previous_defaults": 0}`,
      response: `200 {"approved": true, "approval_probability": 0.8366, "threshold": 0.5, "model_version": "1.0.0"}
422 {"detail": [{"type": "less_than_equal", "loc": ["body", "credit_score"], "msg": "Input should be less than or equal to 850", ...}]}
500 {"detail": "Internal error while processing the request", "request_id": "req-1"}`,
    },
    { method: 'GET', path: '/monitoring/metrics', description: 'In-process counters since startup.', response: '{"uptime_seconds": 1.2, "requests": 7, "errors_5xx": 0, "avg_latency_ms": 10.2, "predictions": 4, "approval_rate": 1.0, "training_approval_rate": 0.6327}' },
  ],
  testing: `\`\`\`bash
cd api
pytest -q
\`\`\`

Real result:

\`\`\`text
.............                                                            [100%]
13 passed in 15.07s
\`\`\`

The suite first runs notebook/workshop.py (steps 1–8) into a temporary folder — about 10 seconds — so it tests the training code and the API together. Step 19 was additionally verified against a real uvicorn server started in the background.`,
  commonErrors: [
    { mistake: 'ModuleNotFoundError: No module named \'app\' when the notebook or API loads the model', why: 'The pipeline references app.features.add_loan_features; Python must be able to import the api/ package.', fix: 'Run the API from the api/ folder (uvicorn app.main:app); the notebook adds api/ to sys.path before importing.' },
    { mistake: 'RuntimeError: Model not found in \'models/loan_approval/1.0.0\'', why: 'The notebook (steps 1–8) has not been run, or the server was started from another folder.', fix: 'Run python notebook/run_cells.py (or the notebook cells), then start uvicorn from api/.' },
    { mistake: 'Notebook cell fails with NameError: name \'__file__\' is not defined', why: 'Jupyter kernels have no __file__.', fix: 'Already handled: the first cell falls back to Path.cwd(); open the notebook from the notebook/ folder.' },
    { mistake: 'Filling missing values with df.fillna(df.mean()) in pandas before training', why: 'The API would need the same means, and filling before the split leaks test information.', fix: 'Impute inside the pipeline (SimpleImputer), as in step 5.' },
    { mistake: 'Browser: "No \'Access-Control-Allow-Origin\' header" after deploying', why: 'The deployed frontend\'s origin is not in CORS_ORIGINS.', fix: 'Set CORS_ORIGINS on the platform to the exact frontend origin (scheme + host, no trailing slash) and redeploy.' },
    { mistake: 'Render deploy fails health checks', why: 'The app listens on 8000 while the platform routes to $PORT, or models/ is missing in the image.', fix: 'The Dockerfile uses ${PORT:-8000}; make sure the artifact is part of the build.' },
  ],
  deployment: `Steps 23–26 above are the deployment guide. Short version:

\`\`\`bash
python notebook/run_cells.py          # produces api/models/
cd api
docker build -t loan-api .
docker run -p 8000:8000 loan-api
\`\`\`

Then create a Docker web service on Render (root directory = the api folder, health check /health, env CORS_ORIGINS), host frontend/index.html statically and open it with ?api=<your API URL>. Check current pricing. Cloud commands were not executed from this environment.`,
  sourcePath: 'examples/ml/ml-workshop',
  scopeNote:
    'Steps 1–17, 19, 21 and 22 were executed and their outputs are real (the notebook outputs come from notebook/run_cells.py; step 19 ran against a real uvicorn server; 13 tests pass). Steps 18 (browser), 23 (Docker), 24–25 (cloud) and parts of 26 could not be executed here and are marked illustrative. The dataset is synthetic; the model must not be used for real lending decisions.',
};

export default project;
