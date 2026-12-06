import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/healthcare-risk-api/README.md?raw';
import requirements from '../../../../examples/ml/healthcare-risk-api/requirements.txt?raw';
import dataPy from '../../../../examples/ml/healthcare-risk-api/data.py?raw';
import riskPy from '../../../../examples/ml/healthcare-risk-api/risk.py?raw';
import trainPy from '../../../../examples/ml/healthcare-risk-api/train.py?raw';
import managePy from '../../../../examples/ml/healthcare-risk-api/manage.py?raw';
import configPy from '../../../../examples/ml/healthcare-risk-api/app/config.py?raw';
import databasePy from '../../../../examples/ml/healthcare-risk-api/app/database.py?raw';
import authPy from '../../../../examples/ml/healthcare-risk-api/app/auth.py?raw';
import modelPy from '../../../../examples/ml/healthcare-risk-api/app/model.py?raw';
import schemasPy from '../../../../examples/ml/healthcare-risk-api/app/schemas.py?raw';
import mainPy from '../../../../examples/ml/healthcare-risk-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/healthcare-risk-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/healthcare-risk-api/tests/test_api.py?raw';
import indexHtml from '../../../../examples/ml/healthcare-risk-api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/healthcare-risk-api/Dockerfile?raw';
import envExample from '../../../../examples/ml/healthcare-risk-api/.env.example?raw';

const DISCLAIMER =
  'This is a decision-support estimate from a model trained on SYNTHETIC data. It is NOT a medical diagnosis and must not replace assessment by a qualified clinician.';

