# Master topic-id list

Every author appends the ids they create under their module heading (one per line, `- id — title`).
Before referencing an id from another module in `prerequisites` / `related`, check it exists here.
At the end, ids that don't exist anywhere are reported by the QA script and must be fixed.

## Planned anchor ids (authors of these modules MUST use exactly these ids for these topics)

- what-is-frontend, what-is-backend, what-is-a-server, what-is-a-client, what-is-an-api, what-is-an-endpoint,
  what-is-http, http-request, http-response, http-methods, http-status-codes, what-is-json, what-is-a-url,
  http-headers, request-body-concept, client-server-architecture, rest-api, localhost-and-ports  (m01)
- python-functions, python-type-hints, python-optional-union, python-decorators, python-classes-oop,
  python-async-await, python-event-loop, python-virtual-environments, python-exceptions,
  python-environment-variables, python-modules-packages, python-dicts-lists  (m02)
- what-is-fastapi, asgi-vs-wsgi, uvicorn, starlette, pydantic-role, automatic-docs  (m03)
- create-virtualenv, install-fastapi, first-endpoint, run-dev-server, swagger-ui  (m04)
- path-parameters, query-parameters, request-body, response-model, status-codes-in-fastapi,
  file-uploads, form-data, route-order, parameter-validation  (m05)
- pydantic-basemodel, pydantic-field, pydantic-field-validators, pydantic-model-validators,
  pydantic-nested-models, pydantic-serialization  (m06)
- apirouter, project-structure, configuration-management, application-factory  (m07)
- dependency-injection, depends, dependencies-with-yield, dependency-overrides  (m08)
- sql-vs-nosql, sqlalchemy-orm, sqlalchemy-models, database-sessions, crud-operations,
  alembic-migrations, database-relationships, async-database  (m09)
- authn-vs-authz, password-hashing, jwt, oauth2-password-bearer, current-user-dependency,
  role-based-access-control, refresh-tokens, api-keys  (m10)
- what-is-middleware, custom-middleware, cors  (m11)
- http-exception, custom-exception-handlers, validation-errors  (m12)
- sync-vs-async, async-endpoints, def-vs-async-def, thread-pools  (m13)
- background-tasks, websockets, streaming-responses, lifespan-events, pagination, rate-limiting,
  caching-redis, celery-task-queues  (m14)
- pytest-basics, testclient, testing-with-dependency-overrides, async-tests  (m15)
- docker-basics, dockerfile, docker-compose, production-servers, github-actions-ci, health-checks  (m16)
- layered-architecture, repository-pattern, service-layer, microservices, horizontal-scaling  (m17)
- ml-why-apis, training-vs-inference, saving-models-joblib, saving-preprocessing-pipelines,
  ml-prediction-endpoint, ml-input-schemas, loading-models-lifespan, batch-prediction,
  cpu-bound-inference, mlops-overview, data-drift, model-versioning  (m18)

## m01 — Understanding Backend Development
- what-is-frontend — What Is Frontend Development?
- what-is-backend — What Is Backend Development?
- what-is-a-client — What Is a Client?
- what-is-a-server — What Is a Server?
- client-server-architecture — Client-Server Architecture
- button-click-journey — What Happens When You Click a Button?
- frontend-backend-communication — How Frontend and Backend Communicate
- what-is-http — What Is HTTP?
- http-vs-https — HTTP vs HTTPS
- http-request — The HTTP Request
- http-response — The HTTP Response
- http-methods — HTTP Methods (GET, POST, PUT, PATCH, DELETE)
- http-status-codes — HTTP Status Codes
- http-headers — HTTP Headers
- request-body-concept — The Request Body
- what-is-a-url — What Is a URL?
- url-parameters-concept — Query and Path Parameters (the URL concept)
- localhost-and-ports — Localhost and Ports
- what-is-an-api — What Is an API?
- what-is-an-endpoint — What Is an Endpoint?
- rest-api — REST APIs
- what-is-json — What Is JSON?

