# Fraud Detection API (Intermediate)

Real-time fraud scoring on **synthetic** card transactions (50,000 rows, ~1.5% fraud, generated
by `data.py` with seed 11). Every prediction is logged as JSON and stored in SQLite; a small
dashboard polls monitoring statistics.

## Why accuracy is misleading here

Real `python train.py` output:

```text
rows: train=30000 val=10000 test=10000  fraud rate=0.0149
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
```

A model that **never** says "fraud" is 98.51% accurate and useless. Our model is 98.62% accurate
- almost the same number - but it catches 117 of 149 frauds. Use **precision**, **recall** and
**PR-AUC** for rare-event problems.

- **False positive** (FP): a legitimate purchase is blocked -> annoyed customer, support call.
- **False negative** (FN): a fraud is approved -> money lost.
- Lower threshold -> fewer FN, more FP. The business picks the trade-off; here: "catch >= 80% of
  fraud on validation data". The chosen threshold is stored in `metadata.json` and can be
  overridden with the `FRAUD_THRESHOLD` environment variable without retraining.

## Run

```powershell
python -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train.py
fastapi dev app/main.py                          # http://127.0.0.1:8000/docs
python -m http.server 5500 --directory frontend  # index.html + dashboard.html
pytest -q
```

Or with Docker Compose (history kept in a named volume):

```bash
python train.py
docker compose up --build
```

## Endpoints

| Method | Path                | Purpose                                         |
|--------|---------------------|-------------------------------------------------|
| GET    | `/health`           | status, model version, active threshold         |
| GET    | `/model/info`       | features, threshold rule, test metrics          |
| POST   | `/predict`          | score one transaction, store it, log it         |
| GET    | `/predictions`      | history (`limit`, `offset`, `only_fraud`)       |
| GET    | `/monitoring/stats` | counts, fraud rate, avg probability, alerts     |
