"""Synthetic housing data (fake but realistic), generated with a fixed seed."""
import numpy as np
import pandas as pd

from features import NEIGHBORHOODS, RAW_FEATURES

TARGET = "price"


def make_house_data(n_rows: int = 2000, seed: int = 7) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    bedrooms = rng.integers(1, 7, n_rows)
    area = (bedrooms * 380 + rng.normal(400, 250, n_rows)).clip(350, 6000).round(0)
    bathrooms = np.clip(np.round((bedrooms * 0.6 + rng.normal(0.3, 0.5, n_rows)) * 2) / 2, 1, 5)
    year_built = rng.integers(1950, 2025, n_rows)
    # ~60% of houses were never renovated -> missing value (NaN)
    renovated_mask = rng.random(n_rows) < 0.4
    year_renovated = np.where(
        renovated_mask,
        np.minimum(year_built + rng.integers(5, 40, n_rows), 2024),
        np.nan,
    )
    lot = (area * rng.uniform(1.2, 4.0, n_rows)).round(0)
    garage = rng.integers(0, 4, n_rows)
    condition = rng.integers(1, 6, n_rows)
    neighborhood = rng.choice(NEIGHBORHOODS, n_rows, p=[0.25, 0.45, 0.2, 0.1])

    hood_factor = pd.Series(neighborhood).map(
        {"downtown": 1.35, "suburb": 1.0, "rural": 0.7, "waterfront": 1.8}
    ).to_numpy()
    effective_year = np.where(renovated_mask, year_renovated, year_built)
    age_penalty = 1 - 0.004 * (2025 - effective_year)
    price = (
        (area * 150 + bathrooms * 12_000 + garage * 9_000 + lot * 6 + condition * 8_000)
        * hood_factor
        * age_penalty
        * rng.normal(1, 0.08, n_rows)
    ).round(-2)

    df = pd.DataFrame({
        "area_sqft": area, "bedrooms": bedrooms, "bathrooms": bathrooms,
        "lot_size_sqft": lot, "garage_spaces": garage, "condition": condition,
        "year_built": year_built, "year_renovated": year_renovated,
        "neighborhood": neighborhood, TARGET: price,
    })
    return df[RAW_FEATURES + [TARGET]]


if __name__ == "__main__":
    df = make_house_data()
    print(df.head())
    print(df[TARGET].describe().round(0))
    print("missing year_renovated:", df["year_renovated"].isna().sum())
