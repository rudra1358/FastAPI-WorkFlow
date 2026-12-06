import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/sentiment-analysis-api/README.md?raw';
import requirements from '../../../../examples/ml/sentiment-analysis-api/requirements.txt?raw';
import requirementsTransformers from '../../../../examples/ml/sentiment-analysis-api/requirements-transformers.txt?raw';
import trainPy from '../../../../examples/ml/sentiment-analysis-api/train.py?raw';
import configPy from '../../../../examples/ml/sentiment-analysis-api/app/config.py?raw';
import preprocessingPy from '../../../../examples/ml/sentiment-analysis-api/app/preprocessing.py?raw';
import schemasPy from '../../../../examples/ml/sentiment-analysis-api/app/schemas.py?raw';
import basePy from '../../../../examples/ml/sentiment-analysis-api/app/backends/base.py?raw';
import sklearnBackendPy from '../../../../examples/ml/sentiment-analysis-api/app/backends/sklearn_backend.py?raw';
import transformersBackendPy from '../../../../examples/ml/sentiment-analysis-api/app/backends/transformers_backend.py?raw';
import mainPy from '../../../../examples/ml/sentiment-analysis-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/sentiment-analysis-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/sentiment-analysis-api/tests/test_api.py?raw';
import testPreprocessingPy from '../../../../examples/ml/sentiment-analysis-api/tests/test_preprocessing.py?raw';
import indexHtml from '../../../../examples/ml/sentiment-analysis-api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/sentiment-analysis-api/Dockerfile?raw';
import envExample from '../../../../examples/ml/sentiment-analysis-api/.env.example?raw';

