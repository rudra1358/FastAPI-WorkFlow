"""SYNTHETIC heart-risk data (fake patients, fixed seed).

The relationships are loosely inspired by well-known cardiovascular risk factors
(age, blood pressure, cholesterol, smoking, diabetes), but the numbers are invented.
This dataset must NOT be used for any medical purpose.
"""
import numpy as np
import pandas as pd

NUMERIC = ["age", "systolic_bp", "diastolic_bp", "total_cholesterol", "hdl_cholesterol",
           "resting_heart_rate", "bmi", "fasting_glucose"]
BOOLEAN = ["smoker", "diabetes", "physically_active"]
CATEGORICAL = ["sex"]
FEATURES = NUMERIC + BOOLEAN + CATEGORICAL
TARGET = "cardio_event_10y"


def make_patients(n_rows: int = 8000, seed: int = 21) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    age = rng.integers(25, 86, n_rows)
    sex = rng.choice(["female", "male"], n_rows)
    systolic = np.round(rng.normal(105 + 0.45 * age, 15)).clip(85, 220)
    diastolic = np.round(systolic * rng.uniform(0.55, 0.72, n_rows)).clip(50, 130)
    total_chol = np.round(rng.normal(195, 38, n_rows)).clip(110, 380)
    hdl = np.round(rng.normal(52, 13, n_rows) + (sex == "female") * 8).clip(20, 110)
    hr = np.round(rng.normal(72, 11, n_rows)).clip(40, 140)
    bmi = np.round(rng.normal(27, 5, n_rows), 1).clip(16, 55)
    diabetes = rng.random(n_rows) < 0.04 + 0.002 * (age - 25) + 0.01 * (bmi > 30)
    glucose = np.round(np.where(diabetes, rng.normal(150, 35, n_rows), rng.normal(92, 11, n_rows))).clip(60, 350)
    smoker = rng.random(n_rows) < 0.18
    active = rng.random(n_rows) < 0.45

    logit = (
        -7.2
        + 0.075 * age
        + 0.6 * (sex == "male")
        + 0.018 * (systolic - 120)
        + 0.006 * (total_chol - 200)
        - 0.025 * (hdl - 50)
        + 0.7 * smoker
        + 0.8 * diabetes
        + 0.03 * (bmi - 25)
        - 0.35 * active
        + 0.01 * (hr - 70)
        + rng.normal(0, 0.4, n_rows)
    )
    event = rng.random(n_rows) < 1 / (1 + np.exp(-logit))

    return pd.DataFrame({
        "age": age, "systolic_bp": systolic, "diastolic_bp": diastolic,
        "total_cholesterol": total_chol, "hdl_cholesterol": hdl, "resting_heart_rate": hr,
        "bmi": bmi, "fasting_glucose": glucose, "smoker": smoker, "diabetes": diabetes,
        "physically_active": active, "sex": sex, TARGET: event.astype(int),
    })


if __name__ == "__main__":
    df = make_patients()
    print(df.head())
    print(f"event rate: {df[TARGET].mean():.3f}")
