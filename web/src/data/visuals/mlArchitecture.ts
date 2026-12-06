/**
 * Data for the ML Deployment Architecture Explorer (Module 18.12).
 * Python snippets for classical ML were executed (scikit-learn 1.9, FastAPI 0.165);
 * deep-learning / LLM snippets are illustrative and marked as such.
 */
import type { CodeLanguage } from '../../types/content';

export type AppType = 'classical' | 'deep' | 'cv' | 'nlp' | 'llm' | 'rag';

export const APP_TYPES: { id: AppType; label: string; icon: string; blurb: string }[] = [
  { id: 'classical', label: 'Classical ML API', icon: 'ChartScatter', blurb: 'Tabular data, scikit-learn / XGBoost pipeline trained by you, served from a joblib file. Example: loan approval, churn, fraud.' },
  { id: 'deep', label: 'Deep Learning API', icon: 'BrainCircuit', blurb: 'A neural network (PyTorch / Keras) trained by you; inference often benefits from batching and a GPU.' },
  { id: 'cv', label: 'Computer Vision API', icon: 'ScanEye', blurb: 'Images uploaded as files, decoded and resized, then classified/detected by a CNN or YOLO-type model.' },
  { id: 'nlp', label: 'NLP API', icon: 'MessageSquareText', blurb: 'Text in, labels/entities/embeddings out. TF-IDF models or fine-tuned transformers.' },
  { id: 'llm', label: 'LLM API', icon: 'Bot', blurb: 'You usually do not train the model: FastAPI calls an LLM provider (OpenAI-compatible API, Ollama…) and streams the answer.' },
  { id: 'rag', label: 'RAG application', icon: 'FileSearch', blurb: 'Retrieval-Augmented Generation: documents are chunked and embedded into a vector database; answers are grounded in retrieved chunks.' },
];

export interface ArchComponent {
  id: string;
  label: string;
  icon: string;
  layer: 'build' | 'serve' | 'operate';
  /** grid position: col 0..4, row 0..3 */
  col: number;
  row: number;
  usedBy: AppType[];
  what: string;
  why: string;
  how: string;
  input: string;
  output: string;
  code?: { language: CodeLanguage; code: string; note?: string };
  realWorld: string;
  /** Per app-type notes. */
  variants?: Partial<Record<AppType, string>>;
  related: string[];
}

const ALL: AppType[] = ['classical', 'deep', 'cv', 'nlp', 'llm', 'rag'];
const TRAINED: AppType[] = ['classical', 'deep', 'cv', 'nlp'];