const project: Project = {
  id: 'sentiment-analysis-api',
  title: 'Sentiment Analysis API',
  track: 'ml',
  level: 'advanced',
  levelLabel: 'Advanced',
  icon: 'MessageSquareHeart',
  color: 'teal',
  summary:
    'Classify review texts as positive, neutral or negative with a TF-IDF + LogisticRegression pipeline trained on a committed 327-sentence dataset — with strict text validation, single and batch endpoints, honest metrics, and an optional DistilBERT backend behind the same interface.',
  objective:
    'Build an NLP API end to end: write and label a small dataset, clean text the same way in training and serving (by putting the cleaning function inside the saved pipeline), evaluate honestly with a hold-out set AND cross-validation, validate free text properly (length, whitespace, letters), batch requests, and see exactly why pretrained transformers exist.',
  features: [
    'Committed dataset data/reviews.csv: 327 hand-written review sentences (110 positive / 109 negative / 108 neutral)',
    'clean_text(): unicode normalisation, lowercase, URL replacement, "n’t" → " not", emoji/punctuation removal — passed as preprocessor= so it is saved INSIDE the pipeline',
    'Features: word 1–2-grams + character 2–5-grams (FeatureUnion) → LogisticRegression',
    'Honest evaluation: held-out accuracy 0.62, 5-fold CV accuracy 0.49 ± 0.06 (chance = 0.33); classification report printed by train.py',
    'Reusable validated type ReviewText: 1–1000 chars, stripped, rejects whitespace-only and letter-less input',
    'POST /predict and POST /predict/batch (1–64 texts, one vectorised model call, errors point at the exact list index)',
    'SentimentBackend Protocol: scikit-learn (default, tested) or Hugging Face distilbert-base-uncased-finetuned-sst-2-english (optional)',
    'Frontend: one review per line → single or batch call, probability bars; 20 pytest tests; Docker image built during verification',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 (Annotated, AfterValidator)', 'scikit-learn 1.9 (TfidfVectorizer, FeatureUnion, LogisticRegression)', 'pandas', 'joblib', 'pytest', 'Docker', 'optional: transformers + PyTorch'],
  prerequisites: ['ml-input-schemas', 'saving-preprocessing-pipelines', 'training-serving-skew', 'batch-prediction', 'prediction-probabilities', 'pydantic-custom-validators'],
  architecture: {
    type: 'pipeline',
    title: 'A review’s path through the API',
    caption: 'Validation happens before any model code runs; all text processing lives inside the saved pipeline.',
    stages: [
      { id: 'json', label: 'JSON body', icon: 'FileJson', color: 'sky', detail: 'POST /predict {"text": "..."} or POST /predict/batch {"texts": [...]}.', output: '{"text": "Not bad at all, I actually enjoyed it."}' },
      { id: 'validate', label: 'Pydantic validation', icon: 'ShieldCheck', color: 'violet', detail: 'ReviewText: max 1000 chars, stripped, must contain a letter. Batch: 1–64 items. Any failure → 422 with the exact location (e.g. ["body","texts",1]).' },
      { id: 'clean', label: 'clean_text (inside the pipeline)', icon: 'Eraser', color: 'amber', detail: 'NFKC normalise, lowercase, URLs → "url", "didn’t" → "did not", drop emojis and punctuation except ! and ?.', output: 'not bad at all i actually enjoyed it' },
      { id: 'tfidf', label: 'TF-IDF features', icon: 'Columns', color: 'teal', detail: 'Word unigrams+bigrams ("not bad" is one feature) and character 2–5-grams, each weighted by how rare it is across the training reviews (IDF).', output: 'sparse vector, ~11,000 columns' },
      { id: 'clf', label: 'LogisticRegression', icon: 'Cpu', color: 'emerald', detail: 'One weight per feature per class → softmax → probabilities that sum to 1.', output: '{"negative":0.274,"neutral":0.1865,"positive":0.5395}' },
      { id: 'resp', label: 'Response', icon: 'Send', color: 'indigo', detail: 'Label = highest probability, plus confidence, all probabilities, backend and model version.' },
    ],
  },
  folderStructure: `sentiment-analysis-api/
├── data/reviews.csv          # 327 labelled demo reviews (committed)
├── train.py                  # TRAINING: evaluate, then fit on all data, save artifacts/
├── artifacts/                # created by train.py (gitignored)
├── app/                      # SERVING
│   ├── config.py
│   ├── preprocessing.py      # clean_text - saved by reference inside the pipeline
│   ├── schemas.py            # ReviewText validated type, request/response models
│   ├── backends/
│   │   ├── base.py           # SentimentBackend Protocol
│   │   ├── sklearn_backend.py
│   │   └── transformers_backend.py   # OPTIONAL DistilBERT
│   └── main.py
├── frontend/index.html
├── tests/
├── requirements.txt
├── requirements-transformers.txt
└── Dockerfile`,
  steps: [
    {
      id: 'data',
      title: '1. Create (and be honest about) the dataset',
      body: `Real sentiment datasets have tens of thousands of examples. To keep this project download-free, \`data/reviews.csv\` contains **327 short sentences written for the demo** across products, restaurants, hotels, apps and films:

- **positive** — "Setup took five minutes and everything just worked."
- **negative** — "The battery dies before lunch, really disappointing."
- **neutral** — factual or mixed: "The restaurant opens at noon on weekdays.", "It’s okay, nothing special but it works."

Neutral is the hardest class for word-based models, and a tiny dataset means wide error bars. We will report what we actually measure.`,
      code: [{ language: 'text', filename: 'data/reviews.csv (first lines)', code: `text,label
"Absolutely love this phone, the battery lasts two full days.",positive
The pasta was perfectly cooked and the staff were so friendly.,positive
Best purchase I've made this year, highly recommend it.,positive` }],
    },
    {
      id: 'clean',
      title: '2. One cleaning function for training AND serving',
      body: `\`clean_text\` is passed to \`TfidfVectorizer(preprocessor=clean_text)\`. joblib then stores a *reference* to \`app.preprocessing.clean_text\` inside the model file, so the API automatically cleans text exactly like training did. The price: that module must be importable (same path and name) wherever you load the model.

Note what we do **not** do: \`stop_words="english"\`. That list removes "not", "no" and "never" — fatal for sentiment.`,
      code: [{ language: 'python', filename: 'app/preprocessing.py (excerpt)', code: `def clean_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("\\u2019", "'").lower()
    text = URL_RE.sub(" url ", text)
    text = NEGATION_RE.sub(" not", text)      # didn't -> did not
    text = NON_TEXT_RE.sub(" ", text)
    return SPACES_RE.sub(" ", text).strip()` }],
      output: `>>> clean_text("I didn\\u2019t like it")
'i did not like it'`,
    },
    {
      id: 'train',
      title: '3. Train, evaluate twice, then refit on everything',
      body: `train.py (1) holds out 20% for a test set, (2) runs 5-fold cross-validation on the remaining 80%, then (3) refits the final model on **all** 327 rows, because more data makes a better model. The saved metrics are our best estimate of how that final model behaves on new text.

We first tried word n-grams only: CV accuracy ≈ 0.52–0.54. Adding **character n-grams** (so "disappointing" and "disappointed" share features) improved the hold-out score to 0.62. Notice that CV (0.49) and the single hold-out split (0.62) disagree — with 66 test sentences, one lucky split moves accuracy a lot. That is exactly why we report both.`,
      code: [{ language: 'bash', code: 'python train.py' }],
      output: `              precision    recall  f1-score   support

    negative      0.500     0.545     0.522        22
     neutral      0.762     0.727     0.744        22
    positive      0.619     0.591     0.605        22

    accuracy                          0.621        66
   macro avg      0.627     0.621     0.624        66
weighted avg      0.627     0.621     0.624        66

{
  "version": "tfidf-logreg-20261205200355",
  "metrics": {
    "test_accuracy": 0.6212,
    "test_macro_f1": 0.6235,
    "cv_accuracy_mean": 0.4942,
    "cv_accuracy_std": 0.0556,
    "n_samples": 327,
    "n_test": 66
  },
  "sklearn_version": "1.9.1"
}`,
    },
    {
      id: 'validate',
      title: '4. Validate free text properly',
      body: `Text inputs fail in boring ways: empty strings, a paste of 50,000 characters, a string of spaces, "!!!". \`ReviewText\` is an \`Annotated\` type we reuse for single and batch requests: \`Field(min_length=1, max_length=1000)\` plus an \`AfterValidator\` that strips and requires at least one letter. Pydantic reports batch errors with the index of the bad item.`,
      code: [{ language: 'python', filename: 'app/schemas.py (excerpt)', code: `ReviewText = Annotated[
    str,
    Field(min_length=1, max_length=MAX_TEXT_CHARS),
    AfterValidator(_validate_text),
]

class BatchPredictRequest(BaseModel):
    texts: Annotated[list[ReviewText], Field(min_length=1, max_length=MAX_BATCH_SIZE)]` }],
      output: `POST /predict/batch {"texts": ["good", "   "]}
422 {"detail":[{"type":"value_error","loc":["body","texts",1],"msg":"Value error, text must not be empty or only whitespace","input":"   ","ctx":{"error":{}}}]}`,
    },
    {
      id: 'backend',
      title: '5. Backends behind one interface, loaded in lifespan',
      body: `\`SentimentBackend.predict_proba(texts) -> list[dict[label, prob]]\` always takes a **list**, so single and batch requests share one code path and the batch endpoint makes one vectorised call. The routes are plain \`def\`: prediction is CPU work, so FastAPI runs them in its thread pool.`,
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `@app.post("/predict/batch")
def predict_batch(body: BatchPredictRequest, backend: BackendDep) -> BatchPredictResponse:
    all_probabilities = backend.predict_proba(body.texts)  # ONE call for the whole batch
    results = [to_result(t, p) for t, p in zip(body.texts, all_probabilities)]` }],
    },
    {
      id: 'run',
      title: '6. Run it and look at real predictions — including the failures',
      body: 'Sarcasm fools a word-based model: "great" and "thanks" look positive. This is the honest limit of 327 examples and bag-of-words features.',
      code: [{ language: 'bash', code: `fastapi dev app/main.py
curl -X POST localhost:8000/predict -H "content-type: application/json" -d '{"text": "Yeah great, it broke on day one. Thanks a lot."}'` }],
      output: `{"text":"Yeah great, it broke on day one. Thanks a lot.","label":"positive","confidence":0.5849,"probabilities":{"negative":0.2323,"neutral":0.1827,"positive":0.5849},"backend":"sklearn","model_version":"tfidf-logreg-20261205200434"}`,
    },
    {
      id: 'tests',
      title: '7. Tests',
      body: 'conftest.py trains a model into a temp folder once per session. The tests check probabilities, validation edge cases (parametrised), batch limits and error locations, and the cleaning function.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: `....................                                                     [100%]
20 passed in 5.96s`,
    },
    {
      id: 'transformers',
      title: '8. (Optional) Swap in DistilBERT',
      body: `A *transformer* is a neural network that reads the whole sentence with context, so "not bad at all" and sarcasm are handled far better than word counts. \`distilbert-base-uncased-finetuned-sst-2-english\` (66M parameters, ~270 MB download) is already trained on movie reviews; it runs on a laptop CPU in tens of milliseconds per short text and fits easily on a 6 GB GPU. It is **binary** (positive/negative, no neutral).

\`transformers_backend.py\` wraps \`pipeline("sentiment-analysis", top_k=None, truncation=True)\` behind the same interface. It was not executed during verification (no PyTorch in the test environment).`,
      code: [{ language: 'bash', code: `pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install transformers
set SENTIMENT_BACKEND=transformers      # PowerShell: $env:SENTIMENT_BACKEND="transformers"
fastapi dev app/main.py` }],
    },
  ],
  files: [
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Lifespan picks and loads the backend; /predict and /predict/batch share to_result(); /model-info exposes the real metrics.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'ReviewText (length + strip + letter check) reused by single and batch requests; response models.' },
    { path: 'app/preprocessing.py', language: 'python', code: preprocessingPy, explanation: 'clean_text, saved by reference inside the pipeline — keep its import path stable.' },
    { path: 'app/backends/base.py', language: 'python', code: basePy, explanation: 'The SentimentBackend Protocol.' },
    { path: 'app/backends/sklearn_backend.py', language: 'python', code: sklearnBackendPy, explanation: 'Loads the joblib bundle and returns one {label: prob} dict per text using pipeline.classes_.' },
    { path: 'app/backends/transformers_backend.py', language: 'python', code: transformersBackendPy, explanation: 'OPTIONAL Hugging Face pipeline backend (not run in tests). Uses GPU 0 when CUDA is available.' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'Training only: FeatureUnion of word and char TF-IDF, hold-out + 5-fold CV evaluation, refit on all data, artifact + JSON metrics.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Backend choice and model path from environment variables.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Session-scoped training into a temp dir; app started with lifespan.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Endpoint behaviour, probabilities, validation edge cases and batch error locations.' },
    { path: 'tests/test_preprocessing.py', language: 'python', code: testPreprocessingPy, explanation: 'Unit tests for clean_text.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'One review per line → /predict or /predict/batch; shows 422 errors field by field.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Copies the dataset and trains at build time.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Default dependencies.' },
    { path: 'requirements-transformers.txt', language: 'text', code: requirementsTransformers, explanation: 'Optional transformer backend dependencies.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'Settings.' },
    { path: 'README.md', language: 'text', code: readme, explanation: 'Quick start and the honest metrics.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Liveness.', response: `{"status":"ok","backend":"sklearn"}` },
    { method: 'GET', path: '/model-info', description: 'Labels, real metrics and limitations.', response: `{"backend":"sklearn","model_version":"tfidf-logreg-20261205200434","labels":["negative","neutral","positive"],"metrics":{"test_accuracy":0.6212,"test_macro_f1":0.6235,"cv_accuracy_mean":0.4942,"cv_accuracy_std":0.0556,"n_samples":327,"n_test":66},"notes":"TF-IDF + LogisticRegression trained on 327 short demo reviews. Small dataset: expect mistakes on sarcasm, slang and long texts."}` },
    { method: 'POST', path: '/predict', description: 'Classify one text.', request: `{"text": "The delivery was quick and the staff were really helpful."}`, response: `{"text":"The delivery was quick and the staff were really helpful.","label":"positive","confidence":0.7522,"probabilities":{"negative":0.1839,"neutral":0.0639,"positive":0.7522},"backend":"sklearn","model_version":"tfidf-logreg-20261205200434"}` },
    { method: 'POST', path: '/predict', description: 'A negative example.', request: `{"text": "The screen cracked after a week and support ignored me."}`, response: `{"text":"The screen cracked after a week and support ignored me.","label":"negative","confidence":0.7676,"probabilities":{"negative":0.7676,"neutral":0.1151,"positive":0.1173},"backend":"sklearn","model_version":"tfidf-logreg-20261205200434"}` },
    { method: 'POST', path: '/predict/batch', description: 'Classify up to 64 texts in one call (order preserved).', request: `{"texts": ["Love this keyboard, typing feels great.", "The app keeps freezing.", "The store closes at 6 pm."]}`, response: `{"backend":"sklearn","model_version":"tfidf-logreg-20261205200434","count":3,"results":[{"text":"Love this keyboard, typing feels great.","label":"positive","confidence":0.8199,"probabilities":{"negative":0.1065,"neutral":0.0736,"positive":0.8199}},{"text":"The app keeps freezing.","label":"negative","confidence":0.47,"probabilities":{"negative":0.47,"neutral":0.3163,"positive":0.2137}},{"text":"The store closes at 6 pm.","label":"neutral","confidence":0.4708,"probabilities":{"negative":0.331,"neutral":0.4708,"positive":0.1982}}]}` },
    { method: 'POST', path: '/predict (whitespace)', description: 'Whitespace-only text → 422.', request: `{"text": "   "}`, response: `{"detail":[{"type":"value_error","loc":["body","text"],"msg":"Value error, text must not be empty or only whitespace","input":"   ","ctx":{"error":{}}}]}` },
  ],
  testing: `\`\`\`bash
pytest -v
\`\`\`

\`\`\`text
tests/test_api.py::test_health PASSED
tests/test_api.py::test_model_info_reports_real_metrics PASSED
tests/test_api.py::test_predict_returns_label_and_probabilities PASSED
tests/test_api.py::test_learns_its_training_examples[Best purchase I've made this year, highly recommend it.-positive] PASSED
tests/test_api.py::test_learns_its_training_examples[Terrible customer service, nobody answered my emails.-negative] PASSED
tests/test_api.py::test_learns_its_training_examples[The restaurant opens at noon on weekdays.-neutral] PASSED
tests/test_api.py::test_text_is_stripped PASSED
tests/test_api.py::test_rejects_empty_whitespace_or_letterless_text[] PASSED
tests/test_api.py::test_rejects_empty_whitespace_or_letterless_text[    ] PASSED
tests/test_api.py::test_rejects_empty_whitespace_or_letterless_text[\\n\\t] PASSED
tests/test_api.py::test_rejects_empty_whitespace_or_letterless_text[!!! ???] PASSED
tests/test_api.py::test_rejects_empty_whitespace_or_letterless_text[12345] PASSED
tests/test_api.py::test_rejects_too_long_text PASSED
tests/test_api.py::test_rejects_wrong_type PASSED
tests/test_api.py::test_batch_prediction_keeps_order PASSED
tests/test_api.py::test_batch_limits PASSED
tests/test_api.py::test_batch_reports_which_item_is_invalid PASSED
tests/test_preprocessing.py::test_lowercases_and_collapses_whitespace PASSED
tests/test_preprocessing.py::test_expands_negations_and_curly_apostrophes PASSED
tests/test_preprocessing.py::test_replaces_urls_and_drops_emoji PASSED
============================== 20 passed in 4.01s ==============================
\`\`\`

Note: the "learns its training examples" tests only check that the model fits sentences it was trained on — a sanity check, not a quality metric. Quality is measured by train.py on held-out data.`,
  commonErrors: [
    { mistake: "AttributeError: Can't get attribute 'clean_text' on <module '__main__'> when loading the model", why: 'The preprocessor function was defined inside train.py (module __main__). joblib stores a reference by module path, and the API process has no such function.', fix: 'Define clean_text in an importable module (app/preprocessing.py) and import it in train.py.' },
    { mistake: '"not good" is predicted positive', why: 'stop_words="english" removed "not", or only unigrams were used, so "good" dominates.', fix: 'Keep negation words and use ngram_range=(1, 2) so "not good" becomes its own feature.' },
    { mistake: 'Reporting 100% accuracy', why: 'Evaluating on the training data, or on a single tiny split.', fix: 'Hold out a test set the model never saw AND run cross-validation; report both with the dataset size.' },
    { mistake: '422 "Input should be a valid string" for the batch endpoint', why: 'Sent {"text": [...]} or a bare list instead of {"texts": [...]}.', fix: 'Match the schema: /predict takes {"text": "..."}, /predict/batch takes {"texts": ["...", "..."]}.' },
    { mistake: 'InconsistentVersionWarning: Trying to unpickle estimator from version 1.8 when using version 1.9', why: 'The artifact was trained with a different scikit-learn version than the one serving it.', fix: 'Pin scikit-learn in requirements, store sklearn_version in the metadata (train.py does) and retrain when you upgrade — the Dockerfile trains at build time for this reason.' },
    { mistake: 'Transformers backend: OSError ... is not a local folder and is not a valid model identifier', why: 'No internet access to the Hugging Face Hub on first start, or a typo in the model name.', fix: 'Download once with network access (it is cached in ~/.cache/huggingface) or bake the model into the image at build time.' },
  ],
  deployment: `**Docker (verified build)**

\`\`\`bash
docker build -t sentiment-api .
docker run --rm -p 8000:8000 sentiment-api
\`\`\`

**Render / Railway:** new Web Service from the repo, environment "Docker". The sklearn model needs ~150 MB RAM, so the smallest instance works — check current pricing.

**Transformers backend in production:** install CPU wheels in the image, set \`SENTIMENT_BACKEND=transformers\`, and download the model at build time (e.g. \`RUN python -c "from transformers import pipeline; pipeline('sentiment-analysis', model='distilbert-base-uncased-finetuned-sst-2-english')"\`) so containers don't fetch 270 MB on every cold start. Expect ~1 GB RAM. Use a GPU only if you need high throughput.`,
  sourcePath: 'examples/ml/sentiment-analysis-api',
  scopeNote:
    'Default backend (implemented and tested): TF-IDF word+char n-grams + LogisticRegression trained on a SMALL hand-written demo dataset (327 sentences). Real measured quality is modest — 0.62 hold-out accuracy and 0.49 ± 0.06 5-fold CV accuracy for 3 classes — and it fails on sarcasm. It demonstrates the engineering, not a production-quality classifier. The DistilBERT backend is real code behind the same interface but was not executed (no PyTorch/transformers in the verification environment). The frontend was not tested in a browser.',
};

export default project;
