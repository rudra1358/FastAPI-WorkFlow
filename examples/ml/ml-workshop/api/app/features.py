"""Feature engineering used INSIDE the saved pipeline.

It lives in the API package (app.features) because the pickled pipeline stores
only a reference to "app.features.add_loan_features". The notebook imports it
from here, so training and serving run exactly the same code.
"""
import pandas as pd

ENGINEERED = ["loan_to_income", "monthly_payment", "debt_to_income"]


def add_loan_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    # Simple (interest-free) monthly instalment - good enough as a signal
    df["monthly_payment"] = df["loan_amount"] / df["loan_term_months"]
    df["loan_to_income"] = df["loan_amount"] / df["annual_income"]
    # Share of yearly income that goes to all debts incl. this loan
    df["debt_to_income"] = (df["monthly_debt"] + df["monthly_payment"]) * 12 / df["annual_income"]
    return df