const project: Project = {
  id: 'healthcare-risk-api',
  title: 'Heart Risk Decision-Support API (with API keys)',
  track: 'ml',
  level: 'advanced',
  levelLabel: 'Intermediate to Advanced',
  icon: 'HeartPulse',
  color: 'pink',
  summary:
    'Serve a heart-risk classifier with strict physiological input validation, per-user API-key authentication, private prediction history and a disclaimer in every response — predictions are decision support, NOT diagnoses.',
  objective:
    'Learn what changes when an ML API handles sensitive data: validating inputs against plausible physiological ranges and cross-field rules, reporting calibrated probabilities (Brier score) and risk categories, authenticating users with hashed API keys, isolating each user\'s history, and communicating limitations clearly.',
  features: [
    'Synthetic heart-risk dataset (8,000 patients, ~15% events) — no real patient data',
    'LogisticRegression vs RandomForest compared by ROC-AUC and Brier score (probability quality)',
    'Risk categories low < 10% ≤ moderate < 20% ≤ high, validated on test data (observed event rates 3.4% / 17.3% / 37.8%)',
    'Strict validation: plausible ranges with units, Literal sex, diastolic < systolic, HDL < total cholesterol, adults only; catches mmol/L vs mg/dL mistakes',
    'API-key auth with fastapi.security.APIKeyHeader (Authorize button in Swagger); keys stored as SHA-256 hashes; manage.py create-user prints a key once',
    'Per-user history: GET /me/predictions only returns the caller\'s rows',
    'Disclaimer in every prediction/history response, in the OpenAPI description, the README and the frontend',
    '11 pytest tests (auth, validation, privacy, hashing, disclaimer)',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 (model_validator)', 'fastapi.security.APIKeyHeader', 'SQLAlchemy 2.1 + SQLite', 'scikit-learn 1.9', 'pytest', 'Docker'],
  prerequisites: ['api-keys', 'authn-vs-authz', 'current-user-dependency', 'ml-feature-validation', 'pydantic-model-validators', 'prediction-probabilities'],
  architecture: {
    type: 'sequence',
    title: 'An authenticated risk estimate',
    caption: 'Authentication, validation and the user-scoped query are what make this API safe to share between clinicians.',
    actors: [
      { id: 'client', label: 'Clinician app', icon: 'Stethoscope', color: 'sky' },
      { id: 'auth', label: 'get_current_user', icon: 'KeyRound', color: 'rose' },
      { id: 'api', label: 'FastAPI /predict', icon: 'Server', color: 'emerald' },
      { id: 'model', label: 'LogReg pipeline', icon: 'Cpu', color: 'violet' },
      { id: 'db', label: 'SQLite', icon: 'Database', color: 'orange' },
    ],
    steps: [
      { from: 'client', to: 'api', label: 'POST /predict + X-API-Key', detail: 'Body with vital signs; the key travels in a header (always over HTTPS in production).' },
      { from: 'api', to: 'auth', label: 'hash key, look up user', detail: 'SHA-256 of the key is looked up in the users table. Missing or unknown key → 401.' },
      { from: 'auth', to: 'client', label: '401 Invalid API key', detail: 'Without a valid key the model is never called.', error: true },
      { from: 'api', to: 'api', label: 'validate ranges + rules', detail: 'Pydantic checks plausible ranges and diastolic < systolic. A cholesterol of 5.2 (mmol/L) is rejected with 422.' },
      { from: 'api', to: 'model', label: 'predict_proba', detail: 'Probability of a 10-year event, mapped to low / moderate / high with thresholds from metadata.json.' },
      { from: 'api', to: 'db', label: 'store with user_id', detail: 'Inputs (no names, only a pseudonymous patient_ref), probability, category, model version.' },
      { from: 'api', to: 'client', label: '200 + disclaimer', detail: 'Every response states that this is decision support, not a diagnosis.', payload: '{"risk_probability": 0.8923, "risk_category": "high", "disclaimer": "...NOT a medical diagnosis..."}' },
    ],
  },
  folderStructure: `healthcare-risk-api/
├── data.py              # synthetic patients (training only)
├── risk.py              # SHARED: risk categories + DISCLAIMER
├── train.py             # model comparison (ROC-AUC + Brier), category check
├── manage.py            # admin CLI: create-user -> prints API key once
├── models/heart_risk/1.0.0/   # gitignored artifact
├── app/
│   ├── config.py
│   ├── database.py      # User (api_key_hash), RiskPrediction (user_id FK)
│   ├── auth.py          # APIKeyHeader, hash_key, create_user, get_current_user
│   ├── model.py
│   ├── schemas.py       # PatientData (ranges + model_validator), RiskResult, History
│   └── main.py          # /health, /model/info, /me, /predict, /me/predictions
├── tests/
│   ├── conftest.py      # model + temp DB + make_user fixture
│   └── test_api.py
├── frontend/index.html  # disclaimer banner, API key field, form, history
├── requirements.txt
├── pytest.ini
├── .env.example
└── Dockerfile`,
  steps: [
    {
      id: 'data',
      title: '1. Generate synthetic patients — and say so loudly',
      body: 'Real health data needs consent, ethics approval and strong protection, so we generate fake patients whose risk loosely follows well-known factors (age, blood pressure, cholesterol, smoking, diabetes). The README, metadata (`"data": "synthetic ..."`, `"intended_use"`) and every response say this is a demo.\n\n*(An alternative is scikit-learn\'s bundled `load_breast_cancer`; we chose a heart-risk dataset because its inputs — blood pressure, cholesterol — make physiological validation meaningful.)*',
      code: [{ language: 'bash', code: 'python data.py' }],
      output: 'event rate: 0.148',
    },
    {
      id: 'train',
      title: '2. Train and judge the probabilities, not just the ranking',
      body: 'We show users a **percentage**, so the probabilities themselves must be trustworthy. ROC-AUC measures ranking; the **Brier score** (mean squared error of the probability, lower is better) measures how accurate the percentages are. Logistic regression wins on both. Then we check the categories on test data: observed event rates rise 3.4% → 17.3% → 37.8%, and "moderate or high" catches 86.8% of real events (sensitivity).',
      code: [{ language: 'bash', code: 'python train.py' }],
      output: `patients=8000  10-year event rate=0.148
logistic_regression  {'roc_auc': 0.8404, 'brier': 0.0988}
random_forest        {'roc_auc': 0.8266, 'brier': 0.1019}
Best: logistic_regression
Risk categories on the test set:
          patients  observed_event_rate
category
low           1163                0.034
moderate       289                0.173
high           548                0.378
Sensitivity of 'moderate or high' for real events: 0.868
Saved to models/heart_risk/1.0.0`,
    },
    {
      id: 'validation',
      title: '3. Strict physiological validation',
      body: 'The ranges are **plausible** limits (what a living adult can have), not "normal" ranges — a blood pressure of 190 is alarming but real and must be accepted. They catch typos and **unit mistakes**: a total cholesterol of 5.2 is mmol/L, not mg/dL, and would silently produce nonsense. A `model_validator` adds rules across fields: diastolic must be below systolic, HDL below total cholesterol. Units are written in each `Field(description=...)` so they show in Swagger.',
      code: [{ language: 'python', filename: 'app/schemas.py (excerpt)', code: `systolic_bp: int = Field(ge=60, le=260, description="mmHg")
diastolic_bp: int = Field(ge=30, le=160, description="mmHg")
total_cholesterol: float = Field(ge=70, le=500, description="mg/dL")

@model_validator(mode="after")
def check_consistency(self) -> Self:
    if self.diastolic_bp >= self.systolic_bp:
        raise ValueError("diastolic_bp must be lower than systolic_bp")
    if self.hdl_cholesterol >= self.total_cholesterol:
        raise ValueError("hdl_cholesterol must be lower than total_cholesterol")
    return self` }],
      output: `total_cholesterol=5.2 -> 422
{"detail": [{"type": "greater_than_equal", "loc": ["body", "total_cholesterol"], "msg": "Input should be greater than or equal to 70", "input": 5.2, "ctx": {"ge": 70.0}}]}

systolic 120 / diastolic 125 -> 422
{"detail": [{"type": "value_error", "loc": ["body"], "msg": "Value error, diastolic_bp must be lower than systolic_bp", ...}]}`,
    },
    {
      id: 'auth',
      title: '4. API-key authentication',
      body: 'Each user gets a long random key. The database stores only its **SHA-256 hash**, so a stolen database contains no usable keys. (A fast hash is fine for long random keys; human passwords need slow hashes like argon2.) `APIKeyHeader` reads the `X-API-Key` header and adds an **Authorize** button to Swagger UI. `get_current_user` is a dependency: any endpoint that declares `user: CurrentUser` is protected.',
      code: [
        { language: 'python', filename: 'app/auth.py (excerpt)', code: `def get_current_user(
    api_key: Annotated[str | None, Depends(api_key_header)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if not api_key:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing X-API-Key header",
                            headers={"WWW-Authenticate": "APIKey"})
    user = db.scalar(select(User).where(User.api_key_hash == hash_key(api_key)))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid API key",
                            headers={"WWW-Authenticate": "APIKey"})
    return user` },
        { language: 'bash', code: 'python manage.py create-user alice' },
      ],
      output: `Created user 'alice'. API key (shown once):
hr_huDHEtx9JUOA3t2BeJZJe7fr2ZRnZozeUdLy_zt0X5M
(your key will be different - it is random)`,
    },
    {
      id: 'predict',
      title: '5. Predict, store per user, return the disclaimer',
      body: 'The prediction row stores `user_id`, a pseudonymous `patient_ref` (never a name) and the inputs. The `disclaimer` field has a default value in the response model, so it can never be forgotten.',
      output: `POST /predict without a key -> 401
{"detail": "Missing X-API-Key header"}

POST /predict with alice's key -> 200
{"prediction_id": 1, "patient_ref": "P-1", "risk_probability": 0.8923, "risk_category": "high", "model_version": "1.0.0",
 "disclaimer": "${DISCLAIMER}"}`,
    },
    {
      id: 'history',
      title: '6. Private history per user',
      body: 'Authorization here is one line: `.where(RiskPrediction.user_id == user.id)`. The user id comes from the verified key, never from a query parameter the client could change — otherwise anyone could read anyone\'s history (an **IDOR** bug, "insecure direct object reference").',
      output: `GET /me/predictions -> 200
{"username": "alice", "count": 2, "items": [
  {"id": 2, "created_at": "2026-12-06T04:41:39.165837", "patient_ref": "P-2", "risk_probability": 0.0021, "risk_category": "low", "model_version": "1.0.0"},
  {"id": 1, "created_at": "2026-12-06T04:41:38.731780", "patient_ref": "P-1", "risk_probability": 0.8923, "risk_category": "high", "model_version": "1.0.0"}],
 "disclaimer": "${DISCLAIMER}"}`,
    },
    {
      id: 'tests',
      title: '7. Tests',
      body: 'A `make_user` fixture creates users directly in the temp database and returns auth headers. Tests cover 401 (missing/wrong key), high vs low risk with the disclaimer, five parametrized validation errors, that Alice and Bob only see their own history, and that keys are stored hashed.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: '...........                                                              [100%]\n11 passed in 1.97s',
    },
    {
      id: 'frontend',
      title: '8. Frontend with a disclaimer banner',
      body: 'The page shows the disclaimer before the form, asks for the API key (password field, sent as `X-API-Key`), and loads the user\'s history. CORS allows the `X-API-Key` header explicitly.',
      code: [{ language: 'bash', code: 'python -m http.server 5500 --directory frontend' }],
    },
  ],
  files: [
    { path: 'README.md', language: 'text', code: readme, explanation: 'Disclaimer first, real training output, run commands, security notes.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Pinned dependencies.' },
    { path: 'data.py', language: 'python', code: dataPy, explanation: 'Synthetic patients with plausible correlations (blood pressure rises with age, diabetics have higher glucose).' },
    { path: 'risk.py', language: 'python', code: riskPy, explanation: 'Shared risk categories and the DISCLAIMER constant used everywhere.' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'ROC-AUC + Brier comparison, category validation, sensitivity, metadata with intended use.' },
    { path: 'manage.py', language: 'python', code: managePy, explanation: 'Admin CLI that creates a user and prints the API key once.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'MODEL_DIR, DATABASE_URL, CORS_ORIGINS.' },
    { path: 'app/database.py', language: 'python', code: databasePy, explanation: 'User (hashed key) and RiskPrediction (user_id foreign key) with SQLAlchemy 2.0 relationships.' },
    { path: 'app/auth.py', language: 'python', code: authPy, explanation: 'APIKeyHeader scheme, hashing, user creation and the get_current_user dependency.' },
    { path: 'app/model.py', language: 'python', code: modelPy, explanation: 'Artifact loader.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'PatientData with units, plausible ranges and cross-field rules; responses with a default disclaimer.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Public /health and /model/info; protected /me, /predict and /me/predictions.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Session model, temp DB, make_user fixture.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Auth, validation, privacy, hashing and disclaimer tests.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Disclaimer banner, API key input, form and history table.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Non-root image with risk.py, manage.py, app/ and models/; SQLite under /code/data.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'Settings template.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Public liveness check.', response: '{"status": "ok"}' },
    {
      method: 'GET',
      path: '/model/info',
      description: 'Public: intended use, metrics, category check and disclaimer.',
      response: `{"model_version": "1.0.0", "algorithm": "logistic_regression", "intended_use": "Educational demo of an ML API. Not a medical device.", ...,
 "risk_thresholds": {"moderate": 0.1, "high": 0.2},
 "metrics_test": {"roc_auc": 0.8404, "brier": 0.0988, "sensitivity_moderate_or_high": 0.8682},
 "data": "synthetic (data.py, fixed seed)", "disclaimer": "${DISCLAIMER}"}`,
    },
    { method: 'GET', path: '/me', auth: true, description: 'Who owns this API key.', response: '{"username": "alice", "member_since": "2026-12-06T04:41:36.919053"}' },
    {
      method: 'POST',
      path: '/predict',
      auth: true,
      description: 'Risk estimate for one patient (header X-API-Key).',
      request: `{"patient_ref": "P-1", "age": 72, "sex": "male", "systolic_bp": 165, "diastolic_bp": 95,
 "total_cholesterol": 260, "hdl_cholesterol": 35, "resting_heart_rate": 85, "bmi": 32.0,
 "fasting_glucose": 160, "smoker": true, "diabetes": true, "physically_active": false}`,
      response: `200
{"prediction_id": 1, "patient_ref": "P-1", "risk_probability": 0.8923, "risk_category": "high", "model_version": "1.0.0", "disclaimer": "${DISCLAIMER}"}

401 {"detail": "Missing X-API-Key header"}   |   401 {"detail": "Invalid API key"}`,
    },
    { method: 'GET', path: '/me/predictions', auth: true, description: 'The caller\'s own history (limit 1–200).', response: '{"username": "alice", "count": 2, "items": [...], "disclaimer": "..."}' },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real result:

\`\`\`text
...........                                                              [100%]
11 passed in 1.97s
\`\`\`

Tests: 401 without a key and with a wrong key; high vs low risk with the exact disclaimer; 422 for diastolic 170, diastolic ≥ systolic, cholesterol 5.2 (wrong unit), age 12 and an invalid sex; Alice sees 2 rows and Bob 1; the stored hash is not the key; /model/info is public and says "synthetic".`,
  commonErrors: [
    { mistake: '401 {"detail": "Missing X-API-Key header"} in Swagger', why: 'You did not click Authorize, or the header name is wrong.', fix: 'Click Authorize in /docs and paste the key printed by manage.py; from code send headers={"X-API-Key": key}.' },
    { mistake: 'Browser: CORS error only on authenticated calls', why: 'A custom header triggers a CORS preflight; X-API-Key must be in allow_headers.', fix: 'allow_headers=["X-API-Key", "Content-Type"] (done in main.py) and add your frontend origin to CORS_ORIGINS.' },
    { mistake: 'Lost the API key', why: 'Only the hash is stored, by design.', fix: 'Create a new key/user; in a real system add key rotation and revocation.' },
    { mistake: 'Reading history by ?user_id=… (IDOR)', why: 'Any user can change the parameter and read other people\'s health data.', fix: 'Take the user from the authenticated dependency and filter by user.id.' },
    { mistake: 'Narrow "normal" ranges (e.g. systolic ≤ 140) in validation', why: 'Sick patients are exactly the ones you must accept; you would reject the most important inputs.', fix: 'Validate plausibility (and units), not normality; let the model and clinicians judge risk.' },
    { mistake: 'Logging request bodies with health data', why: 'Logs spread sensitive data to many systems and people.', fix: 'Log ids, model version and category only; keep inputs in the protected database.' },
  ],
  deployment: `**Docker**

\`\`\`bash
python train.py
docker build -t heart-risk-api .
docker run -d --name heart -p 8000:8000 -v heart-data:/code/data heart-risk-api
docker exec heart python manage.py create-user alice     # prints the key once
\`\`\`

**Production notes for sensitive data**

- HTTPS only (Render/Railway provide TLS; behind your own server use a reverse proxy such as nginx/Caddy). API keys sent over plain HTTP can be stolen.
- Use PostgreSQL with encryption at rest and backups instead of a container-local SQLite file; set \`DATABASE_URL\`.
- Add rate limiting, key revocation/rotation and audit logs of who requested what.
- Health data falls under laws such as GDPR or HIPAA depending on the country: real deployments need legal review, data-processing agreements and a proper medical-device assessment. This demo is **not** a medical device.
- Render: New Web Service → Docker → set env vars → persistent disk at /code/data or a managed database; run the create-user command from the Render shell. Check current pricing.

> Deployment commands are illustrative; they were not executed from this environment.`,
  sourcePath: 'examples/ml/healthcare-risk-api',
  scopeNote:
    'Fully implemented and tested (11 passing tests) with real outputs. The data is synthetic and the model has no clinical validity. Predictions are decision-support outputs, NOT medical diagnoses. API-key auth is intentionally simple (no rotation, rate limiting or audit log). Deployment steps were not executed here.',
};

export default project;
