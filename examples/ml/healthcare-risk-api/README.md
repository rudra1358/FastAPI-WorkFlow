# Heart Risk Decision-Support API (Intermediate -> Advanced)

> **DISCLAIMER: predictions are decision-support estimates from a model trained on SYNTHETIC
> data. They are NOT medical diagnoses and must not replace assessment by a qualified clinician.**
> This project is an educational demo of ML API engineering, not a medical device.

Synthetic patients (`data.py`, 8,000 rows, seed 21, ~15% "10-year cardiovascular event") ->
logistic regression -> FastAPI with strict physiological validation, per-user API keys and
per-user prediction history. Every response carries the disclaimer.

Real `python train.py` output:

```text
patients=8000  10-year event rate=0.148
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
Saved to models/heart_risk/1.0.0
```

## Run

```powershell
python -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train.py
python manage.py create-user alice        # prints an API key ONCE - copy it
fastapi dev app/main.py                   # /docs -> "Authorize" -> paste the key
python -m http.server 5500 --directory frontend
pytest -q
```

## Security notes

- API keys are random (`secrets.token_urlsafe(32)`) and stored only as SHA-256 hashes.
- `/me/predictions` filters by the authenticated user's id: users never see others' history.
- Store a pseudonymous `patient_ref`, never names. Health data is sensitive (GDPR/HIPAA-style
  rules apply in real systems): use HTTPS, encryption at rest, access logs, retention limits.
- For real users with passwords, use OAuth2 + JWT (PyJWT) and argon2 (pwdlib) instead.

## Endpoints

| Method | Path              | Auth | Purpose                                 |
|--------|-------------------|------|-----------------------------------------|
| GET    | `/health`         | no   | liveness                                |
| GET    | `/model/info`     | no   | metrics, intended use, disclaimer       |
| GET    | `/me`             | yes  | who am I                                |
| POST   | `/predict`        | yes  | risk probability + category + disclaimer|
| GET    | `/me/predictions` | yes  | my prediction history                   |
