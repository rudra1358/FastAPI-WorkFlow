import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/ml-serving-platform/README.md?raw';
import requirements from '../../../../examples/ml/ml-serving-platform/requirements.txt?raw';
import envExample from '../../../../examples/ml/ml-serving-platform/.env.example?raw';
import trainModelsPy from '../../../../examples/ml/ml-serving-platform/train_models.py?raw';
import configPy from '../../../../examples/ml/ml-serving-platform/app/config.py?raw';
import dbPy from '../../../../examples/ml/ml-serving-platform/app/db.py?raw';
import modelsPy from '../../../../examples/ml/ml-serving-platform/app/models.py?raw';
import schemasPy from '../../../../examples/ml/ml-serving-platform/app/schemas.py?raw';
import dynamicSchemaPy from '../../../../examples/ml/ml-serving-platform/app/dynamic_schema.py?raw';
import authPy from '../../../../examples/ml/ml-serving-platform/app/auth.py?raw';
import registryPy from '../../../../examples/ml/ml-serving-platform/app/registry.py?raw';
import loaderPy from '../../../../examples/ml/ml-serving-platform/app/loader.py?raw';
import cachePy from '../../../../examples/ml/ml-serving-platform/app/cache.py?raw';
import metricsPy from '../../../../examples/ml/ml-serving-platform/app/metrics.py?raw';
import adminRouterPy from '../../../../examples/ml/ml-serving-platform/app/routers/admin.py?raw';
import modelsRouterPy from '../../../../examples/ml/ml-serving-platform/app/routers/models.py?raw';
import predictRouterPy from '../../../../examples/ml/ml-serving-platform/app/routers/predict.py?raw';
import monitoringRouterPy from '../../../../examples/ml/ml-serving-platform/app/routers/monitoring.py?raw';
import mainPy from '../../../../examples/ml/ml-serving-platform/app/main.py?raw';
import conftestPy from '../../../../examples/ml/ml-serving-platform/tests/conftest.py?raw';
import testRegistryPy from '../../../../examples/ml/ml-serving-platform/tests/test_auth_and_registry.py?raw';
import testPredictionsPy from '../../../../examples/ml/ml-serving-platform/tests/test_predictions.py?raw';
import dockerfile from '../../../../examples/ml/ml-serving-platform/Dockerfile?raw';
import compose from '../../../../examples/ml/ml-serving-platform/docker-compose.yml?raw';
import prometheusYml from '../../../../examples/ml/ml-serving-platform/monitoring/prometheus.yml?raw';

