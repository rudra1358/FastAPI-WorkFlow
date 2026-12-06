import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'ml-why-apis',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Why Do ML Projects Need APIs?',
    summary: 'A trained model sitting in a notebook helps nobody else; an API turns it into a service any website, app or program can ask for predictions.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['what-is-an-api', 'what-is-an-endpoint', 'what-is-json'],
    related: [
      'ml-notebook-not-enough',
      'model-deployment-and-serving',
      'training-vs-inference',
      'ml-prediction-endpoint',
      'one-model-many-clients',
    ],
    keywords: [
      'model api',
      'ml api',
      'serve model',
      'prediction service',
      'why api',
      'productionize model',
    ],
    learningObjectives: [
      'Explain why a model must be wrapped in an API before other software can use it',
      'Describe the full path from dataset to a prediction shown in a frontend',
      'Separate the offline training part from the online serving part of that path',
    ],
    what: `An **API** (Application Programming Interface) is a doorway that lets one program ask another program to do something. For ML, an **ML API** is a small web server that:

1. receives the input features of one case (for example an applicant's age, income and experience) as JSON over HTTP,
2. runs the trained model on them,
3. sends back the prediction as JSON.

The model itself stays on the server. Callers never see pandas, scikit-learn or your notebook — they only see a URL such as \`POST /predict\`.`,
    why: `After training you have a fitted object in memory (a \`Pipeline\`) or a file on disk (\`model.joblib\`). That is useless to:

- a **website** written in JavaScript, which cannot import a Python object,
- an **Android/iOS app**, which runs on a phone without your Python environment,
- another **team's service** written in Java or Go,
- a **business user** who just wants an answer.

All of them *can* send an HTTP request and read JSON. An API is the common language. It also gives you one place to **validate inputs**, **log predictions**, **control access** and **swap in a new model version** without touching any of the clients.`,
    how: `1. **Offline (once, or on a schedule):** you train and evaluate the model in a notebook or \`train.py\`, then **serialize** it (save it to a file) — e.g. \`joblib.dump(pipeline, "model.joblib")\`.
2. **Startup:** a FastAPI app starts and loads that file into memory **once**.
3. **Every request:** a client sends JSON → FastAPI validates it with a Pydantic model → the app turns it into a one-row DataFrame → \`pipeline.predict_proba(...)\` → the app returns JSON.
4. The client (frontend, mobile app, other service) shows or uses the result.

Training and serving are **separate programs** that only share the saved artifact.`,
    when: 'Whenever anyone or anything other than you, inside your own notebook, needs predictions: a web app, a mobile app, a dashboard, another microservice, a partner company, or an automated workflow.',
    whenNot: `- A one-off analysis whose result is a report or a chart — just share the notebook/report.
- Predictions needed only once a night for a whole table — a **batch job** that writes predictions to a database can be simpler than an always-on API (see *Batch vs real-time prediction*).
- Models that must run *on the device* without internet (some mobile apps) — those are exported to an on-device format instead.`,
    where: 'Loan pre-approval on a bank website, fraud scoring on every card payment, product recommendations in an online shop, spam filtering for an email service, price estimates in a real-estate app — all of these are a model behind an API.',
    analogy: 'Your trained model is a brilliant chef. A notebook is the chef cooking only for themselves at home. An API is the restaurant: a fixed menu (the input schema), waiters that take orders in a standard format (HTTP + JSON), and a kitchen that serves many customers — without customers ever entering the kitchen.',
    explanation: [
      {
        heading: 'The full path, end to end',
        body: `Read the visual below from left to right. The first six stages are **model building** — they happen **offline, separately, before** the API exists. The last four are **serving** — they happen live, for every request.

- **Dataset** → **Preprocessing** (impute, scale, encode) → **Feature engineering** → **Training** → **Evaluation** → **Serialization** (save to \`model.joblib\`)
- **FastAPI** loads the file → **Prediction endpoint** (\`POST /predict\`) → **Frontend** sends features → **Prediction result** is displayed

> Training is never triggered by a user request. The API only *uses* a model that was trained earlier.`,
      },
      {
        heading: 'What the API adds on top of the model',
        body: `- **A contract:** the input schema documents exactly which features, types and ranges are allowed.
- **Validation:** bad input (age = -5, income = "lots") is rejected with a clear 422 error instead of a silent garbage prediction.
- **Consistency:** the same preprocessing runs for every caller.
- **Versioning:** the response says which model version answered.
- **Observability:** one place to log inputs, outputs and latency for monitoring.
- **Security:** authentication, rate limits and HTTPS are applied once, at the door.`,
      },
      {
        heading: 'Three responsibilities — keep them apart',
        body: `- **Build** (data science): EDA, preprocessing, feature engineering, training, evaluation.
- **Serve** (application, *FastAPI*): load artifact, validate input, run inference, return response.
- **Operate** (MLOps): deploy, monitor, log, detect drift, retrain and update.

FastAPI is the middle layer. It does not replace your scikit-learn training code, and it does not replace monitoring/MLOps tooling.`,
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'From dataset to a prediction on screen',
      caption: 'Stages 1–6 run OFFLINE (notebook / train.py) and produce a file. Stages 7–10 run ONLINE, for every request. Training happens separately — the API never trains.',
      stages: [
        {
          id: 'data',
          label: 'Dataset',
          icon: 'Database',
          color: 'slate',
          detail: 'Historical, labelled examples — e.g. past loan applications with the final decision (approved = 1 / 0).',
          output: 'loans.csv (1000 rows)',
        },
        {
          id: 'prep',
          label: 'Data Preprocessing',
          icon: 'Filter',
          color: 'sky',
          detail: 'Fill missing values (SimpleImputer), scale numbers (StandardScaler), one-hot encode categories (OneHotEncoder). Offline step.',
          output: 'clean numeric matrix',
        },
        {
          id: 'fe',
          label: 'Feature Engineering',
          icon: 'Wand2',
          color: 'sky',
          detail: 'Create useful new columns, e.g. income per year of experience. Offline step.',
          output: 'final feature set',
        },
        {
          id: 'train',
          label: 'Model Training',
          icon: 'Dumbbell',
          color: 'violet',
          detail: 'model.fit(X_train, y_train) — possibly inside GridSearchCV. Slow, needs labels, runs offline.',
          output: 'fitted Pipeline',
        },
        {
          id: 'eval',
          label: 'Model Evaluation',
          icon: 'ClipboardCheck',
          color: 'violet',
          detail: 'Accuracy / ROC AUC on a held-out test set. Decide if the model is good enough to ship.',
          output: 'accuracy 0.93',
        },
        {
          id: 'save',
          label: 'Model Serialization',
          icon: 'Save',
          color: 'amber',
          detail: 'joblib.dump(pipeline, \'models/loan_model/1.0/model.joblib\') + metadata.json. This file is the hand-off between building and serving.',
          output: 'model.joblib + metadata.json',
        },
        {
          id: 'api',
          label: 'FastAPI',
          icon: 'Zap',
          color: 'emerald',
          detail: 'The app starts and loads the artifact ONCE (lifespan). From now on we are in the online, serving world.',
          output: 'model in memory',
        },
        {
          id: 'endpoint',
          label: 'Prediction Endpoint',
          icon: 'Route',
          color: 'emerald',
          detail: 'POST /predict validates the JSON with Pydantic, builds a one-row DataFrame, calls predict_proba.',
          output: '{"prediction": 1, ...}',
        },
        {
          id: 'frontend',
          label: 'Frontend',
          icon: 'Monitor',
          color: 'pink',
          detail: 'A React page / mobile app sends the applicant\'s data with fetch() and waits for JSON.',
          output: 'HTTP request',
        },
        {
          id: 'result',
          label: 'Prediction Result',
          icon: 'BadgeCheck',
          color: 'teal',
          detail: 'The user sees \'Approved (62% probability)\'. Nobody outside the server ever touched the model file.',
          output: 'Approved',
        },
      ],
    },
    examples: [
      {
        id: 'ml-why-apis-http',
        title: 'What a client actually sees: one HTTP request, one JSON answer',
        language: 'http',
        description: 'This is the loan-approval API you will build step by step in 18.3. Any program that can send HTTP can use it — no Python, no scikit-learn, no notebook required on the client side.',
        code: `POST /predict HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{"age": 30, "income": 50000, "experience": 5}`,
        run: 'uvicorn app.main:app   (then send the request with curl, Postman, fetch() or Swagger UI at /docs)',
        output: `POST /predict {"age": 30, "income": 50000, "experience": 5}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.622, "model_version": "1.0"}

POST /predict {"age": 25, "income": 30000, "experience": 2}
-> 200 {"prediction": 0, "prediction_label": "Rejected", "probability": 0.076, "model_version": "1.0"}

POST /predict {"age": 15, "income": "lots", "experience": 5}
-> 422 {"detail": [{"type": "greater_than_equal", "loc": ["body", "age"], "msg": "Input should be greater than or equal to 18", "input": 15, "ctx": {"ge": 18}}, {"type": "float_parsing", "loc": ["body", "income"], "msg": "Input should be a valid number, unable to parse string as a number", "input": "lots"}]}

POST /predict {"age": 30, "income": 50000, "experience": 5, "credit_score": 700}
-> 422 {"detail": [{"type": "extra_forbidden", "loc": ["body", "credit_score"], "msg": "Extra inputs are not permitted", "input": 700}]}`,
        outputNote: 'Real responses from the 18.3 loan API, captured with FastAPI 0.165 TestClient. Note how invalid input never reaches the model.',
        executionSteps: [
          'The client sends JSON with three features to POST /predict.',
          'FastAPI validates it against the input schema (types, ranges, no extra fields).',
          'Valid input becomes a one-row DataFrame in the exact training column order.',
          'The pipeline (scaler + logistic regression) loaded at startup computes P(approved).',
          'The API returns the class, a human-readable label, the probability and the model version.',
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking the API should train the model when a request comes in.',
        why: 'Training is slow (seconds to hours), needs labelled data, and would give each caller a different model.',
        fix: 'Train offline, save the artifact, and let the API only load and use it.',
      },
      {
        mistake: 'Sending the model file to the frontend team so they can \'run it themselves\'.',
        why: 'JavaScript cannot load a scikit-learn pickle, every client would duplicate preprocessing, and you lose control over versions.',
        fix: 'Expose one prediction endpoint; clients send features and receive predictions.',
      },
      {
        mistake: 'Skipping input validation because \'the frontend already checks it\'.',
        why: 'Any program can call your API directly; models happily return confident nonsense for impossible inputs.',
        fix: 'Validate every feature on the server with a Pydantic schema.',
      },
    ],
    bestPractices: [
      'Treat the saved artifact as the only hand-off between training code and serving code.',
      'Design the API contract (input/output schemas) before writing the endpoint.',
      'Return the model version with every prediction.',
      'Keep the API thin: validation, inference, response — heavy work belongs to training or background jobs.',
    ],
    realWorld: 'A lending startup\'s data scientist trains a loan model in Jupyter. The web team builds a React application form. They agree on one contract: `POST /predict` with age, income and experience, returning a label and probability. The data scientist can retrain and ship version 1.1 without the web team changing a single line, because the contract stays the same.',
    quiz: [
      {
        question: 'Why can\'t a React frontend simply use your `model.joblib` file?',
        options: [
          'It is too large to download',
          'JavaScript cannot load Python/scikit-learn objects, and preprocessing would be duplicated',
          'joblib files are encrypted',
          'Browsers block .joblib files',
        ],
        answer: 1,
        explanation: 'A joblib file is a pickled Python object. Only Python with the same libraries can load it. An API lets any language use the model via HTTP + JSON.',
      },
      {
        question: 'In the dataset → prediction pipeline, which stage is the hand-off between building and serving?',
        options: [
          'Feature engineering',
          'Model evaluation',
          'Model serialization (saving the artifact)',
          'The frontend',
        ],
        answer: 2,
        explanation: 'Training code ends by saving the artifact; the API starts by loading it. That file is the contract between the two worlds.',
      },
      {
        question: 'When does model training happen in a typical ML API system?',
        options: [
          'On every prediction request',
          'When the API starts',
          'Offline, in a separate training process, before deployment',
          'Inside the frontend',
        ],
        answer: 2,
        explanation: 'Training is offline and separate. The API only loads the already-trained artifact and performs inference.',
      },
    ],
  },
  {
    id: 'ml-notebook-not-enough',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Why a Jupyter Notebook Is Not Enough',
    summary: 'Notebooks are perfect for exploring and training, but they cannot serve other users: hidden state, no validation, no concurrency, and nothing else can call them.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['ml-why-apis'],
    related: [
      'training-in-notebook',
      'separating-training-inference-code',
      'model-deployment-and-serving',
    ],
    keywords: ['jupyter', 'notebook', 'ipynb', 'production', 'hidden state', 'reproducibility'],
    learningObjectives: [
      'List the concrete limitations of notebooks for serving predictions',
      'Explain hidden state and out-of-order execution',
      'Know which parts of notebook work move into train.py and which into the API',
    ],
    what: 'A **Jupyter Notebook** is an interactive document of *cells* you run one at a time; variables live in a background Python process called the **kernel**. It is the best tool for *exploring* data and *experimenting* with models — and the wrong tool for *serving* predictions to other people.',
    why: `A notebook cannot:

- **be called** by a website or app — there is no URL to send a request to;
- **guarantee** the same result tomorrow — cells can be run out of order, and the kernel's memory ("hidden state") may contain variables from cells you already deleted;
- **validate** input — a mistyped feature just flows into the model;
- **serve many users at once** — one kernel, one person, one cell at a time;
- **survive restarts** — close the laptop and the "service" is gone.`,
    how: `Keep the notebook for what it is good at, then **extract** the result:

1. Explore and experiment in the notebook (EDA, \`GridSearchCV\`, plots).
2. Move the final, chosen training steps into a script, \`train.py\`, that runs top-to-bottom and saves an artifact.
3. Write the serving code in a separate package (\`app/\`) that only loads the artifact and predicts.`,
    when: 'Use notebooks for EDA, quick experiments, comparing models, visualising results and writing reports.',
    whenNot: 'Do not use a notebook as the thing that answers real users, runs nightly jobs, or is the \'source of truth\' for how the production model was trained.',
    where: 'Almost every ML team works this way: research notebooks in an `notebooks/` folder, a `train.py` (or a pipeline in a tool like Airflow/Prefect) for reproducible training, and an `app/` folder with the FastAPI service.',
    analogy: 'A notebook is a chef\'s test kitchen: messy, creative, full of half-finished experiments. A restaurant needs a written recipe (train.py) and a service counter (the API). You would not seat customers in the test kitchen.',
    explanation: [
      {
        heading: 'Hidden state, in one picture',
        body: `\`\`\`text
[cell 3] scaler = StandardScaler().fit(X)      # ran yesterday
[cell 7] X = X.drop(columns="age")            # ran later, then edited
[cell 5] model.fit(scaler.transform(X), y)    # re-run today -> which X? which scaler?
\`\`\`

The execution counter on the left tells you the *order you ran* cells, which is not the order they appear. Restarting the kernel and running *all cells top to bottom* (\`Kernel → Restart & Run All\`) is the minimum check before trusting a notebook result.`,
      },
      {
        heading: 'Notebook vs train.py vs API',
        body: `- **Notebook** — explore, try, visualise. Output: understanding and a chosen approach.
- **train.py** — reproducible: same data + same code → same model file. Output: \`model.joblib\` + \`metadata.json\`.
- **FastAPI app** — loads the file, validates input, predicts, returns JSON. Output: a running service.`,
      },
      {
        heading: 'Concrete things the API gives you that a notebook can\'t',
        body: `- A stable URL (\`POST /predict\`) and automatic docs (\`/docs\`).
- Input validation with clear 422 errors.
- Concurrency: many requests handled by one server process (and several processes if needed).
- Health checks, logging, authentication, versioning.`,
      },
    ],
    examples: [
      {
        id: 'notebook-cells',
        title: 'Typical notebook work (EDA + model search) — great for exploring',
        language: 'python',
        filename: 'explore.ipynb (cells shown as one script)',
        description: 'Exactly the kind of code you already write. It answers *which model is best*. It does not give anyone a way to *use* the model. `make_data.py` (shown in the topic *Training a model in a Jupyter Notebook*) generates the synthetic loan data used throughout this module.',
        code: `# %% [cell 1] load data
import pandas as pd
from make_data import make_loan_data

df = make_loan_data(n=1000, seed=42)
print(df.shape)

# %% [cell 2] quick EDA
print(df.describe().round(1).loc[["mean", "min", "max"]])
print(df.isna().sum().to_dict())
print(df.groupby("employment_type")["approved"].mean().round(2).to_dict())

# %% [cell 3] try a model with cross-validation
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

pre = ColumnTransformer([
    ("num", Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]),
     ["age", "income", "experience"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["employment_type"]),
])
pipe = Pipeline([("preprocess", pre), ("model", LogisticRegression(max_iter=1000))])
search = GridSearchCV(pipe, {"model__C": [0.01, 0.1, 1, 10]}, cv=5, scoring="roc_auc")
search.fit(df.drop(columns="approved"), df["approved"])
print("best:", search.best_params_, "cv roc_auc:", round(search.best_score_, 3))`,
        lineByLine: [
          {
            lines: '2-6',
            text: 'Load the data. `make_loan_data` creates 1000 synthetic loan applications with a fixed random seed, so you get the same rows every time.',
          },
          {
            lines: '9-11',
            text: 'Quick EDA: summary statistics, missing values per column, approval rate per employment type.',
          },
          {
            lines: '14-25',
            text: 'The familiar preprocessing: impute + scale numeric columns, one-hot encode the category, then logistic regression — all inside one Pipeline.',
          },
          {
            lines: '26-28',
            text: 'GridSearchCV tries 4 values of C with 5-fold cross-validation and reports the best ROC AUC.',
          },
        ],
        run: 'python notebook_cells.py   (or run the cells in Jupyter)',
        output: `(1000, 5)
       age    income  experience  approved
mean  40.1   57646.7        15.1       0.7
min   21.0    8000.0         0.0       0.0
max   59.0  121500.0        37.0       1.0
{'age': 0, 'income': 51, 'experience': 0, 'employment_type': 0, 'approved': 0}
{'salaried': 0.72, 'self_employed': 0.71, 'unemployed': 0.33}
best: {'model__C': 1} cv roc_auc: 0.983`,
        outputNote: 'Real output (pandas 3.1, scikit-learn 1.9). The best model now lives only in this kernel\'s memory — next step is train.py + an artifact.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Copy-pasting notebook cells into the API endpoint (including `fit`).',
        why: 'The API would retrain on every request or depend on variables that only existed in the kernel.',
        fix: 'Move training into train.py; the API only loads the saved artifact.',
      },
      {
        mistake: 'Trusting a model whose notebook was never re-run from a clean kernel.',
        why: 'Hidden state may mean the saved model was trained on different data than the visible code suggests.',
        fix: 'Restart & Run All, or better, train with a script.',
      },
      {
        mistake: 'Sharing a notebook link as \'the model service\'.',
        why: 'Nobody else can call it, and it dies with your kernel.',
        fix: 'Serve the artifact with FastAPI.',
      },
    ],
    bestPractices: [
      'Notebooks for exploration, scripts for training, FastAPI for serving.',
      'Fix random seeds (`random_state=42`) so experiments are reproducible.',
      'Before saving a model, re-run everything from a fresh kernel or a script.',
    ],
    realWorld: 'A data scientist finds the best churn model in a notebook. Instead of pasting cells into the backend, she writes `train.py` (runs nightly in CI, saves `models/churn/1.3/`) and a 60-line FastAPI app that loads it. The notebook stays in the repo as documentation of the research.',
    quiz: [
      {
        question: 'What is \'hidden state\' in a notebook?',
        options: [
          'Variables stored in a database',
          'Values in the kernel\'s memory left over from cells run earlier or since deleted',
          'Encrypted cells',
          'Cells that are collapsed',
        ],
        answer: 1,
        explanation: 'The kernel remembers everything ever run, in the order it was run, so visible code and actual state can disagree.',
      },
      {
        question: 'Which part of notebook work belongs in the FastAPI app?',
        options: ['GridSearchCV', 'Plots', 'Loading the saved artifact and calling predict', 'EDA'],
        answer: 2,
        explanation: 'The API only needs inference: load once, validate, predict.',
      },
      {
        question: 'Why can\'t a mobile app use your notebook directly?',
        options: [
          'Notebooks have no network-callable endpoint and depend on a running kernel',
          'Notebooks are too slow',
          'Phones block Python',
          'Notebooks can\'t load models',
        ],
        answer: 0,
        explanation: 'A notebook is an interactive document, not a service. Nothing outside can send it a request.',
      },
    ],
  },
  {
    id: 'model-deployment-and-serving',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Model Deployment vs Model Serving',
    summary: 'Deployment is the process of getting a model running in production; serving is the running system that answers prediction requests.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['ml-why-apis'],
    related: [
      'ml-inference',
      'fastapi-vs-model-serving-platforms',
      'batch-vs-realtime-prediction',
      'docker-basics',
      'production-servers',
    ],
    keywords: ['deploy model', 'model serving', 'production', 'uvicorn', 'inference server'],
    learningObjectives: [
      'Define model deployment and model serving and tell them apart',
      'List the steps of deploying a FastAPI model service',
      'Run the loan model API locally as a real server and call it',
    ],
    what: `- **Model deployment** — the *process* of taking a trained model and making it available where real users/systems can use it: packaging the code and artifact, shipping them to a server or cloud, starting them, and later replacing them with new versions.
- **Model serving** — the *running thing*: a process that keeps the model loaded and answers prediction requests (over HTTP, gRPC, a queue…). Your FastAPI app is a model **server**.

Deployment is the verb ("we deployed v1.1 on Monday"); serving is the ongoing job ("the service serves 300 predictions per second").`,
    why: 'Separating the two ideas helps you reason about problems: a slow prediction is a *serving* problem (model too big, loaded per request); a wrong model version in production is a *deployment* problem (wrong artifact shipped).',
    how: `A typical deployment of a FastAPI model service:

1. \`train.py\` produces \`models/loan_model/1.0/model.joblib\` + \`metadata.json\`.
2. The API code and the artifact are packaged — usually in a **Docker image** (a portable box containing Python, libraries, code and model).
3. The image is started on a server/cloud with a production server command (e.g. \`fastapi run\` or \`uvicorn app.main:app --host 0.0.0.0\`).
4. A health check confirms the model loaded; traffic is routed to it.
5. Later: build a new image with model 1.1, deploy it, switch traffic, keep 1.0 for rollback.`,
    when: 'Think \'deployment\' when planning releases, rollbacks, environments (dev/staging/prod) and infrastructure. Think \'serving\' when designing endpoints, latency, memory and throughput.',
    where: 'Cloud platforms (AWS, GCP, Azure), Kubernetes clusters, a single VM, or a PaaS such as Render/Railway/Fly.io. Dedicated serving tools (BentoML, Triton, KServe) are covered in *FastAPI vs specialized model-serving platforms*.',
    analogy: 'Deployment is moving a vending machine into the office lobby and plugging it in. Serving is the machine handing out snacks all day.',
    explanation: [
      {
        heading: 'What gets deployed',
        body: `- **Code:** the FastAPI app (\`app/\`), with pinned library versions (\`requirements.txt\`).
- **Artifact:** the model file(s) and metadata — either copied into the image or downloaded at startup from storage (S3, a model registry).
- **Configuration:** which model version to load, environment variables, secrets.`,
      },
      {
        heading: 'Serving styles',
        body: `- **Online / real-time serving:** an always-on API answers one request in milliseconds (this module's focus).
- **Batch serving:** a scheduled job scores a whole table and stores results.
- **Streaming serving:** predictions on events from a queue such as Kafka.
- **On-device / edge:** the model is exported (e.g. ONNX, Core ML, TFLite/LiteRT) and runs inside the phone or browser.`,
      },
    ],
    examples: [
      {
        id: 'serve-locally',
        title: 'Serving the loan model as a real server (locally)',
        language: 'bash',
        description: 'The simplest \'deployment\': start the API process on your own machine and call it. In production the same command runs inside a container on a server.',
        code: `# 1. train once (offline) -> writes models/loan_model/1.0/
python train.py

# 2. serve: start the API process (keeps the model in memory)
uvicorn app.main:app --port 8000

# 3. in another terminal: ask for a prediction
curl -X POST http://127.0.0.1:8000/predict \\
     -H "Content-Type: application/json" \\
     -d '{"age": 30, "income": 50000, "experience": 5}'`,
        output: `# uvicorn log
INFO:     Started server process [3184]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     127.0.0.1:39058 - "POST /predict HTTP/1.1" 200 OK

# curl
{"prediction":1,"prediction_label":"Approved","probability":0.622,"model_version":"1.0"}`,
        outputNote: 'Real output on Linux (uvicorn 0.55). On Windows PowerShell use `curl.exe` and escape the JSON quotes, or simply use Swagger UI at http://127.0.0.1:8000/docs. Process ids will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling \'I trained a model\' a deployment.',
        why: 'Nothing is available to users until a serving process runs somewhere reachable.',
        fix: 'Deployment ends when a health-checked service answers real requests.',
      },
      {
        mistake: 'Deploying code without pinning library versions.',
        why: 'The server may install a newer scikit-learn than the one used for training, which can break unpickling or change results.',
        fix: 'Pin versions in requirements.txt and record them in model metadata.',
      },
      {
        mistake: 'Using `fastapi dev` / `--reload` in production.',
        why: 'Reload mode watches files and is meant for development only.',
        fix: 'Use `fastapi run` or uvicorn without --reload (see the deployment module).',
      },
    ],
    bestPractices: [
      'Make deployments repeatable (Docker image + pinned requirements).',
      'Keep the previous model version available for instant rollback.',
      'Expose a health/readiness endpoint so the platform knows when the model is loaded.',
    ],
    realWorld: 'An insurance company deploys its claim-fraud model as a Docker image to Kubernetes. Deployment = CI builds image `fraud-api:1.4`, Kubernetes rolls it out pod by pod, checking `/health/ready`. Serving = each pod keeps the model in memory and scores claims in ~15 ms.',
    quiz: [
      {
        question: 'Which statement describes model **serving**?',
        options: [
          'Copying model.joblib to a server',
          'A running process that keeps the model loaded and answers prediction requests',
          'Retraining the model weekly',
          'Evaluating on a test set',
        ],
        answer: 1,
        explanation: 'Serving is the ongoing job of answering requests; deployment is getting that service into production.',
      },
      {
        question: 'Which is a *deployment* problem?',
        options: [
          'Predictions take 2 s because the model is loaded per request',
          'Production runs model 1.0 although 1.1 was approved',
          'Input validation is missing',
          'Probabilities are not calibrated',
        ],
        answer: 1,
        explanation: 'Shipping the wrong artifact/version is a deployment issue.',
      },
      {
        question: 'What is usually packaged together in a deployment of a FastAPI ML service?',
        options: [
          'Only the notebook',
          'API code, pinned dependencies, configuration and the model artifact (or a way to fetch it)',
          'Only the dataset',
          'Only the model file',
        ],
        answer: 1,
        explanation: 'The service needs code, libraries, config and the artifact.',
      },
    ],
  },
  {
    id: 'ml-inference',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'What Is Inference?',
    summary: 'Inference means using an already-trained model to compute a prediction for new input — fast arithmetic with numbers learned during training.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['ml-why-apis'],
    related: ['training-vs-inference', 'prediction-probabilities', 'cpu-bound-inference'],
    keywords: ['inference', 'predict', 'forward pass', 'scoring', 'prediction'],
    learningObjectives: [
      'Define inference and contrast it with training',
      'See that inference for a fitted pipeline is just arithmetic with stored parameters',
      'Understand why inference must apply the same preprocessing as training',
    ],
    what: `**Inference** (also called *prediction* or *scoring*) is running a trained model on **new** data to get an output. In scikit-learn it is any call to \`predict\`, \`predict_proba\` or \`transform\` on a fitted object. In deep learning it is called a **forward pass** — pushing numbers through the network once, without changing it.

During inference the model **does not learn**. It only uses the parameters (weights, tree splits, scaler means…) that training stored.`,
    why: 'Inference is the *only* thing your API does with the model. Knowing it is cheap, deterministic arithmetic explains why we load the model once, why we can serve many requests per second on a CPU, and why preprocessing must match training exactly.',
    how: `For the loan pipeline (StandardScaler + LogisticRegression):

1. Scale each feature with the **mean and std learned in training**: \`(x - mean) / std\`.
2. Multiply by the **learned weights**, add the **intercept**: \`z = w·x + b\`.
3. Squash with the sigmoid: \`p = 1 / (1 + e^-z)\` → probability of class 1.
4. Compare with a threshold (0.5) → class 0 or 1.

The example below does all four steps by hand and gets exactly the library's answer.`,
    when: 'Every time someone needs a prediction: per API request, per row in a batch job, per frame of a video stream.',
    where: 'Inside `POST /predict`, inside nightly scoring scripts, inside streaming consumers — anywhere a trained model is used rather than trained.',
    analogy: 'Training is a student studying for months to learn the rules. Inference is the same student answering one exam question in seconds using what they already learned.',
    explanation: [
      {
        heading: 'Inference is deterministic (for classical ML)',
        body: 'Same model + same input → same output, every time. That makes it testable: you can write a unit test asserting that a known applicant gets a known probability. (Some deep-learning layers behave differently in training mode — that is why PyTorch code calls `model.eval()` before inference.)',
      },
      {
        heading: 'Inference cost',
        body: `- Logistic regression: a few multiplications — microseconds.
- Random forest with 300 trees: walk 300 trees — milliseconds.
- Deep networks / LLMs: millions to billions of multiplications — that is where GPUs help.

Inference is **CPU-bound** work (pure computation). How to keep it from blocking the server is covered in *CPU-bound inference* (18.7).`,
      },
    ],
    examples: [
      {
        id: 'inference-by-hand',
        title: 'Inference by hand vs predict_proba',
        language: 'python',
        filename: 'inference_by_hand.py',
        description: 'Loads the loan pipeline trained in 18.3 (`train.py`) and reproduces `predict_proba` with plain arithmetic, proving that inference is just applying stored numbers.',
        code: `import math

import joblib
import pandas as pd

pipeline = joblib.load("models/loan_model/1.0/model.joblib")   # trained earlier by train.py
scaler, model = pipeline.named_steps["scaler"], pipeline.named_steps["model"]

applicant = {"age": 30, "income": 50000, "experience": 5}

# 1. What the library does for you
p_library = pipeline.predict_proba(pd.DataFrame([applicant]))[0, 1]

# 2. The same inference "by hand" -- just arithmetic with numbers learned in training
x = [applicant[f] for f in ["age", "income", "experience"]]
scaled = [(v - m) / s for v, m, s in zip(x, scaler.mean_, scaler.scale_)]
z = sum(w * v for w, v in zip(model.coef_[0], scaled)) + model.intercept_[0]
p_by_hand = 1 / (1 + math.exp(-z))

print("learned weights :", [round(float(w), 3) for w in model.coef_[0]])
print("scaled input    :", [round(float(v), 3) for v in scaled])
print(f"z = w.x + b     : {z:.3f}")
print(f"sigmoid(z)      : {p_by_hand:.3f}")
print(f"predict_proba   : {p_library:.3f}")`,
        lineByLine: [
          {
            lines: '6-7',
            text: 'Load the saved pipeline and grab its two fitted steps: the scaler (stores mean_/scale_) and the logistic regression (stores coef_/intercept_).',
          },
          {
            lines: '12',
            text: 'The normal way: one call does scaling + model.',
          },
          {
            lines: '15-16',
            text: 'Put features in training order and standardise them with the TRAINING mean and std.',
          },
          {
            lines: '17',
            text: 'Weighted sum plus intercept — the linear part of logistic regression.',
          },
          {
            lines: '18',
            text: 'Sigmoid turns z into a probability between 0 and 1.',
          },
          {
            lines: '20-24',
            text: 'Print the intermediate numbers and compare the results.',
          },
        ],
        run: 'python inference_by_hand.py',
        output: `learned weights : [0.365, 3.128, 1.196]
scaled input    : [-0.908, -0.286, -0.932]
z = w.x + b     : 0.498
sigmoid(z)      : 0.622
predict_proba   : 0.622`,
        outputNote: 'Real output. Income has by far the largest weight (3.128) — this synthetic data was generated mainly from income.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `fit` (or `fit_transform`) at inference time.',
        why: 'That re-learns parameters from a single request — the scaler would compute a mean from one row and everything becomes garbage.',
        fix: 'At inference only call `transform` / `predict` / `predict_proba` on already-fitted objects.',
      },
      {
        mistake: 'Feeding raw features to a model that was trained on scaled ones.',
        why: 'The learned weights assume scaled inputs; raw income of 50000 makes z enormous.',
        fix: 'Save and load the whole Pipeline so scaling is part of inference.',
      },
    ],
    bestPractices: [
      'Never call `fit` in serving code.',
      'Write a unit test that pins one known input to its expected output.',
      'Measure inference latency early — it decides your architecture.',
    ],
    realWorld: 'A card-payment fraud model scores every transaction. Training happens weekly on billions of rows; inference runs ~2 ms per payment, inside the payment flow, millions of times a day.',
    quiz: [
      {
        question: 'What happens to the model\'s parameters during inference?',
        options: [
          'They are updated slightly',
          'They are only read, never changed',
          'They are re-initialised',
          'They are saved to disk',
        ],
        answer: 1,
        explanation: 'Inference uses learned parameters; only training changes them.',
      },
      {
        question: 'Which call is inference?',
        options: [
          'pipeline.fit(X, y)',
          'GridSearchCV(...).fit(X, y)',
          'pipeline.predict_proba(new_rows)',
          'scaler.fit_transform(X_train)',
        ],
        answer: 2,
        explanation: 'predict / predict_proba / transform on a fitted object are inference.',
      },
      {
        question: 'In the by-hand example, where do the mean and std used for scaling come from?',
        options: [
          'From the request',
          'From the training data, stored inside the fitted scaler',
          'They are always 0 and 1',
          'From the test set',
        ],
        answer: 1,
        explanation: 'The scaler memorised them during fit on training data; inference must reuse them.',
      },
    ],
  },
  {
    id: 'training-vs-inference',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Training vs Inference',
    summary: 'Training learns parameters from many labelled rows (slow, offline, occasional); inference applies them to new rows (fast, online, constant).',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['ml-inference'],
    related: [
      'offline-training-online-inference',
      'separating-training-inference-code',
      'training-serving-skew',
      'why-not-load-per-request',
    ],
    keywords: ['training', 'inference', 'fit', 'predict', 'offline', 'online', 'latency'],
    learningObjectives: [
      'Compare training and inference on input, output, speed, frequency and hardware',
      'Measure the real time difference between fit and predict',
      'Explain why the two belong in different programs',
    ],
    what: `- **Training** = \`fit\`: the algorithm looks at many **labelled** examples (features + correct answer) and adjusts its parameters to make good predictions.
- **Inference** = \`predict\`: the fitted model computes an answer for **new, unlabelled** input.`,
    why: 'Because they have completely different requirements, they are built, run, scaled and monitored differently. Mixing them (e.g. training inside the API) is the most common architecture mistake beginners make.',
    how: `- **Input:** training uses thousands–billions of *labelled* rows; inference uses one row (or a batch) *without* a label.
- **Output:** training produces a fitted model (an artifact file); inference produces a prediction.
- **Speed:** training takes seconds → days; inference takes microseconds → seconds.
- **Frequency:** training runs occasionally (weekly, when new data arrives); inference runs constantly (every request).
- **Where:** training runs in a notebook, \`train.py\` or a training cluster; inference runs in the FastAPI service or a batch job.
- **Hardware:** training is often heavy (many CPUs/GPUs); inference is usually modest (CPU is fine for classical ML).
- **Failure impact:** a bad training run means a bad model is *not shipped*; a broken inference service means users get errors or wrong answers *right now*.`,
    when: 'Use this distinction every time you decide where a piece of code belongs: if it needs labels or calls `fit`, it is training; if it only needs features and a fitted model, it is inference.',
    where: 'ML platforms literally separate them: training pipelines (Airflow, Kubeflow, SageMaker Training) vs serving endpoints (FastAPI, KServe, SageMaker Endpoints).',
    analogy: 'Training is writing and printing a dictionary (months of work, once). Inference is looking up one word in it (seconds, millions of times).',
    explanation: [
      {
        heading: 'Hardware reality for your laptop',
        body: `Your laptop (Windows, RTX 3050 with 6 GB of GPU memory) is plenty for this module:

- scikit-learn models train and infer on the **CPU** — scikit-learn does not use the GPU at all.
- A 6 GB GPU is useful later for training *small* neural networks or running small deep-learning models; it is not needed for serving classical ML.
- Inference servers in production are very often CPU-only machines.`,
      },
      {
        heading: 'Why the asymmetry matters for APIs',
        body: `Because inference is fast and training is slow:

- the API loads a **pre-trained** model at startup and only does inference per request;
- retraining runs elsewhere (a scheduled job) and produces a **new version** of the artifact;
- the API picks up the new version on its next deployment or via a controlled reload.`,
      },
    ],
    examples: [
      {
        id: 'train-vs-infer-timing',
        title: 'Measure it: GridSearchCV training vs one prediction',
        language: 'python',
        filename: 'train_vs_infer.py',
        description: 'Trains a random forest with a small grid search (training) and then predicts for one new applicant (inference), timing both.',
        code: `import time

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GridSearchCV

from make_data import make_loan_data

df = make_loan_data(n=5000).dropna()
X, y = df[["age", "income", "experience"]], df["approved"]

# ---------------- TRAINING: learn from thousands of labelled rows ----------------
t0 = time.perf_counter()
search = GridSearchCV(
    RandomForestClassifier(random_state=0),
    {"n_estimators": [100, 200], "max_depth": [5, 10, None]},
    cv=5,
)
search.fit(X, y)                      # 6 settings x 5 folds = 30 fits (+1 refit)
train_s = time.perf_counter() - t0
print(f"Training  : {train_s:6.2f} s  | best params {search.best_params_}")

# ---------------- INFERENCE: answer for ONE new applicant ----------------
model = search.best_estimator_
new_applicant = pd.DataFrame([{"age": 30, "income": 50000, "experience": 5}])
t0 = time.perf_counter()
proba = model.predict_proba(new_applicant)[0, 1]
infer_ms = (time.perf_counter() - t0) * 1000
print(f"Inference : {infer_ms:6.1f} ms | P(approved) = {proba:.3f}")`,
        lineByLine: [
          {
            lines: '9-10',
            text: '5000 synthetic labelled applications (rows with missing income dropped).',
          },
          {
            lines: '13-21',
            text: 'TRAINING: 6 hyper-parameter combinations × 5 CV folds = 30 forests fitted, plus a final refit on all data.',
          },
          {
            lines: '24',
            text: 'The winning, fitted model — this is what you would save with joblib.',
          },
          {
            lines: '25-29',
            text: 'INFERENCE: one new applicant, one predict_proba call.',
          },
        ],
        run: 'python train_vs_infer.py',
        output: `Training  :   9.50 s  | best params {'max_depth': 5, 'n_estimators': 200}
Inference :    9.3 ms | P(approved) = 0.678`,
        outputNote: 'Real output on a 4-core Linux container; timings vary by machine. Training was ~1000× slower than one inference — and real training sets are far bigger.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting `model.fit(...)` inside a FastAPI endpoint.',
        why: 'Every request would take seconds, block the server, and produce a different model.',
        fix: 'Train in train.py; serve the saved artifact.',
      },
      {
        mistake: 'Assuming inference needs a GPU because training did.',
        why: 'Most classical-ML inference is microseconds on a CPU; GPUs add cost and complexity.',
        fix: 'Measure first. Use GPUs for large deep-learning models only.',
      },
      {
        mistake: 'Fitting preprocessing on inference data.',
        why: 'Statistics must come from training data; refitting on new data changes the meaning of features.',
        fix: 'Save the fitted preprocessing with the model (Pipeline).',
      },
    ],
    bestPractices: [
      'Keep training and serving in separate entry points (train.py vs app/main.py).',
      'Record training data version, parameters and metrics alongside the artifact.',
      'Benchmark inference latency on the real serving hardware.',
    ],
    realWorld: 'A recommendation team retrains every night on a GPU cluster for 3 hours. The serving API, running on cheap CPU machines, loads the new model each morning and answers 5,000 requests per second at ~20 ms each.',
    quiz: [
      {
        question: 'Which needs labelled data?',
        options: ['Inference', 'Training', 'Both', 'Neither'],
        answer: 1,
        explanation: 'Training learns from examples with known answers; inference predicts unknown answers.',
      },
      {
        question: 'What is the output of training?',
        options: ['A prediction', 'A fitted model / artifact', 'A JSON response', 'A dataset'],
        answer: 1,
        explanation: 'Training produces learned parameters, saved as an artifact.',
      },
      {
        question: 'Your scikit-learn model must answer 50 requests per second. What hardware do you start with?',
        options: ['A large GPU', 'A normal CPU machine, then measure', 'A TPU', 'Your phone'],
        answer: 1,
        explanation: 'scikit-learn inference runs on CPU and is usually fast; measure before adding hardware.',
      },
    ],
  },
  {
    id: 'offline-training-online-inference',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Offline Training vs Online Inference',
    summary: 'Train in a scheduled, offline process that writes a versioned artifact; serve it in an always-on online API that only reads that artifact.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['training-vs-inference'],
    related: [
      'batch-vs-realtime-prediction',
      'model-versioning',
      'loading-models-lifespan',
      'separating-training-inference-code',
    ],
    keywords: ['offline', 'online', 'retraining', 'schedule', 'artifact', 'hand-off'],
    learningObjectives: [
      'Describe the offline/online split and the artifact that connects them',
      'Explain how a retrained model reaches the online API',
      'Know what \'online\' means in latency terms',
    ],
    what: `- **Offline training:** training runs *without a user waiting* — on a schedule (nightly, weekly) or by hand — reading historical data and writing a model artifact.
- **Online inference:** an always-running service answers requests *while someone waits* (a user on a web page, a payment in progress), typically in milliseconds.

The **artifact** (model file + metadata) is the only connection between them.`,
    why: 'It lets each side optimise for its own needs: offline can be slow, use big machines and lots of data; online must be fast, stable and cheap. It also makes rollbacks trivial — the online side just loads an older artifact.',
    how: `1. **Offline:** \`python train.py\` → evaluates → writes \`models/loan_model/1.0/model.joblib\` + \`metadata.json\` (or uploads to S3 / a model registry such as MLflow).
2. **Promotion:** a human or a CI check decides the new version is good enough.
3. **Online:** the FastAPI service loads that version at startup and answers requests.
4. **Repeat:** new data arrives → retrain → \`1.1\` → deploy → the service now answers with \`1.1\`.`,
    when: 'This is the default architecture for almost all supervised ML APIs.',
    whenNot: 'Online learning (models that update on every new event, e.g. some recommender/bandit systems) blurs the line — a specialist topic beyond this module.',
    where: 'Credit scoring, churn prediction, demand forecasting, fraud detection, recommendation — retrained offline, served online.',
    analogy: 'A newspaper is written and printed overnight (offline). In the morning, thousands of people read it instantly (online). Tomorrow there is a new edition.',
    explanation: [
      {
        heading: 'Where the artifact lives',
        body: `- **Local folder** (\`models/loan_model/1.0/\`) — simplest, used in this module.
- **Object storage** (S3, Azure Blob, GCS) — the API downloads the version it is configured to use.
- **Model registry** (MLflow Model Registry, SageMaker, Vertex AI) — stores versions with stages like *Staging* / *Production*.`,
      },
      {
        heading: 'Online latency vocabulary',
        body: '*Latency* is how long one request takes; *throughput* is how many requests per second the service handles. Online inference usually targets tens of milliseconds of latency. Users notice anything above ~300 ms.',
      },
    ],
    examples: [
      {
        id: 'offline-train-script',
        title: 'The offline half: train.py writes a versioned artifact',
        language: 'python',
        filename: 'train.py',
        description: 'This is the training script for the loan API used across 18.3 and 18.4. It runs offline, top to bottom, and its only job is to produce `models/loan_model/1.0/`.',
        code: `"""Train the loan-approval model and save it as a versioned artifact.
Run once (or whenever you retrain):  python train.py
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from make_data import make_loan_data

FEATURES = ["age", "income", "experience"]
VERSION = "1.0"

df = make_loan_data(n=1000, seed=42).dropna()
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["approved"], test_size=0.2, random_state=42, stratify=df["approved"]
)

pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("model", LogisticRegression()),
])
pipeline.fit(X_train, y_train)
accuracy = accuracy_score(y_test, pipeline.predict(X_test))

out_dir = Path("models/loan_model") / VERSION
out_dir.mkdir(parents=True, exist_ok=True)
joblib.dump(pipeline, out_dir / "model.joblib")
(out_dir / "metadata.json").write_text(json.dumps({
    "version": VERSION,
    "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "features": FEATURES,
    "labels": {"0": "Rejected", "1": "Approved"},
    "metrics": {"accuracy": round(accuracy, 3)},
    "sklearn_version": sklearn.__version__,
}, indent=2))

print(f"Rows used: {len(df)}  |  test accuracy: {accuracy:.3f}")
print(f"Saved: {out_dir / 'model.joblib'} and metadata.json")`,
        lineByLine: [
          {
            lines: '18-19',
            text: 'Feature list and version are constants — the API will read them back from metadata.json.',
          },
          {
            lines: '21-24',
            text: 'Load data (rows with missing income dropped for this simple model) and make a stratified train/test split.',
          },
          {
            lines: '26-30',
            text: 'Scaler + model in ONE Pipeline, so the scaler is saved together with the model.',
          },
          {
            lines: '31',
            text: 'Evaluate on data the model never saw.',
          },
          {
            lines: '33-35',
            text: 'Create the versioned folder and save the fitted pipeline.',
          },
          {
            lines: '36-43',
            text: 'Save metadata: version, time, features (in order), label names, metrics and the scikit-learn version.',
          },
        ],
        run: 'python train.py',
        output: `Rows used: 949  |  test accuracy: 0.932
Saved: models/loan_model/1.0/model.joblib and metadata.json`,
        outputNote: 'Real output. The online half — the FastAPI app that loads this folder — is built in 18.3 (*Building a complete prediction endpoint*).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Overwriting the same `model.joblib` on every retrain.',
        why: 'You lose the ability to roll back and to know which model produced a past prediction.',
        fix: 'Write each training run to a new version folder.',
      },
      {
        mistake: 'Letting the online API read training data.',
        why: 'It couples serving to the data warehouse and makes startup slow and fragile.',
        fix: 'The API reads only the artifact.',
      },
    ],
    bestPractices: [
      'One artifact folder per version, never overwritten.',
      'Promote versions explicitly (config value or registry stage), not \'whatever is newest\'.',
      'Store the evaluation metrics next to the model so promotion decisions are auditable.',
    ],
    realWorld: 'An e-commerce demand-forecasting team retrains every Sunday night, writes `forecast/2026-12-06/` to S3, and a CI job deploys it on Monday morning only if its error beats last week\'s model.',
    quiz: [
      {
        question: 'What connects offline training to online inference?',
        options: [
          'A shared database table of predictions',
          'The saved model artifact (+ metadata)',
          'The notebook',
          'The frontend',
        ],
        answer: 1,
        explanation: 'Training writes the artifact; serving reads it.',
      },
      {
        question: 'Why keep old artifact versions?',
        options: [
          'To slow down deployments',
          'For rollback and auditing which model made which prediction',
          'Because joblib requires it',
          'No reason',
        ],
        answer: 1,
        explanation: 'If 1.1 misbehaves you redeploy 1.0 instantly, and you can explain past decisions.',
      },
      {
        question: '\'Online\' inference means…',
        options: [
          'The model is on the internet',
          'A service answers while a caller is waiting, usually in milliseconds',
          'The model learns from each request',
          'Predictions are computed overnight',
        ],
        answer: 1,
        explanation: 'Online = request/response with a waiting caller.',
      },
    ],
  },
  {
    id: 'batch-vs-realtime-prediction',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Batch Prediction vs Real-Time Prediction',
    summary: 'Real-time scores one case while someone waits; batch scores many stored cases on a schedule. Choose by how fresh the answer must be.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['offline-training-online-inference'],
    related: [
      'batch-prediction',
      'single-vs-multiple-predictions',
      'celery-task-queues',
      'background-tasks',
    ],
    keywords: ['batch', 'real-time', 'realtime', 'online', 'scheduled scoring', 'cron'],
    learningObjectives: [
      'Define batch and real-time prediction',
      'Pick the right style from freshness and volume requirements',
      'See a real offline batch scoring script',
    ],
    what: `- **Real-time (online) prediction:** one request → one prediction, immediately (\`POST /predict\`). The input usually only exists at that moment (a form the user just filled in).
- **Batch (offline) prediction:** a job reads *many* rows that already exist (a table, a CSV), predicts them all at once, and stores the results for later use.

There is also a middle ground — a **batch endpoint** that accepts many rows in one HTTP request (see *Batch prediction endpoints* in 18.3).`,
    why: 'Real-time is more complex to run (always-on, low latency, monitoring). If nobody needs the answer instantly, batch is cheaper, simpler and easier to debug.',
    how: `Ask three questions:

1. **Does the input exist before the moment of need?** All customers in the database → batch is possible. A form typed right now → real-time.
2. **How fresh must the answer be?** Seconds → real-time. 'By tomorrow morning' → batch.
3. **How many?** Millions of rows at once → batch is far more efficient.`,
    when: 'Real-time: loan pre-approval while the user waits, fraud checks during a payment, search ranking. Batch: nightly churn scores for all customers, weekly demand forecasts, monthly risk reports.',
    whenNot: 'Don\'t build an always-on API just to score a table once a night; don\'t use nightly batch for decisions that must react to what the user did a second ago.',
    where: 'Many companies use both with the same model: batch scores pre-computed for dashboards and emails, real-time for in-app decisions.',
    analogy: 'Real-time is a barista making your coffee while you wait. Batch is a bakery baking all of tomorrow\'s bread overnight.',
    explanation: [
      {
        heading: 'Side-by-side',
        body: `- **Trigger:** real-time = a request; batch = a schedule (cron, Airflow) or a file arriving.
- **Latency target:** real-time = milliseconds; batch = minutes/hours are fine.
- **Output:** real-time = JSON response; batch = rows written to a table/file.
- **Infrastructure:** real-time = an always-on API; batch = a job that starts, runs, exits.
- **Same model artifact** can serve both.`,
      },
    ],
    examples: [
      {
        id: 'batch-score-file',
        title: 'Offline batch: score a CSV of ~47,600 applicants',
        language: 'python',
        filename: 'score_file.py',
        description: 'A plain script — no web server. A scheduler runs it nightly; it loads the same artifact the API uses and writes results to a file.',
        code: `"""Offline batch job: score every applicant in a CSV file. Run nightly by a scheduler."""
import sys
import time

import joblib
import pandas as pd

FEATURES = ["age", "income", "experience"]

t0 = time.perf_counter()
model = joblib.load("models/loan_model/1.0/model.joblib")
df = pd.read_csv(sys.argv[1])

df["probability"] = model.predict_proba(df[FEATURES])[:, 1].round(3)
df["prediction"] = (df["probability"] >= 0.5).astype(int)
df.to_csv(sys.argv[2], index=False)

print(f"Scored {len(df):,} rows in {time.perf_counter() - t0:.2f} s -> {sys.argv[2]}")
print(df.head(3).to_string(index=False))`,
        lineByLine: [
          {
            lines: '11-13',
            text: 'Load the model and the whole input file.',
          },
          {
            lines: '15-16',
            text: 'One vectorised predict_proba call for all rows, then the 0.5 threshold.',
          },
          {
            lines: '17',
            text: 'Write the results; another system (a dashboard, an email campaign) reads them later.',
          },
        ],
        run: 'python score_file.py applicants_today.csv scored_today.csv',
        output: `Scored 47,586 rows in 0.80 s -> scored_today.csv
applicant_id  age  income  experience  probability  prediction
          A0   57 83400.0          28        1.000           1
          A1   45 60700.0          16        0.972           1
          A2   55 81300.0          27        1.000           1`,
        outputNote: 'Real output. Compare: the same model behind POST /predict answers one applicant at a time while a user waits.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling the real-time API 50,000 times in a loop for a nightly job.',
        why: 'HTTP overhead dominates; it is hundreds of times slower than one vectorised call.',
        fix: 'Use a batch script, or a batch endpoint that accepts many rows.',
      },
      {
        mistake: 'Serving stale batch scores for decisions that depend on fresh input.',
        why: 'A score computed last night ignores what the user just entered.',
        fix: 'Use real-time inference when input is created at decision time.',
      },
    ],
    bestPractices: [
      'Default to batch when freshness allows — it is simpler to operate.',
      'Use the same artifact (and same preprocessing) for both styles.',
      'Store batch outputs with the model version that produced them.',
    ],
    realWorld: 'A telecom company computes churn probabilities for 8 million customers every night (batch) to plan retention calls, and also calls a real-time endpoint when a customer opens the \'cancel subscription\' page to show a personalised offer instantly.',
    quiz: [
      {
        question: 'A bank wants to approve a card payment within 100 ms. Which style?',
        options: ['Nightly batch', 'Real-time prediction', 'Weekly batch', 'Manual review'],
        answer: 1,
        explanation: 'The payment is happening now; the answer must be immediate.',
      },
      {
        question: 'Marketing needs churn scores for all customers every Monday. Which style?',
        options: [
          'Real-time API called per customer',
          'Batch scoring job',
          'WebSockets',
          'On-device model',
        ],
        answer: 1,
        explanation: 'All inputs exist in advance and freshness of a day is fine.',
      },
      {
        question: 'Why is a batch script so much faster per row than calling an API in a loop?',
        options: [
          'It uses a different model',
          'One vectorised call avoids per-request HTTP, validation and serialisation overhead',
          'Batch skips preprocessing',
          'It uses the GPU automatically',
        ],
        answer: 1,
        explanation: 'Vectorised inference on a whole DataFrame removes per-call overhead.',
      },
    ],
  },
  {
    id: 'why-fastapi-for-ml',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'Why FastAPI Is Useful for ML Engineers',
    summary: 'FastAPI turns type hints into validation, documentation and serialisation — exactly what a model\'s input/output contract needs — with very little code.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi', 'ml-why-apis'],
    related: [
      'fastapi-vs-flask-ml',
      'ml-input-schemas',
      'ml-prediction-endpoint',
      'automatic-docs',
    ],
    keywords: ['fastapi ml', 'pydantic', 'swagger', 'openapi', 'validation', 'type hints'],
    learningObjectives: [
      'List the FastAPI features that matter most for serving models',
      'Relate Pydantic schemas to a model\'s feature contract',
      'Know FastAPI\'s limits for ML (it is not a training or MLOps tool)',
    ],
    what: 'FastAPI is a modern Python web framework. For ML engineers its key idea is: **describe your features as a Pydantic class once**, and FastAPI uses that description to validate every request, convert types, generate interactive docs at `/docs`, and shape the JSON response.',
    why: `- **Python-native:** your model code (pandas, scikit-learn, PyTorch) runs in the same process — no translation layer.
- **Validation for free:** age must be an int between 18 and 100? One line. Bad requests get a clear 422 before the model runs.
- **Self-documenting:** frontend and mobile developers open \`/docs\`, see every feature with its type and range, and try predictions in the browser.
- **Lifespan:** a clean, official way to load the model once at startup.
- **Async + threadpool:** handles many concurrent requests; plain \`def\` endpoints run in a thread pool so a slow prediction does not freeze the server.
- **Testable:** \`TestClient\` lets you unit-test endpoints in pytest without starting a server.
- **Popular:** the default choice for Python ML APIs; many serving tools (e.g. BentoML, Ray Serve) integrate with it.`,
    how: 'You write a Pydantic `BaseModel` for the input features and one for the output, a lifespan function that loads the artifact, and an endpoint function that converts the validated input to a DataFrame and calls the model. Everything else — parsing JSON, error messages, docs, serialisation — FastAPI does.',
    when: 'Real-time prediction APIs for classical ML and small/medium deep-learning models; internal ML microservices; prototypes that must become production services; wrapping LLM calls with validation.',
    whenNot: 'Training pipelines, experiment tracking, data versioning, drift monitoring — use the right tools (scripts/Airflow, MLflow, DVC, Evidently…). For very high-throughput GPU serving with automatic batching across many models, specialised servers (Triton, TorchServe-like tools, KServe) can be better.',
    where: 'Countless production ML services, internal model APIs, and as the HTTP layer in front of LLM applications.',
    analogy: 'If the model is an engine, FastAPI is the car body with dashboard, safety checks and a standard steering wheel: anyone can drive it without knowing how the engine works.',
    explanation: [
      {
        heading: 'Schema = feature contract',
        body: `\`\`\`python
class LoanApplication(BaseModel):
    age: Annotated[int, Field(ge=18, le=100)]
    income: Annotated[float, Field(ge=0)]
    experience: Annotated[int, Field(ge=0, le=80)]
\`\`\`

This one class is simultaneously: the validation rules, the documentation shown in \`/docs\`, the JSON Schema in \`/openapi.json\` (which frontend teams can use to generate client code), and the Python object your endpoint receives.`,
      },
      {
        heading: 'What FastAPI does NOT do',
        body: 'It does not train, track experiments, version datasets, detect drift, or retrain. It is the **serving layer** — responsibility B of the three (build / serve / operate).',
      },
    ],
    examples: [
      {
        id: 'why-fastapi-preview',
        title: 'Preview: the same request with valid and invalid input',
        language: 'http',
        description: 'The loan API from 18.3. Notice the 422 responses: FastAPI explains *which* field is wrong and *why*, and the model never sees bad data. You will build this API line by line in *Building a complete prediction endpoint*.',
        code: `POST /predict  {"age": 30, "income": 50000, "experience": 5}
POST /predict  {"age": 25, "income": 30000, "experience": 2}
POST /predict  {"age": 15, "income": "lots", "experience": 5}
POST /predict  {"age": 30, "income": 50000, "experience": 5, "credit_score": 700}`,
        output: `POST /predict {"age": 30, "income": 50000, "experience": 5}
-> 200 {"prediction": 1, "prediction_label": "Approved", "probability": 0.622, "model_version": "1.0"}

POST /predict {"age": 25, "income": 30000, "experience": 2}
-> 200 {"prediction": 0, "prediction_label": "Rejected", "probability": 0.076, "model_version": "1.0"}

POST /predict {"age": 15, "income": "lots", "experience": 5}
-> 422 {"detail": [{"type": "greater_than_equal", "loc": ["body", "age"], "msg": "Input should be greater than or equal to 18", "input": 15, "ctx": {"ge": 18}}, {"type": "float_parsing", "loc": ["body", "income"], "msg": "Input should be a valid number, unable to parse string as a number", "input": "lots"}]}

POST /predict {"age": 30, "income": 50000, "experience": 5, "credit_score": 700}
-> 422 {"detail": [{"type": "extra_forbidden", "loc": ["body", "credit_score"], "msg": "Extra inputs are not permitted", "input": 700}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using FastAPI as an excuse to skip learning MLOps.',
        why: 'A fast API with an unmonitored, drifting model still gives bad answers.',
        fix: 'FastAPI serves; monitoring and retraining are separate responsibilities (18.8).',
      },
      {
        mistake: 'Declaring the endpoint body as `dict`.',
        why: 'You lose validation and documentation — the main reasons to use FastAPI.',
        fix: 'Always declare a Pydantic model for features.',
      },
    ],
    bestPractices: [
      'Put feature constraints (ranges, allowed categories) in the schema.',
      'Return a response model, not a raw dict, so the output contract is documented too.',
      'Use `TestClient` + pytest for every endpoint.',
    ],
    realWorld: 'A healthcare startup exposes a readmission-risk model with FastAPI. The hospital\'s IT team generated a client from `/openapi.json`, so field names and types always match — no emails asking \'is age a string or a number?\'.',
    quiz: [
      {
        question: 'Which FastAPI feature gives you interactive documentation of your model\'s inputs?',
        options: [
          'Middleware',
          'Automatic OpenAPI docs at /docs generated from Pydantic schemas',
          'BackgroundTasks',
          'WebSockets',
        ],
        answer: 1,
        explanation: 'The schema you declare is turned into OpenAPI and rendered as Swagger UI.',
      },
      {
        question: 'Which job is NOT FastAPI\'s responsibility?',
        options: [
          'Validating input features',
          'Returning predictions as JSON',
          'Detecting data drift over weeks',
          'Loading the model at startup',
        ],
        answer: 2,
        explanation: 'Drift detection belongs to MLOps/monitoring tools.',
      },
      {
        question: 'What happens when a request has `age: 15` but the schema says `ge=18`?',
        options: [
          'The model predicts anyway',
          '422 error before the endpoint runs',
          '500 error',
          'The value is clipped to 18',
        ],
        answer: 1,
        explanation: 'Pydantic validation fails and FastAPI returns 422 automatically.',
      },
    ],
  },
  {
    id: 'fastapi-vs-flask-ml',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'FastAPI vs Flask for ML Deployment',
    summary: 'Both can serve a model; FastAPI adds built-in validation, docs and async, while Flask is minimal and needs extra libraries for the same safety.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['why-fastapi-for-ml'],
    related: ['fastapi-vs-model-serving-platforms', 'ml-input-schemas', 'asgi-vs-wsgi'],
    keywords: ['flask', 'fastapi vs flask', 'wsgi', 'asgi', 'validation', 'comparison'],
    learningObjectives: [
      'Compare Flask and FastAPI on the features that matter for ML APIs',
      'See what happens in a minimal Flask model API when input is wrong',
      'Choose a framework sensibly (including keeping existing Flask code)',
    ],
    what: `**Flask** (2010) is a small, very popular Python web framework built on **WSGI** (the classic synchronous Python web standard). Many older ML tutorials serve models with Flask.

**FastAPI** (2018) is built on **ASGI** (the async standard) via Starlette, and uses Pydantic type hints for validation and docs.`,
    why: 'You will meet Flask model APIs in old projects, tutorials and interviews. Knowing the real differences lets you choose wisely and explain why most new ML APIs use FastAPI.',
    how: `- **Parse JSON body:** Flask gives you \`request.get_json()\` (a plain dict); FastAPI gives you a typed Pydantic object.
- **Validate types/ranges:** Flask needs manual code or an extra library (marshmallow, or Pydantic by hand); FastAPI has it built in.
- **Error for bad input:** in Flask, whatever you write (often an accidental 500 crash); in FastAPI, an automatic 422 with details.
- **API docs:** Flask needs a plugin; FastAPI generates \`/docs\` and \`/openapi.json\` automatically.
- **Async:** Flask supports async views since 2.0 but is WSGI-based; FastAPI is natively ASGI.
- **Loading the model at startup:** Flask uses module import or an app factory; FastAPI has \`lifespan\`.
- **Maturity:** Flask is older, huge and very stable; FastAPI is large, growing and now the common choice for new ML APIs.`,
    when: 'Pick FastAPI for new ML APIs. Keep Flask if a working Flask service already exists and the team knows it — rewriting a stable service has a cost. Flask is also fine for small server-rendered web apps.',
    whenNot: 'Don\'t rewrite a stable Flask service just for fashion; add validation to it instead, and plan migration only if you need FastAPI\'s features.',
    where: 'Older ML tutorials and legacy services: Flask. Most modern ML serving examples, LLM backends and new microservices: FastAPI.',
    analogy: 'Flask is a bicycle frame: light and flexible — you bolt on lights, brakes and a bell yourself. FastAPI is a bicycle that comes with lights, brakes and a bell pre-fitted.',
    explanation: [
      {
        heading: 'The Flask failure modes, measured',
        body: `In the Flask example below (a typical tutorial-style model API):

- \`income: "lots"\` → the model crashes → **500 Internal Server Error** (an HTML page, not JSON).
- missing \`experience\` → \`KeyError\` → **500**.
- \`age: -999\` → **200 OK** with a confident prediction. *Silent garbage* — the worst outcome.

The FastAPI version of the same endpoint returns 200 / 422 / 422 / 422 with precise messages (see *Why FastAPI is useful for ML engineers*).`,
      },
    ],
    examples: [
      {
        id: 'flask-ml-api',
        title: 'A typical Flask model API — and what bad input does to it',
        language: 'python',
        filename: 'flask_app.py',
        description: 'Same model, same feature list as our FastAPI loan API. Flask\'s built-in test client sends four requests.',
        code: `import joblib
import pandas as pd
from flask import Flask, jsonify, request

app = Flask(__name__)
model = joblib.load("models/loan_model/1.0/model.joblib")   # loaded at import time
FEATURES = ["age", "income", "experience"]


@app.post("/predict")
def predict():
    data = request.get_json()
    row = pd.DataFrame([[data[f] for f in FEATURES]], columns=FEATURES)  # no validation!
    proba = float(model.predict_proba(row)[0, 1])
    return jsonify({"prediction": int(proba >= 0.5), "probability": round(proba, 3)})


client = app.test_client()
for body in [{"age": 30, "income": 50000, "experience": 5},
             {"age": 30, "income": "lots", "experience": 5},
             {"age": 30, "income": 50000},
             {"age": -999, "income": 50000, "experience": 5}]:
    r = client.post("/predict", json=body)
    print(r.status_code, body, "->", r.get_json() if r.is_json else r.data[:40])`,
        lineByLine: [
          {
            lines: '5-7',
            text: 'Create the app and load the model at import time (the common Flask pattern).',
          },
          {
            lines: '10-15',
            text: 'The endpoint reads a raw dict, builds a DataFrame and predicts. No types, no ranges, no required-field checks.',
          },
          {
            lines: '18-24',
            text: 'Flask\'s test client posts four bodies: valid, wrong type, missing field, impossible age.',
          },
        ],
        run: 'python flask_app.py',
        output: `200 {'age': 30, 'income': 50000, 'experience': 5} -> {'prediction': 1, 'probability': 0.622}
500 {'age': 30, 'income': 'lots', 'experience': 5} -> b'<!doctype html>\\n<html lang=en>\\n<title>50'
500 {'age': 30, 'income': 50000} -> b'<!doctype html>\\n<html lang=en>\\n<title>50'
200 {'age': -999, 'income': 50000, 'experience': 5} -> {'prediction': 0, 'probability': 0.0}`,
        outputNote: 'Real output with Flask 3.1 (tracebacks hidden). The last line is the dangerous one: an impossible input produced a normal-looking 200 response.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Believing Flask is \'wrong\' for ML.',
        why: 'Flask can be made safe; it just needs explicit validation code or libraries.',
        fix: 'If you stay on Flask, validate with Pydantic manually and return 4xx errors yourself.',
      },
      {
        mistake: 'Assuming FastAPI makes the model faster.',
        why: 'Inference time is the same — it\'s the same scikit-learn call. FastAPI improves safety, docs and concurrency handling, not math speed.',
        fix: 'Measure inference separately from framework overhead.',
      },
    ],
    bestPractices: [
      'For new ML services, use FastAPI with Pydantic schemas.',
      'Whatever the framework, never let unvalidated input reach the model.',
      'Return JSON errors, not HTML error pages, from APIs.',
    ],
    realWorld: 'A team inherits a Flask fraud API that occasionally returns 500 errors. Instead of a big rewrite, they first add Pydantic validation inside the Flask view; six months later they migrate to FastAPI to get automatic docs and lifespan model loading for their new multi-model setup.',
    quiz: [
      {
        question: 'In the Flask example, what did `age: -999` return?',
        options: ['422', '500', '200 with a prediction', '404'],
        answer: 2,
        explanation: 'Nothing checked the range, so the model produced a confident but meaningless prediction.',
      },
      {
        question: 'Which standard is FastAPI built on?',
        options: ['WSGI', 'ASGI', 'CGI', 'gRPC'],
        answer: 1,
        explanation: 'FastAPI runs on Starlette, an ASGI framework.',
      },
      {
        question: 'Does switching from Flask to FastAPI make `predict_proba` faster?',
        options: [
          'Yes, 10×',
          'No — inference speed is the same; FastAPI adds validation, docs and concurrency features',
          'Only on GPUs',
          'Only for random forests',
        ],
        answer: 1,
        explanation: 'The model computation is identical; the framework only changes what happens around it.',
      },
    ],
  },
  {
    id: 'fastapi-vs-model-serving-platforms',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'FastAPI vs Specialized Model-Serving Platforms',
    summary: 'BentoML, Ray Serve, NVIDIA Triton, KServe, TF Serving and TorchServe solve heavier serving problems; FastAPI is the simple, flexible default until you need them.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['model-deployment-and-serving', 'why-fastapi-for-ml'],
    related: [
      'fastapi-vs-flask-ml',
      'onnx-model-export',
      'workers-model-memory',
      'horizontal-scaling',
    ],
    keywords: [
      'bentoml',
      'ray serve',
      'triton',
      'kserve',
      'tf serving',
      'torchserve',
      'model server',
      'dynamic batching',
    ],
    learningObjectives: [
      'Describe what each major model-serving platform is for',
      'Name the features (dynamic batching, GPU sharing, autoscaling) that justify a specialised platform',
      'Make an honest choice for a given project',
    ],
    what: 'A **model-serving platform** is software built *specifically* to run models in production. Compared to a hand-written FastAPI app, they add things like **dynamic batching** (automatically grouping many single requests into one GPU call), **multi-model GPU sharing**, **model repositories**, **autoscaling**, and standard **gRPC/HTTP inference protocols**.',
    why: 'Choosing the right tool saves months. Beginners sometimes adopt Kubernetes + KServe for a logistic regression; others hand-build batching and GPU scheduling in FastAPI that Triton already does.',
    how: `The main options (state as of late 2026 — check each project's docs before committing):

- **FastAPI (custom service)** — you write the endpoint. Maximum flexibility, minimum magic, easiest to learn. You own batching, scaling and GPU handling.
- **BentoML** — Python framework to package models as 'Bentos' (services) with built-in adaptive batching, containerisation, and a cloud offering. Feels close to FastAPI and can mount FastAPI apps.
- **Ray Serve** — serving on top of the Ray distributed computing framework; great for composing several models into a pipeline and scaling across a cluster; integrates with FastAPI.
- **NVIDIA Triton Inference Server** — high-performance C++ server for many frameworks (ONNX, TensorRT, PyTorch, TensorFlow, Python backend); dynamic batching, concurrent model execution on GPUs. Best when GPU throughput is critical.
- **KServe** — Kubernetes-native model serving (InferenceService resources), autoscaling incl. scale-to-zero, canary rollouts; can use Triton and others underneath. Requires Kubernetes skills.
- **TensorFlow Serving** — production server for TensorFlow SavedModels; mature, but TensorFlow-only.
- **TorchServe** — PyTorch's serving tool; it has been placed in **limited maintenance** by its maintainers (no new features planned), so prefer other options for new projects.`,
    when: `Start with **FastAPI** when: one or a few models, CPU inference or modest GPU use, custom business logic around predictions, small team.

Move to a platform when you measure a real need: high-QPS GPU inference that benefits from dynamic batching (Triton/BentoML), many models on shared GPUs, multi-step model graphs across a cluster (Ray Serve), or company-wide Kubernetes standardisation (KServe).`,
    whenNot: 'Don\'t adopt a platform for a single scikit-learn model with a few requests per second — the operational cost outweighs the benefit.',
    where: 'Startups and most internal tools: FastAPI. Large GPU inference fleets (vision, speech, LLMs): Triton, vLLM-style LLM servers, KServe. Python-centric teams scaling up: BentoML or Ray Serve.',
    analogy: 'FastAPI is a well-equipped home kitchen: you can cook anything. Triton/KServe are industrial kitchens with conveyor belts: unbeatable for volume, overkill for dinner for four.',
    explanation: [
      {
        heading: 'Dynamic batching — the feature people switch for',
        body: 'GPUs are fastest when they process many inputs at once. If 50 users each send one image within 10 ms, a serving platform can automatically combine them into one batch of 50, run one GPU call, and split the answers back. Doing this correctly in FastAPI yourself is possible but non-trivial (queues, timeouts, fairness).',
      },
      {
        heading: 'They are not mutually exclusive',
        body: 'A common production design: a FastAPI service handles auth, validation, business rules and logging, then calls Triton (or a BentoML/Ray Serve deployment) over HTTP/gRPC for the heavy model. FastAPI stays the friendly front door.',
      },
      {
        heading: 'Honest trade-offs',
        body: `- **Learning curve:** FastAPI < BentoML ≈ Ray Serve < Triton < KServe (+ Kubernetes).
- **Flexibility for custom logic:** FastAPI highest.
- **Raw GPU throughput:** Triton highest.
- **Ops burden:** FastAPI on a VM lowest; KServe highest (but powerful at scale).`,
      },
    ],
    examples: [
      {
        id: 'bentoml-sketch',
        title: 'What a BentoML service looks like (for comparison)',
        language: 'python',
        filename: 'service.py',
        description: 'A sketch in the BentoML 1.x style, wrapping the same loan model. Notice how similar it is to a FastAPI app — the platform adds packaging, batching and deployment tooling around it.',
        code: `import bentoml
import joblib
import pandas as pd


@bentoml.service(resources={"cpu": "1"}, traffic={"timeout": 10})
class LoanService:
    def __init__(self) -> None:
        # loaded once per worker, like FastAPI's lifespan
        self.model = joblib.load("models/loan_model/1.0/model.joblib")

    @bentoml.api
    def predict(self, age: int, income: float, experience: int) -> dict:
        row = pd.DataFrame([{"age": age, "income": income, "experience": experience}])
        proba = float(self.model.predict_proba(row)[0, 1])
        return {"prediction": int(proba >= 0.5), "probability": round(proba, 3)}`,
        run: 'bentoml serve service:LoanService',
        outputNote: 'Illustrative — not executed here (BentoML not installed in the verification environment). Check the current BentoML docs for exact decorator options before using it.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Starting a first ML project with Kubernetes + KServe.',
        why: 'You spend weeks on infrastructure before validating the model is useful.',
        fix: 'Ship a FastAPI service in a Docker container first; migrate when metrics demand it.',
      },
      {
        mistake: 'Choosing TorchServe for a brand-new project.',
        why: 'It is in limited maintenance; you may be stuck on an unmaintained tool.',
        fix: 'Use FastAPI, BentoML, Ray Serve or Triton (PyTorch backend / ONNX) instead.',
      },
      {
        mistake: 'Hand-writing GPU dynamic batching in FastAPI for a high-traffic vision model.',
        why: 'Hard to get right; platforms already solve it.',
        fix: 'Put Triton or BentoML behind your FastAPI gateway.',
      },
    ],
    bestPractices: [
      'Choose by measured needs (QPS, latency, GPU utilisation), not by hype.',
      'Keep a thin FastAPI layer for business logic even if a platform runs the model.',
      'Export models to portable formats (ONNX) to keep platform options open.',
    ],
    realWorld: 'A mid-size company serves 12 tabular models with FastAPI on CPU. When they add a real-time image-classification model with 2,000 requests/s, they deploy it on Triton with dynamic batching on two GPUs, and their existing FastAPI gateway forwards image requests to Triton over gRPC.',
    quiz: [
      {
        question: 'What is \'dynamic batching\'?',
        options: [
          'Training in batches',
          'Automatically combining many concurrent single requests into one model call for efficiency',
          'Splitting a CSV into files',
          'Retrying failed requests',
        ],
        answer: 1,
        explanation: 'Platforms like Triton/BentoML group requests arriving close together into one batch, which GPUs process much more efficiently.',
      },
      {
        question: 'Which tool is Kubernetes-native model serving?',
        options: ['Flask', 'KServe', 'joblib', 'pandas'],
        answer: 1,
        explanation: 'KServe defines InferenceService resources on Kubernetes.',
      },
      {
        question: 'You have one scikit-learn model at 5 requests/second. Best start?',
        options: ['Triton on GPUs', 'KServe cluster', 'A FastAPI service', 'TorchServe'],
        answer: 2,
        explanation: 'Simple and sufficient. Specialised platforms are for heavier needs.',
      },
      {
        question: 'What is TorchServe\'s maintenance status that matters for new projects?',
        options: [
          'It is the recommended default for all models',
          'It is in limited maintenance, so prefer alternatives for new projects',
          'It only supports scikit-learn',
          'It replaced Triton',
        ],
        answer: 1,
        explanation: 'Its maintainers marked it limited maintenance; choose actively developed tools for new work.',
      },
    ],
  },
  {
    id: 'frontend-ml-communication',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'How Frontend Applications Talk to ML Models',
    summary: 'The browser never runs your scikit-learn model: it sends features as JSON with fetch(), your FastAPI API predicts, and CORS decides which websites may call it.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['frontend-backend-communication', 'ml-why-apis'],
    related: ['cors', 'mobile-ml-predictions', 'one-model-many-clients', 'ml-response-schemas'],
    keywords: ['frontend', 'react', 'fetch', 'cors', 'javascript', 'browser', 'json'],
    learningObjectives: [
      'Trace a prediction from a form submit to the displayed result',
      'Write the frontend fetch() call for a prediction endpoint',
      'Configure CORS so only your frontend can call the API from a browser',
    ],
    what: 'A **frontend** is the part users see (HTML/CSS/JavaScript in the browser, e.g. a React app). It talks to your ML API with HTTP requests, sending input features as JSON and reading the prediction from the JSON response.',
    why: 'Users interact with forms and buttons, not with Python. The frontend collects inputs and shows results; the backend keeps the model, the preprocessing and the secrets.',
    how: `1. The user fills in a form (age, income, experience) and clicks **Check eligibility**.
2. JavaScript builds a JSON object and calls \`fetch("https://api.example.com/predict", {method: "POST", ...})\`.
3. Because the page and the API are on different origins, the browser first sends an automatic **CORS preflight** (\`OPTIONS\`) asking permission.
4. FastAPI's \`CORSMiddleware\` answers "yes, this origin is allowed".
5. The real \`POST\` is sent; FastAPI validates, predicts, returns JSON.
6. JavaScript reads \`prediction_label\` and \`probability\` and updates the page. If the status is 422, it shows the validation messages next to the right form fields.`,
    when: 'Any web UI that needs predictions: application forms, dashboards, internal tools, demos.',
    whenNot: 'Never put the model or secret API keys inside frontend code — everything in the browser is visible to users.',
    where: 'React/Vue/Svelte apps, Streamlit or Gradio demos (which run Python on a server and call models directly or via your API), internal admin panels.',
    analogy: 'The frontend is the waiter: takes the order (features) from the customer and brings back the dish (prediction). The kitchen (API + model) never comes to the table.',
    explanation: [
      {
        heading: 'What is CORS, simply?',
        body: `An **origin** is scheme + host + port, e.g. \`http://localhost:5173\`. Browsers block JavaScript on one origin from reading responses from another origin **unless the server allows it**. That browser rule is the *same-origin policy*; **CORS** (Cross-Origin Resource Sharing) is how the server says which origins are allowed.

- CORS is enforced by **browsers only**. \`curl\`, Python scripts and mobile apps are not affected.
- CORS is **not authentication** — it does not stop other programs from calling your API.`,
      },
      {
        heading: 'Showing errors nicely',
        body: 'A 422 response contains `detail[].loc` such as `["body", "age"]`. The frontend can map `loc[1]` to the form field and show `msg` under it — the API\'s validation becomes the form\'s validation.',
      },
    ],
    examples: [
      {
        id: 'frontend-fetch',
        title: 'Frontend: calling the prediction endpoint with fetch()',
        language: 'javascript',
        filename: 'predict.js',
        description: 'Plain JavaScript (works inside React, Vue, or a simple HTML page).',
        code: `async function checkLoan(age, income, experience) {
  const response = await fetch("http://127.0.0.1:8000/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ age, income, experience }),
  });

  if (response.status === 422) {
    const err = await response.json();
    // e.g. [{loc: ["body", "age"], msg: "Input should be greater than or equal to 18"}]
    return { ok: false, errors: err.detail };
  }
  if (!response.ok) {
    return { ok: false, errors: [{ msg: "Service unavailable, try again later" }] };
  }

  const result = await response.json();
  // {prediction: 1, prediction_label: "Approved", probability: 0.622, model_version: "1.0"}
  return { ok: true, label: result.prediction_label, probability: result.probability };
}`,
        lineByLine: [
          {
            lines: '2-6',
            text: 'POST the three features as JSON to the API.',
          },
          {
            lines: '8-12',
            text: '422 = the user\'s input was invalid; return the detailed messages so the form can highlight fields.',
          },
          {
            lines: '13-15',
            text: 'Any other non-2xx (e.g. 503 while the model loads) becomes a friendly message.',
          },
          {
            lines: '17-19',
            text: 'Success: read the label and probability for display.',
          },
        ],
        outputNote: 'Illustrative frontend code — not executed here. The API side and CORS behaviour are verified in the next example.',
      },
      {
        id: 'frontend-cors',
        title: 'Backend: allow only your frontend\'s origin (CORS)',
        language: 'python',
        filename: 'cors_demo.py',
        description: 'Adds CORSMiddleware to the 18.3 loan API and simulates what the browser does: a preflight, the real request, and a preflight from an unknown website.',
        code: `from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

from app.main import app   # the loan API from 18.3

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],   # the React/Vite dev server
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)

with TestClient(app) as client:
    # 1. the browser's automatic "may I?" preflight request
    pre = client.options("/predict", headers={
        "Origin": "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
    })
    print("preflight:", pre.status_code, "allow-origin =", pre.headers.get("access-control-allow-origin"))

    # 2. the real request the frontend sends
    r = client.post("/predict", json={"age": 30, "income": 50000, "experience": 5},
                    headers={"Origin": "http://localhost:5173"})
    print("predict  :", r.status_code, r.json(), "| allow-origin =", r.headers.get("access-control-allow-origin"))

    # 3. a page from an unknown website tries the same
    evil = client.options("/predict", headers={
        "Origin": "https://random-site.example",
        "Access-Control-Request-Method": "POST",
    })
    print("unknown origin preflight:", evil.status_code, evil.text)`,
        lineByLine: [
          {
            lines: '4',
            text: 'Import the loan API built in 18.3 (one model, POST /predict).',
          },
          {
            lines: '6-11',
            text: 'Allow exactly one origin (the Vite dev server), only POST and only the Content-Type header.',
          },
          {
            lines: '15-20',
            text: 'The preflight OPTIONS request a browser sends automatically before a cross-origin JSON POST.',
          },
          {
            lines: '23-25',
            text: 'The real request; the response carries the access-control-allow-origin header.',
          },
          {
            lines: '28-32',
            text: 'A page on another origin asks — it is refused, so the browser will block the call.',
          },
        ],
        run: 'python cors_demo.py',
        output: `preflight: 200 allow-origin = http://localhost:5173
predict  : 200 {'prediction': 1, 'prediction_label': 'Approved', 'probability': 0.622, 'model_version': '1.0'} | allow-origin = http://localhost:5173
unknown origin preflight: 400 Disallowed CORS origin`,
        outputNote: 'Real output (FastAPI 0.165 / Starlette 1.10).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `allow_origins=["*"]` in production with credentials.',
        why: 'Any website could make users\' browsers call your API.',
        fix: 'List exact frontend origins; keep `*` for truly public, credential-free APIs.',
      },
      {
        mistake: 'Thinking CORS protects the model from scraping.',
        why: 'CORS only applies to browsers; scripts ignore it.',
        fix: 'Use authentication (API keys/OAuth) and rate limiting for protection.',
      },
      {
        mistake: 'Duplicating validation only in the frontend.',
        why: 'Other clients bypass it; rules drift apart.',
        fix: 'Validate on the server; reuse the 422 details in the UI.',
      },
    ],
    bestPractices: [
      'Keep the model, preprocessing and secrets on the server.',
      'Show `probability` with careful wording ("model estimate"), not as certainty.',
      'Handle 422, 503 and network errors explicitly in the frontend.',
    ],
    realWorld: 'A property website\'s React page sends the size, location and age of a flat to `POST /estimate-price`; the FastAPI service returns a price and an 80% range, which the page shows as \'Estimated €310k–€355k\'.',
    quiz: [
      {
        question: 'Who enforces CORS?',
        options: [
          'The FastAPI server blocks all non-allowed clients',
          'The browser',
          'The model',
          'The database',
        ],
        answer: 1,
        explanation: 'The server only declares allowed origins; browsers enforce it. Scripts and mobile apps are unaffected.',
      },
      {
        question: 'Where should the scikit-learn model run for a React app?',
        options: ['In the browser', 'On the server behind the API', 'In the CSS', 'In localStorage'],
        answer: 1,
        explanation: 'JavaScript can\'t run a pickled scikit-learn model; it calls the API.',
      },
      {
        question: 'The frontend receives a 422. What should it do?',
        options: [
          'Retry forever',
          'Show the validation messages next to the related form fields',
          'Display \'Approved\'',
          'Ignore it',
        ],
        answer: 1,
        explanation: '422 means the input was invalid; `detail[].loc` points to the field.',
      },
    ],
  },
  {
    id: 'mobile-ml-predictions',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'How Mobile Apps Consume ML Predictions',
    summary: 'Mobile apps usually call a server-side ML API over HTTPS; sometimes a small exported model runs on the phone instead. Each choice has real trade-offs.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['frontend-ml-communication'],
    related: ['one-model-many-clients', 'onnx-model-export', 'api-keys', 'rate-limiting'],
    keywords: ['mobile', 'android', 'ios', 'react native', 'on-device', 'edge', 'tflite', 'core ml'],
    learningObjectives: [
      'Describe how a mobile app calls an ML API',
      'Compare server-side inference with on-device inference',
      'Design API responses that work well on slow, unreliable mobile networks',
    ],
    what: `Two ways for a phone app to get predictions:

1. **Server-side inference** (most common): the app sends features over HTTPS to your FastAPI service, exactly like a web frontend.
2. **On-device inference**: the model is exported to a mobile format (e.g. Core ML on iOS, LiteRT — formerly TensorFlow Lite — on Android, or ONNX Runtime Mobile) and runs inside the app.`,
    why: 'Phones have limited battery, memory and sometimes no internet; apps also update slowly through app stores. These constraints change how you design the API and where the model runs.',
    how: `**Server-side:**

- App collects inputs → \`POST https://api.example.com/predict\` → JSON response → UI.
- Authenticate the app/user (tokens), because the URL can be found by anyone inspecting the app.
- Keep responses small; set timeouts; handle offline mode gracefully.
- Version the API (\`/v1/predict\`) — old app versions stay installed for months.

**On-device:**

- Export the model, ship it inside the app or download it later.
- Works offline, zero network latency, data never leaves the phone (privacy).
- Model updates require an app update or a download mechanism; model must be small.`,
    when: 'Server-side: models that are large, change often, need private server data (e.g. credit history), or must be controlled centrally. On-device: real-time camera features, offline use, strict privacy, small models.',
    whenNot: 'Don\'t put secret business logic or models you must protect on the device — an app package can be unpacked and the model extracted.',
    where: 'Banking apps (server-side credit decisions), keyboard next-word suggestions (on-device), photo apps (on-device face detection + server-side heavy processing).',
    analogy: 'Server-side is phoning an expert each time you have a question. On-device is carrying a pocket guidebook: instant and offline, but smaller and only as current as your last update.',
    explanation: [
      {
        heading: 'Designing the API for mobile clients',
        body: `- **Never break old clients:** add new optional fields; put breaking changes under \`/v2/\`.
- **Small payloads:** return what the screen needs (\`prediction_label\`, \`probability\`), not debug data.
- **Idempotent retries:** mobile networks drop requests; predictions are naturally safe to retry.
- **Authentication + rate limiting:** a mobile app's embedded API key is not secret — prefer per-user tokens.`,
      },
    ],
    examples: [
      {
        id: 'react-native-call',
        title: 'A React Native screen calling the prediction API',
        language: 'javascript',
        filename: 'LoanCheck.js',
        description: 'React Native uses the same fetch() API as browsers. Note the timeout and the user token — mobile-specific concerns.',
        code: `export async function predictLoan(form, userToken) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000); // mobile networks can hang

  try {
    const res = await fetch("https://api.example.com/v1/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + userToken, // per-user token, not a shared secret
      },
      body: JSON.stringify({
        age: Number(form.age),
        income: Number(form.income),
        experience: Number(form.experience),
      }),
      signal: controller.signal,
    });
    if (!res.ok) return { error: "Status " + res.status };
    return await res.json(); // {prediction_label: "Approved", probability: 0.622, ...}
  } catch (e) {
    return { error: "No connection - please try again" };
  } finally {
    clearTimeout(timer);
  }
}`,
        lineByLine: [
          {
            lines: '2-3',
            text: 'Abort the request after 8 s instead of spinning forever on a bad connection.',
          },
          {
            lines: '6-12',
            text: 'Versioned URL (/v1/) and a per-user Bearer token.',
          },
          {
            lines: '13-17',
            text: 'Convert text inputs to numbers before sending — otherwise the API receives strings.',
          },
          {
            lines: '20-21',
            text: 'Non-2xx statuses and successful JSON handled separately.',
          },
          {
            lines: '22-23',
            text: 'Network failure (offline, timeout) shows a friendly message.',
          },
        ],
        outputNote: 'Illustrative client code — not executed here. The server side is the same FastAPI loan API used throughout this module.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Embedding a powerful shared API key in the mobile app.',
        why: 'Anyone can extract it from the app package and abuse your API.',
        fix: 'Use per-user authentication and rate limits.',
      },
      {
        mistake: 'Changing a response field name in place.',
        why: 'Installed old app versions break immediately.',
        fix: 'Add fields; version breaking changes (/v2).',
      },
      {
        mistake: 'Shipping a 500 MB model inside an app.',
        why: 'Huge download, memory pressure, app-store limits.',
        fix: 'Keep big models server-side; shrink on-device models (quantisation, smaller architectures).',
      },
    ],
    bestPractices: [
      'Version your ML API from day one (`/v1/predict`).',
      'Set client timeouts and design for retries.',
      'Choose on-device only when offline/privacy/latency truly require it.',
    ],
    realWorld: 'A fitness app detects exercises from the camera on-device (60 frames per second, offline), but sends a daily summary to a FastAPI service where a larger model predicts injury risk using the user\'s full history.',
    quiz: [
      {
        question: 'Main advantage of on-device inference?',
        options: [
          'Bigger models',
          'Works offline with no network latency and keeps data on the phone',
          'Easier updates',
          'No need for training',
        ],
        answer: 1,
        explanation: 'On-device runs locally — offline, instant, private — but models must be small and updates are harder.',
      },
      {
        question: 'Why version a mobile-facing ML API (`/v1/`)?',
        options: [
          'For SEO',
          'Old app versions stay installed and must keep working',
          'FastAPI requires it',
          'To make it faster',
        ],
        answer: 1,
        explanation: 'You can\'t force all users to update; breaking changes go in a new version.',
      },
      {
        question: 'Is an API key embedded in a mobile app secret?',
        options: [
          'Yes, apps are compiled',
          'No, it can be extracted from the app package',
          'Only on iOS',
          'Only if obfuscated',
        ],
        answer: 1,
        explanation: 'Treat anything shipped to devices as public.',
      },
    ],
  },
  {
    id: 'one-model-many-clients',
    moduleId: 'm18',
    groupId: 'm18-foundations',
    title: 'One Model, Many Applications',
    summary: 'Put the model behind one API and every client — website, mobile app, CRM, batch job — gets the same validated, versioned predictions.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['frontend-ml-communication'],
    related: [
      'mobile-ml-predictions',
      'model-versioning',
      'microservices',
      'rate-limiting',
      'api-keys',
    ],
    keywords: [
      'shared model',
      'model as a service',
      'microservice',
      'multiple clients',
      'single source of truth',
    ],
    learningObjectives: [
      'Explain why one central model service beats copies of the model in every app',
      'Identify clients by a header and track usage per client',
      'Plan for different clients\' needs (single, batch, versions)',
    ],
    what: '**Model as a service**: the model lives in exactly one place — your FastAPI service — and every application that needs predictions calls it over HTTP. One model, one preprocessing pipeline, one version number, many consumers.',
    why: `If every app had its own copy of the model:

- preprocessing would be re-implemented (and differ) in JavaScript, Kotlin, Java…
- updating the model means updating every app;
- two apps could give the same customer different answers;
- nobody could say which version made a decision.

With one service, you fix a bug or ship a better model **once**.`,
    how: `1. Expose stable endpoints (\`/predict\`, \`/predict/batch\`, \`/health\`, \`/model/info\`).
2. Identify callers (API key per client, or a header like \`X-Client-App\`) to track usage, apply rate limits and debug.
3. Scale the service horizontally (more instances) as the number of clients grows.
4. Version the contract so clients can migrate at their own pace.`,
    when: 'As soon as more than one application (or team) needs the same predictions.',
    whenNot: 'Hard offline/edge requirements (on-device models), or extreme latency budgets where a network hop is too slow — then embed an exported model, accepting the update cost.',
    where: 'A bank\'s credit model used by the website, the branch-staff tool, the mobile app and the nightly risk report; an e-commerce recommender used by web, app and email campaigns.',
    analogy: 'A city\'s water treatment plant: one place cleans the water, every house gets the same quality through pipes. You don\'t build a mini treatment plant in every kitchen.',
    explanation: [
      {
        heading: 'Different clients, different needs',
        body: `- **Web/mobile:** single real-time predictions, small responses.
- **Back-office tools:** may want extra explanation fields.
- **Data/BI jobs:** batch predictions (many rows per request) or direct batch scripts.
- **Other services:** strict, versioned contracts and timeouts.

Serve these with a few well-designed endpoints, not one endpoint per client.`,
      },
    ],
    examples: [
      {
        id: 'many-clients-usage',
        title: 'Three applications, one model, per-client usage counts',
        language: 'python',
        filename: 'many_clients.py',
        description: 'Adds a tiny middleware to the 18.3 loan API that counts requests per calling application (from an `X-Client-App` header).',
        code: `from collections import Counter

from fastapi import Request
from fastapi.testclient import TestClient

from app.main import app   # the same loan API from 18.3 -- ONE model

usage: Counter = Counter()


@app.middleware("http")
async def count_clients(request: Request, call_next):
    usage[request.headers.get("x-client-app", "unknown")] += 1
    return await call_next(request)


@app.get("/usage")
def get_usage():
    return dict(usage)


applicant = {"age": 30, "income": 50000, "experience": 5}
with TestClient(app) as api:
    api.post("/predict", json=applicant, headers={"X-Client-App": "web-portal"})
    api.post("/predict", json=applicant, headers={"X-Client-App": "web-portal"})
    api.post("/predict", json=applicant, headers={"X-Client-App": "android-app"})
    r = api.post("/predict", json=applicant, headers={"X-Client-App": "crm-service"})
    print("crm-service got:", r.json())
    print("usage per client:", api.get("/usage", headers={"X-Client-App": "admin"}).json())`,
        lineByLine: [
          {
            lines: '6',
            text: 'The same loan API — one model loaded once.',
          },
          {
            lines: '11-14',
            text: 'HTTP middleware runs for every request: count it under the caller\'s name, then continue to the endpoint.',
          },
          {
            lines: '17-19',
            text: 'An endpoint to inspect usage (in real life protect it and use a metrics system such as Prometheus).',
          },
          {
            lines: '23-29',
            text: 'Three different apps call the same endpoint and get identical, versioned answers.',
          },
        ],
        run: 'python many_clients.py',
        output: `crm-service got: {'prediction': 1, 'prediction_label': 'Approved', 'probability': 0.622, 'model_version': '1.0'}
usage per client: {'web-portal': 2, 'android-app': 1, 'crm-service': 1, 'admin': 1}`,
        outputNote: 'Real output. A header like X-Client-App is for bookkeeping only — it is not security; use API keys or tokens for that.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Letting each client team re-implement preprocessing.',
        why: 'Training-serving skew multiplied by the number of clients.',
        fix: 'Clients send raw features; the service owns preprocessing.',
      },
      {
        mistake: 'No way to know who is calling.',
        why: 'You can\'t rate-limit, debug or notify affected teams about changes.',
        fix: 'Require per-client API keys or tokens and log the client id.',
      },
    ],
    bestPractices: [
      'One service owns the model and its preprocessing.',
      'Identify and rate-limit clients.',
      'Return `model_version` so every client\'s logs can be traced back.',
    ],
    realWorld: 'An airline\'s delay-prediction model serves the passenger app, the airport display system, the call-centre tool and the operations dashboard. When v2.3 improved accuracy, all four benefited the same day without any of them deploying anything.',
    quiz: [
      {
        question: 'Main benefit of one central model service?',
        options: [
          'Each app can modify the model',
          'Update/fix once, every client gets consistent answers',
          'No network needed',
          'Faster training',
        ],
        answer: 1,
        explanation: 'A single source of truth for model and preprocessing.',
      },
      {
        question: 'Is an `X-Client-App` header a security mechanism?',
        options: [
          'Yes',
          'No — anyone can set any header; use API keys/tokens for security',
          'Only with HTTPS',
          'Only on mobile',
        ],
        answer: 1,
        explanation: 'It\'s useful for bookkeeping, not authentication.',
      },
      {
        question: 'A BI team needs predictions for 2 million rows nightly. Best option?',
        options: [
          'Call /predict 2 million times',
          'A batch endpoint or a batch scoring job using the same artifact',
          'Copy the model into Excel',
          'Retrain the model for them',
        ],
        answer: 1,
        explanation: 'Batch avoids per-request overhead while keeping the same model.',
      },
    ],
  },
];