## m02 — Python Prerequisites for FastAPI
- python-variables-types — Variables and Data Types
- python-dicts-lists — Lists, Tuples, Dictionaries and Sets
- python-conditionals — Conditional Statements
- python-loops — Loops
- python-comprehensions — List (and Dict) Comprehensions
- python-functions — Functions, Arguments and Return Values
- python-args-kwargs — *args and **kwargs
- python-lambda — Lambda Functions
- python-decorators — Decorators
- python-exceptions — Exception Handling
- python-modules-packages — Modules and Packages
- python-imports — Import Statements
- python-virtual-environments — Virtual Environments
- python-pip — pip and Package Installation
- python-environment-variables — Environment Variables
- python-file-handling — File Handling
- python-classes-oop — Classes and Objects
- python-oop-fundamentals — OOP Fundamentals (inheritance, encapsulation, polymorphism)
- python-type-hints — Type Hints
- python-optional-union — Optional and Union Types
- python-async-await — Async and Await Fundamentals
- python-event-loop — Python's Event Loop (asyncio)

## m18 — FastAPI for ML & AI (part 1: 18.1–18.4, groups m18-foundations, m18-preparing, m18-prediction-apis, m18-model-loading)
- ml-why-apis — Why Do ML Projects Need APIs?
- ml-notebook-not-enough — Why a Jupyter Notebook Is Not Enough
- model-deployment-and-serving — Model Deployment vs Model Serving
- ml-inference — What Is Inference?
- training-vs-inference — Training vs Inference
- offline-training-online-inference — Offline Training vs Online Inference
- batch-vs-realtime-prediction — Batch Prediction vs Real-Time Prediction
- why-fastapi-for-ml — Why FastAPI Is Useful for ML Engineers
- fastapi-vs-flask-ml — FastAPI vs Flask for ML Deployment
- fastapi-vs-model-serving-platforms — FastAPI vs Specialized Model-Serving Platforms
- frontend-ml-communication — How Frontend Applications Talk to ML Models
- mobile-ml-predictions — How Mobile Apps Consume ML Predictions
- one-model-many-clients — One Model, Many Applications
- training-in-notebook — Training a Model in a Jupyter Notebook
- separating-training-inference-code — Separating Training Code from Inference Code
- model-artifacts — Model Artifacts: What Exactly Do You Save?
- pickle-for-models — Pickle (and Its Security Risk)
- saving-models-joblib — Saving and Loading Models with Joblib
- onnx-model-export — ONNX: A Portable Model Format
- pytorch-model-saving — Saving PyTorch Models (state_dict)
- keras-model-saving — Saving TensorFlow/Keras Models (.keras)
- training-serving-skew — Why Saving Only the Model Is Not Enough (Training-Serving Skew)
- saving-preprocessing-pipelines — Saving the Full Preprocessing + Model Pipeline
- saving-encoders-scalers — Saving Encoders and Scalers Separately
- feature-names-order — Saving Feature Names and Order
- loading-saved-model — Loading a Saved Model Safely
- model-versioning — Model Versioning
- model-metadata — Model Metadata (metadata.json)
- ml-prediction-endpoint — Building a Complete Prediction Endpoint (Loan Approval)
- ml-input-schemas — Designing Pydantic Input Schemas for ML
- ml-feature-validation — Validating Numerical Input Features
- ml-categorical-features — Handling Categorical Features
- ml-missing-values — Handling Missing Values
- ml-incorrect-input — Handling Incorrect Input
- ml-feature-ordering — Feature Ordering in the API
- single-vs-multiple-predictions — Single and Multiple Predictions
- batch-prediction — Batch Prediction Endpoints
- prediction-probabilities — Prediction Probabilities and Class Labels
- regression-prediction-outputs — Regression Outputs
- confidence-scores-limitations — Confidence Scores and Their Limits
- ml-response-schemas — Custom Response Schemas and Model Metadata in Responses
- ml-error-handling-status-codes — ML API Error Handling and Status Codes (422/400/503)
- why-not-load-per-request — Why Not Load the Model on Every Request
- loading-models-lifespan — Loading Models at Startup with Lifespan
- ml-model-app-state — Sharing the Model: app.state vs Global vs Dependency
- model-loading-errors — Model Loading Errors: Fail Fast or Degrade
- ml-memory-management — Memory Management for Models
- multiple-models-registry — Serving Multiple Models (Model Registry Dict)
- model-version-switching — Switching Model Versions Safely
- ml-resource-cleanup — Resource Cleanup on Shutdown
- workers-model-memory — Worker Processes and Duplicated Model Memory