const project: Project = {
  id: 'ml-serving-platform',
  title: 'ML Model Serving Platform',
  track: 'ml',
  level: 'industry',
  levelLabel: 'Industry level',
  icon: 'Server',
  color: 'emerald',
  summary:
    'A reusable platform that serves many models and versions behind ONE generic endpoint: register artifacts, validate inputs against each model’s declared schema (Pydantic models built at runtime), promote and roll back a production alias, log every prediction to PostgreSQL, collect ground-truth feedback for live accuracy, cache in Redis, and expose Prometheus metrics — all running in Docker Compose.',
  objective:
    'See how the individual ML-API skills combine into a small internal platform like the ones ML teams run: a model registry, versioning with safe rollback, role-based access, observability (logs, metrics, live accuracy) and the infrastructure pieces — PostgreSQL, Redis, Prometheus — with a clear reason for each one.',
  features: [
    'Register models from models/<name>/<version>/{model.joblib, metadata.json} at startup or via POST /admin/models/sync; or upload artifact + metadata (admin only, smoke-tested before registering)',
    'metadata.json declares task, classes and a feature schema (float/int/bool/category, ranges, allowed values, required)',
    'Dynamic input validation: pydantic.create_model builds e.g. IrisClassifierV1Input (extra fields forbidden); errors point to ["body","instances",i,field]; GET …/schema publishes the JSON Schema',
    'POST /models/{name}/versions/{version|production}/predict — batch of instances, probabilities for classifiers',
    'production alias, promotion, rollback and full alias history (the first version of a model becomes production automatically)',
    'LRU in-memory model cache; Redis prediction cache keyed by the RESOLVED version (no stale answers after promotion); Redis failures never break predictions',
    'API keys with roles: bootstrap admin from env, admins create client keys (stored hashed); 401 vs 403',
    'Prediction logging (input, output, latency, cached, status) + POST /predictions/{id}/feedback → live accuracy (classification) or MAE (regression) per version; GET …/stats with error rate and p95 latency',
    'Prometheus /metrics: ml_predictions_total, ml_prediction_latency_seconds, ml_prediction_cache_hits_total, ml_models_loaded, ml_live_accuracy; /health and /ready probes',
    'Docker Compose with api, postgres:17, redis:7 and Prometheus — brought up and exercised during verification; 22 pytest tests (SQLite + fakeredis)',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 (create_model)', 'SQLAlchemy 2.1', 'PostgreSQL 17 (psycopg 3) / SQLite in tests', 'Redis 7 (redis-py) / fakeredis in tests', 'prometheus-client + Prometheus', 'scikit-learn, pandas, joblib', 'pytest', 'Docker Compose'],
  prerequisites: ['multiple-models-registry', 'model-versioning', 'model-metadata', 'role-based-access-control', 'caching-redis', 'production-monitoring', 'docker-compose'],
  architecture: {
    type: 'sequence',
    title: 'A prediction through the platform',
    caption: 'Every arrow is a component with a job: auth, registry lookup, validation, cache, model, logging, metrics.',
    actors: [
      { id: 'client', label: 'Client app', icon: 'Globe', color: 'sky' },
      { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
      { id: 'pg', label: 'PostgreSQL', icon: 'Database', color: 'orange' },
      { id: 'redis', label: 'Redis', icon: 'Zap', color: 'rose' },
      { id: 'model', label: 'Model cache', icon: 'Cpu', color: 'violet' },
      { id: 'prom', label: 'Prometheus', icon: 'Activity', color: 'amber' },
    ],
    steps: [
      { from: 'client', to: 'api', label: 'POST /models/iris-classifier/versions/production/predict', detail: 'Header X-API-Key, body {"instances": [...]}.' },
      { from: 'api', to: 'pg', label: 'check key, resolve alias', detail: 'Hash the key → role client/admin (401/403). Resolve "production" → version 1 through the model_aliases table.' },
      { from: 'api', to: 'model', label: 'get(iris-classifier v1)', detail: 'LRU cache: load the joblib artifact and build the dynamic Pydantic input model only the first time.' },
      { from: 'api', to: 'api', label: 'validate each instance', detail: 'IrisClassifierV1Input.model_validate(...) for every instance; all errors are collected into one 422.' },
      { from: 'api', to: 'redis', label: 'GET pred:iris-classifier:1:<sha256>', detail: 'Same version + same input = same output. Hits skip the model.' },
      { from: 'api', to: 'model', label: 'predict_proba(misses)', detail: 'One batched call with a DataFrame in the declared column order. Exceptions → 500 + error rows in the log.' },
      { from: 'api', to: 'redis', label: 'SET … EX 300', detail: 'Store fresh outputs with a TTL.' },
      { from: 'api', to: 'pg', label: 'INSERT prediction_logs', detail: 'One row per instance: input, output, latency, cached, client. The row id is returned as prediction_id for later feedback.' },
      { from: 'api', to: 'client', label: '200 predictions', detail: 'Labels, probabilities, prediction ids, resolved version, latency.', payload: '{"version":1,"predictions":[{"prediction_id":1,"prediction":"setosa",...}]}' },
      { from: 'prom', to: 'api', label: 'GET /metrics (every 15 s)', detail: 'Prometheus scrapes counters and histograms; dashboards and alerts are built on them.' },
    ],
  },
  folderStructure: `ml-serving-platform/
├── train_models.py           # TRAINING (separate): iris v1/v2 + diabetes v1 -> models/
├── models/                   # artifacts: models/<name>/<version>/{model.joblib, metadata.json} (gitignored)
├── app/
│   ├── main.py               # app factory: DB, Redis, model cache, routers
│   ├── config.py             # DATABASE_URL, REDIS_URL, ADMIN_API_KEY, ...
│   ├── db.py / models.py     # SQLAlchemy: api_keys, model_versions, model_aliases, alias_history, prediction_logs
│   ├── schemas.py            # FeatureSpec, ModelMetadata, request/response models
│   ├── dynamic_schema.py     # create_model from a feature schema
│   ├── auth.py               # API keys + require_role()
│   ├── registry.py           # versions, aliases, rollback, directory sync
│   ├── loader.py             # LRU model cache
│   ├── cache.py              # Redis prediction cache
│   ├── metrics.py            # Prometheus metric definitions
│   └── routers/
│       ├── admin.py          # keys, upload, sync, promote, rollback, history
│       ├── models.py         # list, version info, input schema
│       ├── predict.py        # the generic prediction endpoint
│       └── monitoring.py     # feedback, stats, health, ready, metrics
├── monitoring/prometheus.yml
├── tests/                    # SQLite + fakeredis
├── Dockerfile
└── docker-compose.yml        # api + postgres + redis + prometheus`,
  steps: [
    {
      id: 'architecture',
      title: '1. The architecture and why each technology is there',
      body: `- **FastAPI** — the HTTP layer: auth, validation, routing, OpenAPI docs.
- **Model artifacts on disk/volume** (joblib + metadata.json) — the trained models. In bigger setups: object storage (S3/GCS) or MLflow’s model registry.
- **PostgreSQL** — the system of record: which versions exist, which is production (and who changed it when), API keys, and every prediction with its later ground truth. Needs transactions, concurrent writers and SQL aggregations → a real database, not files. SQLite is used only in tests.
- **Redis** — a shared, in-memory key-value store with expiry: the prediction cache works across all containers and survives API restarts. (Also the usual home for rate-limit counters.)
- **Prometheus** — time-series metrics: request rates, error rates, latency percentiles, live accuracy over time; alerting when they degrade. The database answers "what happened to prediction 4711"; Prometheus answers "is the p95 latency rising right now".
- **Docker Compose** — runs the four services together with one command, the same way on every machine.`,
    },
    {
      id: 'train',
      title: '2. Training stays outside the platform',
      body: `\`train_models.py\` is ordinary training code. It writes each version into its own folder with a **metadata.json contract**: task, classes, metrics and the feature schema the platform validates against. Models are trained on pandas DataFrames with the declared column names, and the platform builds a DataFrame in the same order at prediction time.`,
      code: [{ language: 'bash', code: 'python train_models.py' }],
      output: `saved iris-classifier v1: {'test_accuracy': 0.9778}
saved iris-classifier v2: {'test_accuracy': 0.9778}
saved diabetes-regressor v1: {'test_mae': 45.18, 'test_r2': 0.358}`,
    },
    {
      id: 'registry',
      title: '3. Registry: versions, aliases, rollback',
      body: `On startup \`sync_models_dir()\` registers every \`models/<name>/<int>/\` folder the database doesn’t know. The first version of a model becomes **production**; later versions must be promoted explicitly. Every alias change is written to \`alias_history\`, so **rollback** = "point production at the version it pointed to before".

Clients can call \`versions/production\` (always the approved model) or pin \`versions/2\` (reproducibility, A/B tests).`,
      output: `PUT /admin/models/iris-classifier/aliases/production {"version": 2}
{"name":"iris-classifier","alias":"production","version":2,"previous_version":1}

POST /admin/models/iris-classifier/rollback
{"name":"iris-classifier","alias":"production","version":1,"previous_version":2}`,
    },
    {
      id: 'dynamic',
      title: '4. Validate inputs with Pydantic models built at runtime',
      body: `Each model has different inputs, so we cannot write the classes by hand. \`pydantic.create_model\` builds one from the feature schema: \`float\` with \`ge\`/\`le\`, \`Literal[...]\` for categories, optional fields, and \`extra="forbid"\` so a typo like \`sepal_lenght\` is an error instead of being silently ignored. Raising \`RequestValidationError\` with locations like \`("body","instances",0,"petal_width")\` gives clients the familiar FastAPI 422 format. Dynamic models don’t appear in /docs, so \`GET …/schema\` publishes the JSON Schema.`,
      code: [{ language: 'python', filename: 'app/dynamic_schema.py (excerpt)', code: `if f.type == "category":
    annotation = Literal[tuple(f.allowed)]
else:
    annotation = PY_TYPES[f.type]
...
return create_model(class_name, __config__=ConfigDict(extra="forbid"), **fields)` }],
      output: `{"detail":[{"type":"greater_than_equal","loc":["body","instances",0,"petal_width"],"msg":"Input should be greater than or equal to 0","input":-2,"ctx":{"ge":0.0}},{"type":"extra_forbidden","loc":["body","instances",0,"colour"],"msg":"Extra inputs are not permitted","input":"blue"}]}`,
    },
    {
      id: 'predict',
      title: '5. The generic prediction endpoint',
      body: `\`predict()\` resolves the version, gets the model from the LRU cache, validates all instances, looks each one up in Redis, runs **one batched** model call for the misses, stores the new results, logs one row per instance, updates Prometheus counters and returns the prediction ids. It is a plain \`def\` route, so FastAPI runs it in the thread pool (sync SQLAlchemy, sync Redis, CPU inference).`,
      code: [{ language: 'bash', code: `curl localhost:8000/models/iris-classifier/versions/production/predict -H "X-API-Key: $CLIENT_KEY" \\
  -H 'content-type: application/json' \\
  -d '{"instances":[{"sepal_length":5.1,"sepal_width":3.5,"petal_length":1.4,"petal_width":0.2}]}'` }],
      output: `# second identical request: served from Redis
{"model":"iris-classifier","version":1,"request_id":"6023dfee-ecc9-45c8-af8b-0cf0f60ed41f","latency_ms":3.06,"predictions":[{"prediction_id":3,"prediction":"setosa","probabilities":{"setosa":0.9803,"versicolor":0.0197,"virginica":0.0},"cached":true}]}`,
    },
    {
      id: 'auth',
      title: '6. Roles: admin vs client',
      body: `\`require_role("admin")\` is a dependency factory. The bootstrap admin key comes from \`ADMIN_API_KEY\`; admins create client keys (\`POST /admin/api-keys\`, key shown once, SHA-256 stored). **401** = we don’t know who you are; **403** = we know, but you may not do this. Only admins may upload artifacts — \`joblib.load\` can execute arbitrary code.`,
      output: `POST /admin/models/iris-classifier/rollback   (client key)
HTTP/1.1 403 Forbidden
{"detail":"Requires role: admin."}`,
    },
    {
      id: 'monitoring',
      title: '7. Performance tracking: logs, feedback, stats, metrics',
      body: `Ground truth usually arrives later (a loan defaults months after the prediction). \`POST /predictions/{id}/feedback\` stores it on the logged row; \`GET …/stats\` computes count, error rate, average and **p95** latency (95% of requests were faster — averages hide slow outliers), cache hit rate and live accuracy (or MAE for regression). The live accuracy is also exported as a Prometheus gauge so you can alert when it drops (a sign of data drift).`,
      output: `{"model":"iris-classifier","version":1,"predictions":3,"errors":0,"error_rate":0.0,"avg_latency_ms":551.16,"p95_latency_ms":825.21,"cache_hit_rate":0.3333,"feedback_count":2,"live_accuracy":0.5,"live_mae":null}`,
    },
    {
      id: 'compose',
      title: '8. Run the whole stack',
      body: `\`docker compose up --build\` starts PostgreSQL (with a healthcheck the API waits for), Redis, the API and Prometheus. This was brought up during verification; the outputs on this page under "Endpoints" come from that stack. The first prediction took 825 ms (cold model load + first DB connection); the cached repeat took 3 ms.`,
      code: [{ language: 'bash', code: `docker compose up --build
curl localhost:8000/ready
curl 'localhost:9090/api/v1/query?query=ml_predictions_total'` }],
      output: `{"ready":true,"checks":{"database":true,"redis":true},"models_in_memory":3}
{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"ml_predictions_total","instance":"api:8000","job":"ml-serving-platform","model":"iris-classifier","status":"ok","version":"1"},"value":[1796532487.104,"3"]}, ...]}}`,
    },
    {
      id: 'postgres',
      title: '9. Look at the prediction log in PostgreSQL',
      code: [{ language: 'bash', code: `docker compose exec postgres psql -U mlp -d mlp -c \\
  "select id, model_name, model_version, status, cached, output->>'prediction' as pred, actual from prediction_logs order by id"` }],
      body: 'Every prediction is auditable: which model version answered, whether it came from the cache, and the ground truth once known.',
      output: ` id |     model_name     | model_version | status | cached |    pred    |    actual
----+--------------------+---------------+--------+--------+------------+--------------
  1 | iris-classifier    |             1 | ok     | f      | setosa     | "setosa"
  2 | iris-classifier    |             1 | ok     | f      | virginica  | "versicolor"
  3 | iris-classifier    |             1 | ok     | t      | setosa     |
  4 | diabetes-regressor |             1 | ok     | f      | 233.8753   |
  5 | iris-classifier    |             2 | ok     | f      | versicolor |
(5 rows)`,
    },
    {
      id: 'tests',
      title: '10. Tests without any services',
      body: 'Tests train the example models once per session, copy them per test, use a temp SQLite file and fakeredis.FakeRedis() (passed into create_app). They cover roles, registry sync, upload, promote/rollback, every validation error type, Redis caching, feedback + stats, a model that crashes (500 + error logged), /metrics and /ready.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: `......................                                                   [100%]
22 passed in 1.88s`,
    },
  ],
  files: [
    { path: 'app/routers/predict.py', language: 'python', code: predictRouterPy, explanation: 'The generic endpoint: resolve → load → validate → cache → batched inference → log → metrics.' },
    { path: 'app/dynamic_schema.py', language: 'python', code: dynamicSchemaPy, explanation: 'create_model from the declared features.' },
    { path: 'app/registry.py', language: 'python', code: registryPy, explanation: 'Version numbering, upload storage, directory sync, alias resolution, promotion and rollback.' },
    { path: 'app/loader.py', language: 'python', code: loaderPy, explanation: 'Thread-safe LRU cache of loaded models + their input schemas.' },
    { path: 'app/cache.py', language: 'python', code: cachePy, explanation: 'Redis cache keyed by model, resolved version and a hash of the canonical input JSON; errors are logged, never raised.' },
    { path: 'app/routers/monitoring.py', language: 'python', code: monitoringRouterPy, explanation: 'Feedback, stats (error rate, p95, cache hit rate, live accuracy/MAE), liveness/readiness and /metrics.' },
    { path: 'app/routers/admin.py', language: 'python', code: adminRouterPy, explanation: 'Admin-only: create keys, upload (smoke-tested first), sync, promote, rollback, alias history.' },
    { path: 'app/routers/models.py', language: 'python', code: modelsRouterPy, explanation: 'List models, version metadata, published JSON Schema; VersionRef path pattern (number or "production").' },
    { path: 'app/auth.py', language: 'python', code: authPy, explanation: 'API keys, bootstrap admin, require_role() dependency factory.' },
    { path: 'app/models.py', language: 'python', code: modelsPy, explanation: 'All tables; JSON columns work on PostgreSQL and SQLite.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'FeatureSpec/ModelMetadata (the artifact contract) and API models.' },
    { path: 'app/metrics.py', language: 'python', code: metricsPy, explanation: 'Prometheus metric definitions.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'App factory; accepts an injected Redis client (fakeredis in tests).' },
    { path: 'app/db.py', language: 'python', code: dbPy, explanation: 'Engine with pool_pre_ping and the session dependency.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Settings from env vars.' },
    { path: 'train_models.py', language: 'python', code: trainModelsPy, explanation: 'Training code producing versioned artifacts + metadata contracts.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Session-trained models, per-test copies, SQLite, fakeredis, client key fixture.' },
    { path: 'tests/test_auth_and_registry.py', language: 'python', code: testRegistryPy, explanation: 'Roles, startup sync, metadata, promote/rollback, upload paths.' },
    { path: 'tests/test_predictions.py', language: 'python', code: testPredictionsPy, explanation: 'Predictions, validation, caching, feedback/stats, failures, metrics, readiness, dynamic schemas.' },
    { path: 'docker-compose.yml', language: 'yaml', code: compose, explanation: 'api + postgres (healthcheck) + redis + prometheus, with volumes.' },
    { path: 'monitoring/prometheus.yml', language: 'yaml', code: prometheusYml, explanation: 'Scrape config targeting the api service.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Bakes demo models into the image; one worker per container (metrics are per process).' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Dependencies incl. psycopg, redis, prometheus-client and fakeredis.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'Settings for the compose stack.' },
    { path: 'README.md', language: 'text', code: readme, explanation: 'Overview, quick start and honest scope.' },
  ],
  endpoints: [
    { method: 'POST', path: '/admin/api-keys', description: 'Admin creates a client (or admin) key; shown once.', auth: true, request: `{"name": "web-app", "role": "client"}`, response: `{"name":"web-app","role":"client","api_key":"mlp-client-JTZS7jUN1C3rfy8x_hgFBfgff15kPVRh"}` },
    { method: 'GET', path: '/models', description: 'All models, their versions and the production version.', auth: true, response: `[{"name":"diabetes-regressor","versions":[1],"production":1},{"name":"iris-classifier","versions":[1,2,3],"production":1}]` },
    { method: 'POST', path: '/models/{name}/versions/{version|production}/predict', description: 'Generic prediction for any registered model.', auth: true, request: `{"instances":[{"sepal_length":5.1,"sepal_width":3.5,"petal_length":1.4,"petal_width":0.2},{"sepal_length":6.9,"sepal_width":3.1,"petal_length":5.4,"petal_width":2.1}]}`, response: `{"model":"iris-classifier","version":1,"request_id":"6ba6d63e-ad12-4581-9fab-13a78b787f03","latency_ms":825.21,"predictions":[{"prediction_id":1,"prediction":"setosa","probabilities":{"setosa":0.9803,"versicolor":0.0197,"virginica":0.0},"cached":false},{"prediction_id":2,"prediction":"virginica","probabilities":{"setosa":0.0002,"versicolor":0.0995,"virginica":0.9003},"cached":false}]}` },
    { method: 'POST', path: '/models/diabetes-regressor/versions/1/predict', description: 'Regression model, pinned version.', auth: true, request: `{"instances":[{"age":50,"sex":1,"bmi":32.1,"bp":101,"s1":157,"s2":93.2,"s3":38,"s4":4,"s5":4.86,"s6":87}]}`, response: `{"model":"diabetes-regressor","version":1,"request_id":"6d987bee-2e8a-4601-bfee-f22bc3f35ffb","latency_ms":8.3,"predictions":[{"prediction_id":4,"prediction":233.8753,"probabilities":null,"cached":false}]}` },
    { method: 'GET', path: '/models/{name}/versions/{version}/schema', description: 'JSON Schema of one instance (built at runtime).', auth: true, response: `{"additionalProperties":false,"properties":{"sepal_length":{"description":"sepal length in cm","maximum":10.0,"minimum":0.0,"title":"Sepal Length","type":"number"}, ...},"required":["sepal_length","sepal_width","petal_length","petal_width"],"title":"IrisClassifierV1Input","type":"object"}` },
    { method: 'POST', path: '/admin/models', description: 'Upload artifact (file) + metadata (form field, JSON). Becomes the next version; not production until promoted.', auth: true, request: 'curl -H "X-API-Key: $ADMIN_KEY" -F "artifact=@model.joblib" -F "metadata=<metadata.json" localhost:8000/admin/models', response: `{"name":"iris-classifier","version":3,"task":"classification","aliases":[],"created_at":"2026-12-06T04:47:51.076342Z","metadata":{...}}` },
    { method: 'PUT', path: '/admin/models/{name}/aliases/production', description: 'Promote a version.', auth: true, request: `{"version": 2}`, response: `{"name":"iris-classifier","alias":"production","version":2,"previous_version":1}` },
    { method: 'POST', path: '/admin/models/{name}/rollback', description: 'Production back to the previous version.', auth: true, response: `{"name":"iris-classifier","alias":"production","version":1,"previous_version":2}` },
    { method: 'POST', path: '/predictions/{id}/feedback', description: 'Record the ground truth for a logged prediction.', auth: true, request: `{"actual": "versicolor"}`, response: `{"prediction_id":2,"prediction":"virginica","actual":"versicolor","correct":false}` },
    { method: 'GET', path: '/models/{name}/versions/{version}/stats', description: 'Live performance of one version.', auth: true, response: `{"model":"iris-classifier","version":1,"predictions":3,"errors":0,"error_rate":0.0,"avg_latency_ms":551.16,"p95_latency_ms":825.21,"cache_hit_rate":0.3333,"feedback_count":2,"live_accuracy":0.5,"live_mae":null}` },
    { method: 'GET', path: '/metrics', description: 'Prometheus text format (restrict to the internal network in production).', response: `ml_predictions_total{model="iris-classifier",status="ok",version="1"} 3.0
ml_predictions_total{model="iris-classifier",status="invalid",version="1"} 1.0
ml_predictions_total{model="diabetes-regressor",status="ok",version="1"} 1.0
ml_predictions_total{model="iris-classifier",status="ok",version="2"} 1.0
ml_prediction_latency_seconds_bucket{le="0.025",model="iris-classifier",version="1"} 1.0
...` },
    { method: 'GET', path: '/ready', description: 'Readiness: database + Redis reachable (503 otherwise).', response: `{"ready":true,"checks":{"database":true,"redis":true},"models_in_memory":3}` },
    { method: 'GET', path: '/health', description: 'Liveness.', response: `{"status":"ok"}` },
  ],
  testing: `\`\`\`bash
pytest -v
\`\`\`

\`\`\`text
tests/test_auth_and_registry.py::test_auth_is_required PASSED
tests/test_auth_and_registry.py::test_clients_cannot_use_admin_endpoints PASSED
tests/test_auth_and_registry.py::test_models_are_registered_from_directory_at_startup PASSED
tests/test_auth_and_registry.py::test_version_metadata_and_aliases PASSED
tests/test_auth_and_registry.py::test_promote_and_rollback PASSED
tests/test_auth_and_registry.py::test_promoting_unknown_version_is_404 PASSED
tests/test_auth_and_registry.py::test_upload_new_version PASSED
tests/test_auth_and_registry.py::test_upload_rejects_bad_metadata_and_bad_artifact PASSED
tests/test_predictions.py::test_classification_prediction_with_probabilities PASSED
tests/test_predictions.py::test_regression_prediction PASSED
tests/test_predictions.py::test_inputs_are_validated_against_the_models_schema[instance0-missing-petal_width] PASSED
tests/test_predictions.py::test_inputs_are_validated_against_the_models_schema[instance1-greater_than_equal-petal_width] PASSED
tests/test_predictions.py::test_inputs_are_validated_against_the_models_schema[instance2-float_parsing-petal_width] PASSED
tests/test_predictions.py::test_inputs_are_validated_against_the_models_schema[instance3-extra_forbidden-colour] PASSED
tests/test_predictions.py::test_batch_limit_and_unknown_model PASSED
tests/test_predictions.py::test_second_identical_request_is_served_from_redis PASSED
tests/test_predictions.py::test_feedback_and_live_stats PASSED
tests/test_predictions.py::test_model_failure_is_logged_as_error PASSED
tests/test_predictions.py::test_metrics_endpoint_exposes_prometheus_text PASSED
tests/test_predictions.py::test_health_and_ready PASSED
tests/test_predictions.py::test_dynamic_schema_supports_categories_and_optional_fields PASSED
tests/test_predictions.py::test_schema_endpoint_publishes_the_dynamic_input_schema PASSED
============================== 22 passed in 1.76s ==============================
\`\`\`

In addition to the unit/integration tests, the full Docker Compose stack (PostgreSQL 17, Redis 7, Prometheus) was started and exercised manually; Prometheus successfully scraped the API.`,
  commonErrors: [
    { mistake: 'sqlalchemy.exc.NoSuchModuleError: Can\'t load plugin: sqlalchemy.dialects:postgres', why: 'The URL starts with postgres:// (Heroku-style) or the driver part is missing.', fix: 'Use postgresql+psycopg://user:pass@host:5432/db and install psycopg[binary].' },
    { mistake: 'API container crashes at start: connection refused to postgres', why: 'The API started before PostgreSQL accepted connections.', fix: 'Add a pg_isready healthcheck and depends_on: condition: service_healthy (as in docker-compose.yml).' },
    { mistake: 'Old predictions returned after promoting a new version', why: 'Cache keys used the alias ("production") instead of the resolved version number.', fix: 'Resolve the alias first and put the concrete version into the key.' },
    { mistake: 'Prometheus counters jump around or reset between scrapes', why: 'Several Uvicorn workers in one container each keep their own counters.', fix: 'One worker per container and scale with more containers, or configure prometheus_client multiprocess mode (PROMETHEUS_MULTIPROC_DIR).' },
    { mistake: 'Duplicated timeseries in CollectorRegistry', why: 'Metrics were defined inside a function that runs more than once (e.g. inside create_app).', fix: 'Define metrics once at module level (app/metrics.py).' },
    { mistake: 'Model predicts nonsense after re-training', why: 'Column order or names in metadata.json don’t match what the model was trained with.', fix: 'Generate metadata from the same feature list used for training (train_models.py) and train on DataFrames with named columns.' },
    { mistake: 'Prometheus target is DOWN with "connection refused" to localhost:8000', why: 'Inside the Prometheus container, localhost is Prometheus itself.', fix: 'Target the compose service name: api:8000.' },
    { mistake: 'Uploading a model from an untrusted source', why: 'joblib/pickle files can execute arbitrary code when loaded.', fix: 'Only admins upload; in high-security settings prefer formats like ONNX or skops and scan artifacts.' },
  ],
  deployment: `**Local full stack (verified)**

\`\`\`bash
docker compose up --build
# API http://localhost:8000/docs  ·  Prometheus http://localhost:9090
\`\`\`

**Cloud deployment notes**

- **Containers:** run the API image on Render, Railway, Google Cloud Run, AWS ECS/Fargate or Azure Container Apps. Scale by adding instances; all shared state is in PostgreSQL/Redis.
- **PostgreSQL:** use a managed database (Render/Railway Postgres, AWS RDS, Cloud SQL, Neon…). Set \`DATABASE_URL=postgresql+psycopg://...\` as a secret. Replace \`create_all()\` with Alembic migrations run on deploy.
- **Redis:** managed Redis (Upstash, Redis Cloud, ElastiCache, Memorystore). Set \`REDIS_URL\`. The platform keeps working (slower) if Redis is down.
- **Artifacts:** don’t bake models into the image for real use — store them in object storage (S3/GCS) or a persistent volume and register them via \`/admin/models\`.
- **Monitoring:** Grafana Cloud or a self-hosted Prometheus + Grafana; alert on error rate, p95 latency and \`ml_live_accuracy\`. Keep \`/metrics\` on the private network.
- **Secrets:** \`ADMIN_API_KEY\` and the DB password come from the platform’s secret manager, never from the repository.

Managed PostgreSQL + Redis + container hosting usually costs more than a single free-tier app — check current pricing.`,
  sourcePath: 'examples/ml/ml-serving-platform',
  scopeNote:
    'Fully implemented: registry, versions, aliases/rollback, dynamic validation, roles, Redis caching, PostgreSQL logging, feedback-based live accuracy, stats and Prometheus metrics. Verified by 22 tests (SQLite + fakeredis) AND by running the complete Docker Compose stack (postgres:17, redis:7, Prometheus) — the endpoint outputs on this page come from that run. Simplifications: example models are tiny scikit-learn models on bundled datasets; the loader assumes joblib objects with predict/predict_proba that accept a DataFrame (other frameworks need their own loader); stats are computed in Python from log rows (use SQL aggregates or a metrics store at scale); tables use create_all (use Alembic); there is no Grafana dashboard or web UI.',
};

export default project;
