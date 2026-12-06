import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/house-price-api/README.md?raw';
import requirements from '../../../../examples/ml/house-price-api/requirements.txt?raw';
import featuresPy from '../../../../examples/ml/house-price-api/features.py?raw';
import dataPy from '../../../../examples/ml/house-price-api/data.py?raw';
import trainPy from '../../../../examples/ml/house-price-api/train.py?raw';
import configPy from '../../../../examples/ml/house-price-api/app/config.py?raw';
import modelPy from '../../../../examples/ml/house-price-api/app/model.py?raw';
import schemasPy from '../../../../examples/ml/house-price-api/app/schemas.py?raw';
import mainPy from '../../../../examples/ml/house-price-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/house-price-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/house-price-api/tests/test_api.py?raw';
import indexHtml from '../../../../examples/ml/house-price-api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/house-price-api/Dockerfile?raw';

const project: Project = {
  id: 'house-price-api',
  title: 'House Price Prediction API',
  track: 'ml',
  level: 'intermediate',
  levelLabel: 'Beginner to Intermediate',
  icon: 'Home',
  color: 'sky',
  summary:
    'Build one scikit-learn Pipeline that engineers features, scales numbers, one-hot encodes the neighborhood and predicts a price — then serve it with validated single and batch prediction endpoints.',
  objective:
    'Understand why preprocessing must live inside the saved pipeline: you will measure what StandardScaler does for KNN vs Ridge vs gradient boosting, move feature engineering into a shared module so pickle can find it, handle a missing value, validate related fields together, and deploy the result.',
  features: [
    'Synthetic housing dataset (2,000 rows, seed 7) with a realistic missing value (year_renovated)',
    'Feature engineering as a pipeline step: house_age, years_since_renovation, area_per_room, baths_per_bedroom',
    'ColumnTransformer: StandardScaler for numbers + OneHotEncoder(handle_unknown="ignore") for the neighborhood',
    'Measured proof that scaling matters: KNN CV MAE 95,545 → 54,267 with the scaler',
    '5-fold cross-validation model comparison (Ridge, KNN, GradientBoosting) — the winner has test R² 0.96',
    'Pydantic Literal for categories, multiple_of=0.5 for bathrooms, model_validator for year rules',
    'POST /predict returns the price, the typical error and the engineered features; POST /predict/batch with a 413 size limit',
    '11 pytest tests that train their own model; non-root Docker image',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2', 'scikit-learn 1.9 (Pipeline, ColumnTransformer, FunctionTransformer)', 'pandas', 'joblib', 'pytest', 'Docker', 'Render'],
  prerequisites: ['saving-preprocessing-pipelines', 'training-serving-skew', 'feature-names-order', 'ml-missing-values', 'pydantic-model-validators', 'batch-prediction'],
  architecture: {
    type: 'pipeline',
    title: 'What happens inside the saved pipeline for every request',
    caption: 'The API only sends RAW columns. Every transformation is part of model.joblib, so serving can never drift from training.',
    stages: [
      { id: 'json', label: 'JSON body', icon: 'FileJson', color: 'sky', detail: 'The client sends 9 raw fields. year_renovated may be null.', output: '{"area_sqft": 1850, "bedrooms": 3, ..., "neighborhood": "suburb"}' },
      { id: 'pydantic', label: 'Pydantic validation', icon: 'ShieldCheck', color: 'violet', detail: 'Types, ranges, Literal categories, bathrooms in 0.5 steps, and year_built ≤ year_renovated ≤ this year. Failures return 422.' },
      { id: 'frame', label: 'DataFrame (raw columns)', icon: 'Table', color: 'slate', detail: 'A one-row DataFrame in the training column order from metadata.json.' },
      { id: 'fe', label: 'FunctionTransformer', icon: 'Wand2', color: 'amber', detail: 'features.add_engineered_features adds house_age, years_since_renovation (fills missing renovation with year_built), area_per_room and baths_per_bedroom.', output: 'house_age=27, area_per_room=370.0' },
      { id: 'ct', label: 'ColumnTransformer', icon: 'Columns', color: 'teal', detail: 'StandardScaler uses the mean/std learned in training; OneHotEncoder turns neighborhood into 4 columns. Raw year columns are dropped (replaced by ages).' },
      { id: 'model', label: 'GradientBoostingRegressor', icon: 'Cpu', color: 'emerald', detail: 'Predicts the price from 14 numeric columns.', output: '390300.0' },
      { id: 'resp', label: 'Response', icon: 'Send', color: 'indigo', detail: 'Price rounded to $100, the typical error (test MAE) and the engineered features for transparency.' },
    ],
  },
  folderStructure: `house-price-api/
├── features.py          # SHARED: feature engineering used inside the pipeline
├── data.py              # synthetic data generator (training only)
├── train.py             # scaling demo, CV comparison, save artifact (training only)
├── models/house_price/1.0.0/   # created by train.py (gitignored)
├── app/
│   ├── config.py        # MODEL_DIR, CORS_ORIGINS, MAX_BATCH_SIZE
│   ├── model.py         # load_model()
│   ├── schemas.py       # HouseFeatures (+ model_validator), PricePrediction, Batch*
│   └── main.py          # lifespan, /health, /model/info, /predict, /predict/batch
├── tests/
│   ├── conftest.py
│   └── test_api.py
├── frontend/index.html
├── requirements.txt
├── pytest.ini
├── Dockerfile
└── .dockerignore`,
  steps: [
    {
      id: 'data',
      title: '1. Generate the synthetic dataset',
      body: 'Prices are built from area, bathrooms, garage, lot size and condition, multiplied by a neighborhood factor and an age penalty, plus 8% noise. About 60% of houses were never renovated, so `year_renovated` is **missing (NaN)** — a realistic situation the pipeline must handle.',
      code: [{ language: 'bash', code: 'python data.py' }],
      output: `   area_sqft  bedrooms  bathrooms  ...  year_renovated neighborhood     price
0     2288.0         6        3.0  ...          2024.0       suburb  432700.0
1     1913.0         4        2.0  ...             NaN   waterfront  597200.0
2     2424.0         5        3.5  ...          1982.0     downtown  568400.0
...
missing year_renovated: 1222`,
    },
    {
      id: 'features',
      title: '2. Write feature engineering in its own module',
      body: 'Models often learn better from **derived** features: the age of a house says more than its build year. We compute them in `features.py`, not in a notebook cell, because the function becomes a step **inside** the saved pipeline. Pickle saves only the reference `features.add_engineered_features`; the API must be able to import that module at load time.\n\n`REFERENCE_YEAR` is fixed (2025) and saved in metadata, so a house does not silently "age" when the calendar changes.',
      code: [{ language: 'python', filename: 'features.py (excerpt)', code: `def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    renovated = df["year_renovated"].astype("float").fillna(df["year_built"])
    df["house_age"] = REFERENCE_YEAR - df["year_built"]
    df["years_since_renovation"] = REFERENCE_YEAR - renovated
    df["area_per_room"] = df["area_sqft"] / (df["bedrooms"] + df["bathrooms"])
    df["baths_per_bedroom"] = df["bathrooms"] / df["bedrooms"].clip(lower=1)
    return df` }],
    },
    {
      id: 'pipeline',
      title: '3. Put everything in one Pipeline',
      body: 'Three steps: engineer features → scale numbers and one-hot encode the category → model. `handle_unknown="ignore"` means a category never seen in training becomes all zeros instead of crashing (our API blocks unknown values earlier with a `Literal`, but defence in depth is good).',
      code: [{ language: 'python', filename: 'train.py (excerpt)', code: `def build_pipeline(model, scale: bool = True) -> Pipeline:
    numeric = RAW_NUMERIC + ENGINEERED  # raw year columns are replaced by the ages
    preprocess = ColumnTransformer([
        ("num", StandardScaler() if scale else "passthrough", numeric),
        ("cat", OneHotEncoder(handle_unknown="ignore"), RAW_CATEGORICAL),
    ])
    return Pipeline([
        ("features", FunctionTransformer(add_engineered_features)),
        ("preprocess", preprocess),
        ("model", model),
    ])` }],
    },
    {
      id: 'scaling',
      title: '4. Measure why StandardScaler matters',
      body: '`StandardScaler` rescales each column to mean 0 and standard deviation 1. Whether that matters depends on the algorithm:\n\n- **KNN** compares distances. Without scaling, `lot_size_sqft` (values in the thousands) dominates and `bathrooms` (1–5) is ignored. Scaling cuts the error almost in half.\n- **Ridge** with a small penalty barely changes.\n- **Tree models** split on one column at a time, so scale does not matter.\n\nThe second reason is **leakage and consistency**: inside the pipeline the scaler is re-fitted on each CV training fold (validation data never influences it) and the API applies exactly the training mean/std automatically.',
      code: [{ language: 'bash', code: 'python train.py' }],
      output: `== Why scaling matters (5-fold CV MAE, lower is better) ==
knn    without scaler:    95,545   with scaler:    54,267
ridge  without scaler:    37,889   with scaler:    37,894`,
    },
    {
      id: 'compare',
      title: '5. Compare models with cross-validation and save the best',
      body: 'Each candidate is scored with 5-fold CV on the training set; the best is refitted and evaluated once on the untouched test set. A test MAE of about $24,900 on a mean price of about $347,000 is a 7.5% average error (MAPE).',
      output: `== Model comparison (5-fold CV MAE) ==
ridge                 37,894
knn                   54,267
gradient_boosting     25,903
Best: gradient_boosting -> test metrics {'mae': 24891.0, 'mape': 0.0752, 'r2': 0.96}
Saved to models/house_price/1.0.0`,
    },
    {
      id: 'schema',
      title: '6. Validate input — including rules across fields',
      body: '`Field` checks one value at a time. Some rules involve two fields: a renovation cannot happen before the house was built. A `model_validator(mode="after")` runs after all fields are parsed and can compare them. The error has `loc: ["body"]` because it belongs to the whole object, not one field.',
      code: [{ language: 'python', filename: 'app/schemas.py (excerpt)', code: `bathrooms: float = Field(ge=0.5, le=10, multiple_of=0.5)
year_renovated: int | None = Field(default=None)
neighborhood: Literal["downtown", "suburb", "rural", "waterfront"]

@model_validator(mode="after")
def check_years(self) -> Self:
    this_year = date.today().year
    if self.year_built > this_year:
        raise ValueError(f"year_built cannot be in the future (> {this_year})")
    if self.year_renovated is not None:
        if not self.year_built <= self.year_renovated <= this_year:
            raise ValueError("year_renovated must be between year_built and this year")
    return self` }],
      output: `POST /predict with year_renovated=1990, year_built=1998 -> 422
{"detail": [{"type": "value_error", "loc": ["body"],
  "msg": "Value error, year_renovated must be between year_built and this year", ...}]}`,
    },
    {
      id: 'endpoint',
      title: '7. Serve /predict and /predict/batch',
      body: 'The endpoint sends **raw** columns to the pipeline — it never scales or encodes by hand. The batch endpoint predicts many rows in one `predict()` call (much faster than looping) and refuses more than 100 houses with **413 Content Too Large** so one request cannot hog the server.',
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `def to_frame(houses: list[HouseFeatures], model: ModelBundle) -> pd.DataFrame:
    df = pd.DataFrame([h.model_dump() for h in houses])
    return df[model.metadata["raw_features"]]` }],
      output: `POST /predict -> 200
{"predicted_price": 390300.0, "typical_error": 24891.0,
 "engineered_features": {"house_age": 27.0, "years_since_renovation": 10.0, "area_per_room": 370.0, "baths_per_bedroom": 0.667},
 "model_version": "1.0.0"}

POST /predict/batch (same house in suburb and waterfront) -> 200
{"predictions": [390300.0, 638300.0], "model_version": "1.0.0"}`,
    },
    {
      id: 'tests',
      title: '8. Test it',
      body: 'The session fixture trains a 600-row model once. Tests check exact engineered values (they are deterministic), monotonic behaviour (bigger house → higher price; waterfront → higher price), five invalid inputs with `pytest.mark.parametrize`, and the batch limit.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: '...........                                                              [100%]\n11 passed in 2.22s',
    },
    {
      id: 'frontend',
      title: '9. Frontend',
      body: '`new FormData(form)` collects all inputs; numbers are converted and an empty renovation year becomes `null` (= missing). The page shows the price with the typical error so users see the uncertainty.',
      code: [{ language: 'bash', code: 'python -m http.server 5500 --directory frontend' }],
    },
    {
      id: 'deploy',
      title: '10. Containerise and deploy',
      body: 'The Dockerfile copies `features.py`, `app/` and `models/`, runs as a non-root user and starts 2 uvicorn workers. Each worker is a separate process with its **own copy of the model** in memory — fine for this small model, but watch memory with large ones. See the Deployment section for Render.',
      code: [{ language: 'bash', code: 'docker build -t house-api .\ndocker run -p 8000:8000 house-api' }],
    },
  ],
  files: [
    { path: 'README.md', language: 'text', code: readme, explanation: 'Overview, commands and the real training output with an explanation of the scaling numbers.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Pinned versions shared by training and serving.' },
    { path: 'features.py', language: 'python', code: featuresPy, explanation: 'Shared feature engineering. It becomes part of the pickled pipeline by reference, so it must be importable wherever the model is loaded.' },
    { path: 'data.py', language: 'python', code: dataPy, explanation: 'Seeded synthetic data with a neighborhood price factor, an age penalty and a missing renovation year for ~60% of houses.' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'Builds the pipeline, prints the scaling experiment, compares three models by 5-fold CV, refits the winner, evaluates on the test set and saves artifact + metadata.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Settings from environment variables: MODEL_DIR, CORS_ORIGINS, MAX_BATCH_SIZE.' },
    { path: 'app/model.py', language: 'python', code: modelPy, explanation: 'Loads metadata + pipeline, failing fast if missing and warning on a scikit-learn version mismatch.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'HouseFeatures with ranges, Literal categories, multiple_of and a cross-field model_validator; response and batch schemas.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Lifespan loading, model dependency, /predict (with engineered features echoed back) and /predict/batch with a 413 limit.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Trains a small model once per session in a temp folder and points MODEL_DIR at it.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Deterministic feature checks, behavioural checks, parametrized 422 cases, batch tests.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Form → JSON (empty field → null) → fetch → formatted price and typical error.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Slim Python image, cached dependency layer, copies features.py + app + models, non-root user, 2 workers.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Liveness + loaded model version.', response: '{"status": "ok", "model_version": "1.0.0"}' },
    {
      method: 'GET',
      path: '/model/info',
      description: 'Raw and engineered feature names, allowed categories, test metrics.',
      response: `{"model_name": "house_price", "model_version": "1.0.0", "algorithm": "gradient_boosting",
 "raw_features": ["area_sqft", "bedrooms", "bathrooms", "lot_size_sqft", "garage_spaces", "condition", "year_built", "year_renovated", "neighborhood"],
 "engineered_features": ["house_age", "years_since_renovation", "area_per_room", "baths_per_bedroom"],
 "categories": {"neighborhood": ["downtown", "suburb", "rural", "waterfront"]},
 "metrics_test": {"mae": 24891.0, "mape": 0.0752, "r2": 0.96}, "trained_at": "2026-12-05T19:59:01+00:00"}`,
    },
    {
      method: 'POST',
      path: '/predict',
      description: 'Predict one house price.',
      request: `{"area_sqft": 1850, "bedrooms": 3, "bathrooms": 2, "lot_size_sqft": 5000, "garage_spaces": 1,
 "condition": 4, "year_built": 1998, "year_renovated": 2015, "neighborhood": "suburb"}`,
      response: `200 OK
{"predicted_price": 390300.0, "typical_error": 24891.0,
 "engineered_features": {"house_age": 27.0, "years_since_renovation": 10.0, "area_per_room": 370.0, "baths_per_bedroom": 0.667},
 "model_version": "1.0.0"}

422 (neighborhood "moon")
{"detail": [{"type": "literal_error", "loc": ["body", "neighborhood"],
  "msg": "Input should be 'downtown', 'suburb', 'rural' or 'waterfront'", "input": "moon", ...}]}`,
    },
    {
      method: 'POST',
      path: '/predict/batch',
      description: 'Predict up to 100 houses in one call; 413 if more.',
      request: '{"houses": [{...house...}, {...same house, "neighborhood": "waterfront"}]}',
      response: '{"predictions": [390300.0, 638300.0], "model_version": "1.0.0"}',
    },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real result:

\`\`\`text
...........                                                              [100%]
11 passed in 2.22s
\`\`\`

The 11 tests: a valid prediction with exact engineered values (house_age 27, years_since_renovation 10, area_per_room 370), a missing renovation year, two behavioural checks, five parametrized 422 cases (unknown neighborhood, 2.3 bathrooms, 50 sq ft, a future build year, renovation before build), a batch prediction, the 413 batch limit and /model/info.`,
  commonErrors: [
    { mistake: 'AttributeError: Can\'t get attribute \'add_features\' on <module \'__main__\'>', why: 'The feature function was defined in a notebook or in the script you ran directly, so pickle saved the reference "__main__.add_features", which does not exist in the API process.', fix: 'Define custom functions/transformers in an importable module (features.py), import them in training, and make sure that module is present wherever the model is loaded (COPY it in the Dockerfile).' },
    { mistake: 'Scaling the data with fit_transform before train_test_split / cross-validation', why: 'The scaler learns the mean/std of ALL rows, including test rows — information leaks and the metrics look better than reality.', fix: 'Put StandardScaler inside the Pipeline and call cross_val_score / fit on the pipeline.' },
    { mistake: 'Scaling inputs by hand in the API (e.g. (x - mean) / std)', why: 'Duplicated logic drifts from training (training-serving skew).', fix: 'Send raw columns to the saved pipeline; it applies the exact fitted scaler.' },
    { mistake: 'ValueError: Found unknown categories [\'moon\'] in column 0 during transform', why: 'OneHotEncoder defaults to handle_unknown="error".', fix: 'Use OneHotEncoder(handle_unknown="ignore") and restrict values in the API with a Literal type so users get a clear 422.' },
    { mistake: '422 with loc ["body"] and no field name', why: 'A model_validator failed — the rule involves several fields.', fix: 'Read msg (e.g. "year_renovated must be between year_built and this year") and fix the related fields.' },
    { mistake: 'Container exits: RuntimeError: No model in \'models/house_price/1.0.0\'', why: 'models/ is gitignored and was not present when docker build ran (or the CI built from a clean checkout).', fix: 'Run python train.py before docker build, or add a training stage to the build/CI pipeline.' },
  ],
  deployment: `**1. Build and run the container locally**

\`\`\`bash
python train.py
docker build -t house-api .
docker run -p 8000:8000 -e CORS_ORIGINS='["http://localhost:5500"]' house-api
\`\`\`

**2. Deploy to Render** (check current pricing / free-tier limits)

1. Push the repo to GitHub. models/ is gitignored, so pick one option:
   - commit the small demo artifact (delete \`models/\` from .gitignore), or
   - train inside the image: add \`COPY data.py train.py ./\` and \`RUN python train.py\` before the \`COPY models/\` line (and remove that line).
2. Render → **New → Web Service** → your repo → **Runtime: Docker**. Render sets the \`PORT\` variable; if it differs from 8000, change the CMD to \`sh -c "uvicorn app.main:app --host 0.0.0.0 --port \${PORT:-8000}"\`.
3. Set environment variables: \`CORS_ORIGINS=["https://<your-frontend-domain>"]\`, optionally \`MAX_BATCH_SIZE\`.
4. Set the health check path to \`/health\`.
5. Update \`API_URL\` in frontend/index.html to the Render URL and host the HTML on a static host.

**Railway alternative:** \`railway init\` → \`railway up\` builds the same Dockerfile.

> These deployment commands were not executed from this environment; outputs and URLs will differ.`,
  sourcePath: 'examples/ml/house-price-api',
  scopeNote:
    'All code is implemented and tested (11 passing tests); metrics and responses are real. The dataset is synthetic and prices are not real market prices. Docker/Render steps are written carefully but were not executed here.',
};

export default project;