## m03 — Introduction to FastAPI
- what-is-fastapi — What is FastAPI?
- why-fastapi — Why FastAPI? (and why choose it over Flask)
- fastapi-vs-flask — FastAPI vs Flask
- fastapi-vs-django — FastAPI vs Django
- fastapi-vs-django-rest-framework — FastAPI vs Django REST Framework
- fastapi-vs-express — FastAPI vs Node.js Express
- how-fastapi-works — How FastAPI Works Internally
- what-is-asgi — ASGI: the Async Server Gateway Interface
- asgi-vs-wsgi — ASGI vs WSGI
- uvicorn — Uvicorn
- starlette — Starlette
- pydantic-role — Pydantic's Role in FastAPI
- fastapi-features — Features of FastAPI
- automatic-docs — Automatic API Documentation
- fastapi-type-validation — Type Validation
- fastapi-serialization — Serialization (Python objects → JSON)
- fastapi-performance — High-Performance Architecture

## m04 — Environment Setup and First Application
- install-python — Installing Python
- check-python-version — Checking the Python Version
- create-project-directory — Creating a Project Directory
- create-virtualenv — Creating a Virtual Environment
- activate-virtualenv — Activating a Virtual Environment (Windows & Linux/macOS)
- install-fastapi — Installing FastAPI
- install-uvicorn — Installing Uvicorn
- requirements-txt — Understanding requirements.txt
- create-main-py — Creating main.py
- fastapi-app-object — Understanding app = FastAPI()
- first-endpoint — Creating the First Endpoint
- run-dev-server — Running the Development Server
- host-and-port — Understanding Host and Port
- auto-reload — Auto Reload
- access-localhost — Accessing localhost
- swagger-ui — Swagger UI
- redoc — ReDoc
- openapi-schema — OpenAPI Documentation (/openapi.json)

## m05 — Routing and API Endpoints
- what-is-routing — What is Routing?
- fastapi-endpoints — Endpoints in FastAPI (path operations)
- get-requests — GET Requests
- post-requests — POST Requests
- put-requests — PUT Requests
- patch-requests — PATCH Requests
- delete-requests — DELETE Requests
- route-order — Route Order and Matching
- path-parameters — Path Parameters
- query-parameters — Query Parameters
- request-body — Request Bodies
- multiple-parameters — Multiple Parameters (path + query + body)
- parameter-validation — Parameter Validation with Query() and Path()
- parameter-default-values — Default Values
- optional-parameters — Optional Parameters
- response-model — Response Models
- status-codes-in-fastapi — Response Status Codes
- custom-responses — Custom Responses (JSON, HTML, text, redirect)
- fastapi-headers — Headers (reading and setting)
- fastapi-cookies — Cookies (reading and setting)
- form-data — Form Data
- file-uploads — File Uploads
- multiple-file-uploads — Multiple File Uploads

## m06 — Pydantic and Data Validation
- what-is-pydantic — What is Pydantic?
- why-data-validation — Why Data Validation Is Important
- pydantic-basemodel — BaseModel
- pydantic-creating-schemas — Creating Schemas (Create / Update / Read)
- pydantic-field-types — Field Types
- pydantic-required-optional — Required vs Optional Fields
- pydantic-field — Field()
- pydantic-field-constraints — Field Constraints
- pydantic-string-validation — String Validation
- pydantic-number-validation — Number Validation
- pydantic-nested-models — Lists and Nested Models
- pydantic-nested-json — Nested JSON
- pydantic-custom-validators — Custom Validators
- pydantic-field-validators — Field Validators (@field_validator)
- pydantic-model-validators — Model Validators (@model_validator)
- pydantic-serialization — Serialization
- pydantic-model-dump — Model Dumping (model_dump & model_dump_json)
- pydantic-model-config — Model Configuration (model_config)
- pydantic-request-validation — Request Validation in FastAPI
- pydantic-response-validation — Response Validation
- pydantic-v2-features — Pydantic v2 Features & Migrating from v1

