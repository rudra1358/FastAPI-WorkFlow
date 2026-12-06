# ML Serving Platform

One FastAPI service that serves **many models and versions** behind a generic endpoint:

```
POST /models/{name}/versions/{version|production}/predict
```

- Register models from a `models/<name>/<version>/` folder (at startup or `POST /admin/models/sync`)
  or by uploading an artifact + `metadata.json` (`POST /admin/models`, admin only)
- Each model declares its feature schema; the platform builds a Pydantic model at runtime
  (`create_model`) and validates every instance (422 with the exact instance/field)
- `production` alias, promotion and rollback with full alias history
- LRU in-memory model cache, Redis prediction cache
- API keys with roles (`admin`, `client`)
- Every prediction logged to PostgreSQL; feedback endpoint stores the ground truth;
  per-version stats (count, error rate, avg/p95 latency, cache hit rate, live accuracy/MAE)
- Prometheus metrics at `/metrics`, `/health` and `/ready` probes
- Docker Compose: api + PostgreSQL + Redis + Prometheus

## Run locally (SQLite, no Redis)

```bash
python -m venv .venv
.venv\Scripts\activate                 # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python train_models.py                  # writes models/iris-classifier/{1,2} and models/diabetes-regressor/1
fastapi dev app/main.py                 # http://127.0.0.1:8000/docs  (admin key: change-me-admin-key)
pytest -q                               # SQLite + fakeredis, no services needed
```

## Full stack

```bash
docker compose up --build
# API http://localhost:8000/docs   Prometheus http://localhost:9090
```

## Honest scope

- Example models are tiny scikit-learn models on bundled datasets (iris, diabetes).
  The platform only assumes "a joblib object with predict()/predict_proba() that accepts a DataFrame
  with the declared columns"; other frameworks need their own loader.
- `joblib.load` can execute code: only trusted admins may upload artifacts.
- Tables are created with `create_all()`; use Alembic migrations for a real deployment.
