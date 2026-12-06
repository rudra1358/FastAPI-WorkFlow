"""Generate a SYNTHETIC loan-application dataset (fake people, fixed seed).

It is deliberately a bit dirty, like real exports:
  - missing values (employment_years, credit_score, home_ownership)
  - inconsistent text ("Salaried", " salaried ", "SALARIED")
  - impossible values (age 199, negative income)
  - duplicated rows

Usage:  python data/generate_data.py   ->  data/loan_applications.csv
"""
from pathlib import Path

import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parent / "loan_applications.csv"


def generate(n_rows: int = 5000, seed: int = 2024) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    age = rng.integers(21, 70, n_rows)
    employment_type = rng.choice(["salaried", "self_employed", "unemployed", "retired"],
                                 n_rows, p=[0.62, 0.22, 0.08, 0.08])
    income = np.round(rng.lognormal(10.9, 0.45, n_rows), -2)
    income = np.where(employment_type == "unemployed", income * 0.35, income).round(-2)
    employment_years = np.clip(np.round(rng.uniform(0, age - 20), 1), 0, 45)
    credit_score = np.clip(np.round(rng.normal(670, 75, n_rows)), 300, 850)
    loan_amount = np.round(rng.lognormal(9.6, 0.6, n_rows), -2)
    loan_term = rng.choice([12, 24, 36, 48, 60], n_rows)
    purpose = rng.choice(["car", "home_improvement", "education", "debt_consolidation", "business"],
                         n_rows, p=[0.3, 0.2, 0.15, 0.25, 0.1])
    home = rng.choice(["rent", "own", "mortgage"], n_rows, p=[0.45, 0.2, 0.35])
    monthly_debt = np.round(rng.gamma(2.0, 250, n_rows), 0)
    previous_defaults = rng.choice([0, 1, 2, 3], n_rows, p=[0.8, 0.13, 0.05, 0.02])

    # Hidden approval logic
    dti = (monthly_debt * 12 + loan_amount / (loan_term / 12)) / income
    logit = (
        0.3
        + 0.012 * (credit_score - 650)
        - 3.5 * (dti - 0.35)
        - 0.9 * previous_defaults
        + 0.03 * employment_years
        - 1.5 * (employment_type == "unemployed")
        + 0.3 * (home == "own")
        - 0.4 * (purpose == "business")
        + rng.normal(0, 0.6, n_rows)
    )
    approved = (rng.random(n_rows) < 1 / (1 + np.exp(-logit))).astype(int)

    df = pd.DataFrame({
        "applicant_id": [f"A{100000 + i}" for i in range(n_rows)],
        "age": age.astype(float), "annual_income": income, "employment_type": employment_type,
        "employment_years": employment_years, "credit_score": credit_score,
        "loan_amount": loan_amount, "loan_term_months": loan_term, "loan_purpose": purpose,
        "home_ownership": home, "monthly_debt": monthly_debt,
        "previous_defaults": previous_defaults, "approved": approved,
    })

    # ---- make it dirty ----
    df.loc[rng.random(n_rows) < 0.08, "employment_years"] = np.nan
    df.loc[rng.random(n_rows) < 0.10, "credit_score"] = np.nan     # no credit history
    df.loc[rng.random(n_rows) < 0.03, "home_ownership"] = np.nan
    messy = rng.random(n_rows) < 0.15
    df.loc[messy, "employment_type"] = [
        rng.choice([s.title(), f" {s} ", s.upper()]) for s in df.loc[messy, "employment_type"]]
    df.loc[rng.choice(n_rows, 6, replace=False), "age"] = [199, 250, -1, 0, 7, 150]
    df.loc[rng.choice(n_rows, 4, replace=False), "annual_income"] = [-5000, -1, 0, -42000]
    duplicates = df.sample(60, random_state=seed)
    return pd.concat([df, duplicates]).sample(frac=1, random_state=seed).reset_index(drop=True)


if __name__ == "__main__":
    df = generate()
    df.to_csv(OUT, index=False)
    print(f"wrote {len(df)} rows to {OUT}")