## m11 — Middleware and CORS
- what-is-middleware — What Is Middleware (and Why It Is Required)?
- middleware-request-lifecycle — The Request and Response Lifecycle
- custom-middleware — Custom Middleware with @app.middleware("http")
- basehttpmiddleware — Class-Based Middleware with BaseHTTPMiddleware (and Its Limitations)
- pure-asgi-middleware — Pure ASGI Middleware
- middleware-execution-order — Middleware Execution Order
- same-origin-policy — Why Browsers Block Requests: Same-Origin Policy and Preflight
- cors — CORS with CORSMiddleware
- cors-origins — CORS Origins: allow_origins, Wildcards and Regex
- cors-allowed-methods — CORS Allowed Methods
- cors-allowed-headers — CORS Allowed (and Exposed) Headers
- cors-credentials — CORS Credentials (and Why "*" Is Not Allowed With Them)
- request-logging-middleware — Request Logging Middleware
- timing-middleware — Timing Middleware (X-Process-Time)
- error-handling-middleware — Error Handling Middleware
- trusted-host-middleware — Trusted Hosts (TrustedHostMiddleware)
- gzip-https-redirect-middleware — GZipMiddleware and HTTPSRedirectMiddleware

## m09 — Database Integration
- what-is-a-database — What Is a Database?
- sql-vs-nosql — SQL vs NoSQL
- relational-databases — Relational Databases
- tables-rows-columns — Tables, Rows and Columns
- primary-keys — Primary Keys
- foreign-keys — Foreign Keys and Relationships
- sqlite — SQLite
- postgresql — PostgreSQL
- mysql — MySQL
- sqlalchemy-orm — SQLAlchemy and the ORM
- sqlalchemy-models — SQLAlchemy Models (DeclarativeBase, Mapped, mapped_column)
- database-engines — Database Engines and Connection URLs
- database-sessions — Sessions: Your Unit of Work
- session-management — Session Management: sessionmaker, commit, rollback, refresh
- crud-operations — CRUD Operations with SQLAlchemy
- database-dependency — The get_db Dependency (yield)
- fastapi-crud-api — Build a Complete CRUD API (FastAPI + SQLAlchemy + SQLite)
- alembic-migrations — Alembic Migrations
- database-relationships — ORM Relationships, One-to-One and the N+1 Problem
- one-to-many-relationships — One-to-Many Relationships
- many-to-many-relationships — Many-to-Many Relationships (Association Tables)
- database-transactions — Database Transactions
- connection-pooling — Connection Pooling
- async-database — Async Database Operations (AsyncSession)
- sqlmodel-overview — SQLModel: SQLAlchemy + Pydantic in One Class

## m12 — Error Handling and Exceptions
- exceptions-in-apis — What Are Exceptions (in an API)?
- http-exception — HTTPException: detail and headers
- error-status-codes — HTTP Status Codes in Errors
- choosing-error-status-codes — 400 vs 401 vs 403 vs 404 vs 422 vs 500: Which One?
- error-flow-in-fastapi — How Errors Travel Through a FastAPI App
- custom-exceptions — Custom Exceptions
- custom-exception-handlers — Exception Handlers with @app.exception_handler
- validation-errors — Request Validation Errors (Customising 422)
- response-validation-errors — Response Validation Errors (When YOUR Data Is Wrong)
- global-exception-handler — Global Exception Handling (Catch-All Without Leaking Internals)
- error-response-structure — Error Response Structures (Consistent Envelope and RFC 9457)
- logging-errors — Logging Errors (logging module and logger.exception)
- debugging-fastapi — Debugging FastAPI: Tracebacks, Debug Mode, Breakpoints and Reload Logs

