"""Synthetic card transactions with ~1.5% fraud (fake data, fixed seed).

We first decide which rows are fraud, then draw each column from a
"legit" or a "fraud" distribution. The distributions OVERLAP on purpose:
some fraud looks normal and some normal purchases look suspicious, so no
model can be perfect - just like real life.
"""
import numpy as np
import pandas as pd

CATEGORIES = ["grocery", "restaurants", "fuel", "fashion", "electronics", "travel", "online_gaming"]
NUMERIC = ["amount", "hour", "distance_from_home_km", "txn_count_last_24h", "account_age_days"]
BOOLEAN = ["is_foreign", "card_present"]
CATEGORICAL = ["merchant_category"]
FEATURES = NUMERIC + BOOLEAN + CATEGORICAL
TARGET = "is_fraud"
FRAUD_RATE = 0.015


def make_transactions(n_rows: int = 50_000, seed: int = 11) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    fraud = rng.random(n_rows) < FRAUD_RATE

    def pick(legit, fraudulent):
        """Use the fraud value where fraud is True, else the legit value."""
        return np.where(fraud, fraudulent, legit)

    category = pick(
        rng.choice(CATEGORIES, n_rows, p=[0.30, 0.22, 0.15, 0.13, 0.10, 0.06, 0.04]),
        rng.choice(CATEGORIES, n_rows, p=[0.08, 0.07, 0.05, 0.10, 0.30, 0.20, 0.20]),
    )
    amount = np.round(pick(rng.lognormal(3.6, 1.0, n_rows), rng.lognormal(4.8, 1.1, n_rows)), 2)
    night_hour = rng.integers(0, 6, n_rows)
    hour = pick(rng.integers(0, 24, n_rows),
                np.where(rng.random(n_rows) < 0.5, night_hour, rng.integers(0, 24, n_rows)))
    is_foreign = pick(rng.random(n_rows) < 0.06, rng.random(n_rows) < 0.35)
    card_present = pick(rng.random(n_rows) < 0.65, rng.random(n_rows) < 0.25)
    distance = np.round(
        pick(rng.exponential(12, n_rows), rng.exponential(60, n_rows))
        + is_foreign * rng.uniform(300, 5000, n_rows), 1)
    txn_24h = pick(rng.poisson(3, n_rows), rng.poisson(6, n_rows))
    account_age = pick(rng.integers(30, 3650, n_rows),
                       np.where(rng.random(n_rows) < 0.4, rng.integers(1, 60, n_rows),
                                rng.integers(30, 3650, n_rows)))

    return pd.DataFrame({
        "amount": amount, "hour": hour, "distance_from_home_km": distance,
        "txn_count_last_24h": txn_24h, "account_age_days": account_age,
        "is_foreign": is_foreign, "card_present": card_present,
        "merchant_category": category, TARGET: fraud.astype(int),
    })


if __name__ == "__main__":
    df = make_transactions()
    print(df.head())
    print(f"fraud rate: {df[TARGET].mean():.4f}  ({df[TARGET].sum()} of {len(df)})")
