import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'docker-basics',
    moduleId: 'm16',
    groupId: 'm16-containers',
    title: 'Docker Fundamentals and Containerization',
    summary: 'Package your app with its exact Python version and libraries into an image, and run it anywhere as a container.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['dev-vs-production', 'python-virtual-environments', 'requirements-txt'],
    related: ['dockerfile', 'docker-compose', 'cloud-deployment-overview', 'production-servers'],
    keywords: ['docker', 'container', 'image', 'registry', 'Docker Hub', 'GHCR', 'containerization', 'docker run', 'docker ps', 'virtual machine'],
    learningObjectives: [
      'Explain image vs container vs registry in plain words',
      'Explain what containerization is and why it beats "install it on the server by hand"',
      'Compare containers with virtual machines',
      'Use the core commands: build, run, ps, logs, exec, stop, push',
    ],
    what:
      '**Docker** is a tool that packages an application together with everything it needs (OS libraries, Python, your pip packages, your code) into one unit that runs the same on any machine with Docker.\n\nThree words to learn:\n- **Image**: a read-only *template*: a frozen snapshot of a file system plus a start command. Built from a `Dockerfile`. Example: `python:3.13-slim`, or your own `myapi:1.0`.\n- **Container**: a *running instance* of an image, an isolated process with its own file system, network and limits. One image can start many containers.\n- **Registry**: a *storage server for images*, like GitHub for code. Docker Hub, GitHub Container Registry (ghcr.io), AWS ECR, Google Artifact Registry, Azure Container Registry.\n\n**Containerization** is the practice of shipping software as container images instead of installing it by hand on servers.',
    why:
      'Without containers, deploying means: SSH into a server, install the right Python, `pip install`, hope the OS libraries match, and repeat on every server. Differences between your laptop and the server cause "works on my machine" bugs.\n\nWith containers:\n- **Reproducible**: the image contains the exact versions, so dev, CI and prod run the same bits.\n- **Portable**: every cloud (Render, Railway, AWS ECS, Cloud Run, Azure Container Apps, Kubernetes) runs images.\n- **Isolated**: two apps needing different Python versions run side by side.\n- **Fast and cheap**: containers share the host’s kernel, so they start in seconds and use far less memory than virtual machines.\n- **Easy rollback**: deploying `myapi:1.7` again is a one-line change.',
    how:
      '1. You write a **Dockerfile**, a recipe of steps (start from `python:3.13-slim`, copy requirements, pip install, copy code, set the start command).\n2. `docker build` runs those steps and produces an **image** made of stacked **layers** (one per step, cached for the next build).\n3. `docker push` uploads the image to a **registry**.\n4. A server (or cloud platform) runs `docker pull` + `docker run`, creating a **container**: Linux kernel features (*namespaces* for isolation, *cgroups* for CPU/memory limits) make the process think it has its own machine.\n5. When the container stops, any files it wrote inside are lost unless you used a **volume** (persistent storage attached from outside).',
    when:
      'Almost always for web APIs going to production, and for local databases/Redis during development (`docker run postgres` instead of installing Postgres).',
    whenNot:
      'Platforms like Render or Railway can deploy a Python app *without* you writing a Dockerfile (they build it for you); that is fine for small projects. Serverless functions (AWS Lambda zip deploys) also skip Docker. And Docker is not a security boundary as strong as a VM: do not run untrusted code in containers on a shared host without extra isolation.',
    where:
      'Nearly every modern backend team ships images. FastAPI’s official docs have a "FastAPI in Containers - Docker" page; CI pipelines build images on every merge; Kubernetes runs nothing but containers.',
    analogy:
      'A shipping container. The port crane does not care whether it holds bananas or laptops: every container has the same shape. Docker images are the same: every platform knows how to run "an image", whatever is inside. The **image** is the packed container design, a **container** is one actually sitting on a ship, and the **registry** is the warehouse where packed containers wait to be picked up.',
    explanation: [
      {
        heading: 'Containers vs virtual machines',
        body: '- A **virtual machine (VM)** emulates a whole computer and runs a full guest operating system (GBs, boots in tens of seconds).\n- A **container** is just an isolated process sharing the host’s Linux kernel (MBs, starts in about a second).\n- On macOS/Windows, Docker Desktop runs a small Linux VM behind the scenes, and your containers run inside it.',
      },
      {
        heading: 'Essential commands',
        body: '```bash\ndocker build -t myapi:1.0 .        # image from ./Dockerfile\ndocker images                      # list local images\ndocker run -d -p 8000:8000 --name api myapi:1.0   # start a container\ndocker ps                          # running containers\ndocker logs -f api                 # follow its output\ndocker exec -it api sh             # open a shell inside it\ndocker stop api && docker rm api   # stop and delete it\ndocker tag myapi:1.0 ghcr.io/me/myapi:1.0\ndocker push ghcr.io/me/myapi:1.0   # upload to a registry\n```\n`-p 8000:8000` means "host port 8000 → container port 8000". `-d` = detached (runs in the background).',
      },
      {
        heading: 'Tags and versions',
        body: 'An image name is `registry/owner/name:tag`. Avoid deploying `:latest` in production because you cannot tell which code it contains. Tag with a version (`1.4.2`) or the Git commit SHA so every deploy is traceable and rollbacks are exact.',
      },
      {
        heading: 'Data does not live in containers',
        body: 'Treat containers as **disposable**: they are replaced on every deploy. Anything that must survive (database files, uploads) goes into a **volume**, a managed database, or object storage (S3, GCS).',
      },
    ],
    examples: [
      {
        id: 'docker-run-demo',
        title: 'Build, run and inspect a FastAPI container',
        language: 'bash',
        description: 'Using the Dockerfile from the next topic. These commands were run for real on Docker 29.',
        code: `docker build -t fastapi-demo .
docker run -d --name fdemo -p 8000:8000 fastapi-demo
curl -s localhost:8000/health
docker exec fdemo whoami
docker images fastapi-demo --format "{{.Repository}}:{{.Tag}} {{.Size}}"
docker ps --format "table {{.ID}}\\t{{.Image}}\\t{{.Status}}\\t{{.Ports}}"`,
        output: `{"status":"ok"}
appuser
fastapi-demo:latest 315MB
CONTAINER ID   IMAGE          STATUS         PORTS
96fbcd7c872f   fastapi-demo   Up 4 seconds   0.0.0.0:8000->8000/tcp`,
        outputNote: 'Real output. `whoami` prints `appuser` because the Dockerfile switches to a non-root user. Image size depends on your dependencies (this one includes fastapi[standard]).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking a container keeps its files after `docker rm` or a redeploy.',
        why: 'The container’s writable layer is deleted with it.',
        fix: 'Use volumes or external storage for anything persistent.',
      },
      {
        mistake: 'Running the app on `127.0.0.1` inside the container.',
        why: '127.0.0.1 inside a container is the container itself; port mapping from the host cannot reach it.',
        fix: 'Listen on `0.0.0.0` (the default of `fastapi run`).',
      },
      {
        mistake: 'Deploying the `latest` tag.',
        why: 'You cannot tell which version is running and rollbacks are guesswork.',
        fix: 'Tag images with a version or commit SHA.',
      },
    ],
    bestPractices: [
      'One process (one concern) per container: API, database and Redis are separate containers.',
      'Use small official base images (`python:3.13-slim`).',
      'Keep images immutable: rebuild instead of editing running containers.',
      'Scan images for vulnerabilities (Docker Scout, Trivy) in CI.',
    ],
    realWorld:
      'GitHub Actions builds `ghcr.io/acme/orders-api:3f9c2e1` on every merge, pushes it to GitHub Container Registry, and AWS ECS replaces the old containers one by one with the new image. If error rates rise, ECS is pointed back at the previous tag.',
    quiz: [
      {
        question: 'What is the relationship between an image and a container?',
        options: ['They are the same thing', 'A container is a running instance of an image', 'An image is a running container', 'An image is a registry'],
        answer: 1,
        explanation: 'Image = template; container = a process started from it. One image → many containers.',
      },
      {
        question: 'What is a registry?',
        options: ['A Linux kernel feature', 'A server that stores and distributes images', 'The Dockerfile syntax', 'A type of volume'],
        answer: 1,
        explanation: 'Docker Hub, GHCR, ECR, Artifact Registry and ACR are registries.',
      },
      {
        question: 'Why do containers start faster than virtual machines?',
        options: ['They use a GPU', 'They share the host kernel instead of booting a full OS', 'They have no file system', 'They are written in Go'],
        answer: 1,
        explanation: 'A container is an isolated process, not a full emulated computer.',
      },
      {
        question: 'Your API writes uploaded files to /code/uploads inside the container. What happens on the next deploy?',
        options: ['Files are kept automatically', 'Files are lost unless that path is a volume or you use external storage', 'Docker backs them up to the registry', 'The deploy fails'],
        answer: 1,
        explanation: 'Containers are disposable; persistent data needs volumes or object storage.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'dockerfile',
    moduleId: 'm16',
    groupId: 'm16-containers',
    title: 'Writing a Dockerfile for FastAPI',
    summary: 'A production-ready, cache-friendly, non-root Dockerfile, explained line by line.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['docker-basics', 'requirements-txt', 'project-structure'],
    related: ['docker-compose', 'production-servers', 'secrets-management', 'github-actions-ci'],
    keywords: ['Dockerfile', 'FROM', 'COPY', 'RUN', 'CMD', 'layer caching', '.dockerignore', 'non-root', 'python:3.13-slim', 'multi-stage'],
    learningObjectives: [
      'Write a Dockerfile for a FastAPI app using `python:3.13-slim`',
      'Order instructions so dependency installation is cached',
      'Run as a non-root user and exclude junk with `.dockerignore`',
      'Choose between exec-form `CMD` with `fastapi run` and a shell form that honours `$PORT`',
    ],
    what:
      'A **Dockerfile** is a text file of instructions Docker follows, top to bottom, to build an image. Each instruction (`FROM`, `COPY`, `RUN`…) creates a **layer**. Layers are cached: if an instruction and its inputs have not changed, Docker reuses the old layer instead of running it again.',
    why:
      'The order and content of these few lines decide whether builds take **2 seconds or 2 minutes**, whether your image is 150 MB or 1.5 GB, and whether an attacker who breaks into the app gets **root** inside the container. A good Dockerfile is short but deliberate.',
    how:
      '1. `FROM` picks a base image (Debian + Python 3.13 in `slim` form).\n2. `ENV` sets environment variables for the build and the running app.\n3. `WORKDIR` creates and enters the app folder.\n4. **Copy only `requirements.txt` first** and `pip install`. This layer only rebuilds when requirements change.\n5. Create a non-root user.\n6. Copy your code (changes often → near the end, so only the cheap layers rebuild).\n7. `USER` switches to the non-root user; `EXPOSE` documents the port; `CMD` is the start command.',
    when:
      'Whenever you deploy to a container platform or want identical environments across machines.',
    whenNot:
      'If your platform builds Python apps natively (Render/Railway buildpacks) and you have no special needs, a Dockerfile is optional. For very large ML dependencies consider multi-stage builds and slimmer wheels.',
    where:
      'At the root of almost every deployable FastAPI repository, next to `requirements.txt` (or `pyproject.toml` + `uv.lock`) and `.dockerignore`.',
    explanation: [
      {
        heading: 'Why copy requirements.txt before the code?',
        body: 'Docker’s cache is invalidated from the first changed layer **downwards**. Your code changes on every commit; your dependencies rarely. If you `COPY . .` before `pip install`, every code change reinstalls all packages. Copying `requirements.txt` alone first means a code-only change reuses the cached install layer. The real rebuild below shows exactly that: every step is `CACHED` except the final `COPY ./app ./app`.',
      },
      {
        heading: 'Why a non-root user?',
        body: 'By default processes in a container run as `root`. If an attacker exploits your app, root inside the container makes escaping or tampering much easier. Creating `appuser` and switching with `USER` limits the damage. Some platforms (OpenShift, hardened Kubernetes) refuse to run root containers at all.',
      },
      {
        heading: 'CMD: exec form vs shell form',
        body: '- **Exec form** `CMD ["fastapi", "run", ...]` runs the program directly as PID 1, so it receives stop signals (SIGTERM) and shuts down gracefully. Recommended by the FastAPI docs.\n- Exec form does **not** expand variables like `$PORT`. If your platform sets `PORT`, use `CMD ["sh", "-c", "exec fastapi run app/main.py --port ${PORT:-8000}"]`; the `exec` replaces the shell so signals still reach the server.\n- `--proxy-headers` tells the server to trust `X-Forwarded-*` headers from the proxy in front of it (see *Nginx as a Reverse Proxy*).',
      },
      {
        heading: 'uv instead of pip (optional)',
        body: 'Many teams now use **uv** (a very fast Python package manager). The pattern is the same: copy `pyproject.toml` + `uv.lock` first, run `uv sync --frozen --no-dev`, then copy the code. The official uv docs have a FastAPI Docker example.',
      },
      {
        heading: 'Multi-stage builds',
        body: 'If some packages need compilers (`gcc`) to install, use a *builder* stage that installs into a virtualenv, then `COPY --from=builder` only the finished virtualenv into a clean `python:3.13-slim` final stage. The compilers never reach the production image.',
      },
    ],
    examples: [
      {
        id: 'fastapi-dockerfile',
        title: 'A production Dockerfile',
        language: 'dockerfile',
        filename: 'Dockerfile',
        description: 'Project layout: `Dockerfile`, `requirements.txt`, `.dockerignore`, `app/__init__.py`, `app/main.py`.',
        code: `# syntax=docker/dockerfile:1
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PIP_NO_CACHE_DIR=1

WORKDIR /code

COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

RUN useradd --create-home --uid 10001 appuser

COPY ./app ./app

USER appuser

EXPOSE 8000

CMD ["fastapi", "run", "app/main.py", "--port", "8000", "--proxy-headers"]`,
        lineByLine: [
          { lines: '1', text: 'Tells Docker to use the latest stable Dockerfile syntax (BuildKit). Optional but common.' },
          { lines: '2', text: 'Base image: Debian with Python 3.13, "slim" variant (no compilers or docs). Pin the Python minor version so rebuilds stay predictable.' },
          { lines: '4', text: '`PYTHONDONTWRITEBYTECODE=1`: do not write `.pyc` files (useless in an immutable image).' },
          { lines: '5', text: '`PYTHONUNBUFFERED=1`: print logs immediately instead of buffering them, so `docker logs` shows them in real time.' },
          { lines: '6', text: '`PIP_NO_CACHE_DIR=1`: do not keep pip’s download cache in the image (smaller image).' },
          { lines: '8', text: 'Create `/code` and make it the current directory for the following instructions.' },
          { lines: '10', text: 'Copy ONLY the requirements file. This is the cache trick: the next layer depends only on this file.' },
          { lines: '11', text: 'Install dependencies. Re-runs only when `requirements.txt` changes.' },
          { lines: '13', text: 'Create an unprivileged user with a fixed UID (handy for file permissions and Kubernetes policies).' },
          { lines: '15', text: 'Copy the application code last, because it changes most often.' },
          { lines: '17', text: 'From here on, processes run as `appuser`, not root.' },
          { lines: '19', text: 'Documents that the app listens on 8000. It does not publish the port; `-p` or the platform does that.' },
          { lines: '21', text: 'Exec-form start command: FastAPI CLI in production mode on port 8000, trusting proxy headers. Use `--workers N` here if you run multiple processes per container.' },
        ],
        executionSteps: [
          'docker build reads the Dockerfile and sends the build context (minus `.dockerignore` entries) to the builder.',
          'Each instruction becomes a layer; unchanged layers are reused from cache.',
          'The result is tagged `fastapi-demo`.',
          'docker run starts a container: as `appuser`, in `/code`, executing the CMD.',
          'Uvicorn (via the FastAPI CLI) listens on 0.0.0.0:8000 inside the container.',
        ],
        run: 'docker build -t fastapi-demo .\ndocker run -d --name fdemo -p 8000:8000 fastapi-demo\ndocker logs fdemo',
        output: ` ⚡️ Starting FastAPI in production mode

 🐍 Using import string: app.main:app

 🌐 Server started at http://0.0.0.0:8000
    Documentation at http://0.0.0.0:8000/docs

  Logs:

INFO:     Started server process [1]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     172.17.0.1:57542 - "GET /health HTTP/1.1" 200 OK`,
        outputNote: 'Real `docker logs` output (Docker 29, FastAPI 0.165) after one `curl localhost:8000/health`. Note `[1]`: the server is PID 1 thanks to exec form. In our sandbox the pip step used an extra build secret for a corporate TLS proxy; the Dockerfile itself is exactly as shown.',
      },
      {
        id: 'dockerignore',
        title: '.dockerignore',
        language: 'text',
        filename: '.dockerignore',
        description: 'Everything listed here is never sent to the builder, so it cannot end up in the image.',
        code: `.venv/
__pycache__/
*.pyc
.git/
.env
tests/`,
      },
      {
        id: 'docker-cache-rebuild',
        title: 'Proof of layer caching after a code-only change',
        language: 'bash',
        description: 'We edited `app/main.py` only, then rebuilt with plain progress output.',
        code: 'docker build --progress=plain -t fastapi-demo .',
        output: `#7 [stage-0 1/6] FROM docker.io/library/python:3.13-slim@sha256:168d3a5d...
#8 [stage-0 2/6] WORKDIR /code
#8 CACHED
#9 [stage-0 3/6] COPY requirements.txt .
#9 CACHED
#10 [stage-0 4/6] RUN pip install --upgrade pip && pip install -r requirements.txt
#10 CACHED
#11 [stage-0 5/6] RUN useradd --create-home --uid 10001 appuser
#11 CACHED
#12 [stage-0 6/6] COPY ./app ./app
#12 DONE 0.0s`,
        outputNote: 'Real output, trimmed to the step lines. The slow pip step was reused; only the final COPY ran.',
      },
      {
        id: 'dockerfile-port-cmd',
        title: 'Variant for platforms that set $PORT',
        language: 'dockerfile',
        code: `CMD ["sh", "-c", "exec fastapi run app/main.py --port \${PORT:-8000} --proxy-headers"]`,
        description: 'Verified: `docker run -e PORT=9000 -p 9000:9000 ...` logged `Uvicorn running on http://0.0.0.0:9000` and `/health` answered on port 9000.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`COPY . .` before `RUN pip install -r requirements.txt`.',
        why: 'Every code change invalidates the cache and reinstalls all dependencies: slow builds and slow CI.',
        fix: 'Copy `requirements.txt` first, install, then copy the code.',
      },
      {
        mistake: 'Using `python:3.13` (full) or `latest` as the base.',
        why: 'The full image is several times larger; `latest` changes underneath you.',
        fix: 'Use `python:3.13-slim` (or a pinned digest for maximum reproducibility).',
      },
      {
        mistake: 'Shell-form `CMD fastapi run app/main.py`.',
        why: 'The command runs under `/bin/sh -c`, which may not forward SIGTERM, so shutdowns get killed after a timeout instead of finishing in-flight requests.',
        fix: 'Use exec form, or `sh -c "exec ..."` when you need variable expansion.',
      },
      {
        mistake: 'Forgetting `.dockerignore`.',
        why: '`.venv` (hundreds of MB) and `.env` (secrets) get copied into the build context and maybe the image.',
        fix: 'Add a `.dockerignore` like the one above.',
      },
    ],
    bestPractices: [
      'Pin dependency versions in `requirements.txt` (or a lock file) for reproducible images.',
      'One app process per container; scale by running more containers.',
      'Run as non-root; keep the image small; scan it in CI.',
      'Add a `HEALTHCHECK` or rely on the platform’s HTTP health check against `/health`.',
    ],
    realWorld:
      'A team’s CI builds this Dockerfile in about 10 seconds on code-only changes because the pip layer comes from the BuildKit cache, pushes the image tagged with the commit SHA and deploys it to Cloud Run, which supplies `PORT=8080` and uses the shell-form variant.',
    quiz: [
      {
        question: 'Why is `COPY requirements.txt .` placed before `COPY ./app ./app`?',
        options: ['Alphabetical order', 'So the slow pip install layer is reused when only code changes', 'Docker requires it', 'To make the image smaller'],
        answer: 1,
        explanation: 'Layer caching: put rarely-changing steps first.',
      },
      {
        question: 'What does `USER appuser` achieve?',
        options: ['Creates the user', 'Runs the following steps and the app as a non-root user', 'Logs in to Docker Hub', 'Sets the hostname'],
        answer: 1,
        explanation: '`useradd` creates the user; `USER` switches to it.',
      },
      {
        question: 'Exec-form `CMD ["fastapi","run","--port","$PORT"]` is used on a platform with PORT=8080. What happens?',
        options: ['It listens on 8080', 'The literal string "$PORT" is passed and the command fails', 'Docker substitutes 8000', 'It listens on a random port'],
        answer: 1,
        explanation: 'Exec form has no shell, so no variable expansion. Use `sh -c "exec ..."`.',
      },
    ],
    challenge: {
      title: 'Multi-stage build',
      description: 'Rewrite the Dockerfile as two stages: a `builder` that creates a virtualenv in `/opt/venv` and installs requirements, and a final `python:3.13-slim` stage that copies only `/opt/venv` and the app, runs as non-root and starts with `fastapi run`.',
      hints: ['`FROM python:3.13-slim AS builder`', '`RUN python -m venv /opt/venv` and `ENV PATH="/opt/venv/bin:$PATH"`', 'In the final stage: `COPY --from=builder /opt/venv /opt/venv`'],
      solution: `# syntax=docker/dockerfile:1
FROM python:3.13-slim AS builder
ENV PIP_NO_CACHE_DIR=1
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN pip install -r requirements.txt

FROM python:3.13-slim
ENV PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"
WORKDIR /code
COPY --from=builder /opt/venv /opt/venv
RUN useradd --create-home --uid 10001 appuser
COPY ./app ./app
USER appuser
EXPOSE 8000
CMD ["fastapi", "run", "app/main.py", "--port", "8000", "--proxy-headers"]`,
      solutionExplanation: 'Anything installed only for building (compilers, headers) stays in the builder stage. The final image contains just Python, the virtualenv and your code.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'docker-compose',
    moduleId: 'm16',
    groupId: 'm16-containers',
    title: 'Docker Compose: API + PostgreSQL + Redis',
    summary: 'Describe a multi-container stack in one YAML file and start it with one command.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['dockerfile', 'env-vars-in-production'],
    related: ['health-checks', 'database-backups', 'caching-redis', 'environment-separation'],
    keywords: ['docker compose', 'compose.yaml', 'docker-compose.yml', 'services', 'volumes', 'env_file', 'depends_on', 'healthcheck', 'service_healthy'],
    learningObjectives: [
      'Define api, db and redis services in `compose.yaml`',
      'Persist database data with a named volume',
      'Load configuration with `env_file`',
      'Start the API only after Postgres and Redis are healthy using `depends_on` + `condition: service_healthy`',
    ],
    what:
      '**Docker Compose** is a tool for running *several* containers together as one application. You describe each **service** (container), its image or build, ports, environment, volumes and dependencies in a `compose.yaml` file, then `docker compose up` starts everything on a shared private network where services reach each other **by name** (`db`, `redis`).',
    why:
      'A real API needs a database and often Redis. Starting each with long `docker run` commands, creating networks and remembering flags is error-prone. Compose makes the whole stack **one versioned file** that every developer runs identically. It is also a simple production option for a single server (VPS).',
    how:
      '1. `docker compose up -d --build` reads `compose.yaml`.\n2. It creates a network (`<project>_default`) and named volumes.\n3. It builds the `api` image from your Dockerfile and pulls `postgres` and `redis`.\n4. It starts `db` and `redis` first and runs their **healthchecks** repeatedly.\n5. Only when both report *healthy* does it start `api` (because of `condition: service_healthy`).\n6. Inside the network, the API connects to `db:5432` and `redis:6379`; DNS names are the service names.',
    when:
      'Local development of multi-service apps, integration tests in CI, demos, and small single-server deployments.',
    whenNot:
      'Compose runs on **one** machine. For several servers, auto-scaling and rolling updates use a managed platform (ECS, Cloud Run, Container Apps) or Kubernetes. In production, prefer a **managed database** over Postgres in a container unless you are ready to handle backups and upgrades yourself.',
    where:
      'In most FastAPI templates (e.g. the official full-stack FastAPI template uses Compose), in CI jobs that need a real database, and on small VPS deployments.',
    analogy:
      'A band’s stage plan. Instead of telling each musician separately where to stand and when to start, one sheet says: drums here, bass there, the singer starts once the instruments are tuned.',
    explanation: [
      {
        heading: 'depends_on is not enough on its own',
        body: 'Plain `depends_on: [db]` only waits for the db container to **start**, not for Postgres to be **ready** to accept connections (which takes a few seconds). Your API would crash with "connection refused". Adding a `healthcheck` to `db` and `condition: service_healthy` to the API fixes this.',
      },
      {
        heading: 'Volumes: named vs bind mounts',
        body: '- **Named volume** (`pgdata:/var/lib/postgresql/data`): Docker manages the storage; survives `docker compose down` (but not `down -v`).\n- **Bind mount** (`./app:/code/app`): maps a folder from your laptop. Great in development with `--reload`, never in production images.',
      },
      {
        heading: 'Useful commands',
        body: '```bash\ndocker compose up -d --build     # build + start in background\ndocker compose ps                # status + health\ndocker compose logs -f api       # follow api logs\ndocker compose exec db psql -U app appdb\ndocker compose down              # stop & remove containers (keeps volumes)\ndocker compose down -v           # ...and DELETE volumes (data!)\n```',
      },
      {
        heading: '$$ in compose files',
        body: 'Compose itself substitutes `${VAR}` from your shell/.env when it reads the file. To pass a literal `$` to the container’s shell (so the variable is expanded *inside* the container), write `$$`. That is why the healthcheck uses `$${POSTGRES_USER}`.',
      },
    ],
    examples: [
      {
        id: 'compose-stack',
        title: 'compose.yaml for API + Postgres + Redis',
        language: 'yaml',
        filename: 'compose.yaml',
        code: `services:
  api:
    build: .
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:17-alpine
    env_file: .env
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $\${POSTGRES_USER} -d $\${POSTGRES_DB}"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:8-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  pgdata:`,
        lineByLine: [
          { lines: '2-3', text: 'The `api` service is built from the Dockerfile in the current folder.' },
          { lines: '4-5', text: 'Publish container port 8000 on host port 8000. Note that `db` and `redis` publish nothing: only the API can reach them, over the private network.' },
          { lines: '6', text: 'Load variables (DATABASE_URL, REDIS_URL…) from `.env` into the container.' },
          { lines: '7-11', text: 'Start the API only after both dependencies report healthy.' },
          { lines: '12', text: 'Restart the container automatically if it crashes (until you stop it).' },
          { lines: '14-18', text: 'Official Postgres 17 image. It reads POSTGRES_USER/PASSWORD/DB from the same .env to create the database on first start. Data is stored in the named volume.' },
          { lines: '19-23', text: '`pg_isready` succeeds only when Postgres accepts connections. Checked every 5 s, up to 10 times.' },
          { lines: '25-31', text: 'Redis 8; healthy when `redis-cli ping` answers PONG.' },
          { lines: '33-34', text: 'Declare the named volume so Docker creates and keeps it.' },
        ],
        executionSteps: [
          'Compose creates network `compose_default` and volume `compose_pgdata`.',
          'db and redis start; their healthchecks run every 5 s.',
          'Both become healthy → api starts.',
          'api connects to `db:5432` and `redis:6379` using the URLs from .env.',
        ],
        run: 'docker compose up -d --build\ndocker compose ps',
        output: ` Container compose-redis-1 Healthy
 Container compose-db-1 Healthy
 Container compose-api-1 Starting
 Container compose-api-1 Started

NAME              IMAGE                STATUS                    PORTS
compose-api-1     compose-api          Up 6 seconds              0.0.0.0:8000->8000/tcp
compose-db-1      postgres:17-alpine   Up 12 seconds (healthy)   5432/tcp
compose-redis-1   redis:8-alpine       Up 12 seconds (healthy)   6379/tcp`,
        outputNote: 'Real output (Docker Compose v5.7). The API started 6 seconds after the database, only once both healthchecks passed.',
      },
      {
        id: 'compose-env',
        title: '.env used by the stack (never commit real values)',
        language: 'ini',
        filename: '.env',
        code: `POSTGRES_USER=app
POSTGRES_PASSWORD=change-me
POSTGRES_DB=appdb
DATABASE_URL=postgresql+psycopg://app:change-me@db:5432/appdb
REDIS_URL=redis://redis:6379/0`,
        description: 'Note the host names `db` and `redis`: these are the service names, resolved by Compose’s internal DNS.',
      },
      {
        id: 'compose-ready-check',
        title: 'The API checking its dependencies',
        language: 'python',
        filename: 'app/main.py',
        description: 'A readiness endpoint that pings Postgres and Redis (explained fully in *Health Checks*). We called it with everything up, then after `docker compose stop redis`.',
        code: `import os

import redis
from fastapi import FastAPI, Response, status
from sqlalchemy import create_engine, text

DATABASE_URL = os.environ["DATABASE_URL"]
REDIS_URL = os.environ["REDIS_URL"]

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
cache = redis.Redis.from_url(REDIS_URL, socket_timeout=2)

app = FastAPI()


@app.get("/ready")
def ready(response: Response):
    checks = {}
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        checks["database"] = "ok"
    except Exception:
        checks["database"] = "unavailable"
    try:
        cache.ping()
        checks["redis"] = "ok"
    except Exception:
        checks["redis"] = "unavailable"
    if any(v != "ok" for v in checks.values()):
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return checks`,
        lineByLine: [
          { lines: '7-8', text: 'Read connection URLs from the environment (`env_file: .env`). `os.environ[...]` crashes at startup if missing, which is what we want.' },
          { lines: '10', text: '`pool_pre_ping=True` tests pooled connections before use, so a restarted database does not cause errors on stale connections.' },
          { lines: '11', text: 'Redis client with a 2 s timeout so a dead Redis cannot hang the request.' },
          { lines: '19-24', text: 'Run the cheapest possible query against Postgres.' },
          { lines: '25-29', text: 'Ping Redis.' },
          { lines: '30-32', text: 'Any failure → 503 so load balancers stop sending traffic here; the body says which dependency failed.' },
        ],
        request: 'curl -si localhost:8000/ready\ndocker compose stop redis\ncurl -si localhost:8000/ready',
        output: `HTTP/1.1 200 OK
content-type: application/json

{"database":"ok","redis":"ok"}

HTTP/1.1 503 Service Unavailable
content-type: application/json

{"database":"ok","redis":"unavailable"}`,
        outputNote: 'Real responses from the running Compose stack (some headers trimmed). requirements.txt: fastapi[standard]==0.165.2, sqlalchemy==2.1.10, psycopg[binary]==3.3.9, redis==8.2.0.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `localhost` in DATABASE_URL inside a container.',
        why: '`localhost` is the API container itself, not the database container.',
        fix: 'Use the service name: `@db:5432`.',
      },
      {
        mistake: 'Running `docker compose down -v` casually.',
        why: '`-v` deletes named volumes, which means your database data is gone.',
        fix: 'Use plain `down`; use `-v` only when you really want a clean slate.',
      },
      {
        mistake: 'Publishing Postgres port 5432 to the internet on a server.',
        why: 'Bots constantly try default passwords on exposed databases.',
        fix: 'Do not publish db/redis ports in production; only the API (or proxy) is exposed.',
      },
    ],
    bestPractices: [
      'Use healthchecks + `service_healthy` for every dependency.',
      'Keep a `compose.override.yaml` for dev-only settings (bind mounts, `--reload`) and a lean base file (see m17 *Environment Separation*).',
      'Pin image versions (`postgres:17-alpine`, not `postgres:latest`).',
      'Run migrations as a separate one-off step (`docker compose run --rm api alembic upgrade head`) rather than at every app start with many workers.',
    ],
    realWorld:
      'New developers clone the repo, copy `.env.example` to `.env`, and run `docker compose up`. Within a minute they have the API, Postgres and Redis running exactly like their teammates, and CI uses the same file for integration tests.',
    quiz: [
      {
        question: 'How does the api container reach Postgres in this stack?',
        options: ['localhost:5432', 'db:5432', '127.0.0.1:5432', 'postgres.com:5432'],
        answer: 1,
        explanation: 'Compose’s network resolves service names as hostnames.',
      },
      {
        question: 'What does `condition: service_healthy` add over plain `depends_on`?',
        options: ['Nothing', 'Waits until the dependency’s healthcheck passes, not just until it starts', 'Restarts the db', 'Creates a volume'],
        answer: 1,
        explanation: 'Started ≠ ready to accept connections.',
      },
      {
        question: 'Which command deletes the database data volume?',
        options: ['docker compose stop', 'docker compose down', 'docker compose down -v', 'docker compose restart'],
        answer: 2,
        explanation: '`-v` removes named volumes.',
      },
    ],
  },
];
