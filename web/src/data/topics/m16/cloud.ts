import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'cloud-deployment-overview',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Choosing Where to Deploy',
    summary: 'PaaS, containers-as-a-service, serverless or your own VM: how to pick a home for your FastAPI app.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['docker-basics', 'dev-vs-production'],
    related: ['deploy-render', 'deploy-railway', 'deploy-aws', 'deploy-google-cloud-run', 'deploy-azure'],
    keywords: ['cloud', 'PaaS', 'IaaS', 'serverless', 'VPS', 'hosting', 'where to deploy', 'free tier'],
    learningObjectives: [
      'Name the four main deployment models and what you manage in each',
      'Match a project (student, startup, enterprise) to a sensible platform',
      'Know the questions to ask: cost, scaling, cold starts, database, region, lock-in',
    ],
    what:
      '"The cloud" is renting computers and services from a provider instead of owning them. For a FastAPI app there are four common **deployment models**, from least to most work for you:\n\n1. **PaaS (Platform as a Service)**: Render, Railway, Heroku, Fly.io. Connect a GitHub repo; the platform builds, runs, gives HTTPS and logs.\n2. **Serverless containers**: Google Cloud Run, Azure Container Apps, AWS ECS on Fargate. You give an image; they run and scale it, often down to zero.\n3. **Functions (FaaS)**: AWS Lambda, Azure Functions. Your code runs per request; you pay per invocation. Needs an adapter for ASGI apps.\n4. **IaaS / VM**: AWS EC2, a DigitalOcean/Hetzner VPS. You get a Linux server and do everything: Docker, Nginx, TLS, updates, security.',
    why:
      'The right choice saves money and time. A student project on Kubernetes wastes weeks; a large company on a hobby PaaS may hit limits. Understanding the trade-offs lets you start simple and move later. Containers make moving relatively easy.',
    how:
      'Ask these questions:\n- **Who manages servers, TLS, scaling?** PaaS/serverless: the provider. VM: you.\n- **Cost model**: always-on instance vs pay-per-request vs free tier with sleep. (Free tiers and prices change often, so **check current pricing**.)\n- **Cold starts**: scale-to-zero services take a moment to wake the first request. Is that acceptable?\n- **Database**: does the platform offer managed PostgreSQL/Redis nearby (same region)?\n- **Long connections**: WebSockets and long requests have timeouts on some platforms.\n- **Background work**: can you run a separate worker process or cron job?\n- **Compliance/region and lock-in**: where must data live? How proprietary is the setup?',
    when:
      'Honest defaults:\n- **Learning / portfolio / hackathon**: Render or Railway (GitHub deploy, managed Postgres).\n- **Startup MVP**: a PaaS or Cloud Run / Container Apps with a managed database.\n- **Company already on AWS/GCP/Azure**: that cloud’s container service (ECS Fargate, Cloud Run, Container Apps).\n- **Spiky, low-traffic APIs**: serverless containers or Lambda.\n- **Full control / tight budget with ops skills**: a VPS with Docker Compose + Caddy.',
    whenNot:
      'Do not choose Kubernetes for a first deployment unless your organisation already runs it. Do not pick a platform only because of a free tier: check sleep behaviour, database limits and what happens when the trial ends.',
    where:
      'Most tutorials and small teams use PaaS; most larger companies standardise on one of the big three clouds (AWS, Google Cloud, Azure) and run containers.',
    analogy:
      'Housing. PaaS is a hotel (everything handled, less control). Serverless containers are serviced apartments. Functions are paying per night in a capsule. A VM is renting an empty flat: total freedom, but you fix the plumbing.',
    explanation: [
      {
        heading: 'What every platform needs from your app',
        body: '- A start command that listens on `0.0.0.0` and the port the platform expects (often `$PORT`).\n- Configuration from environment variables.\n- A `/health` endpoint for health checks.\n- No reliance on local disk for persistent data.\n- Stateless processes (sessions/cache in Redis or the DB).\n\nIf your app follows these, moving between platforms is mostly configuration.',
      },
      {
        heading: 'Comparison table',
        body: '- **Render / Railway**: easiest; Git push to deploy; managed Postgres; limited low-level control.\n- **Cloud Run**: container image; scales to zero; per-request billing; great default on Google Cloud.\n- **Azure Container Apps**: similar idea on Azure; **App Service** for classic always-on web apps.\n- **AWS ECS Fargate**: containers without managing servers; more setup (VPC, load balancer, IAM); **ECS Express Mode** simplifies it; **Lambda + Mangum** for functions; **EC2** for full control.\n- **VPS**: cheapest for steady load if you can operate it.',
      },
    ],
    examples: [
      {
        id: 'platform-checklist',
        title: 'Platform readiness checklist for your repo',
        language: 'text',
        code: `[x] Dockerfile (or requirements.txt + start command)
[x] Start command: fastapi run app/main.py --port $PORT
[x] Settings read from env vars (DATABASE_URL, SECRET_KEY, ...)
[x] GET /health returns 200 quickly
[x] Database: managed PostgreSQL, URL in a secret
[x] Migrations run as a release/one-off step (alembic upgrade head)
[x] Logs go to stdout (the platform collects them)
[x] No files written to local disk that must survive restarts`,
        description: 'Tick these and almost any platform below will work.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Choosing the most powerful platform for a tiny project.',
        why: 'Setup and maintenance time dominate; nothing is learned about the app itself.',
        fix: 'Start on a PaaS; migrate when you have a concrete reason.',
      },
      {
        mistake: 'Putting the database in a different region from the API.',
        why: 'Every query pays cross-region latency (tens of ms), multiplied by queries per request.',
        fix: 'Co-locate the API and database in the same region.',
      },
    ],
    bestPractices: [
      'Keep the app platform-agnostic: Docker image + env vars + /health.',
      'Prefer managed databases with automated backups.',
      'Set budget alerts on any cloud account on day one.',
    ],
    realWorld:
      'A student deploys a capstone API to Render with its managed Postgres. After graduation, the same Docker image is deployed by their employer to AWS ECS Fargate, with only the environment variables changing.',
    quiz: [
      {
        question: 'Which model gives you the most control and the most maintenance work?',
        options: ['PaaS', 'Serverless containers', 'Functions', 'A VM (IaaS)'],
        answer: 3,
        explanation: 'On a VM you manage OS, Docker, proxy, TLS and security updates.',
      },
      {
        question: 'What is a "cold start"?',
        options: ['A crash at startup', 'Delay when a scaled-to-zero service starts an instance for a request', 'Starting the database', 'A Docker build cache miss'],
        answer: 1,
        explanation: 'Scale-to-zero saves money but the first request waits for startup.',
      },
      {
        question: 'Best first platform for a student portfolio API?',
        options: ['Self-managed Kubernetes', 'A PaaS like Render or Railway', 'Bare-metal servers', 'Mainframe'],
        answer: 1,
        explanation: 'Simplest path to HTTPS + database + Git deploys.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'deploy-render',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Deploying to Render',
    summary: 'Connect a GitHub repo, set a start command and environment variables, and get an HTTPS URL.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['cloud-deployment-overview', 'env-vars-in-production'],
    related: ['deploy-railway', 'health-checks', 'domain-dns-configuration'],
    keywords: ['render', 'render.yaml', 'blueprint', 'web service', 'PaaS', 'onrender.com'],
    learningObjectives: [
      'Deploy a FastAPI repo as a Render web service',
      'Use a `render.yaml` Blueprint for infrastructure as code',
      'Connect a managed PostgreSQL and a health check path',
    ],
    what:
      '**Render** is a PaaS: you connect a GitHub/GitLab repository, choose "Web Service", and Render builds and runs it on every push, giving you `https://<name>.onrender.com`. It supports native Python builds or a Dockerfile, managed PostgreSQL and Redis-compatible key-value stores, background workers and cron jobs.',
    why:
      'It is one of the quickest ways to get a FastAPI app online with HTTPS, logs, environment variables and a database, without writing infrastructure code. Good for learning, demos and many small production apps.',
    how:
      '1. Push your project (with `requirements.txt` or a `Dockerfile`) to GitHub.\n2. In the Render dashboard: New → Web Service → pick the repo.\n3. Runtime **Python**: build command `pip install -r requirements.txt`, start command `fastapi run app/main.py --port $PORT`. Or runtime **Docker** to use your Dockerfile.\n4. Add environment variables (DATABASE_URL, SECRET_KEY). Set `PYTHON_VERSION` to pin Python.\n5. Set the health check path to `/health`. Render waits for it before switching traffic (zero-downtime deploys).\n6. Optionally commit a `render.yaml` **Blueprint** that describes services and databases as code.',
    when:
      'Learning, portfolios, MVPs, small teams that value simplicity.',
    whenNot:
      'Free instances may **spin down when idle** (slow first request) and free databases may have time or size limits. Check the current plans and pricing before relying on them. Large or compliance-heavy systems usually move to a big cloud.',
    where:
      'Many FastAPI tutorials and indie projects; the FastAPI docs list Render among deployment options.',
    explanation: [
      {
        heading: 'Deploy flow on every push',
        body: '1. Push to the connected branch.\n2. Render runs the build command (or `docker build`).\n3. An optional **pre-deploy command** runs (good place for `alembic upgrade head`).\n4. The new instance starts and must pass the health check.\n5. Traffic switches over; the old instance is stopped. A failed health check keeps the old version live.',
      },
      {
        heading: 'Custom domains',
        body: 'In the service settings add `api.example.com`; Render shows a CNAME target. Create that record at your DNS provider and Render issues the TLS certificate automatically.',
      },
    ],
    examples: [
      {
        id: 'render-yaml',
        title: 'render.yaml Blueprint',
        language: 'yaml',
        filename: 'render.yaml',
        code: `services:
  - type: web
    name: fastapi-app
    runtime: python
    buildCommand: pip install -r requirements.txt
    startCommand: fastapi run app/main.py --port $PORT
    healthCheckPath: /health
    envVars:
      - key: PYTHON_VERSION
        value: "3.13.1"
      - key: DATABASE_URL
        fromDatabase:
          name: app-db
          property: connectionString
      - key: SECRET_KEY
        generateValue: true

databases:
  - name: app-db`,
        lineByLine: [
          { lines: '2-4', text: 'A web service named fastapi-app built with Render’s native Python runtime.' },
          { lines: '5-6', text: 'Build and start commands. `$PORT` is provided by Render.' },
          { lines: '7', text: 'Render checks this path before routing traffic to a new deploy.' },
          { lines: '9-10', text: 'Pin the Python version used for the build.' },
          { lines: '11-14', text: 'Inject the connection string of the managed database defined below. Note: Render gives a `postgresql://` URL; with psycopg 3 + SQLAlchemy you may need to convert it to `postgresql+psycopg://` in your settings.' },
          { lines: '15-16', text: 'Render generates a random secret value for you.' },
          { lines: '18-19', text: 'A managed PostgreSQL database. Choose a plan in the dashboard; check current pricing and limits.' },
        ],
        run: 'python -c "import yaml; print(yaml.safe_load(open(\'render.yaml\'))[\'services\'][0][\'startCommand\'])"',
        output: 'fastapi run app/main.py --port $PORT',
        outputNote: 'We validated the YAML syntax locally. Field names follow Render’s Blueprint spec at the time of writing; check render.com/docs/blueprint-spec for the current schema.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Start command `uvicorn main:app` without host/port.',
        why: 'Uvicorn defaults to 127.0.0.1:8000; Render cannot reach it and the deploy times out.',
        fix: '`fastapi run ... --port $PORT` (host 0.0.0.0 is the default).',
      },
      {
        mistake: 'Running migrations inside every app start.',
        why: 'Several instances may race to migrate at once.',
        fix: 'Use Render’s pre-deploy command (`alembic upgrade head`) or a one-off job.',
      },
    ],
    bestPractices: [
      'Use a Blueprint so the setup is reviewable and reproducible.',
      'Set a health check path for zero-downtime deploys.',
      'Keep the database and service in the same region.',
    ],
    realWorld:
      'A bootcamp cohort deploys their FastAPI projects to Render. Each push to `main` triggers a build; pull requests get preview environments to show reviewers.',
    quiz: [
      {
        question: 'Which start command fits Render?',
        options: ['fastapi dev main.py', 'fastapi run app/main.py --port $PORT', 'python main.py --reload', 'uvicorn main:app --host 127.0.0.1'],
        answer: 1,
        explanation: 'Production mode, all interfaces, Render’s port.',
      },
      {
        question: 'What is a render.yaml Blueprint?',
        options: ['A Dockerfile', 'Infrastructure-as-code describing services, databases and env vars', 'A test file', 'A DNS record'],
        answer: 1,
        explanation: 'Blueprints define your Render resources in the repo.',
      },
      {
        question: 'Why might the first request to a free Render service be slow?',
        options: ['Python is slow', 'Free instances may spin down when idle and must start again', 'DNS propagation', 'HTTPS handshakes take minutes'],
        answer: 1,
        explanation: 'Idle spin-down is a common free-tier behaviour; check current plan details.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'deploy-railway',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Deploying to Railway',
    summary: 'Deploy from GitHub or the CLI, add Postgres/Redis with a click, and configure with railway.toml.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['cloud-deployment-overview', 'dockerfile'],
    related: ['deploy-render', 'docker-compose', 'health-checks'],
    keywords: ['railway', 'railway.toml', 'railpack', 'nixpacks', 'railway up', 'PaaS'],
    learningObjectives: [
      'Deploy a FastAPI service on Railway from a repo or the CLI',
      'Add a database and reference its variables',
      'Configure build/deploy settings with `railway.toml`',
    ],
    what:
      '**Railway** is a PaaS organised around **projects** containing **services** (your API, workers) and **databases** (PostgreSQL, Redis, MySQL, MongoDB). It builds from a Dockerfile if present, otherwise auto-detects Python with its builder (**Railpack**, the successor to Nixpacks). Services in a project share a private network and can reference each other’s variables.',
    why:
      'Adding Postgres and Redis next to your API takes a click, variables are wired automatically, and deploys happen on every push. It is a smooth way to run a Compose-like stack without managing servers.',
    how:
      '1. New Project → Deploy from GitHub repo (or `railway init` + `railway up` from the CLI).\n2. Railway detects your Dockerfile (or Python project) and builds it.\n3. Add a PostgreSQL service; in the API’s Variables, reference it, e.g. `DATABASE_URL=${{Postgres.DATABASE_URL}}`.\n4. Railway sets `PORT`; your start command must use it.\n5. Generate a public domain (or attach your own via CNAME) under the service’s Networking settings.\n6. Optional `railway.toml` keeps build/deploy settings in the repo.',
    when:
      'Prototypes and small-to-medium apps that need a few services and databases with minimal ops.',
    whenNot:
      'Usage-based billing can surprise you with always-on or memory-heavy services, so set usage limits and **check current pricing**. Strict enterprise compliance needs may point to a big cloud.',
    where:
      'Hackathons, indie SaaS, side projects, and teams wanting Compose-like simplicity in the cloud.',
    explanation: [
      {
        heading: 'Variable references',
        body: 'Railway lets one service read another’s variables with `${{ServiceName.VAR}}`. For example the API gets `DATABASE_URL=${{Postgres.DATABASE_URL}}`. If the database credentials rotate, the reference updates automatically on the next deploy.',
      },
      {
        heading: 'Private networking',
        body: 'Services in the same project can talk over an internal network using internal hostnames (e.g. `postgres.railway.internal`). Use these for API→database traffic; the public URL is only for connecting from your laptop.',
      },
    ],
    examples: [
      {
        id: 'railway-toml',
        title: 'railway.toml',
        language: 'toml',
        filename: 'railway.toml',
        code: `[build]
builder = "DOCKERFILE"
dockerfilePath = "Dockerfile"

[deploy]
startCommand = "fastapi run app/main.py --port $PORT"
healthcheckPath = "/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"`,
        lineByLine: [
          { lines: '1-3', text: 'Build with your Dockerfile instead of the auto-detecting builder.' },
          { lines: '6', text: 'Override the image CMD so the app listens on Railway’s `$PORT`.' },
          { lines: '7-8', text: 'Railway waits for `/health` to return 200 before switching traffic to the new deployment.' },
          { lines: '9', text: 'Restart the service automatically if it crashes.' },
        ],
        run: 'python -c "import tomllib; print(tomllib.load(open(\'railway.toml\',\'rb\'))[\'deploy\'])"',
        output: "{'startCommand': 'fastapi run app/main.py --port $PORT', 'healthcheckPath': '/health', 'healthcheckTimeout': 100, 'restartPolicyType': 'ON_FAILURE'}",
        outputNote: 'TOML syntax validated locally with Python’s tomllib. Key names follow Railway’s config-as-code docs at the time of writing; check docs.railway.com for the current reference.',
      },
      {
        id: 'railway-cli',
        title: 'Deploying with the CLI',
        language: 'bash',
        code: `npm i -g @railway/cli      # or: brew install railway
railway login
railway init               # create a project
railway up                 # upload and deploy the current folder
railway logs               # stream logs`,
        outputNote: 'Illustrative: requires a Railway account.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Hard-coding the database host instead of using variable references.',
        why: 'Hosts/passwords can change; copies drift.',
        fix: 'Use `${{Postgres.DATABASE_URL}}`-style references.',
      },
      {
        mistake: 'Using the public database URL from the API.',
        why: 'Traffic leaves the private network: slower and may incur egress costs.',
        fix: 'Use the private/internal URL Railway provides for service-to-service traffic.',
      },
    ],
    bestPractices: [
      'Commit `railway.toml` so deploy settings are reviewed like code.',
      'Use separate Railway environments for staging and production.',
      'Set spending/usage limits on the account.',
    ],
    realWorld:
      'A two-person SaaS runs its FastAPI API, a Celery worker, Postgres and Redis as four services in one Railway project, each worker scaling independently.',
    quiz: [
      {
        question: 'How does a Railway service find the Postgres URL safely?',
        options: ['Hard-code it', 'Reference the database service’s variable', 'Read it from GitHub', 'Guess the port'],
        answer: 1,
        explanation: 'Variable references keep values in sync.',
      },
      {
        question: 'If a Dockerfile exists in the repo, Railway typically…',
        options: ['Ignores it', 'Builds the image from it', 'Fails', 'Converts it to Python'],
        answer: 1,
        explanation: 'A Dockerfile takes precedence over auto-detection.',
      },
      {
        question: 'What must the start command respect?',
        options: ['The PORT variable', 'The GPU count', 'A fixed port 80', 'Nothing'],
        answer: 0,
        explanation: 'Like most PaaS platforms, Railway routes traffic to $PORT.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'deploy-aws',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Deploying on AWS: EC2, ECS/Fargate, App Runner, Lambda',
    summary: 'The main AWS options for FastAPI, what each involves, and a verified Lambda + Mangum handler.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['cloud-deployment-overview', 'docker-basics'],
    related: ['deploy-google-cloud-run', 'deploy-azure', 'secrets-management', 'load-balancing'],
    keywords: ['aws', 'ec2', 'ecs', 'fargate', 'ecr', 'app runner', 'lambda', 'mangum', 'api gateway', 'alb', 'ecs express mode'],
    learningObjectives: [
      'Compare EC2, ECS on Fargate, App Runner and Lambda for FastAPI',
      'Know the typical ECS/Fargate architecture (ECR, task definition, service, ALB)',
      'Run FastAPI on Lambda with the Mangum adapter',
    ],
    what:
      '**Amazon Web Services (AWS)** is the largest cloud. Four ways to run FastAPI there:\n\n- **EC2**: a virtual machine. You install Docker/Nginx yourself (like a VPS).\n- **ECS (Elastic Container Service) on Fargate**: you push an image to **ECR** (AWS’s registry), describe it in a **task definition** (image, CPU, memory, env vars, secrets), and an ECS **service** keeps N copies running behind an **Application Load Balancer (ALB)**. Fargate means AWS manages the servers. **ECS Express Mode** (announced late 2025) bundles these pieces with simpler defaults.\n- **App Runner**: point it at an image or repo and get an HTTPS URL. Note: AWS closed App Runner to **new customers** from 30 April 2026; existing users can continue, and AWS recommends ECS Express Mode for new projects.\n- **Lambda**: functions that run per request. A FastAPI app is wrapped with **Mangum**, an adapter that converts API Gateway/Lambda events into ASGI calls.',
    why:
      'Many companies already run on AWS for its breadth (RDS databases, S3 storage, SQS queues, IAM security). Knowing which compute option fits avoids both over-engineering and dead ends.',
    how:
      '**Typical ECS Fargate flow**\n1. `docker build` and `docker push` to an ECR repository.\n2. Create a task definition: image URI, 0.5 vCPU / 1 GB, port 8000, env vars, secrets from Secrets Manager.\n3. Create an ECS service in a VPC with an ALB; the ALB health-checks `/health` and does HTTPS with a certificate from AWS Certificate Manager (ACM).\n4. Deploys = register a new task definition revision with the new image tag; ECS does a rolling update.\n\n**Lambda flow**\n1. Wrap the app: `handler = Mangum(app)`.\n2. Package code + dependencies (zip or container image) and create the function.\n3. Put API Gateway (HTTP API) or a Lambda Function URL in front.',
    when:
      '- **ECS Fargate (or Express Mode)**: default for containerised APIs on AWS.\n- **Lambda + Mangum**: low or spiky traffic, simple APIs, pay-per-request.\n- **EC2**: full control, special hardware (GPUs), or legacy setups.\n- **App Runner**: only if your account already uses it.',
    whenNot:
      'Lambda is a poor fit for WebSockets via ASGI, long-running requests (hard 15-minute limit, API Gateway timeouts are much shorter), heavy startup (large ML models make cold starts slow), and in-process background tasks. Do not hand-click production infrastructure: use IaC (Terraform, AWS CDK, CloudFormation).',
    where:
      'Enterprises and startups on AWS; the FastAPI ecosystem’s Mangum adapter is widely used for serverless APIs.',
    explanation: [
      {
        heading: 'The ECS Fargate building blocks',
        body: '- **ECR**: stores your images.\n- **Task definition**: the container recipe (image, CPU/memory, port, env vars, secrets, log driver).\n- **Service**: keeps N tasks running and performs rolling deploys.\n- **ALB**: public HTTPS entry point, health checks `/health`, routes to tasks.\n- **VPC/subnets/security groups**: the private network; only the ALB should be public.\n- **IAM roles**: what the task may access (e.g. read one secret).',
      },
      {
        heading: 'App Runner status (2026)',
        body: 'AWS closed App Runner to new customers on 30 April 2026. Existing customers can keep using it, but no new features are planned. For a simple managed container service on AWS today, look at **ECS Express Mode**; check the AWS docs for the current recommendation.',
      },
    ],
    examples: [
      {
        id: 'mangum-lambda',
        title: 'FastAPI on Lambda with Mangum (simulated event)',
        language: 'python',
        filename: 'lambda_main.py',
        code: `from fastapi import FastAPI
from mangum import Mangum

app = FastAPI()


@app.get("/hello")
def hello():
    return {"message": "Hello from Lambda"}


handler = Mangum(app, lifespan="off")`,
        lineByLine: [
          { lines: '1-2', text: 'Your normal FastAPI app plus the Mangum adapter (`pip install mangum`).' },
          { lines: '4-9', text: 'Ordinary FastAPI code. Nothing Lambda-specific.' },
          { lines: '12', text: '`handler` is what you configure as the Lambda entry point (`lambda_main.handler`). `lifespan="off"` skips startup/shutdown events; use "auto" if you need lifespan.' },
        ],
        executionSteps: [
          'API Gateway receives `GET /hello` and invokes the Lambda with a JSON event.',
          'Mangum converts the event into an ASGI request scope.',
          'FastAPI routes it to `hello()` and produces a response.',
          'Mangum converts the response into the dict format API Gateway expects.',
        ],
        run: 'python lambda_test.py   # calls handler(event, None) with a minimal API Gateway HTTP API v2 event',
        output: `{'statusCode': 200, 'body': '{"message":"Hello from Lambda"}', 'headers': {'content-length': '31', 'content-type': 'application/json'}, 'isBase64Encoded': False}`,
        outputNote: 'Real output (mangum 0.22) from calling the handler locally with a hand-written v2.0 event; in AWS the event comes from API Gateway.',
      },
      {
        id: 'ecr-push',
        title: 'Pushing an image to ECR and updating ECS (CLI sketch)',
        language: 'bash',
        code: `AWS_ACCOUNT=123456789012
REGION=us-east-1
REPO=$AWS_ACCOUNT.dkr.ecr.$REGION.amazonaws.com/orders-api

aws ecr get-login-password --region $REGION \\
  | docker login --username AWS --password-stdin $AWS_ACCOUNT.dkr.ecr.$REGION.amazonaws.com
docker build -t $REPO:v1.2.0 .
docker push $REPO:v1.2.0

# After registering a new task definition revision that uses :v1.2.0
aws ecs update-service --cluster prod --service orders-api --task-definition orders-api:42`,
        outputNote: 'Illustrative: requires an AWS account, an ECR repository and an ECS cluster/service. In CI this is usually done by GitHub Actions with OIDC credentials.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting secrets as plain environment values in the task definition.',
        why: 'Anyone with read access to ECS sees them.',
        fix: 'Reference Secrets Manager or SSM Parameter Store ARNs in the task definition’s `secrets` section.',
      },
      {
        mistake: 'ALB health check on `/` that requires authentication.',
        why: 'The check gets 401, tasks are marked unhealthy and replaced in a loop.',
        fix: 'Point it at an unauthenticated `/health`.',
      },
      {
        mistake: 'Loading a big model in a Lambda function.',
        why: 'Cold starts take many seconds and memory costs rise.',
        fix: 'Use ECS/EC2 (or SageMaker) for heavy ML inference.',
      },
    ],
    bestPractices: [
      'Use Infrastructure as Code (CDK/Terraform) for repeatable environments.',
      'Use OIDC from GitHub Actions to AWS instead of long-lived access keys.',
      'Run tasks in private subnets; only the ALB is public.',
      'Set billing alarms.',
    ],
    realWorld:
      'An e-commerce company runs its FastAPI services on ECS Fargate behind one ALB with path-based routing, PostgreSQL on RDS, Redis on ElastiCache, and async jobs on SQS + worker services. A small internal reporting API runs on Lambda + Mangum because it is used a few times a day.',
    quiz: [
      {
        question: 'What does Mangum do?',
        options: ['Builds Docker images', 'Adapts Lambda/API Gateway events to ASGI so FastAPI can handle them', 'Manages SSL certificates', 'Replaces Uvicorn on EC2'],
        answer: 1,
        explanation: 'Mangum is an ASGI adapter for AWS Lambda.',
      },
      {
        question: 'In ECS, where is the container image stored typically?',
        options: ['S3', 'ECR', 'RDS', 'CloudFront'],
        answer: 1,
        explanation: 'Elastic Container Registry.',
      },
      {
        question: 'Which is a poor fit for Lambda?',
        options: ['A small JSON API used occasionally', 'A long-lived WebSocket chat server with a 2 GB model', 'A webhook receiver', 'A cron-like report'],
        answer: 1,
        explanation: 'Long connections and heavy startup do not suit per-request functions.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'deploy-google-cloud-run',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Deploying to Google Cloud Run',
    summary: 'Run your container with automatic HTTPS and scale-to-zero using one gcloud command.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['dockerfile', 'cloud-deployment-overview'],
    related: ['deploy-aws', 'deploy-azure', 'secrets-management', 'uvicorn-workers'],
    keywords: ['google cloud', 'gcp', 'cloud run', 'gcloud run deploy', 'artifact registry', 'cloud build', 'secret manager', 'scale to zero'],
    learningObjectives: [
      'Deploy a FastAPI container to Cloud Run from source or an image',
      'Configure PORT, concurrency, min/max instances and secrets',
      'Understand Cloud Run’s request-based scaling and cold starts',
    ],
    what:
      '**Cloud Run** is Google Cloud’s serverless container service. You give it a container image (or source code it builds with Cloud Build); it gives you an HTTPS URL, runs as many instances as traffic needs (including **zero** when idle) and bills mainly for the resources used while handling requests (check current pricing).',
    why:
      'It hits a sweet spot: you keep the portability of Docker but skip servers, load balancers and certificate management. Scale-to-zero makes it cheap for low-traffic APIs, and it scales up quickly for spikes.',
    how:
      '1. `gcloud run deploy my-api --source .` builds your Dockerfile with Cloud Build, stores the image in Artifact Registry and deploys it.\n2. Cloud Run sets **`PORT`** (default 8080); your container must listen on it.\n3. Each instance handles up to **concurrency** requests at once (default 80), which suits async FastAPI. Scaling adds instances when concurrency is reached.\n4. Configure `--min-instances 1` to avoid cold starts, `--max-instances` to cap cost, `--set-secrets` to inject Secret Manager values, and Cloud SQL connections for PostgreSQL.',
    when:
      'Stateless HTTP APIs on Google Cloud, especially with variable traffic.',
    whenNot:
      'Work that should continue after the response (in-process background tasks) may be throttled when CPU is only allocated during requests; use instance-based billing ("CPU always allocated") or Cloud Tasks/Pub/Sub for background jobs. Very long-lived connections have request timeouts (configurable up to 60 minutes).',
    where:
      'Startups and teams on Google Cloud; a frequent recommendation for containerised FastAPI apps.',
    explanation: [
      {
        heading: 'Concurrency and scaling',
        body: 'Each instance accepts up to `--concurrency` simultaneous requests (default 80). When all instances are busy, Cloud Run starts more, up to `--max-instances`. Because FastAPI is async, one instance can usually serve many concurrent requests; CPU-heavy endpoints may need a lower concurrency.',
      },
      {
        heading: 'Databases from Cloud Run',
        body: 'Use Cloud SQL for PostgreSQL in the same region. Connect via the Cloud SQL connector/Unix socket or private IP. Keep the SQLAlchemy pool small per instance (e.g. `pool_size=5`) because many instances × large pools can exhaust the database’s connection limit.',
      },
    ],
    examples: [
      {
        id: 'cloud-run-deploy',
        title: 'Deploy from source',
        language: 'bash',
        code: `gcloud run deploy orders-api \\
  --source . \\
  --region europe-west1 \\
  --allow-unauthenticated \\
  --cpu 1 --memory 512Mi \\
  --concurrency 80 \\
  --min-instances 0 --max-instances 10 \\
  --set-env-vars ENVIRONMENT=production \\
  --set-secrets DATABASE_URL=database-url:latest,SECRET_KEY=secret-key:latest`,
        lineByLine: [
          { lines: '1-2', text: 'Build the current folder (your Dockerfile) and deploy it as service `orders-api`.' },
          { lines: '3', text: 'Pick a region close to your users and database.' },
          { lines: '4', text: 'Public API. Omit this for internal services that require IAM authentication.' },
          { lines: '5-6', text: 'Resources and how many concurrent requests one instance accepts.' },
          { lines: '7', text: 'Scale to zero when idle; never more than 10 instances (cost cap).' },
          { lines: '8-9', text: 'Plain config and secrets from Secret Manager, injected as environment variables.' },
        ],
        output: `Building using Dockerfile and deploying container to Cloud Run service [orders-api] ...
Service [orders-api] revision [orders-api-00001-abc] has been deployed and is serving 100 percent of traffic.
Service URL: https://orders-api-xxxxxxxxxx-ew.a.run.app`,
        outputNote: 'Illustrative typical output; requires a Google Cloud project with billing enabled.',
      },
      {
        id: 'cloud-run-cmd',
        title: 'Dockerfile CMD for Cloud Run',
        language: 'dockerfile',
        code: `CMD ["sh", "-c", "exec fastapi run app/main.py --port \${PORT:-8080} --proxy-headers --forwarded-allow-ips='*'"]`,
        description: 'Listen on Cloud Run’s PORT. Trusting all forwarded IPs is acceptable here because instances are only reachable through Google’s front end. Keep one process per instance and let Cloud Run add instances.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Listening on a hard-coded 8000.',
        why: 'Cloud Run sends traffic to PORT (8080 by default) and the revision fails to become ready.',
        fix: 'Use `${PORT:-8080}`.',
      },
      {
        mistake: 'Many workers inside each Cloud Run instance with 1 vCPU.',
        why: 'Extra memory with no extra CPU.',
        fix: 'One process per instance; tune concurrency and max instances.',
      },
    ],
    bestPractices: [
      'Use `--min-instances 1` for latency-sensitive production APIs.',
      'Use Secret Manager + a dedicated service account per service.',
      'Connect to Cloud SQL via the built-in connector or private IP.',
    ],
    realWorld:
      'A media startup runs 12 FastAPI microservices on Cloud Run. Most scale to zero at night; the public API keeps one warm instance, and GitHub Actions deploys each service with `gcloud run deploy --image` after tests pass.',
    quiz: [
      {
        question: 'Which port should a Cloud Run container listen on?',
        options: ['Always 80', 'The value of the PORT env var (default 8080)', '5432', 'Any random port'],
        answer: 1,
        explanation: 'Cloud Run injects PORT.',
      },
      {
        question: 'What does "scale to zero" mean?',
        options: ['The app is deleted', 'No instances run when there is no traffic', 'CPU is 0%', 'Requests are rejected'],
        answer: 1,
        explanation: 'Saves cost; the next request has a cold start.',
      },
      {
        question: 'How to inject a Secret Manager secret as DATABASE_URL?',
        options: ['--set-env-vars DATABASE_URL=secret', '--set-secrets DATABASE_URL=database-url:latest', 'Commit it in .env', 'Put it in the Dockerfile'],
        answer: 1,
        explanation: '`--set-secrets` maps secrets to env vars.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'deploy-azure',
    moduleId: 'm16',
    groupId: 'm16-cloud',
    title: 'Deploying on Azure: Container Apps and App Service',
    summary: 'Run FastAPI on Microsoft Azure with Container Apps (serverless containers) or App Service (managed web apps).',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['dockerfile', 'cloud-deployment-overview'],
    related: ['deploy-google-cloud-run', 'deploy-aws', 'secrets-management'],
    keywords: ['azure', 'container apps', 'app service', 'az containerapp up', 'acr', 'key vault', 'gunicorn'],
    learningObjectives: [
      'Choose between Azure Container Apps and Azure App Service',
      'Deploy a containerised FastAPI app with `az containerapp up`',
      'Know how App Service runs Python apps with a startup command',
    ],
    what:
      '**Microsoft Azure** offers two main homes for FastAPI:\n\n- **Azure Container Apps**: serverless containers (similar to Cloud Run): give it an image, get HTTPS ingress, autoscaling (including to zero) via KEDA rules, revisions and traffic splitting.\n- **Azure App Service**: a long-standing PaaS for web apps. Deploy code (Python on Linux) or a container; set a **startup command**; always-on instances in an App Service plan.\n\nImages are usually stored in **Azure Container Registry (ACR)**; secrets in **Key Vault**.',
    why:
      'Organisations using Microsoft 365, Entra ID (Azure AD) or existing Azure contracts often must deploy there. Both services remove server management and provide TLS, scaling and logging (Azure Monitor / Application Insights).',
    how:
      '**Container Apps**: `az containerapp up --source .` builds the image (ACR), creates an environment and the app, and enables external ingress on the target port.\n\n**App Service (code deploy)**: create a Linux Python web app, deploy with `az webapp up`, and set the startup command, for example `gunicorn -w 2 -k uvicorn_worker.UvicornWorker -b 0.0.0.0:8000 app.main:app` (with `gunicorn` and `uvicorn-worker` in requirements.txt), or `fastapi run app/main.py --port 8000`. Configure env vars under *Settings → Environment variables*.',
    when:
      '- **Container Apps**: containerised APIs and microservices, event-driven scaling, scale to zero.\n- **App Service**: classic always-on web apps, teams who prefer code deploys with slots (staging/production swap).',
    whenNot:
      'If you are not tied to Azure, simpler PaaS options exist for learning. Container Apps scale-to-zero has cold starts; set a minimum replica count for latency-sensitive APIs.',
    where:
      'Enterprises in the Microsoft ecosystem, government and education institutions with Azure agreements.',
    explanation: [
      {
        heading: 'Container Apps vs App Service',
        body: '- **Container Apps**: you ship an image; scale rules (HTTP concurrency, queue length) and scale to zero; revisions for traffic splitting; Dapr and KEDA integrations for microservices.\n- **App Service**: always-on plan; deploy code or a container; **deployment slots** let you deploy to a staging slot and swap it into production with no downtime.',
      },
      {
        heading: 'Configuration and secrets',
        body: 'Both services expose environment variables in the portal/CLI. For secrets, use Key Vault references or Container Apps secrets, accessed with a **managed identity** so no passwords are stored in the app configuration.',
      },
    ],
    examples: [
      {
        id: 'az-containerapp-up',
        title: 'Container Apps in one command',
        language: 'bash',
        code: `az login
az containerapp up \\
  --name orders-api \\
  --resource-group rg-orders \\
  --location westeurope \\
  --source . \\
  --ingress external \\
  --target-port 8000 \\
  --env-vars ENVIRONMENT=production`,
        lineByLine: [
          { lines: '2-5', text: 'Create (or update) a container app in a resource group and region.' },
          { lines: '6', text: 'Build from the local Dockerfile (pushed to an Azure Container Registry).' },
          { lines: '7-8', text: 'Public HTTPS ingress forwarding to port 8000 in the container.' },
          { lines: '9', text: 'Environment variables; reference Key Vault or Container Apps secrets for sensitive values.' },
        ],
        outputNote: 'Illustrative: requires an Azure subscription. The command prints the app’s HTTPS URL (…azurecontainerapps.io) when done.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Wrong target port for ingress.',
        why: 'Ingress forwards to a port where nothing listens, so the app shows as unhealthy.',
        fix: 'Match `--target-port` to your CMD port (8000 in our Dockerfile).',
      },
      {
        mistake: 'App Service startup command left empty for FastAPI.',
        why: 'The default may assume a WSGI app and fail to start ASGI.',
        fix: 'Set an explicit ASGI startup command.',
      },
    ],
    bestPractices: [
      'Use managed identities to access Key Vault/ACR instead of stored credentials.',
      'Use revisions/slots for safe rollouts and quick rollbacks.',
      'Send logs/traces to Application Insights (OpenTelemetry-based).',
    ],
    realWorld:
      'A university IT team hosts student-facing FastAPI services on Azure Container Apps with Entra ID authentication at the ingress and PostgreSQL Flexible Server for data.',
    quiz: [
      {
        question: 'Which Azure service is closest to Google Cloud Run?',
        options: ['Azure Blob Storage', 'Azure Container Apps', 'Azure DevOps', 'Azure DNS'],
        answer: 1,
        explanation: 'Both are serverless container platforms.',
      },
      {
        question: 'Where should Azure secrets live?',
        options: ['In the Dockerfile', 'Azure Key Vault (or Container Apps secrets)', 'In the README', 'In the image tag'],
        answer: 1,
        explanation: 'Key Vault is Azure’s secret manager.',
      },
      {
        question: 'A valid App Service startup command for FastAPI is…',
        options: ['python manage.py runserver', 'gunicorn -k uvicorn_worker.UvicornWorker -b 0.0.0.0:8000 app.main:app', 'npm start', 'flask run'],
        answer: 1,
        explanation: 'An ASGI-capable command (or fastapi run).',
      },
    ],
  },
];