export const COMPONENTS: ArchComponent[] = [
  // ---------------- BUILD (offline) ----------------
  {
    id: 'dataset', label: 'Dataset', icon: 'Database', layer: 'build', col: 0, row: 0, usedBy: [...TRAINED, 'rag'],
    what: 'The historical examples a model learns from — rows of features with known answers (labels), or images, texts or documents.',
    why: 'A model can only be as good as its data. For RAG, the “dataset” is the document collection the answers must come from.',
    how: 'Loaded from CSV files, databases, data warehouses or object storage (S3/GCS). Versioned so you can reproduce a training run.',
    input: 'Raw files / tables', output: 'A pandas DataFrame (tabular), image folders, text corpora or documents',
    code: { language: 'python', code: `import numpy as np, pandas as pd

rng = np.random.default_rng(0)
df = pd.DataFrame({
    "age": rng.integers(21, 65, 200),
    "income": rng.normal(60_000, 15_000, 200).round(),
    "city": rng.choice(["Ahmedabad", "Pune", "Delhi"], 200),
})
df.loc[::17, "income"] = np.nan        # some missing values, like real data
df["approved"] = (df["income"].fillna(60_000) > 58_000).astype(int)
print(df.shape, df.isna().sum().to_dict())
# (200, 4) {'age': 0, 'income': 12, 'city': 0, 'approved': 0}` },
    realWorld: 'A bank exports 3 years of loan applications with the final repayment outcome as the label.',
    variants: { cv: 'Folders of labelled images (e.g. `cats/`, `dogs/`) or annotation files (COCO/YOLO format) for detection.', nlp: 'Texts with labels (reviews → sentiment) or annotated entities for NER.', rag: 'PDFs, Markdown, web pages, support tickets — the knowledge base the assistant must answer from.', deep: 'Usually larger than for classical ML; deep networks need many examples (or transfer learning from a pretrained model).' },
    related: ['preprocessing', 'eda'],
  },
  {
    id: 'preprocessing', label: 'Preprocessing', icon: 'Eraser', layer: 'build', col: 1, row: 0, usedBy: [...TRAINED, 'rag'],
    what: 'Cleaning and transforming raw inputs into numbers a model can use: impute missing values, encode categories, scale numbers.',
    why: 'Models need consistent numeric input. Crucially, **the exact same fitted transformations must run at prediction time** — otherwise predictions are silently wrong (training–serving skew).',
    how: 'In scikit-learn, put every step in a `ColumnTransformer` inside a `Pipeline`, so `fit` learns the medians/categories/means on training data and the whole thing is saved together.',
    input: 'Raw DataFrame', output: 'Numeric feature matrix',
    code: { language: 'python', code: `from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

preprocess = ColumnTransformer([
    ("num", Pipeline([("impute", SimpleImputer(strategy="median")),
                      ("scale", StandardScaler())]), ["age", "income"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["city"]),
])` },
    realWorld: 'An unseen city in production (e.g. “Surat”) is safely encoded as all zeros thanks to `handle_unknown="ignore"` instead of crashing the API.',
    variants: { cv: 'Resize to the input size the network expects (e.g. 224×224), convert to RGB, normalise pixel values with the training mean/std.', nlp: 'Tokenisation (TF-IDF vocabulary or a transformer tokenizer). The tokenizer is part of the artifact.', rag: 'Parse documents to text and split them into overlapping **chunks** (e.g. 500 tokens, 50 overlap) so each chunk fits the LLM context.' },
    related: ['feature-engineering', 'serialization', 'inference'],
  },
  {
    id: 'feature-engineering', label: 'Feature engineering', icon: 'Wand2', layer: 'build', col: 2, row: 0, usedBy: ['classical', 'deep'],
    what: 'Creating new, more informative inputs from existing columns — ratios, date parts, aggregates.',
    why: 'Good features often matter more than the choice of algorithm for tabular data.',
    how: 'Implement it as a function/transformer inside the pipeline (e.g. `FunctionTransformer`) so the API computes it automatically from the raw request fields.',
    input: 'Clean columns', output: 'Extra columns',
    code: { language: 'python', code: `from sklearn.preprocessing import FunctionTransformer

def add_features(X):
    X = X.copy()
    X["income_per_year_of_age"] = X["income"] / X["age"]
    return X

feature_step = FunctionTransformer(add_features)   # goes first in the Pipeline` },
    realWorld: 'A fraud model uses “amount ÷ customer’s average amount” — the API receives only the amount and customer id, and a feature store or pipeline computes the ratio.',
    variants: { deep: 'Neural networks learn many features themselves; engineering is lighter but normalisation still matters.' },
    related: ['preprocessing', 'training'],
  },
  {
    id: 'training', label: 'Model training', icon: 'Dumbbell', layer: 'build', col: 3, row: 0, usedBy: TRAINED,
    what: 'Fitting the model’s parameters to the training data.',
    why: 'This is where the model learns patterns. It is expensive and happens **offline** — not inside a request.',
    how: 'Split data into train/test, fit the full pipeline on the training part, tune hyperparameters with cross-validation.',
    input: 'Training features + labels', output: 'A fitted pipeline object in memory',
    code: { language: 'python', code: `from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

X, y = df[["age", "income", "city"]], df["approved"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y)

model = Pipeline([("prep", preprocess), ("clf", LogisticRegression(max_iter=1000))])
model.fit(X_train, y_train)` },
    realWorld: 'A nightly job retrains a demand-forecasting model on yesterday’s sales and stores the result in a model registry.',
    variants: { deep: 'Training loops in PyTorch/Keras over many epochs, ideally on a GPU. A 6 GB laptop GPU is fine for small CNNs and fine-tuning small models.', cv: 'Usually **transfer learning**: start from a pretrained network (ResNet, MobileNet, YOLO) and fine-tune on your images.', nlp: 'TF-IDF + logistic regression trains in seconds; fine-tuning a transformer needs a GPU.' },
    related: ['evaluation', 'serialization'],
  },
  {
    id: 'evaluation', label: 'Model evaluation', icon: 'Gauge', layer: 'build', col: 4, row: 0, usedBy: [...TRAINED, 'rag', 'llm'],
    what: 'Measuring how well the model performs on data it has never seen.',
    why: 'Decides whether the model is good enough to serve — and which metric matters (recall for fraud, MAE for prices).',
    how: 'Predict on the held-out test set and compute metrics; compare with a simple baseline and with the current production model.',
    input: 'Test set', output: 'Metrics → stored in metadata',
    code: { language: 'python', code: `from sklearn.metrics import roc_auc_score

proba = model.predict_proba(X_test)[:, 1]
print("ROC AUC:", round(roc_auc_score(y_test, proba), 3))
# ROC AUC: 0.997   (synthetic data — real problems are much harder!)` },
    realWorld: 'A churn model is only deployed if it beats the current one on recall at a fixed precision.',
    variants: { llm: 'Evaluate prompts with a fixed set of questions + expected answers (accuracy, format adherence, refusal behaviour).', rag: 'Measure retrieval quality (did the right chunk come back?) and answer faithfulness to the sources.' },
    related: ['training', 'serialization', 'monitoring'],
  },
  {
    id: 'serialization', label: 'Model serialization', icon: 'Package', layer: 'build', col: 4, row: 1, usedBy: TRAINED,
    what: 'Saving the trained pipeline to a file (the **artifact**) so another program — your API — can load it.',
    why: 'Training and serving run in different processes and often on different machines. The artifact is the hand-off.',
    how: '`joblib.dump` the *whole pipeline* (preprocessing + model) plus a `metadata.json` with version, feature names, metrics and library versions. Never load pickle/joblib files from untrusted sources — loading can execute code.',
    input: 'Fitted pipeline', output: 'models/loan/1.0/model.joblib + metadata.json',
    code: { language: 'python', code: `import datetime, json, os
import joblib, sklearn

os.makedirs("models/loan/1.0", exist_ok=True)
joblib.dump(model, "models/loan/1.0/model.joblib")
json.dump({"version": "1.0",
           "features": ["age", "income", "city"],
           "sklearn_version": sklearn.__version__,
           "trained_at": datetime.date.today().isoformat()},
          open("models/loan/1.0/metadata.json", "w"), indent=2)` },
    realWorld: 'The artifact is uploaded to S3 / a model registry (MLflow) and the API container downloads version 1.0 at startup.',
    variants: { deep: 'PyTorch: save the `state_dict` (`torch.save(model.state_dict(), "model.pt")`) and rebuild the class before loading; or export to ONNX / TorchScript. Keras: `model.save("model.keras")`.', cv: 'Often exported to ONNX for fast CPU inference with onnxruntime.', nlp: 'Save the tokenizer **with** the model (`save_pretrained` for Hugging Face).' },
    related: ['training', 'fastapi', 'inference'],
  },
  // ---------------- SERVE (online) ----------------
  {
    id: 'frontend', label: 'Frontend', icon: 'Monitor', layer: 'serve', col: 0, row: 2, usedBy: ALL,
    what: 'The user interface — a React/HTML page, mobile app or another service — that sends inputs and shows predictions.',
    why: 'Users never call a model directly; they use an app that talks to your API over HTTP.',
    how: '`fetch()` a JSON request to the API; the browser enforces **CORS**, so the API must allow the frontend’s origin.',
    input: 'User actions', output: 'HTTP request with JSON body',
    code: { language: 'javascript', code: `const res = await fetch("https://api.example.com/predict", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ age: 30, income: 52000, city: "Pune" }),
});
const data = await res.json();   // { approved: false, probability: 0.166, ... }` },
    realWorld: 'A loan officer fills a form; the page shows the approval probability and the model version.',
    variants: { cv: 'Sends `multipart/form-data` with the image file.', llm: 'Reads a **stream** of tokens to show the answer as it is generated.', rag: 'Shows the answer **plus source citations** (document + page).' },
    related: ['fastapi'],
  },
  {
    id: 'fastapi', label: 'FastAPI', icon: 'Zap', layer: 'serve', col: 1, row: 2, usedBy: ALL,
    what: 'The web application that exposes the model over HTTP: routing, validation, auth, docs, error handling.',
    why: 'It turns a Python object into a service any app can use — the core of the **serving** layer.',
    how: 'Loads the artifact once in `lifespan`, defines `POST /predict`, validates with Pydantic, runs inference and returns JSON.',
    input: 'HTTP request', output: 'HTTP JSON response',
    code: { language: 'python', code: `from contextlib import asynccontextmanager
import joblib
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load("models/loan/1.0/model.joblib")  # once!
    yield

app = FastAPI(lifespan=lifespan)` },
    realWorld: 'One FastAPI service serves the same model to the web app, the mobile app and a nightly batch job.',
    variants: { llm: 'No model file: FastAPI holds an HTTP client to the LLM provider (created in lifespan) and the API key from an environment variable.', rag: 'Holds the embedding model and a vector-database client, plus the LLM client.' },
    related: ['pydantic', 'endpoint', 'inference'],
  },
  {
    id: 'pydantic', label: 'Pydantic', icon: 'ShieldCheck', layer: 'serve', col: 2, row: 2, usedBy: ALL,
    what: 'The input/output schemas that validate every request before it reaches the model.',
    why: 'Models happily produce nonsense for nonsense input (age = −5, city = "Paris"). Validation turns that into a clear 422 error.',
    how: 'Declare fields with types and constraints; `Literal` restricts categories to those seen in training.',
    input: 'JSON body', output: 'Typed object, or 422 with error list',
    code: { language: 'python', code: `from typing import Literal
from pydantic import BaseModel, Field

class LoanIn(BaseModel):
    age: int = Field(ge=18, le=100)
    income: float = Field(gt=0)
    city: Literal["Ahmedabad", "Pune", "Delhi"]   # "Paris" → 422` },
    realWorld: 'A healthcare API rejects physiologically impossible values (blood pressure 900) before they reach the model.',
    variants: { cv: 'Validation is about the **file**: content type, size limit, decodable image.', nlp: 'Max text length, non-empty, maybe language.', llm: 'Message list schema, max tokens, allowed model names.' },
    related: ['endpoint', 'fastapi'],
  },
  {
    id: 'endpoint', label: 'Prediction endpoint', icon: 'Route', layer: 'serve', col: 3, row: 2, usedBy: ALL,
    what: 'The route — usually `POST /predict` — that ties validation, inference and the response together.',
    why: 'It is the contract between your model and every client.',
    how: 'Receives the validated schema, builds a DataFrame with the **training column order**, calls the model, post-processes, logs and returns.',
    input: 'Validated features', output: 'Prediction JSON',
    code: { language: 'python', code: `@app.post("/predict")
def predict(data: LoanIn, request: Request, db: Annotated[Session, Depends(get_db)]):
    row = pd.DataFrame([data.model_dump()])
    proba = float(request.app.state.model.predict_proba(row)[0, 1])
    db.add(PredictionLog(model_version="1.0", probability=proba))
    db.commit()
    return {"approved": proba >= 0.5, "probability": round(proba, 3), "model_version": "1.0"}

# POST {"age": 30, "income": 52000, "city": "Pune"}
# → {"approved": false, "probability": 0.166, "model_version": "1.0"}`, note: 'Verified end-to-end with TestClient.' },
    realWorld: 'Batch variants (`POST /predict/batch` with a list, or a CSV upload) serve back-office jobs.',
    variants: { llm: '`POST /chat` returning a `StreamingResponse` (Server-Sent Events).', rag: '`POST /ask` → retrieve → generate → return answer + sources.', cv: '`POST /classify` with `UploadFile`.' },
    related: ['inference', 'database', 'pydantic'],
  },
  {
    id: 'inference', label: 'Model inference', icon: 'Cpu', layer: 'serve', col: 4, row: 2, usedBy: ALL,
    what: 'Running the loaded model on new input to produce a prediction.',
    why: 'This is the actual “AI” step — fast for classical models (ms), heavier for deep models.',
    how: 'Call `predict` / `predict_proba` on the pipeline. CPU-heavy inference blocks the event loop inside `async def`; use a plain `def` endpoint (threadpool) or a worker process/queue for heavy models.',
    input: 'One row (or a batch)', output: 'Label / probability / vector / text',
    code: { language: 'python', code: `loaded = joblib.load("models/loan/1.0/model.joblib")
row = pd.DataFrame([{"age": 30, "income": 52000, "city": "Pune"}])
print(loaded.predict(row), loaded.predict_proba(row).round(3))
# [0] [[0.834 0.166]]` },
    realWorld: 'A recommendation API batches 64 requests together on a GPU to maximise throughput.',
    variants: { deep: '`model.eval()` + `torch.inference_mode()`; move tensors to the GPU if available; batch requests.', llm: 'Inference is an HTTP call to the provider — I/O-bound, so `async def` + `httpx.AsyncClient` is ideal.', rag: 'Two inference steps: embed the question, then generate with the LLM using retrieved chunks.' },
    related: ['endpoint', 'serialization'],
  },
  {
    id: 'embeddings', label: 'Embedding model', icon: 'Binary', layer: 'serve', col: 2, row: 1, usedBy: ['nlp', 'rag'],
    what: 'A model that converts text into a vector of numbers so that similar meanings get similar vectors.',
    why: 'Enables semantic search: “cancel my plan” matches “how do I end my subscription”.',
    how: 'Used at ingestion time (embed every chunk) and at query time (embed the question) — always with the **same** model.',
    input: 'Text', output: 'Vector, e.g. 384 floats',
    code: { language: 'python', code: `# Illustrative (requires: pip install sentence-transformers; downloads ~90 MB)
from sentence_transformers import SentenceTransformer

embedder = SentenceTransformer("all-MiniLM-L6-v2")   # small, CPU-friendly
vectors = embedder.encode(["How do I reset my password?"])
print(vectors.shape)   # (1, 384)`, note: 'Not executed here — shown for reference.' },
    realWorld: 'A support bot embeds 20,000 help-centre paragraphs once and searches them in milliseconds.',
    related: ['vector-db', 'inference'],
  },
  {
    id: 'vector-db', label: 'Vector database', icon: 'Boxes', layer: 'serve', col: 3, row: 1, usedBy: ['rag'],
    what: 'A database optimised for finding the stored vectors most similar to a query vector (Chroma, Qdrant, pgvector, FAISS).',
    why: 'Retrieving the right chunks is what lets the LLM answer from *your* documents instead of guessing.',
    how: 'Store (vector, chunk text, metadata) at ingestion; at query time return the top-k nearest vectors by cosine similarity.',
    input: 'Query vector', output: 'Top-k chunks + scores',
    code: { language: 'python', code: `import numpy as np

def top_k(query_vec, chunk_vecs, k=3):
    # cosine similarity = dot product of normalised vectors
    q = query_vec / np.linalg.norm(query_vec)
    m = chunk_vecs / np.linalg.norm(chunk_vecs, axis=1, keepdims=True)
    scores = m @ q
    best = np.argsort(scores)[::-1][:k]
    return [(int(i), float(scores[i])) for i in best]` },
    realWorld: 'pgvector lets a team keep vectors inside the PostgreSQL database they already run.',
    related: ['embeddings', 'llm-provider'],
  },
  {
    id: 'llm-provider', label: 'LLM provider', icon: 'Bot', layer: 'serve', col: 4, row: 1, usedBy: ['llm', 'rag'],
    what: 'A hosted or local large language model reached over an API (OpenAI-compatible endpoints from OpenRouter, Groq, OpenAI, or a local Ollama server).',
    why: 'Training an LLM is out of reach for most teams; you **call** one and focus on prompts, data and product.',
    how: 'FastAPI sends the conversation (system + user messages, plus retrieved context for RAG) and streams tokens back to the client.',
    input: 'Messages', output: 'Generated text (streamed)',
    code: { language: 'python', code: `import os, httpx

async def ask_llm(messages: list[dict]) -> str:
    async with httpx.AsyncClient(base_url=os.environ["LLM_BASE_URL"], timeout=60) as client:
        r = await client.post("/chat/completions",
            headers={"Authorization": f"Bearer {os.environ['LLM_API_KEY']}"},
            json={"model": os.environ["LLM_MODEL"], "messages": messages})
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]`, note: 'Illustrative — needs a provider URL and key (or Ollama at http://localhost:11434/v1).' },
    realWorld: 'A student project uses a free/cheap model on OpenRouter during development and a local quantised model via Ollama offline.',
    related: ['vector-db', 'endpoint'],
  },
  {
    id: 'database', label: 'Database', icon: 'HardDrive', layer: 'serve', col: 2, row: 3, usedBy: ALL,
    what: 'Persistent storage for users, prediction logs, chat history and feedback (PostgreSQL in production, SQLite for learning).',
    why: 'Logged predictions + later ground truth are how you measure real-world accuracy and detect drift.',
    how: 'A SQLAlchemy session dependency (`get_db`) gives each request a session; the endpoint inserts a log row.',
    input: 'Prediction records', output: 'Queryable history',
    code: { language: 'python', code: `class PredictionLog(Base):
    __tablename__ = "predictions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    model_version: Mapped[str] = mapped_column(String(20))
    probability: Mapped[float] = mapped_column(Float)

def get_db():
    with Session(engine) as session:
        yield session` },
    realWorld: 'A fraud team reviews every prediction above 0.8 the next morning; their decisions become new training labels.',
    variants: { llm: 'Stores conversations, messages and token usage per user (for cost control).', rag: 'Stores documents/metadata; the vectors may live in the same PostgreSQL via pgvector.' },
    related: ['endpoint', 'monitoring'],
  },
  // ---------------- OPERATE ----------------
  {
    id: 'docker', label: 'Docker', icon: 'Container', layer: 'operate', col: 0, row: 3, usedBy: ALL,
    what: 'Packages the API, its Python dependencies and the model artifact into one image that runs the same everywhere.',
    why: '“Works on my machine” is not a deployment strategy; pinned versions matter even more for ML (a different scikit-learn version can break loading).',
    how: 'A `Dockerfile` installs requirements, copies `app/` and `models/`, and starts `fastapi run`.',
    input: 'Code + requirements + artifact', output: 'Container image',
    code: { language: 'dockerfile', code: `FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app/ app/
COPY models/ models/
CMD ["fastapi", "run", "app/main.py", "--port", "8000"]` },
    realWorld: 'The same image runs on a laptop, in CI tests and on Cloud Run.',
    variants: { deep: 'GPU inference needs a CUDA base image and the NVIDIA container runtime; images get large (several GB).' },
    related: ['cloud', 'fastapi'],
  },
  {
    id: 'cloud', label: 'Cloud', icon: 'Cloud', layer: 'operate', col: 1, row: 3, usedBy: ALL,
    what: 'Where the container runs for real users: Render, Railway, Google Cloud Run, AWS (ECS/App Runner), Azure Container Apps.',
    why: 'Gives you a public HTTPS URL, scaling, restarts and managed databases.',
    how: 'Push the image (or let the platform build from GitHub), set environment variables/secrets, attach a domain.',
    input: 'Image + config', output: 'https://api.yourapp.com',
    realWorld: 'A portfolio ML API on a free/low-cost PaaS tier (check current pricing; free tiers often sleep when idle).',
    variants: { deep: 'GPU instances cost much more — use CPU and small/quantised models unless latency demands a GPU.', llm: 'Usually cheap to host (the provider does the heavy lifting) — but watch per-token costs.' },
    related: ['docker', 'monitoring'],
  },
  {
    id: 'monitoring', label: 'Monitoring', icon: 'Activity', layer: 'operate', col: 3, row: 3, usedBy: ALL,
    what: 'Watching the live system: latency, errors, traffic, prediction distributions, data drift and — when labels arrive — accuracy.',
    why: 'Models degrade silently as the world changes. Without monitoring you find out from angry users.',
    how: 'Expose `/metrics` (Prometheus), build Grafana dashboards, run scheduled drift checks against the training distribution, alert on thresholds.',
    input: 'Logs, metrics, prediction history', output: 'Dashboards, alerts, retraining triggers',
    code: { language: 'python', code: `from prometheus_client import Counter, Histogram, make_asgi_app

PREDICTIONS = Counter("predictions_total", "Predictions served", ["model_version"])
LATENCY = Histogram("prediction_latency_seconds", "Inference latency")

app.mount("/metrics", make_asgi_app())   # Prometheus scrapes this URL` },
    realWorld: 'An alert fires when the share of “approved” predictions jumps from 40 % to 70 % overnight — an upstream data bug.',
    variants: { llm: 'Track tokens, cost per user, latency to first token, and user feedback (thumbs up/down).', rag: 'Log which chunks were retrieved for each answer to debug wrong answers.' },
    related: ['database', 'evaluation'],
  },
];

/** Directed connections drawn between components (only shown when both ends are used). */
export const LINKS: [string, string][] = [
  ['dataset', 'preprocessing'],
  ['preprocessing', 'feature-engineering'],
  ['feature-engineering', 'training'],
  ['preprocessing', 'training'],
  ['training', 'evaluation'],
  ['evaluation', 'serialization'],
  ['serialization', 'inference'],
  ['frontend', 'fastapi'],
  ['fastapi', 'pydantic'],
  ['pydantic', 'endpoint'],
  ['endpoint', 'inference'],
  ['endpoint', 'database'],
  ['preprocessing', 'embeddings'],
  ['embeddings', 'vector-db'],
  ['vector-db', 'llm-provider'],
  ['endpoint', 'embeddings'],
  ['llm-provider', 'inference'],
  ['docker', 'cloud'],
  ['cloud', 'database'],
  ['database', 'monitoring'],
  ['inference', 'monitoring'],
];
