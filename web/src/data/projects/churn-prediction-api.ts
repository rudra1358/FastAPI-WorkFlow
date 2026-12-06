import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/churn-prediction-api/README.md?raw';
import requirements from '../../../../examples/ml/churn-prediction-api/requirements.txt?raw';
import dataPy from '../../../../examples/ml/churn-prediction-api/data.py?raw';
import riskPy from '../../../../examples/ml/churn-prediction-api/risk.py?raw';
import trainPy from '../../../../examples/ml/churn-prediction-api/train.py?raw';
import configPy from '../../../../examples/ml/churn-prediction-api/app/config.py?raw';
import databasePy from '../../../../examples/ml/churn-prediction-api/app/database.py?raw';
import modelPy from '../../../../examples/ml/churn-prediction-api/app/model.py?raw';
import schemasPy from '../../../../examples/ml/churn-prediction-api/app/schemas.py?raw';
import mainPy from '../../../../examples/ml/churn-prediction-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/churn-prediction-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/churn-prediction-api/tests/test_api.py?raw';
import indexHtml from '../../../../examples/ml/churn-prediction-api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/churn-prediction-api/Dockerfile?raw';

const project: Project = {
  id: 'churn-prediction-api',
  title: 'Customer Churn Prediction API',
  track: 'ml',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  icon: 'UserMinus',
  color: 'amber',
  summary:
    'Predict which customers are about to leave, turn probabilities into low/medium/high risk levels with recommended actions, store predictions per customer and show them on a live dashboard.',
  objective:
    'Practise categorical encoding with OneHotEncoder inside a ColumnTransformer, compare classifiers with cross-validated ROC-AUC, design and validate business risk bands, and expose single, batch, history and summary endpoints backed by a database.',
  features: [
    'Synthetic telecom customers (6,000 rows, ~26% churn) with three categorical columns',
    'ColumnTransformer: StandardScaler + passthrough booleans + OneHotEncoder(handle_unknown="ignore") — 9 inputs become 16 model columns',
    '5-fold CV ROC-AUC comparison of LogisticRegression and GradientBoosting',
    'Risk bands (low < 0.30 ≤ medium < 0.60 ≤ high) stored in metadata and checked on test data: high-risk customers really churned 71.6% of the time, low-risk 13.0%',
    'Shared risk.py used by both training and the API, with a recommended action per band',
    'POST /predict and POST /predict/batch (one predict_proba call for the whole batch)',
    'Predictions stored with SQLAlchemy; per-customer history and a dashboard summary using the latest prediction per customer',
    'Dashboard frontend (form + KPI cards + top-risk table, refreshing every 5 s)',
    '11 pytest tests including parametrized band boundaries',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 (Literal)', 'SQLAlchemy 2.1 + SQLite', 'scikit-learn 1.9 (ColumnTransformer, OneHotEncoder)', 'pandas', 'pytest', 'HTML + fetch()', 'Docker'],
  prerequisites: ['ml-categorical-features', 'prediction-probabilities', 'saving-preprocessing-pipelines', 'sqlalchemy-models', 'crud-operations', 'batch-prediction'],
  architecture: {
    type: 'pipeline',
    title: 'From customer record to retention action',
    caption: 'Categories stay as readable strings in the API; the saved pipeline encodes them exactly as in training.',
    stages: [
      { id: 'input', label: 'Customer JSON', icon: 'User', color: 'sky', detail: 'Strings like "month_to_month" and "electronic_check" plus numbers and booleans.', output: '{"customer_id": "C-2", "contract": "month_to_month", "tenure_months": 2, ...}' },
      { id: 'validate', label: 'Pydantic Literal types', icon: 'ShieldCheck', color: 'violet', detail: 'Unknown categories ("lifetime") are rejected with a 422 that lists the allowed values.' },
      { id: 'encode', label: 'ColumnTransformer', icon: 'Columns', color: 'teal', detail: 'Scales 3 numeric columns, passes 3 booleans through, one-hot encodes 3 categories → 16 columns.', output: 'cat__contract_month_to_month=1, cat__contract_one_year=0, ...' },
      { id: 'model', label: 'LogisticRegression', icon: 'Cpu', color: 'emerald', detail: 'predict_proba gives the churn probability.', output: '0.9846' },
      { id: 'risk', label: 'risk_level()', icon: 'Gauge', color: 'amber', detail: 'Thresholds from metadata.json map the probability to low / medium / high and a recommended action.', output: 'high → "Call the customer with a retention offer"' },
      { id: 'db', label: 'SQLite', icon: 'Database', color: 'orange', detail: 'Every prediction is stored with the customer id, so you get a history per customer and a dashboard summary.' },
      { id: 'dash', label: 'Dashboard', icon: 'LayoutDashboard', color: 'rose', detail: 'Counts per risk level (latest prediction per customer) and the highest-risk customers.' },
    ],
  },
  folderStructure: `churn-prediction-api/
├── data.py              # synthetic customers (training only)
├── risk.py              # SHARED: risk bands + recommended actions
├── train.py             # CV comparison, encoding demo, band check, artifact
├── models/churn/1.0.0/  # model.joblib + metadata.json (gitignored)
├── app/
│   ├── config.py
│   ├── database.py      # ChurnPrediction table, session factory, get_db
│   ├── model.py         # load_model() -> ChurnModel
│   ├── schemas.py       # Customer (Literal categories), ChurnResult, DashboardSummary...
│   └── main.py          # /predict, /predict/batch, /predictions, /customers/{id}/predictions, /dashboard/summary
├── tests/
│   ├── conftest.py
│   └── test_api.py
├── frontend/index.html  # dashboard
├── requirements.txt
├── pytest.ini
└── Dockerfile`,
  steps: [
    {
      id: 'data',
      title: '1. Generate customers',
      body: 'The hidden churn logic says month-to-month contracts, electronic checks, fiber internet, short tenure, many support tickets and no tech support increase churn. A quick group-by already shows the strongest signal:',
      code: [{ language: 'bash', code: 'python data.py' }],
      output: `churn rate: 0.262
contract
month_to_month    0.394
one_year          0.136
two_year          0.055
Name: churned, dtype: float64`,
    },
    {
      id: 'encode',
      title: '2. Encode categories with OneHotEncoder in a ColumnTransformer',
      body: 'Models need numbers. **One-hot encoding** turns one categorical column into one 0/1 column per category, so the model does not assume a fake order ("two_year > one_year"). The `ColumnTransformer` applies a different transformer to each group of columns, and `get_feature_names_out()` shows the result: 9 input columns become 16.\n\n`handle_unknown="ignore"` means a category never seen in training becomes all zeros instead of crashing. In the API we additionally use `Literal` types, so users get a clear 422 instead of a silent all-zeros row.',
      code: [{ language: 'python', filename: 'train.py (excerpt)', code: `preprocess = ColumnTransformer([
    ("num", StandardScaler(), NUMERIC),
    ("bool", "passthrough", BOOLEAN),
    ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
])` }],
      output: `9 input columns -> 16 model columns after one-hot encoding:
  num__tenure_months, num__monthly_charges, num__num_support_tickets, bool__senior_citizen, bool__tech_support, bool__paperless_billing, cat__contract_month_to_month, cat__contract_one_year, cat__contract_two_year, cat__payment_method_bank_transfer, cat__payment_method_credit_card, cat__payment_method_electronic_check, cat__payment_method_mailed_check, cat__internet_service_dsl, cat__internet_service_fiber_optic, cat__internet_service_none`,
    },
    {
      id: 'compare',
      title: '3. Compare classifiers with cross-validated ROC-AUC',
      body: '**ROC-AUC** measures how well the model ranks churners above non-churners (0.5 = random, 1.0 = perfect). It does not depend on a threshold, which suits a problem where we will define several bands later. The simpler logistic regression wins slightly here — because the hidden logic is mostly linear. Simple models that win are a good thing: faster, easier to explain.',
      output: `rows=6000  churn rate=0.262
5-fold CV ROC-AUC: {'logistic_regression': 0.8364, 'gradient_boosting': 0.8304}
Best: logistic_regression  test ROC-AUC=0.8108`,
    },
    {
      id: 'bands',
      title: '4. Turn probabilities into risk levels — and check them',
      body: 'A retention team does not want "0.4859"; it wants a decision. `risk.py` maps probabilities to **low / medium / high** and an action. The thresholds are business choices (how many customers can the team call per week?), stored in `metadata.json` so serving uses the same values as the evaluation.\n\nAlways check that bands mean something on held-out data: the actual churn rate should rise from band to band. It does — 13% → 40% → 72%.',
      code: [{ language: 'python', filename: 'risk.py (excerpt)', code: `def risk_level(probability: float, thresholds: dict[str, float] = DEFAULT_THRESHOLDS) -> RiskLevel:
    if probability >= thresholds["high"]:
        return "high"
    if probability >= thresholds["medium"]:
        return "medium"
    return "low"` }],
      output: `Risk bands on the test set:
        customers  actual_churn_rate
band
low           986              0.130
medium        331              0.402
high          183              0.716`,
    },
    {
      id: 'api',
      title: '5. One scoring function for single and batch requests',
      body: '`score()` builds one DataFrame for all customers and calls `predict_proba` **once** — vectorised prediction is much faster than a Python loop of single predictions. It labels each result, stores it, and commits once. `/predict` simply calls it with a list of one.',
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `X = pd.DataFrame([c.model_dump(exclude={"customer_id"}) for c in customers])[model.features]
probabilities = model.pipeline.predict_proba(X)[:, 1]` }],
      output: `POST /predict (C-2: new, month-to-month, electronic check, 5 tickets) -> 200
{"customer_id": "C-2", "churn_probability": 0.9846, "risk_level": "high", "recommended_action": "Call the customer with a retention offer", "model_version": "1.0.0"}

POST /predict (C-3: 40 months, dsl, 1 ticket) -> 200
{"customer_id": "C-3", "churn_probability": 0.4859, "risk_level": "medium", "recommended_action": "Send a personalised email offer", "model_version": "1.0.0"}`,
    },
    {
      id: 'history',
      title: '6. History and the dashboard summary',
      body: 'The same customer can be scored many times (every month, after each support call). The summary therefore counts only the **latest** prediction per customer: a subquery selects `MAX(id)` grouped by `customer_id`.',
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `latest_ids = select(func.max(ChurnPrediction.id)).group_by(ChurnPrediction.customer_id)
latest = select(ChurnPrediction).where(ChurnPrediction.id.in_(latest_ids))` }],
      output: `GET /dashboard/summary -> 200
{"total_predictions": 5, "customers": 3, "by_risk_level": {"low": 1, "medium": 1, "high": 1}, "avg_churn_probability": 0.4867,
 "top_risk_customers": [{"id": 5, "customer_id": "C-2", "churn_probability": 0.9722, "risk_level": "high", ...}, ...]}`,
    },
    {
      id: 'tests',
      title: '7. Tests',
      body: 'Band boundaries are tested exactly with `parametrize` (0.2999 → low, 0.30 → medium, 0.60 → high). API tests cover behaviour, a 422 for an unknown category, batch + history + 404, the "latest per customer" dashboard logic and the encoded feature names.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: '...........                                                              [100%]\n11 passed in 1.81s',
    },
    {
      id: 'frontend',
      title: '8. Dashboard frontend',
      body: 'One page: a scoring form on the left and, on the right, KPI cards per risk level and a top-risk table. It reloads the summary after each prediction and every 5 seconds.',
      code: [{ language: 'bash', code: 'python -m http.server 5500 --directory frontend' }],
    },
  ],
  files: [
    { path: 'README.md', language: 'text', code: readme, explanation: 'Key ideas, real training output and the endpoint table.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Pinned dependencies.' },
    { path: 'data.py', language: 'python', code: dataPy, explanation: 'Synthetic customers with a hidden logistic churn formula.' },
    { path: 'risk.py', language: 'python', code: riskPy, explanation: 'Shared risk bands and actions, imported by train.py and the API.' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'Pipeline with one-hot encoding, CV comparison, encoded feature names, risk-band validation, artifact + metadata.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'MODEL_DIR, DATABASE_URL, CORS_ORIGINS, MAX_BATCH_SIZE.' },
    { path: 'app/database.py', language: 'python', code: databasePy, explanation: 'ChurnPrediction table (indexed customer_id and risk_level) and the per-request session dependency.' },
    { path: 'app/model.py', language: 'python', code: modelPy, explanation: 'ChurnModel bundle with features and risk thresholds from metadata.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Customer input with Literal categories; result, history and dashboard schemas.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Shared score() function, single/batch prediction, history and dashboard endpoints.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Trains a 3,000-row model once; temp SQLite DB per test.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Band boundaries, behaviour, validation, history, dashboard and metadata tests.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Dashboard: scoring form, risk cards and the top-risk table (built with textContent).' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Copies risk.py, app/ and models/; SQLite in /code/data for a volume.' },
  ],
  endpoints: [
    {
      method: 'POST',
      path: '/predict',
      description: 'Score one customer and store the result.',
      request: `{"customer_id": "C-2", "tenure_months": 2, "monthly_charges": 99.0, "num_support_tickets": 5,
 "senior_citizen": true, "tech_support": false, "paperless_billing": true,
 "contract": "month_to_month", "payment_method": "electronic_check", "internet_service": "fiber_optic"}`,
      response: `{"customer_id": "C-2", "churn_probability": 0.9846, "risk_level": "high", "recommended_action": "Call the customer with a retention offer", "model_version": "1.0.0"}

422 (contract "lifetime")
{"detail": [{"type": "literal_error", "loc": ["body", "contract"], "msg": "Input should be 'month_to_month', 'one_year' or 'two_year'", "input": "lifetime", ...}]}`,
    },
    {
      method: 'POST',
      path: '/predict/batch',
      description: 'Score up to 500 customers in one call (413 if more).',
      request: '{"customers": [{...C-1...}, {...C-2 with tech_support: true...}]}',
      response: `[{"customer_id": "C-1", "churn_probability": 0.0019, "risk_level": "low", "recommended_action": "No action needed", "model_version": "1.0.0"},
 {"customer_id": "C-2", "churn_probability": 0.9722, "risk_level": "high", "recommended_action": "Call the customer with a retention offer", "model_version": "1.0.0"}]`,
    },
    {
      method: 'GET',
      path: '/customers/{customer_id}/predictions',
      description: 'All predictions for one customer, newest first; 404 if none.',
      response: `GET /customers/C-2/predictions
[{"id": 5, "created_at": "2026-12-05T20:12:55.472124", "customer_id": "C-2", "churn_probability": 0.9722, "risk_level": "high", "model_version": "1.0.0"},
 {"id": 1, "created_at": "2026-12-05T20:12:55.422850", "customer_id": "C-2", "churn_probability": 0.9846, "risk_level": "high", "model_version": "1.0.0"}]

GET /customers/NOPE/predictions -> 404
{"detail": "No predictions for customer 'NOPE'"}`,
    },
    { method: 'GET', path: '/predictions?risk=high&limit=5', description: 'Stored predictions, optionally filtered by risk level.', response: '[{"id": 5, "customer_id": "C-2", "churn_probability": 0.9722, "risk_level": "high", ...}, {"id": 3, "customer_id": "C-3", ...}]' },
    {
      method: 'GET',
      path: '/dashboard/summary',
      description: 'Counts per risk level using the latest prediction per customer, plus the top-10 riskiest customers.',
      response: `{"total_predictions": 5, "customers": 3, "by_risk_level": {"low": 1, "medium": 1, "high": 1}, "avg_churn_probability": 0.4867,
 "top_risk_customers": [{"id": 5, "created_at": "2026-12-05T20:13:05.314543", "customer_id": "C-2", "churn_probability": 0.9722, "risk_level": "high", "model_version": "1.0.0"}, ...]}`,
    },
    {
      method: 'GET',
      path: '/model/info',
      description: 'Features, categories, encoded feature names, risk thresholds and the test-set band check.',
      response: `{"model_version": "1.0.0", "algorithm": "logistic_regression", ...,
 "risk_thresholds": {"medium": 0.3, "high": 0.6},
 "risk_band_test": {"low": {"customers": 986, "actual_churn_rate": 0.13}, "medium": {"customers": 331, "actual_churn_rate": 0.402}, "high": {"customers": 183, "actual_churn_rate": 0.716}},
 "metrics_test": {"roc_auc": 0.8108}}`,
    },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real result:

\`\`\`text
...........                                                              [100%]
11 passed in 1.81s
\`\`\`

Six parametrized boundary tests for risk_level(), plus: loyal customer → low and at-risk customer → high with the right action; unknown contract → 422 on ["body", "contract"]; batch order, per-customer history and 404; the dashboard counts 2 customers for 3 predictions; encoded feature names and thresholds in /model/info.`,
  commonErrors: [
    { mistake: 'ValueError: Found unknown categories [\'lifetime\'] in column 0 during transform', why: 'OneHotEncoder was created with the default handle_unknown="error" and the API received a new category.', fix: 'Use handle_unknown="ignore" in training AND restrict inputs with Literal types so clients get a helpful 422.' },
    { mistake: 'Encoding categories with pd.get_dummies in training', why: 'get_dummies is not saved with the model; at serving time a single row produces different columns (only the categories present in that row).', fix: 'Use OneHotEncoder inside the saved pipeline — it remembers the full list of categories.' },
    { mistake: 'Using LabelEncoder / integer codes for nominal categories in a linear model', why: 'The model treats 0 < 1 < 2 as an order that does not exist.', fix: 'One-hot encode nominal categories; integer encoding only for truly ordered ones (or tree models).' },
    { mistake: 'Hard-coding risk thresholds in the API', why: 'Training evaluated one set of bands, the API uses another → dashboards no longer match the validation numbers.', fix: 'Store thresholds in metadata.json and read them at load time (done here).' },
    { mistake: 'Dashboard double-counts customers', why: 'Counting all prediction rows instead of the latest per customer.', fix: 'Use a MAX(id) GROUP BY customer_id subquery, as in /dashboard/summary.' },
    { mistake: 'Calling /predict in a loop for 10,000 customers', why: 'Network + per-call overhead dominates.', fix: 'Use /predict/batch (one vectorised predict_proba) or an offline batch job.' },
  ],
  deployment: `**Docker**

\`\`\`bash
python train.py
docker build -t churn-api .
docker run -p 8000:8000 -v churn-data:/code/data churn-api
\`\`\`

**Render / Railway** (check current pricing): deploy from the Dockerfile, set \`CORS_ORIGINS\`, attach a persistent disk at \`/code/data\` or point \`DATABASE_URL\` at a managed PostgreSQL. Host frontend/index.html on a static host and set its \`API_URL\`.

**Typical production pattern:** churn is usually scored in a **nightly batch** (all customers) and the API is used for on-demand re-scoring after events (a support call, a plan change). /predict/batch supports both.

> Deployment commands were not executed from this environment.`,
  sourcePath: 'examples/ml/churn-prediction-api',
  scopeNote:
    'Fully implemented and tested (11 passing tests) with real outputs. Data is synthetic. There is no authentication; add it before exposing customer data (see the healthcare project). Deployment steps were not executed here.',
};

export default project;