## m07 — Project Structure and APIRouter
- why-project-structure — Why Large Applications Need Structure
- single-vs-multi-file — Single-file vs Multi-file Applications
- apirouter — APIRouter: Creating Routers
- including-routers — Including Routers
- router-prefixes — Router Prefixes
- router-tags — Router Tags
- router-dependencies — Dependencies in Routers
- project-structure — A Production-Style Project Structure
- separating-business-logic — Separating Business Logic
- routes-folder — The Routes (Routers) Folder
- schemas-folder — The Schemas Folder
- models-folder — The Models Folder
- services-folder — The Services Folder
- core-folder — The Core Folder
- database-folder — The Database Folder (db/ and repositories/)
- configuration-management — Configuration Management (pydantic-settings)
- environment-files — Environment Files (.env)
- application-entry-point — The Application Entry Point (main.py)
- application-factory — The Application Factory Pattern (create_app)

## m16 — Deployment and Production
- dev-vs-production — Development vs Production
- env-vars-in-production — Environment Variables in Production
- production-configuration — Configuration Management for Production
- secrets-management — Secrets Management
- docker-basics — Docker Fundamentals and Containerization
- dockerfile — Writing a Dockerfile for FastAPI
- docker-compose — Docker Compose: API + PostgreSQL + Redis
- production-servers — Production ASGI Servers
- uvicorn-workers — How Many Workers? CPU and Memory
- reverse-proxy — Reverse Proxies
- nginx-reverse-proxy — Nginx as a Reverse Proxy (and root_path)
- https-tls-certificates — HTTPS and SSL/TLS Certificates
- domain-dns-configuration — Domains and DNS Configuration
- cloud-deployment-overview — Choosing Where to Deploy
- deploy-render — Deploying to Render
- deploy-railway — Deploying to Railway
- deploy-aws — Deploying on AWS: EC2, ECS/Fargate, App Runner, Lambda
- deploy-google-cloud-run — Deploying to Google Cloud Run
- deploy-azure — Deploying on Azure: Container Apps and App Service
- ci-cd-basics — CI/CD: Continuous Integration and Delivery
- github-actions-ci — GitHub Actions for FastAPI
- production-logging — Logging in Production
- production-monitoring — Monitoring and Metrics
- health-checks — Health Checks: Liveness vs Readiness
- performance-optimization — Performance Optimization
- database-backups — Database Backups and Restore Testing
- production-security — Production Security Checklist
- scalability-overview — Scalability: Growing With Traffic

## m17 — Industry-Level Architecture
- monolithic-architecture — Monolithic Architecture
- modular-monolith — The Modular Monolith
- microservices — Microservices
- layered-architecture — Layered Architecture
- clean-architecture — Clean Architecture (Ports and Adapters)
- repository-pattern — The Repository Pattern
- service-layer — The Service Layer
- dtos-and-schemas — DTOs and Schemas
- environment-config-architecture — Per-Environment Configuration Architecture
- environment-separation — Environment Separation: Dev, Staging, Prod
- logging-architecture — Logging Architecture and Request IDs
- observability-opentelemetry — Observability: Logs, Metrics, Traces and OpenTelemetry
- distributed-systems-fundamentals — Distributed Systems Fundamentals
- message-queues — Message Queues
- redis-patterns — Redis in Architecture: Cache, Queue, Rate Limiter, Sessions
- resilience-retries — Resilience: Timeouts, Retries and Circuit Breakers
- idempotency-keys — Idempotency and the Idempotency-Key Header
- horizontal-scaling — Horizontal vs Vertical Scaling
- load-balancing — Load Balancing
- database-scaling — Database Scaling
- api-gateway — API Gateways
- system-design-fundamentals — System Design Fundamentals: a URL Shortener

