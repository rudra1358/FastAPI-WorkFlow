# Customer Churn Prediction API (Intermediate)

Predict which telecom customers are likely to leave ("churn"), label them **low / medium / high**
risk, store every prediction in SQLite and show a live dashboard.

> Data is **synthetic** (`data.py`, 6,000 customers, seed 3, ~26% churn).

## Key ideas

- **OneHotEncoder inside a ColumnTransformer**: 9 input columns become 16 model columns
  (`contract=month_to_month` -> `cat__contract_month_to_month = 1`). The encoder is saved inside
  the pipeline, so the API sends plain strings like `"two_year"`.
- **Probabilities -> risk levels**: `< 0.30` low, `0.30-0.60` medium, `>= 0.60` high.
  Thresholds are stored in `metadata.json`; `risk.py` is shared by training and serving.
- **Do the bands mean something?** On the test set, customers labelled *high* really churned
  71.6% of the time, *low* only 13.0%.

Real `python train.py` output:

```text
rows=6000  churn rate=0.262
5-fold CV ROC-AUC: {'logistic_regression': 0.8364, 'gradient_boosting': 0.8304}
9 input columns -> 16 model columns after one-hot encoding:
  num__tenure_months, num__monthly_charges, num__num_support_tickets, bool__senior_citizen, bool__tech_support, bool__paperless_billing, cat__contract_month_to_month, cat__contract_one_year, cat__contract_two_year, cat__payment_method_bank_transfer, cat__payment_method_credit_card, cat__payment_method_electronic_check, cat__payment_method_mailed_check, cat__internet_service_dsl, cat__internet_service_fiber_optic, cat__internet_service_none
Best: logistic_regression  test ROC-AUC=0.8108
Risk bands on the test set:
        customers  actual_churn_rate
band
low           986              0.130
medium        331              0.402
high          183              0.716
Saved to models/churn/1.0.0
```

## Run

```powershell
python -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train.py
fastapi dev app/main.py
python -m http.server 5500 --directory frontend   # dashboard at http://localhost:5500
pytest -q
```

## Endpoints

| Method | Path                                   | Purpose                                     |
|--------|----------------------------------------|---------------------------------------------|
| POST   | `/predict`                             | one customer -> probability, risk, action   |
| POST   | `/predict/batch`                       | many customers in one call (max 500)        |
| GET    | `/predictions?risk=high`               | stored predictions, newest first            |
| GET    | `/customers/{customer_id}/predictions` | history of one customer (404 if none)       |
| GET    | `/dashboard/summary`                   | counts per risk level + top-risk customers  |
| GET    | `/model/info`, `/health`               | metadata / status                           |
