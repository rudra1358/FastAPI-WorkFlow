import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm18',
  number: 18,
  title: 'FastAPI for Machine Learning and AI Engineering',
  shortTitle: 'ML & AI',
  tagline: 'Turn a trained model into a reliable, validated, versioned prediction service that any app can use.',
  description: `You already know how to **build** a model: load data with pandas, explore it, build a scikit-learn \`Pipeline\` with a \`ColumnTransformer\`, tune it with \`GridSearchCV\`, and evaluate it. This module answers the next question: **how does anyone outside your notebook actually use that model?**

A real ML system has **three separate responsibilities**. Keep them apart in your head — most beginner mistakes come from mixing them up:

**A. Building an ML model** (data science work, usually offline in notebooks / training scripts)

Data → EDA → Preprocessing → Feature Engineering → Training → Evaluation

**B. Serving an ML model** (application work — *this is where FastAPI lives*)

Model Artifact → FastAPI → Validation → Inference → Prediction Response

**C. Operating an ML system** (MLOps / production work)

Deployment → Monitoring → Logging → Drift Detection → Model Updates

> FastAPI is the **serving / application layer** (B). It does **not** train your model and it is **not** a replacement for MLOps tools. It takes a model that was trained elsewhere, wraps it in a validated HTTP API, and lets web apps, mobile apps, other services and batch jobs ask it for predictions.

How the module is organised:

- **18.1 Foundations** — why models need APIs, training vs inference, batch vs real-time, FastAPI vs Flask vs dedicated serving platforms.
- **18.2 Preparing a model** — separating training code from serving code, saving artifacts (joblib, pickle, ONNX, PyTorch, Keras), saving the *whole* preprocessing pipeline, versioning and metadata.
- **18.3 Prediction APIs** — a complete, tested loan-approval API: input schemas, validation, categorical/missing values, probabilities, batch prediction, error codes.
- **18.4 Loading models efficiently** — lifespan startup loading, sharing one model across requests, failure handling, multiple models, version switching, workers and memory.
- **18.5–18.8, 18.11** — deployment architecture, serving different model types, advanced features, MLOps and a hands-on practice lab.

Everything uses scikit-learn first (what you know). Deep-learning bits (PyTorch, Keras) are explained gently when they appear — no prior deep-learning knowledge is assumed. Hardware advice is realistic for a Windows laptop with a 6 GB GPU: almost everything here runs comfortably on the **CPU**.`,
  icon: 'BrainCircuit',
  color: 'teal',
  difficulty: 'intermediate',
  dependsOn: ['m06', 'm09', 'm13'],
  outcomes: [
    'Explain the difference between building, serving and operating an ML model — and where FastAPI fits',
    'Save a complete scikit-learn pipeline (preprocessing + model) with joblib, plus versioned metadata',
    'Avoid training-serving skew by applying exactly the same preprocessing at inference time',
    'Design Pydantic input schemas that validate ML features (ranges, categories, missing values)',
    'Build single, multiple and batch prediction endpoints that return labels, probabilities and model versions',
    'Load models once at startup with lifespan, share them across requests and report readiness with health checks',
    'Serve several models / versions and switch versions safely',
    'Reason about memory when running multiple worker processes',
    'Choose between FastAPI, Flask and dedicated model-serving platforms for a given project',
  ],
  groups: [
    {
      id: 'm18-foundations',
      title: '18.1 Understanding FastAPI in ML',
      description: 'Why models need APIs, what deployment, serving and inference mean, training vs inference, batch vs real-time, and where FastAPI fits among ML serving tools.',
    },
    {
      id: 'm18-preparing',
      title: '18.2 Preparing a model for FastAPI',
      description: 'Separate training from serving code and save everything inference needs: model, preprocessing pipeline, feature order, version and metadata.',
    },
    {
      id: 'm18-prediction-apis',
      title: '18.3 Creating ML prediction APIs',
      description: 'Build a complete, tested prediction API: Pydantic feature schemas, validation, categorical and missing values, probabilities, batch prediction and correct status codes.',
    },
    {
      id: 'm18-model-loading',
      title: '18.4 Loading ML models efficiently',
      description: 'Load models once at startup with lifespan, share them safely, handle load failures, serve several models and versions, and manage memory across workers.',
    },
    {
      id: 'm18-architecture',
      title: '18.5 ML deployment architecture',
      description: 'How an ML API fits into a real system: clients, gateways, model services, queues, databases and storage for artifacts.',
    },
    {
      id: 'm18-model-types',
      title: '18.6 Deploying different model types',
      description: 'Serving classical ML, deep learning, NLP, computer vision and LLM-based models — what changes for each.',
    },
    {
      id: 'm18-advanced',
      title: '18.7 Advanced ML API features',
      description: 'CPU-bound inference, async patterns, background and queued predictions, streaming, caching and rate limiting for ML endpoints.',
    },
    {
      id: 'm18-mlops',
      title: '18.8 MLOps and production',
      description: 'Operating ML in production: monitoring, logging predictions, data drift, retraining and model updates.',
    },
    {
      id: 'm18-exercises',
      title: '18.11 ML API practice lab',
      description: 'Hands-on exercises that combine everything: build, test and harden ML prediction services.',
    },
  ],
  visual: {
    type: 'custom',
    title: 'Three separate responsibilities: build, serve, operate',
    caption: 'FastAPI lives in the middle layer — serving. Training happens before it; MLOps watches it afterwards.',
    component: 'ml-three-layers',
  },
};

export default mod;