## m13 — Asynchronous Programming
- sync-vs-async — Synchronous vs Asynchronous Programming
- blocking-vs-non-blocking — Blocking vs Non-Blocking Operations
- async-keyword — The async Keyword
- await-keyword — The await Keyword
- coroutines — Coroutines (and Tasks)
- event-loop-in-fastapi — Event Loops (and the One Inside FastAPI)
- concurrency — Concurrency
- parallelism-and-gil — Parallelism, the GIL and Multiprocessing
- thread-pools — Thread Pools (How FastAPI Runs def Endpoints)
- async-endpoints — Async Endpoints
- def-vs-async-def — When to Use async def and When to Use Normal def
- async-database-queries — Async Database Queries (Brief)
- async-http-requests — Async HTTP Requests with httpx.AsyncClient
- common-async-mistakes — Common Async Mistakes (Measured!)
- async-performance — Performance Considerations: When Async Helps and When It Doesn't

## m08 — Dependency Injection
- dependency-injection — What Is Dependency Injection?
- why-dependency-injection — Why Dependency Injection?
- depends — Depends()
- creating-dependencies — Creating Dependencies
- sharing-dependencies-annotated — Sharing Dependencies with Annotated Aliases
- sub-dependencies — Sub-dependencies
- dependency-hierarchies — Dependency Hierarchies (Trees)
- dependency-caching — Dependency Caching (use_cache)
- class-based-dependencies — Class-based Dependencies
- dependencies-with-yield — Dependencies with yield
- database-session-dependency — Database Session Dependencies
- auth-dependency-basics — Authentication Dependencies (basics)
- router-level-dependencies — Router-level Dependencies
- global-dependencies — Global Dependencies
- dependency-overrides — Dependency Overrides
- testing-dependencies — Testing Dependencies

## m10 — Authentication and Authorization
- authn-vs-authz — Authentication vs Authorization
- what-is-identity — What Is Identity?
- why-not-plain-passwords — Why Passwords Must Never Be Stored Directly
- password-hashing — Password Hashing with pwdlib
- argon2-bcrypt — Argon2 vs bcrypt (and Upgrading Old Hashes)
- oauth2-overview — OAuth2 in Plain English
- oauth2-password-bearer — OAuth2PasswordBearer and OAuth2PasswordRequestForm
- jwt — JWT: JSON Web Tokens
- access-tokens — Access Tokens
- token-expiration — Token Expiration
- token-verification — Token Verification
- refresh-tokens — Refresh Tokens
- registration-endpoint — The Registration Endpoint
- login-endpoint — The Login Endpoint
- current-user-dependency — The get_current_user Dependency
- protected-routes — Protected Routes (and Ownership Checks)
- complete-auth-example — Complete Auth System: Register → Login → /users/me → Admin
- role-based-access-control — Role-Based Access Control (RBAC)
- oauth2-scopes-permissions — Permissions with OAuth2 Scopes
- admin-authentication — Admin Authentication and Admin-Only Routes
- api-keys — API Keys (APIKeyHeader)
- security-best-practices — Auth Security Best Practices
- cors-for-auth — CORS for Authenticated Frontends (Brief)
- csrf-protection — CSRF: When Cookies Carry Your Auth

## m14 — Advanced FastAPI Features
- background-tasks — BackgroundTasks
- long-running-tasks — Long-Running Tasks: Job ID + Status Polling
- celery-task-queues — Celery and Task Queues
- scheduled-jobs — Scheduled Jobs
- sending-emails — Sending Emails
- websockets — WebSockets
- streaming-responses — Streaming Responses
- server-sent-events — Server-Sent Events (SSE)
- file-responses — File Responses (FileResponse)
- upload-file-advanced — UploadFile in Depth: Size Limits, Type Checks, Chunked Saving
- static-files — Static Files (StaticFiles)
- jinja2-templates — HTML Templates (Jinja2Templates)
- lifespan-events — Lifespan Events
- startup-shutdown-management — Startup & Shutdown Management with app.state
- custom-openapi-docs — Custom OpenAPI Documentation
- api-versioning — API Versioning
- pagination — Pagination (limit/offset and cursor)
- filtering — Filtering
- sorting — Sorting (safely)
- rate-limiting — Rate Limiting
- caching-redis — Caching: In-Memory TTL, HTTP Headers and Redis
- redis-integration — Redis Integration (redis-py asyncio)
- external-api-integrations — External API Integrations (httpx)
- webhook-handling — Webhook Handling (HMAC signatures & idempotency)
- graphql-overview — GraphQL Integration (Strawberry) — Overview

