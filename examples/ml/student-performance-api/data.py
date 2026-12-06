"""Synthetic (fake but realistic) student data.

There is no real dataset here: we generate one with a FIXED random seed so that
everybody who runs this file gets exactly the same rows.
"""
import numpy as np
import pandas as pd

FEATURES = [
    "study_hours_per_week",
    "attendance_percent",
    "previous_score",
    "sleep_hours",
    "tutoring_sessions_per_month",
    "extracurricular",
]
TARGET = "final_score"


def make_student_data(n_rows: int = 1000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    study = rng.uniform(0, 30, n_rows).round(1)
    attendance = rng.uniform(50, 100, n_rows).round(1)
    previous = rng.normal(65, 12, n_rows).clip(20, 100).round(0)
    sleep = rng.normal(7, 1.2, n_rows).clip(3, 11).round(1)
    tutoring = rng.integers(0, 9, n_rows)
    extracurricular = rng.random(n_rows) < 0.4

    # The "true" relationship we want the model to discover (+ random noise).
    # Sleep helps up to ~8 hours, then stops helping (a small non-linear effect).
    score = (
        5
        + 0.9 * study
        + 0.25 * attendance
        + 0.45 * previous
        - 1.5 * np.abs(sleep - 8)
        + 0.8 * tutoring
        + 2.0 * extracurricular
        + rng.normal(0, 4, n_rows)
    ).clip(0, 100).round(1)

    return pd.DataFrame(
        {
            "study_hours_per_week": study,
            "attendance_percent": attendance,
            "previous_score": previous,
            "sleep_hours": sleep,
            "tutoring_sessions_per_month": tutoring,
            "extracurricular": extracurricular,
            TARGET: score,
        }
    )


if __name__ == "__main__":
    df = make_student_data()
    print(df.head())
    print(df.describe().round(2))
