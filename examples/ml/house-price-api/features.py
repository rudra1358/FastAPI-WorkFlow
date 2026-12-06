"""Feature engineering SHARED by training and serving.

The function below becomes a step INSIDE the saved sklearn Pipeline.
joblib/pickle does not save the function's code - only a reference
"features.add_engineered_features". So this file must be importable by the
API too (the Dockerfile copies it). Never define it inside a notebook.
"""
import pandas as pd

# Fixed "today" so a house's age doesn't silently change every January.
# Stored in metadata.json; bump it when you retrain.
REFERENCE_YEAR = 2025

RAW_NUMERIC = ["area_sqft", "bedrooms", "bathrooms", "lot_size_sqft",
               "garage_spaces", "condition"]
RAW_CATEGORICAL = ["neighborhood"]
RAW_FEATURES = RAW_NUMERIC + ["year_built", "year_renovated"] + RAW_CATEGORICAL
ENGINEERED = ["house_age", "years_since_renovation", "area_per_room", "baths_per_bedroom"]
NEIGHBORHOODS = ["downtown", "suburb", "rural", "waterfront"]


def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    # A missing renovation year means "never renovated" -> use the build year.
    renovated = df["year_renovated"].astype("float").fillna(df["year_built"])
    df["house_age"] = REFERENCE_YEAR - df["year_built"]
    df["years_since_renovation"] = REFERENCE_YEAR - renovated
    df["area_per_room"] = df["area_sqft"] / (df["bedrooms"] + df["bathrooms"])
    df["baths_per_bedroom"] = df["bathrooms"] / df["bedrooms"].clip(lower=1)
    return df
