# Student Performance API (Beginner)

Predict a student's **final exam score (0-100)** from study habits, then serve the model with FastAPI.

> The data is **synthetic**: `data.py` generates 1,000 fake but realistic students with a fixed
> random seed (42). The numbers are for learning, not for judging real students.

## Training vs. serving - two separate jobs

| Training (offline, run once)                   | Serving (online, runs all day)                   |
|------------------------------------------------|--------------------------------------------------|
| `data.py`, `train.py`                          | `app/` (FastAPI)                                 |
| creates `models/student_score/1.0.0/`          | only **loads** `model.joblib` + `metadata.json`  |
| needs the dataset                              | never sees the dataset                           |

## Quick start (Windows PowerShell)

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

python train.py                      # 1. train + save the model
fastapi dev app/main.py              # 2. start the API  -> http://127.0.0.1:8000/docs
python -m http.server 5500 --directory frontend   # 3. (new terminal) open http://localhost:5500
pytest -q                            # 4. run the tests (they train their own small model)
```

Real `train.py` output:

```text
baseline_mean      {'mae': 9.247, 'rmse': 11.278, 'r2': -0.001}
linear_regression  {'mae': 3.451, 'rmse': 4.379, 'r2': 0.849}
random_forest      {'mae': 4.065, 'rmse': 4.999, 'r2': 0.803}
Best model: linear_regression -> saved to models/student_score/1.0.0
```

The baseline always predicts the average score; any useful model must beat its MAE of 9.2 points.

## Endpoints

| Method | Path          | What it does                                  |
|--------|---------------|-----------------------------------------------|
| GET    | `/health`     | Is the API up and the model loaded?           |
| GET    | `/model/info` | Features, algorithm, test metrics             |
| POST   | `/predict`    | Predict the final score for one student       |

```bash
curl -X POST http://127.0.0.1:8000/predict -H "Content-Type: application/json" \
  -d '{"study_hours_per_week":15,"attendance_percent":90,"previous_score":70,"sleep_hours":7.5,"tutoring_sessions_per_month":2,"extracurricular":true}'
# {"predicted_score":74.8,"raw_prediction":74.8,"was_clipped":false,"model_version":"1.0.0"}
```

## Docker

```bash
python train.py                               # the image copies models/
docker build -t student-api .
docker run -p 8000:8000 student-api
```

## Configuration (environment variables)

- `MODEL_DIR` - folder with `model.joblib` + `metadata.json` (default `models/student_score/1.0.0`)
- `CORS_ORIGINS` - JSON list of allowed frontend origins, e.g. `'["https://my-site.netlify.app"]'`
