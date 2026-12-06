import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/fraud-detection-api/README.md?raw';
import requirements from '../../../../examples/ml/fraud-detection-api/requirements.txt?raw';
import dataPy from '../../../../examples/ml/fraud-detection-api/data.py?raw';
import trainPy from '../../../../examples/ml/fraud-detection-api/train.py?raw';
import configPy from '../../../../examples/ml/fraud-detection-api/app/config.py?raw';
import loggingPy from '../../../../examples/ml/fraud-detection-api/app/logging_config.py?raw';
import databasePy from '../../../../examples/ml/fraud-detection-api/app/database.py?raw';
import modelPy from '../../../../examples/ml/fraud-detection-api/app/model.py?raw';
import schemasPy from '../../../../examples/ml/fraud-detection-api/app/schemas.py?raw';
import monitoringPy from '../../../../examples/ml/fraud-detection-api/app/monitoring.py?raw';
import mainPy from '../../../../examples/ml/fraud-detection-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/fraud-detection-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/fraud-detection-api/tests/test_api.py?raw';
import indexHtml from '../../../../examples/ml/fraud-detection-api/frontend/index.html?raw';
import dashboardHtml from '../../../../examples/ml/fraud-detection-api/frontend/dashboard.html?raw';
import dockerfile from '../../../../examples/ml/fraud-detection-api/Dockerfile?raw';
import compose from '../../../../examples/ml/fraud-detection-api/docker-compose.yml?raw';
import envExample from '../../../../examples/ml/fraud-detection-api/.env.example?raw';

const TRAIN_OUTPUT = `rows: train=30000 val=10000 test=10000  fraud rate=0.0149
Baseline 'never fraud' on test: accuracy=0.9851, fraud caught=0 of 149  <- accuracy is misleading!
Validation results (PR-AUC = average precision; recall/precision at 0.5):
  logreg                   PR-AUC=0.5904  recall@0.5=0.37  precision@0.5=0.79
  logreg_balanced          PR-AUC=0.5483  recall@0.5=0.87  precision@0.5=0.13
  random_forest_balanced   PR-AUC=0.7476  recall@0.5=0.67  precision@0.5=0.72
Best model: random_forest_balanced
Threshold trade-off on validation data:
  t=0.1  precision=0.16 recall=0.92 FP= 728 FN= 12
  t=0.3  precision=0.43 recall=0.83 FP= 160 FN= 26
  t=0.5  precision=0.72 recall=0.67 FP=  38 FN= 49
  t=0.7  precision=0.90 recall=0.47 FP=   8 FN= 79
  t=0.9  precision=0.97 recall=0.19 FP=   1 FN=120
Chosen threshold (highest with recall >= 0.8): 0.3900
Test metrics at chosen threshold: {'threshold': 0.39, 'accuracy': 0.9862, 'precision': 0.5247, 'recall': 0.7852, 'true_positives': 117, 'false_positives': 106, 'false_negatives': 32, 'true_negatives': 9745, 'pr_auc': 0.7596}
Saved to models/fraud_detector/1.0.0`;