## m15 — Testing FastAPI Applications
- why-testing — Why Testing Is Important
- unit-testing — Unit Testing
- integration-testing — Integration Testing
- pytest-basics — pytest Basics
- pytest-fixtures — Fixtures, Scopes and conftest.py
- testclient — TestClient
- httpx-async-client — HTTPX AsyncClient + ASGITransport
- testing-get-endpoints — Testing GET Endpoints
- testing-post-endpoints — Testing POST Endpoints
- testing-authentication — Testing Authentication
- testing-with-dependency-overrides — Dependency Overrides in Tests
- testing-database-operations — Testing Database Operations
- mocking-in-tests — Mocking (monkeypatch, unittest.mock, respx)
- async-tests — Async Tests (anyio marker vs pytest-asyncio)
- test-coverage — Test Coverage (pytest-cov)
- test-environments — Test Environments (settings override, .env.test)

## m18 — part 2 (18.5–18.8, 18.11: architecture, model types, advanced, MLOps, exercises)
- ml-deployment-architecture — The Complete ML Deployment Architecture
- ml-arch-frontend-client — Stage 1 — The Frontend (Who Asks for Predictions)
- ml-arch-fastapi-layer — Stage 2 — The FastAPI Layer (Routing an ML Request)
- ml-arch-request-validation — Stage 3 — Request Validation (The Gatekeeper)
- ml-arch-preprocessing — Stage 4 — The Preprocessing Pipeline at Inference Time
- ml-arch-trained-model — Stage 5 — The Trained Model Artifact in Memory
- ml-arch-prediction — Stage 6 — Making the Prediction (predict vs predict_proba)
- ml-arch-postprocessing — Stage 7 — Postprocessing: From Numbers to Business Answers
- ml-arch-json-response — Stage 8 — The JSON Response (and the numpy Trap)
- ml-arch-complete-implementation — Complete Runnable Implementation: Churn Prediction API
- serving-sklearn-regressors-classifiers — Serving scikit-learn Regressors and Classifiers (Linear, Logistic, Decision Tree)
- serving-tree-ensembles — Serving Tree Ensembles: Random Forest, Gradient Boosting, XGBoost and LightGBM
- serving-knn-svm — Serving KNN and SVM Models (Scaling Matters, KNN Memory)
- serving-kmeans-clustering — Serving K-Means: A Cluster Assignment Endpoint
- serving-voting-stacking-ensembles — Serving Ensemble Models (VotingClassifier and StackingClassifier)
- neural-networks-for-serving — Neural Networks (ANN) Explained for API Builders
- deep-learning-architectures — CNN, RNN, LSTM and Transformers — Intuition and Serving Inputs
- serving-pytorch-models — Serving PyTorch Models with FastAPI (eval, inference_mode, device, batching)
- serving-keras-tensorflow-models — Serving TensorFlow / Keras Models
- nlp-text-classification-api — Text Classification APIs: Spam Detection and Sentiment (TF-IDF + Logistic Regression)
- ner-api — Named Entity Recognition (NER) APIs
- text-embeddings-semantic-search — Text Embeddings, Embedding Generation and Semantic Search
- serving-huggingface-transformers — Serving Hugging Face Transformer Models (Sentiment Analysis Example)
- cv-image-classification-upload — Image Upload and Preprocessing for Image Classification
- opencv-integration — OpenCV Integration: Decoding and Preprocessing Images in FastAPI
- cv-detection-segmentation — Object Detection and Image Segmentation APIs: Output Formats
- yolo-model-serving — Serving YOLO Object Detection Models (Ultralytics)
- llm-api-integration — Calling LLM APIs from FastAPI (OpenAI-Compatible Chat Completions)
- local-llm-serving — Running LLMs Locally: Ollama and Hugging Face Models (RTX 3050, 6 GB)
- prompt-engineering-api — Prompt Processing: Templates, System Prompts and Prompt Injection
- chatbot-conversation-history — Chatbot Backends and Conversation History
- streaming-ai-responses — Streaming AI Responses with Server-Sent Events (SSE)
- token-usage-tracking — Token Usage Tracking, Cost Estimation and Budgets
- vector-databases — Vector Databases: Chroma, Qdrant, pgvector and FAISS
- rag-architecture — RAG Architecture: Retrieval-Augmented Generation with FastAPI
- cpu-bound-inference — CPU-Bound Inference: Why async def Does Not Make Your Model Faster
- csv-batch-inference — CSV Uploads for Batch Inference (pandas)
- excel-upload-inference — Excel (.xlsx) Uploads and Downloads for Predictions (openpyxl)
- ml-multiple-image-uploads — Image Uploads for Prediction: Multiple Files in One Request
- large-dataset-processing — Large Dataset Processing: Chunked Reading and Streaming CSV Responses
- background-inference-tasks — Background Tasks After a Prediction (Logging, Alerts, Webhooks)
- long-running-predictions — Long-Running Predictions: Job IDs and Polling
- websocket-predictions — WebSockets for Real-Time Predictions
- redis-prediction-caching — Caching Predictions in Redis (Hash of Features as the Key)
- celery-ml-task-queues — Task Queues and Celery for ML Workloads
- model-selection-endpoints — Multiple Model Endpoints and Model Selection (Path or Query Parameter)
- model-ensembles-api — Model Ensembles at the API Level
- prediction-history-database — Prediction History: Storing Predictions in a Database (SQLAlchemy)
- ml-api-key-auth — Authentication for ML APIs (API Key Header)
- ml-rate-limiting-usage — Rate Limiting and Usage Tracking for ML APIs
- mlops-overview — MLOps Overview: What Happens After model.fit()
- ml-model-lifecycle — The Model Lifecycle: Stages, Owners and Hand-offs
- mlflow-model-registry — Experiment Tracking and the Model Registry with MLflow
- model-artifact-management — Model Artifact Management: Versioned Folders, Metadata and Checksums
- training-inference-pipelines — Training Pipelines vs Inference Pipelines
- ml-data-validation — Data Validation Pipelines: Pydantic, pandera and Great Expectations
- prediction-logging — Prediction Logging: Structured JSON Logs with Request IDs
- model-performance-monitoring — Model Performance Monitoring with Delayed Ground Truth
- data-drift — Data Drift Detection: PSI and the Kolmogorov–Smirnov Test
- concept-drift-retraining — Concept Drift and Model Retraining Strategies
- ab-testing-canary-rollback — A/B Testing, Canary Deployments and Rollback for Models
- prometheus-grafana-monitoring — Observability: Prometheus Metrics and Grafana Dashboards for ML APIs
- docker-ml-api — Docker for ML APIs: CPU (slim) vs CUDA Base Images
- gpu-inference-scaling — Scalability, GPU Inference and Cloud Deployment for ML APIs
- ml-cicd — CI/CD for ML APIs: Tests, Quality Gates and Automated Deployment
- ex-ml-load-joblib — Exercise 1: Load a Saved Model and Make a Prediction
- ex-ml-pydantic-schema — Exercise 2: A Pydantic Input Schema for Model Features
- ex-ml-prediction-endpoint — Exercise 3: Build a /predict Endpoint
- ex-ml-multiple-rows — Exercise 4: Predict Multiple Rows in One Request
- ex-ml-probabilities — Exercise 5: Return Prediction Probabilities
- ex-ml-lifespan — Exercise 6: Load the Model with a Lifespan Handler
- ex-ml-upload-image — Exercise 7: Upload an Image for Prediction
- ex-ml-connect-frontend — Exercise 8: Connect a Frontend Form to the ML API
- ex-ml-pytest — Exercise 9: Test the ML API with pytest
