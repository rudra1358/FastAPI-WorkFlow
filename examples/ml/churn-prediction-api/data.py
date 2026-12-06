"""Synthetic telecom customers (fake data, fixed seed) for churn prediction."""
import numpy as np
import pandas as pd

CONTRACTS = ["month_to_month", "one_year", "two_year"]
PAYMENT_METHODS = ["electronic_check", "credit_card", "bank_transfer", "mailed_check"]
INTERNET = ["dsl", "fiber_optic", "none"]

NUMERIC = ["tenure_months", "monthly_charges", "num_support_tickets"]
BOOLEAN = ["senior_citizen", "tech_support", "paperless_billing"]
CATEGORICAL = ["contract", "payment_method", "internet_service"]
FEATURES = NUMERIC + BOOLEAN + CATEGORICAL
TARGET = "churned"


def make_customers(n_rows: int = 6000, seed: int = 3) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    contract = rng.choice(CONTRACTS, n_rows, p=[0.55, 0.25, 0.20])
    payment = rng.choice(PAYMENT_METHODS, n_rows, p=[0.35, 0.22, 0.22, 0.21])
    internet = rng.choice(INTERNET, n_rows, p=[0.35, 0.45, 0.20])
    tenure = rng.integers(0, 73, n_rows)
    base_charge = pd.Series(internet).map({"dsl": 55, "fiber_optic": 85, "none": 25}).to_numpy()
    monthly = np.round(base_charge + rng.normal(0, 12, n_rows), 2).clip(18, 120)
    tickets = rng.poisson(1.2, n_rows)
    senior = rng.random(n_rows) < 0.16
    tech_support = rng.random(n_rows) < 0.35
    paperless = rng.random(n_rows) < 0.6

    # Hidden churn logic (the model must learn it from data)
    logit = (
        -1.6
        + pd.Series(contract).map({"month_to_month": 1.3, "one_year": -0.4, "two_year": -1.6}).to_numpy()
        + 0.8 * (payment == "electronic_check")
        + 0.6 * (internet == "fiber_optic")
        - 0.035 * tenure
        + 0.015 * (monthly - 65)
        + 0.35 * tickets
        + 0.4 * senior
        - 0.6 * tech_support
        + 0.3 * paperless
        + rng.normal(0, 0.5, n_rows)
    )
    churned = rng.random(n_rows) < 1 / (1 + np.exp(-logit))

    return pd.DataFrame({
        "tenure_months": tenure, "monthly_charges": monthly, "num_support_tickets": tickets,
        "senior_citizen": senior, "tech_support": tech_support, "paperless_billing": paperless,
        "contract": contract, "payment_method": payment, "internet_service": internet,
        TARGET: churned.astype(int),
    })


if __name__ == "__main__":
    df = make_customers()
    print(df.head())
    print(f"churn rate: {df[TARGET].mean():.3f}")
    print(df.groupby("contract")[TARGET].mean().round(3))