const project: Project = {
  id: 'fraud-detection-api',
  title: 'Real-Time Fraud Detection API',
  track: 'ml',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  icon: 'ShieldAlert',
  color: 'rose',
  summary:
    'Score card transactions in real time with a class-weighted classifier, decide with a threshold chosen from the precision-recall trade-off, log every prediction as JSON, store it in SQLite and watch it on a live monitoring dashboard.',
  objective:
    'Learn how to serve a model for a rare-event problem: why accuracy lies, how to compare models with PR-AUC, how to turn a probability into a decision with a configurable threshold, and how to make predictions observable (structured logs, a prediction table, a stats endpoint and a dashboard).',
  features: [
    'Synthetic transactions: 50,000 rows, ~1.5% fraud, overlapping distributions so no model is perfect',
    'Stratified train / validation / test split (60/20/20)',
    'Real numbers showing accuracy is misleading: "never fraud" baseline scores 98.51%',
    'Compares LogisticRegression, class_weight="balanced" LogisticRegression and a balanced RandomForest by PR-AUC',
    'Decision threshold chosen on validation data (highest threshold with recall ≥ 0.80), stored in metadata.json, overridable with FRAUD_THRESHOLD',
    'POST /predict returns fraud_probability + is_fraud, stores the prediction with SQLAlchemy 2.0, logs a JSON line',
    'GET /predictions (paginated history, only_fraud filter) and GET /monitoring/stats (counts, fraud rate, avg probability, latency, probability histogram, drift alert)',
    'frontend/index.html to score transactions and frontend/dashboard.html that polls the stats every 3 s',
    '8 pytest tests with a fresh SQLite database per test; Dockerfile + docker-compose with a volume',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2', 'pydantic-settings', 'SQLAlchemy 2.1 + SQLite', 'scikit-learn 1.9', 'pandas', 'joblib', 'Python logging (JSON)', 'pytest', 'Docker Compose'],
  prerequisites: ['prediction-probabilities', 'saving-preprocessing-pipelines', 'loading-models-lifespan', 'sqlalchemy-orm', 'database-sessions', 'dependencies-with-yield'],
  architecture: {
    type: 'sequence',
    title: 'One transaction through the fraud API',
    caption: 'Every prediction is answered, stored and logged; the dashboard reads aggregates from the same table.',
    actors: [
      { id: 'client', label: 'Payment system / index.html', icon: 'CreditCard', color: 'sky' },
      { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
      { id: 'model', label: 'RandomForest pipeline', icon: 'Cpu', color: 'violet' },
      { id: 'db', label: 'SQLite (predictions)', icon: 'Database', color: 'orange' },
      { id: 'logs', label: 'JSON logs', icon: 'ScrollText', color: 'slate' },
      { id: 'dash', label: 'dashboard.html', icon: 'Gauge', color: 'amber' },
    ],
    steps: [
      { from: 'client', to: 'api', label: 'POST /predict', detail: 'The transaction is validated by Pydantic (hour 0–23, known merchant category, positive amount...).', payload: '{"transaction_id": "tx-1001", "amount": 899.0, "hour": 3, "is_foreign": true, ...}' },
      { from: 'api', to: 'model', label: 'predict_proba(row)', detail: 'The saved pipeline scales numbers, one-hot encodes the category and returns P(fraud).' },
      { from: 'model', to: 'api', label: '0.9988', detail: 'A probability is not a decision. The API compares it with the threshold (0.39, chosen on validation data).' },
      { from: 'api', to: 'db', label: 'INSERT prediction', detail: 'Inputs, probability, decision, threshold, model version and latency are stored for history and monitoring.' },
      { from: 'api', to: 'logs', label: 'log JSON line', detail: 'One machine-readable line per prediction (ids and scores only, no raw card data).', payload: '{"message": "prediction", "transaction_id": "tx-1001", "fraud_probability": 0.9988, "is_fraud": true, ...}' },
      { from: 'api', to: 'client', label: '200 is_fraud=true', detail: 'The caller can block the payment or ask for extra verification.', payload: '{"prediction_id": 2, "fraud_probability": 0.9988, "is_fraud": true, "threshold": 0.39, ...}' },
      { from: 'dash', to: 'api', label: 'GET /monitoring/stats (every 3 s)', detail: 'The dashboard polls aggregated statistics computed by SQL (COUNT, AVG, SUM CASE) and shows an alert if the flagged rate is 3x the training fraud rate.' },
    ],
  },
  folderStructure: `fraud-detection-api/
├── data.py                 # synthetic transactions (training only)
├── train.py                # model comparison, threshold choice, artifact
├── models/fraud_detector/1.0.0/   # model.joblib + metadata.json (gitignored)
├── app/
│   ├── config.py           # MODEL_DIR, DATABASE_URL, FRAUD_THRESHOLD, CORS_ORIGINS
│   ├── logging_config.py   # JSON log formatter
│   ├── database.py         # SQLAlchemy engine/session + PredictionRecord table
│   ├── model.py            # load_model() -> FraudModel (pipeline, metadata, threshold)
│   ├── schemas.py          # Transaction, FraudPrediction, PredictionOut, MonitoringStats
│   ├── monitoring.py       # compute_stats() with SQL aggregates
│   └── main.py             # lifespan + endpoints
├── tests/
│   ├── conftest.py         # trains a model once, fresh SQLite DB per test
│   └── test_api.py
├── frontend/
│   ├── index.html          # score a transaction
│   └── dashboard.html      # live monitoring (polling)
├── requirements.txt
├── pytest.ini
├── .env.example
├── Dockerfile
└── docker-compose.yml`,
  steps: [
    {
      id: 'data',
      title: '1. Generate imbalanced transactions',
      body: '`data.py` first decides which rows are fraud (1.5%), then draws each column from a "legit" or a "fraud" distribution: fraud is more often at night, foreign, card-not-present, in electronics/gaming/travel, on new accounts and in bursts. The distributions **overlap**, so some frauds look normal — like real life.',
      code: [{ language: 'bash', code: 'python data.py' }],
    },
    {
      id: 'baseline',
      title: '2. See why accuracy is misleading',
      body: 'With 1.5% fraud, a "model" that always answers **not fraud** is right 98.5% of the time and catches **zero** frauds. Accuracy hides that, so for rare events we use:\n\n- **Precision** — of the transactions we flagged, how many were really fraud?\n- **Recall** — of all frauds, how many did we catch?\n- **PR-AUC (average precision)** — quality of the probability ranking across all thresholds.\n\nWe also split **stratified**, so train, validation and test each keep ~1.5% fraud.',
      code: [{ language: 'python', filename: 'train.py (excerpt)', code: `baseline_acc = accuracy_score(y_test, np.zeros(len(y_test)))
log(f"Baseline 'never fraud' on test: accuracy={baseline_acc:.4f}, "
    f"fraud caught=0 of {int(y_test.sum())}  <- accuracy is misleading!")` }],
      output: "Baseline 'never fraud' on test: accuracy=0.9851, fraud caught=0 of 149  <- accuracy is misleading!",
    },
    {
      id: 'compare',
      title: '3. Compare models (class weights matter)',
      body: '`class_weight="balanced"` tells the model that each fraud example counts ~66x more than a legit one, so it stops ignoring the rare class. Look at the plain vs balanced logistic regression at threshold 0.5: recall jumps from 0.37 to 0.87, but precision collapses from 0.79 to 0.13. Class weights mostly **shift** probabilities; what really separates models is the ranking quality (PR-AUC), where the balanced random forest wins.',
      output: `Validation results (PR-AUC = average precision; recall/precision at 0.5):
  logreg                   PR-AUC=0.5904  recall@0.5=0.37  precision@0.5=0.79
  logreg_balanced          PR-AUC=0.5483  recall@0.5=0.87  precision@0.5=0.13
  random_forest_balanced   PR-AUC=0.7476  recall@0.5=0.67  precision@0.5=0.72
Best model: random_forest_balanced`,
    },
    {
      id: 'threshold',
      title: '4. Choose the decision threshold from the precision-recall trade-off',
      body: 'The model outputs a probability; the business needs yes/no. The **threshold** converts one into the other, and it is a business decision:\n\n- **False positive** — a real customer\'s purchase is blocked: annoyance, support calls, lost sales.\n- **False negative** — a fraud is approved: money lost.\n\nLowering the threshold trades FPs for FNs. Our rule: *"catch at least 80% of fraud on validation data, with as few false alarms as possible"* → the highest threshold with recall ≥ 0.80. We pick it on **validation** data and report on **test** data, so the test numbers are honest.',
      code: [{ language: 'python', filename: 'train.py (excerpt)', code: `def choose_threshold(y_true, proba, target_recall: float) -> float:
    precision, recall, thresholds = precision_recall_curve(y_true, proba)
    ok = recall[:-1] >= target_recall  # recall[i] belongs to thresholds[i]
    return float(thresholds[ok].max())` }],
      output: `Threshold trade-off on validation data:
  t=0.1  precision=0.16 recall=0.92 FP= 728 FN= 12
  t=0.3  precision=0.43 recall=0.83 FP= 160 FN= 26
  t=0.5  precision=0.72 recall=0.67 FP=  38 FN= 49
  t=0.7  precision=0.90 recall=0.47 FP=   8 FN= 79
  t=0.9  precision=0.97 recall=0.19 FP=   1 FN=120
Chosen threshold (highest with recall >= 0.8): 0.3900`,
    },
    {
      id: 'test-metrics',
      title: '5. Final test numbers and the saved artifact',
      body: 'On the untouched test set the model catches 117 of 149 frauds (recall 0.785 — close to the 0.80 target; small differences are normal with ~150 positives) and about half of its alerts are real fraud (precision 0.52). Its accuracy, 98.62%, is barely above the useless baseline\'s 98.51% — the clearest proof that accuracy is the wrong metric. The threshold, the rule that produced it and the training fraud rate go into `metadata.json`.',
      code: [{ language: 'bash', code: 'python train.py' }],
      output: TRAIN_OUTPUT,
    },
    {
      id: 'db',
      title: '6. Store predictions with SQLAlchemy',
      body: 'Every prediction becomes a row: inputs (as JSON), probability, decision, threshold, model version and latency. This history lets you audit decisions ("why was my card blocked?"), compute monitoring statistics and later join with real outcomes (chargebacks) to measure live precision/recall.\n\nThe session factory is created in the lifespan and stored on `app.state`, and `get_db` is a `yield` dependency — one session per request, always closed. Tests point `DATABASE_URL` at a temporary file.',
      code: [{ language: 'python', filename: 'app/database.py (excerpt)', code: `def get_db(request: Request) -> Iterator[Session]:
    """Dependency: one database session per request, always closed afterwards."""
    with request.app.state.session_factory() as session:
        yield session` }],
    },
    {
      id: 'predict',
      title: '7. POST /predict: probability → decision → store → log',
      body: 'The endpoint measures its own latency, applies the active threshold, saves the record and writes one structured log line. Note what is **not** logged: amounts and other raw transaction details stay in the database, not in log files that many people can read.\n\nOne performance detail: the forest was trained with `n_jobs=-1` (all cores). For a single row, starting threads costs more than it saves, so `load_model()` sets `n_jobs=1` — in this environment that cut latency from ~75 ms to ~25 ms.',
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `probability = round(float(model.pipeline.predict_proba(X)[0, 1]), 4)  # column 1 = "fraud"
is_fraud = probability >= model.threshold                     # the DECISION` }],
      output: `{"time": "2026-12-05T20:08:22.939+00:00", "level": "INFO", "logger": "fraud_api", "message": "prediction", "prediction_id": 2, "transaction_id": "tx-1001", "fraud_probability": 0.9988, "is_fraud": true, "threshold": 0.39, "model_version": "1.0.0", "latency_ms": 28.11}
POST /predict 200
{"prediction_id": 2, "transaction_id": "tx-1001", "fraud_probability": 0.9988, "is_fraud": true, "threshold": 0.39, "model_version": "1.0.0"}`,
    },
    {
      id: 'monitoring',
      title: '8. Monitoring: history, stats and a drift alarm',
      body: '`GET /monitoring/stats` lets the database do the math (`COUNT`, `AVG`, `SUM(CASE ...)`) instead of loading every row into Python. It also returns a probability histogram and a simple **drift alarm**: if, after at least 50 predictions, the flagged rate is more than 3x the fraud rate seen in training, something changed — new fraud pattern, broken upstream data, or a bad threshold.',
      output: `GET /monitoring/stats 200
{"total_predictions": 3, "fraud_predictions": 2, "fraud_rate": 0.6667, "training_fraud_rate": 0.0149,
 "avg_fraud_probability": 0.5311, "avg_latency_ms": 41.28,
 "probability_buckets": {"0.0-0.2": 1, "0.2-0.4": 0, "0.4-0.6": 1, "0.6-0.8": 0, "0.8-1.0": 1},
 "last_prediction_at": "2026-12-05T20:08:22.968639", "model_version": "1.0.0", "threshold": 0.39, "alerts": []}`,
    },
    {
      id: 'dashboard',
      title: '9. The dashboard page',
      body: '`dashboard.html` calls `/monitoring/stats` and `/predictions?limit=15` every 3 seconds with `setInterval` (simple **polling**). Values from the API are inserted with `textContent`, never `innerHTML`, so a malicious `transaction_id` cannot inject HTML. Open `index.html`, click **Random transaction** a few times and watch the dashboard update.',
      code: [{ language: 'bash', code: 'python -m http.server 5500 --directory frontend\n# http://localhost:5500/index.html and http://localhost:5500/dashboard.html' }],
    },
    {
      id: 'tests',
      title: '10. Tests',
      body: 'A session fixture trains a 15,000-row model once; each test gets a **fresh SQLite file**. A `make_client` factory lets a test set environment variables (e.g. `FRAUD_THRESHOLD=0`) before the lifespan runs. The log test uses `caplog` and the app\'s own `JsonFormatter` to check the JSON line.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: '........                                                                 [100%]\n8 passed in 3.34s',
    },
  ],
  files: [
    { path: 'README.md', language: 'text', code: readme, explanation: 'Real training output, FP vs FN explanation, run commands and the endpoint table.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Pinned versions including SQLAlchemy.' },
    { path: 'data.py', language: 'python', code: dataPy, explanation: 'Seeded synthetic transactions: label first, then features from overlapping legit/fraud distributions.' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'Stratified 3-way split, baseline accuracy, model comparison by PR-AUC, threshold table and choice, final test report, artifact + metadata.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Settings including the optional FRAUD_THRESHOLD override (validated to 0–1).' },
    { path: 'app/logging_config.py', language: 'python', code: loggingPy, explanation: 'A tiny JSON formatter: one JSON object per log line, with extra fields merged in.' },
    { path: 'app/database.py', language: 'python', code: databasePy, explanation: 'SQLAlchemy 2.0 models (Mapped / mapped_column), session factory and the get_db yield dependency.' },
    { path: 'app/model.py', language: 'python', code: modelPy, explanation: 'Loads the pipeline + metadata, resolves the active threshold and switches the forest to single-threaded inference.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Transaction input with ranges and a Literal category; prediction, history (from_attributes) and stats outputs.' },
    { path: 'app/monitoring.py', language: 'python', code: monitoringPy, explanation: 'SQL aggregates, probability buckets and the simple drift alert.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Lifespan (logging, model, DB), /predict with storage + structured logging, /predictions and /monitoring/stats.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Session-trained model, per-test SQLite file, and a make_client factory for custom settings.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Safe vs risky behaviour, threshold from metadata and from env, 422s, history ordering/filter, stats, and the JSON log line.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Form + "random transaction" button that calls POST /predict and colours the result.' },
    { path: 'frontend/dashboard.html', language: 'html', code: dashboardHtml, explanation: 'Polling dashboard: KPI cards, alerts, a probability histogram and the latest predictions table.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Serving image; the SQLite file lives in /code/data so it can be mounted as a volume.' },
    { path: 'docker-compose.yml', language: 'yaml', code: compose, explanation: 'Runs the API with a named volume for prediction history and an optional threshold override.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'Template for local settings; copy to .env.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Status, model version and active threshold.', response: '{"status": "ok", "model_version": "1.0.0", "threshold": 0.39}' },
    {
      method: 'GET',
      path: '/model/info',
      description: 'Features, how the threshold was chosen, baseline accuracy and test metrics.',
      response: `{"model_name": "fraud_detector", "model_version": "1.0.0", "algorithm": "random_forest_balanced",
 "features": ["amount", "hour", "distance_from_home_km", "txn_count_last_24h", "account_age_days", "is_foreign", "card_present", "merchant_category"],
 "decision_threshold": 0.39, "threshold_rule": "highest threshold with validation recall >= 0.8",
 "training_fraud_rate": 0.0149, "baseline_accuracy_test": 0.9851,
 "metrics_test": {"threshold": 0.39, "accuracy": 0.9862, "precision": 0.5247, "recall": 0.7852, "true_positives": 117, "false_positives": 106, "false_negatives": 32, "true_negatives": 9745, "pr_auc": 0.7596},
 "active_threshold": 0.39}`,
    },
    {
      method: 'POST',
      path: '/predict',
      description: 'Score one transaction, store it and log it.',
      request: `{"transaction_id": "tx-1001", "amount": 899.0, "hour": 3, "distance_from_home_km": 2400.0,
 "txn_count_last_24h": 7, "account_age_days": 20, "is_foreign": true, "card_present": false,
 "merchant_category": "electronics"}`,
      response: `200 OK
{"prediction_id": 2, "transaction_id": "tx-1001", "fraud_probability": 0.9988, "is_fraud": true, "threshold": 0.39, "model_version": "1.0.0"}

(grocery, 13:00, $25.50, card present)
{"prediction_id": 1, "transaction_id": "tx-1000", "fraud_probability": 0.0, "is_fraud": false, "threshold": 0.39, "model_version": "1.0.0"}

422 (hour 24, category "casino")
{"detail": [{"type": "less_than_equal", "loc": ["body", "hour"], "msg": "Input should be less than or equal to 23", ...},
            {"type": "literal_error", "loc": ["body", "merchant_category"], "msg": "Input should be 'grocery', 'restaurants', ...", ...}]}`,
    },
    {
      method: 'GET',
      path: '/predictions?limit=2',
      description: 'Prediction history, newest first. Query: limit (1–500), offset, only_fraud.',
      response: `[{"id": 3, "created_at": "2026-12-05T20:08:22.968639", "transaction_id": "tx-1002", "amount": 240.0, "merchant_category": "online_gaming", "fraud_probability": 0.5945, "is_fraud": true, "threshold": 0.39, "model_version": "1.0.0", "latency_ms": 23.86},
 {"id": 2, "created_at": "2026-12-05T20:08:22.934140", "transaction_id": "tx-1001", "amount": 899.0, "merchant_category": "electronics", "fraud_probability": 0.9988, "is_fraud": true, "threshold": 0.39, "model_version": "1.0.0", "latency_ms": 28.11}]`,
    },
    {
      method: 'GET',
      path: '/monitoring/stats',
      description: 'Aggregates over all stored predictions plus alerts.',
      response: `{"total_predictions": 3, "fraud_predictions": 2, "fraud_rate": 0.6667, "training_fraud_rate": 0.0149, "avg_fraud_probability": 0.5311, "avg_latency_ms": 41.28,
 "probability_buckets": {"0.0-0.2": 1, "0.2-0.4": 0, "0.4-0.6": 1, "0.6-0.8": 0, "0.8-1.0": 1},
 "last_prediction_at": "2026-12-05T20:08:22.968639", "model_version": "1.0.0", "threshold": 0.39, "alerts": []}`,
    },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real result:

\`\`\`text
........                                                                 [100%]
8 passed in 3.34s
\`\`\`

Covered: a safe grocery purchase is not flagged while a risky foreign night-time electronics purchase is; the active threshold equals the one in metadata.json; FRAUD_THRESHOLD=0 flags everything; two invalid fields produce two 422 errors; predictions are stored and listed newest first with the only_fraud filter; stats on 4 and on 0 predictions; and the "prediction" log record formats to JSON without the raw amount.`,
  commonErrors: [
    { mistake: 'Celebrating 98.5% accuracy', why: 'With 1.5% fraud, predicting "not fraud" for everything already gets 98.5%.', fix: 'Report precision, recall, PR-AUC and the confusion matrix; always print the trivial baseline next to your model.' },
    { mistake: 'Using model.predict() (threshold 0.5) for an imbalanced problem', why: '0.5 is an arbitrary default; the right cut-off depends on the cost of FPs vs FNs and on how probabilities are calibrated.', fix: 'Use predict_proba, choose the threshold on validation data, store it in metadata and make it configurable.' },
    { mistake: 'Choosing the threshold on the test set', why: 'The test score becomes optimistic because you tuned on it.', fix: 'Three splits: train (fit), validation (model + threshold), test (final report only).' },
    { mistake: 'sqlite3.ProgrammingError: SQLite objects created in a thread can only be used in that same thread', why: 'FastAPI runs def endpoints in a thread pool, but SQLite connections are thread-bound by default.', fix: 'Pass connect_args={"check_same_thread": False} (done in make_session_factory) and use one session per request.' },
    { mistake: 'sqlite3.OperationalError: database is locked', why: 'Several processes/workers write to the same SQLite file at once.', fix: 'Use one worker with SQLite, or switch DATABASE_URL to PostgreSQL for real concurrent traffic.' },
    { mistake: 'Logging the full request body (card details, customer data)', why: 'Logs are copied widely and kept long; that creates a privacy and compliance problem.', fix: 'Log ids, scores and decisions; keep raw data in a protected database.' },
    { mistake: 'Dashboard shows "Cannot reach http://127.0.0.1:8000" or a CORS error', why: 'The API is not running, or the page origin is not in CORS_ORIGINS.', fix: 'Start the API and serve the pages from http://localhost:5500 (or add your origin to CORS_ORIGINS).' },
  ],
  deployment: `**Docker Compose (local or a VM)**

\`\`\`bash
python train.py
docker compose up --build        # API on http://localhost:8000, history in the "fraud-data" volume
\`\`\`

**Render / Railway** (check current pricing)

1. Push the repo; make models/ available to the build (commit the demo artifact or train in the Dockerfile).
2. Create a Web Service from the Dockerfile. Set \`CORS_ORIGINS\` and, optionally, \`FRAUD_THRESHOLD\`.
3. **Persistence:** container file systems are usually wiped on redeploy. Attach a persistent disk mounted at \`/code/data\` — or, better, use a managed PostgreSQL and set \`DATABASE_URL=postgresql+psycopg://...\` (add \`psycopg[binary]\` to requirements).
4. Ship the JSON logs to your platform's log viewer; they are already one JSON object per line.
5. Host index.html and dashboard.html on a static host and set their \`API_URL\` to the deployed URL. Protect the dashboard and /predictions (they expose business data) — e.g. an API key, see the healthcare project.

> Deployment commands are illustrative and were not executed from this environment.`,
  sourcePath: 'examples/ml/fraud-detection-api',
  scopeNote:
    'Fully implemented and tested (8 passing tests); all metrics and responses above are real outputs. The data is synthetic, so the model\'s numbers say nothing about real fraud. Endpoints have no authentication — add it before exposing history/monitoring publicly. Docker/PaaS steps were not executed here.',
};

export default project;
