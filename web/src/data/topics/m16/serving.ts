import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'production-servers',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'Production ASGI Servers',
    summary: 'fastapi run, uvicorn --workers, or Gunicorn with uvicorn-worker: what each is and which to choose today.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['uvicorn', 'asgi-vs-wsgi', 'dev-vs-production'],
    related: ['uvicorn-workers', 'dockerfile', 'reverse-proxy', 'thread-pools'],
    keywords: ['uvicorn', 'gunicorn', 'uvicorn-worker', 'UvicornWorker', 'fastapi run', 'workers', 'process manager', 'Hypercorn', 'Granian'],
    learningObjectives: [
      'Explain what an ASGI server does and why FastAPI needs one',
      'Run FastAPI with multiple worker processes using `fastapi run` and `uvicorn`',
      'Know that `uvicorn.workers` is deprecated and Gunicorn now uses the `uvicorn-worker` package',
      'Choose a setup for a container platform vs a plain VM',
    ],
    what:
      'FastAPI is a framework: it knows how to turn a request into a response, but it does not open network sockets. An **ASGI server** does that: it listens on a port, parses HTTP, calls your app, and sends the bytes back. **Uvicorn** is the standard one.\n\nIn production you typically run one of:\n- **`fastapi run`**: the FastAPI CLI; production mode of Uvicorn with sensible defaults (`0.0.0.0`, no reload, `--workers`, `--proxy-headers`).\n- **`uvicorn main:app --workers N`**: Uvicorn directly, same engine, more knobs.\n- **Gunicorn + `uvicorn_worker.UvicornWorker`**: Gunicorn (a mature process manager from the WSGI world) supervises Uvicorn worker processes.',
    why:
      'A single Python process runs your code on **one CPU core** (because of the GIL for Python code, and one event loop). A server with 4 cores would sit 75 % idle. **Workers** are several copies of your app in separate processes, so all cores are used, and if one crashes the manager starts a replacement.',
    how:
      '1. A **parent (manager) process** opens the listening socket.\n2. It **forks N worker processes**; each imports your app (runs your module and lifespan startup) and accepts connections from the shared socket. The operating system hands each new connection to one of them.\n3. Each worker has its own event loop + thread pool and handles many concurrent requests.\n4. The manager watches workers: since Uvicorn 0.30 it restarts dead workers itself, which used to be the main reason to add Gunicorn.\n5. On SIGTERM (e.g. a deploy), the manager tells workers to stop accepting new connections and finish in-flight requests (graceful shutdown).',
    when:
      '- **Container platforms (Kubernetes, ECS, Cloud Run, Container Apps)**: the official FastAPI docs recommend **one Uvicorn process per container** (`fastapi run` without `--workers`) and let the platform run more containers. Scaling and restarts are the platform’s job.\n- **A single VM / Docker Compose on one server**: use `fastapi run --workers N` or `uvicorn --workers N`.\n- **Gunicorn + uvicorn-worker**: if your team already uses Gunicorn features (config files, hooks like `post_fork`, `max_requests` to recycle leaky workers).',
    whenNot:
      'Never use `--reload` or `fastapi dev` in production. Do not add workers *and* run many containers per machine without counting total memory: each worker loads its own copy of everything (an ML model of 2 GB × 4 workers = 8 GB).',
    where:
      'Dockerfile `CMD` lines, Procfiles on PaaS hosts, systemd unit files on VMs. Alternatives you may meet: **Hypercorn** (HTTP/2 and HTTP/3) and **Granian** (Rust-based, very fast).',
    analogy:
      'A restaurant. The ASGI server is the front-of-house that seats guests and carries plates. Workers are separate kitchens, each with its own cook. The manager (Uvicorn parent or Gunicorn) hires a replacement if a cook goes home sick.',
    explanation: [
      {
        heading: 'The commands side by side',
        body: '```bash\n# 1) FastAPI CLI (recommended starting point)\nfastapi run app/main.py --port 8000 --workers 4\n\n# 2) Uvicorn directly\nuvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4\n\n# 3) Gunicorn managing Uvicorn workers\npip install gunicorn uvicorn-worker\ngunicorn app.main:app -k uvicorn_worker.UvicornWorker -w 4 -b 0.0.0.0:8000\n```',
      },
      {
        heading: 'What changed recently (legacy note)',
        body: 'Older tutorials use `gunicorn -k uvicorn.workers.UvicornWorker`. That module is **deprecated**: importing it in Uvicorn 0.55 prints *"The `uvicorn.workers` module is deprecated. Please use `uvicorn-worker` package instead."* Older tutorials also recommend the `tiangolo/uvicorn-gunicorn-fastapi` Docker image; it is deprecated too. Build your own image from `python:3.13-slim` (see *Writing a Dockerfile*).',
      },
      {
        heading: 'Useful production flags',
        body: '- `--proxy-headers` / `--forwarded-allow-ips`: trust X-Forwarded-* from your proxy (see *Nginx*).\n- `--timeout-keep-alive`: how long idle keep-alive connections stay open.\n- `--timeout-graceful-shutdown`: max seconds to finish requests on shutdown.\n- `--limit-max-requests` (uvicorn) / `--max-requests` (gunicorn): restart a worker after N requests, a band-aid for memory leaks.\n- `WEB_CONCURRENCY` env var: Uvicorn uses it as the default worker count.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'A manager process with workers',
      caption: 'How one port is served by several processes.',
      actors: [
        { id: 'client', label: 'Clients', icon: 'Globe', color: 'sky' },
        { id: 'os', label: 'OS socket :8000', icon: 'Network', color: 'slate' },
        { id: 'mgr', label: 'Manager process', icon: 'Shield', color: 'violet' },
        { id: 'w1', label: 'Worker 1', icon: 'Cpu', color: 'emerald' },
        { id: 'w2', label: 'Worker 2', icon: 'Cpu', color: 'emerald' },
      ],
      steps: [
        { from: 'mgr', to: 'os', label: 'bind :8000', detail: 'The manager opens the listening socket once.' },
        { from: 'mgr', to: 'w1', label: 'spawn', detail: 'Each worker is a separate process that imports your app and runs its lifespan startup.' },
        { from: 'mgr', to: 'w2', label: 'spawn', detail: 'Workers share the listening socket but nothing else: separate memory.' },
        { from: 'client', to: 'os', label: 'new connection', detail: 'A client connects to port 8000.' },
        { from: 'os', to: 'w2', label: 'accept()', detail: 'The kernel gives the connection to one waiting worker. There is no smart balancing; it is roughly even under load.' },
        { from: 'w2', to: 'client', label: '200 OK', detail: 'Worker 2 runs the endpoint and responds.' },
        { from: 'w1', to: 'mgr', label: 'crash!', detail: 'If a worker dies, the manager notices…', error: true },
        { from: 'mgr', to: 'w1', label: 'respawn', detail: '…and starts a fresh one, so capacity recovers automatically.' },
      ],
    },
    examples: [
      {
        id: 'uvicorn-workers-pid',
        title: 'Four workers, different process ids',
        language: 'python',
        filename: 'main.py',
        code: `import os

from fastapi import FastAPI

app = FastAPI()


@app.get("/pid")
def pid():
    return {"worker_pid": os.getpid()}`,
        description: 'Each request reports which worker process answered.',
        run: 'uvicorn main:app --host 127.0.0.1 --port 8101 --workers 4\nfor i in 1 2 3 4 5 6; do curl -s localhost:8101/pid; echo; done',
        output: `INFO:     Uvicorn running on http://127.0.0.1:8101 (Press CTRL+C to quit)
INFO:     Started parent process [9553]
INFO:     Started server process [9561]
INFO:     Started server process [9559]
INFO:     Started server process [9558]
INFO:     Started server process [9560]

{"worker_pid":9559}
{"worker_pid":9561}
{"worker_pid":9559}
{"worker_pid":9559}
{"worker_pid":9561}
{"worker_pid":9559}`,
        outputNote: 'Real output (Uvicorn 0.55; "Waiting for application startup" lines trimmed). With only 6 quick sequential requests the OS happened to use 2 of the 4 workers; under real concurrent load all of them get work.',
      },
      {
        id: 'gunicorn-uvicorn-worker',
        title: 'Gunicorn with the uvicorn-worker package',
        language: 'bash',
        code: `pip install gunicorn uvicorn-worker
gunicorn main:app --workers 2 --worker-class uvicorn_worker.UvicornWorker --bind 127.0.0.1:8102`,
        output: `[INFO] Starting gunicorn 26.2.0
[INFO] Listening at: http://127.0.0.1:8102 (9831)
[INFO] Using worker: uvicorn_worker.UvicornWorker
[INFO] Booting worker with pid: 9832
[INFO] Booting worker with pid: 9833
[INFO] Started server process [9832]
[INFO] Application startup complete.
[INFO] Started server process [9833]
[INFO] Application startup complete.`,
        outputNote: 'Real output, timestamps removed and lines trimmed. `curl localhost:8102/pid` returned {"worker_pid":9833}.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `gunicorn -k uvicorn.workers.UvicornWorker` in new projects.',
        why: 'That class is deprecated in Uvicorn and may be removed.',
        fix: 'Install `uvicorn-worker` and use `-k uvicorn_worker.UvicornWorker`, or just `uvicorn/fastapi run --workers`.',
      },
      {
        mistake: 'Running 4 workers per container *and* letting Kubernetes scale containers.',
        why: 'Two layers of process management fight each other and memory use is hard to predict.',
        fix: 'In orchestrated environments, usually one process per container; scale with replicas.',
      },
      {
        mistake: 'Storing data in a global variable and expecting all workers to see it.',
        why: 'Each worker has its own memory (see the counter demo in *Uvicorn Workers*).',
        fix: 'Keep shared state in Redis or the database.',
      },
    ],
    bestPractices: [
      'Start with `fastapi run`; reach for Gunicorn only for a specific feature.',
      'One process per container on orchestrators; `--workers` on single VMs.',
      'Always enable graceful shutdown (exec-form CMD) so deploys do not cut requests.',
      'Load big resources (ML models, pools) in lifespan, once per worker.',
    ],
    realWorld:
      'On a 4-vCPU VM running Docker Compose, a team uses `fastapi run --workers 4`. When they moved to Google Cloud Run, they removed `--workers`, set the container to 1 vCPU, and let Cloud Run scale from 1 to 20 instances.',
    quiz: [
      {
        question: 'Why run multiple worker processes?',
        options: ['To enable auto-reload', 'To use more CPU cores and survive a worker crash', 'To share memory between requests', 'Because FastAPI requires it'],
        answer: 1,
        explanation: 'One Python process uses about one core for Python code; workers parallelise across cores.',
      },
      {
        question: 'Which Gunicorn worker class is current?',
        options: ['uvicorn.workers.UvicornWorker', 'uvicorn_worker.UvicornWorker (uvicorn-worker package)', 'sync', 'gevent'],
        answer: 1,
        explanation: '`uvicorn.workers` is deprecated in favour of the separate `uvicorn-worker` package.',
      },
      {
        question: 'On Kubernetes, what does the FastAPI documentation generally recommend?',
        options: ['Gunicorn with 16 workers per pod', 'One Uvicorn process per container; scale replicas', 'fastapi dev', 'No ASGI server'],
        answer: 1,
        explanation: 'Let the orchestrator handle replication and restarts.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'uvicorn-workers',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'How Many Workers? CPU and Memory',
    summary: 'Pick a worker count from CPU cores, then check it fits in memory, and remember workers share nothing.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['production-servers'],
    related: ['workers-model-memory', 'performance-optimization', 'horizontal-scaling', 'thread-pools'],
    keywords: ['worker count', 'cpu cores', 'os.cpu_count', 'WEB_CONCURRENCY', 'memory per worker', '2n+1'],
    learningObjectives: [
      'Estimate a starting worker count from CPU cores',
      'Calculate memory needs (RAM per worker × workers)',
      'Prove that workers do not share memory',
      'Know why load testing beats rules of thumb',
    ],
    what:
      'The **worker count** is how many copies of your app run on one machine/container. Too few wastes CPU; too many wastes memory and causes swapping or out-of-memory kills.',
    why:
      'FastAPI apps are usually async and spend most time waiting on I/O, so **one worker per CPU core** typically saturates the CPU. Memory is often the real limit: each worker loads Python, your libraries, connection pools, caches and models separately.',
    how:
      '1. **Start with cores**: `workers = number of CPU cores` (for async I/O-bound apps). The old Gunicorn rule `2 × cores + 1` comes from *sync* workers that block on I/O; it is often too many for async apps.\n2. **Check memory**: measure one worker’s memory (`docker stats`, `ps`), then `total ≈ workers × per_worker + overhead`. It must fit with headroom.\n3. **Containers**: count the CPUs the container is *allowed* (its limit), not the host’s CPUs; `os.cpu_count()` may report the host.\n4. **Load test** (Locust, k6, `hey`) and adjust: rising latency with idle CPU means something else is the bottleneck (database, external API).',
    when:
      'Any time you use `--workers` on a VM or a container with several vCPUs.',
    whenNot:
      'On platforms that scale containers for you (Cloud Run, ECS, Kubernetes HPA) keep 1 worker and size the container instead. For CPU-heavy ML inference, a single model in shared memory or a separate model server may beat many workers.',
    where:
      'Gunicorn configs (`workers = ...`), `WEB_CONCURRENCY` env vars on PaaS platforms, `--workers` in Dockerfiles.',
    explanation: [
      {
        heading: 'Worked example',
        body: 'A 4-vCPU, 8 GB VM. One worker uses 180 MB idle and up to 300 MB under load.\n- CPU says 4 workers.\n- Memory: 4 × 300 MB = 1.2 GB, fine.\n- Now add a 1.5 GB ML model loaded in lifespan: 4 × 1.8 GB = 7.2 GB, too close to 8 GB. Use 2–3 workers, or move the model into a separate inference service (m18 *Worker Processes and Duplicated Model Memory*).',
      },
      {
        heading: 'Workers share nothing',
        body: 'Global variables, in-memory caches, rate-limit dictionaries and WebSocket connection lists exist **per worker**. The demo below shows two workers each counting their own visits. Shared state must go to Redis or the database; this is also exactly what makes horizontal scaling possible (m17).',
      },
    ],
    examples: [
      {
        id: 'workers-share-nothing',
        title: 'Proof: each worker has its own memory',
        language: 'python',
        filename: 'counter.py',
        code: `import os

from fastapi import FastAPI

app = FastAPI()
visits = 0  # lives in ONE process's memory


@app.post("/visit")
def visit():
    global visits
    visits += 1
    return {"worker_pid": os.getpid(), "visits": visits}`,
        lineByLine: [
          { lines: '6', text: 'A module-level counter. Every worker process imports the module separately and gets its own `visits`.' },
          { lines: '9-13', text: 'Increment and report which process answered.' },
        ],
        run: 'uvicorn counter:app --port 8104 --workers 2\nfor i in 1 2 3 4 5 6; do curl -s -X POST localhost:8104/visit; echo; done',
        output: `{"worker_pid":10137,"visits":1}
{"worker_pid":10137,"visits":2}
{"worker_pid":10137,"visits":3}
{"worker_pid":10138,"visits":1}
{"worker_pid":10138,"visits":2}
{"worker_pid":10137,"visits":4}`,
        outputNote: 'Real output. Six visits in total, but neither worker ever reports 6: worker 10138 started counting from 1.',
      },
      {
        id: 'cpu-count',
        title: 'Counting usable CPUs',
        language: 'python',
        code: `import os

print("cpu_count:", os.cpu_count())
print("usable by this process:", len(os.sched_getaffinity(0)))`,
        output: `cpu_count: 4
usable by this process: 4`,
        outputNote: 'Real output on our 4-core Linux sandbox. `sched_getaffinity` is Linux-only; inside containers with CPU *quotas* (not pinning), both may still show the host count, so prefer setting workers explicitly from the container’s CPU limit.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `2 × cores + 1` async workers by habit.',
        why: 'That rule was designed for blocking sync workers; async workers already overlap I/O, so you mostly add memory use.',
        fix: 'Start at 1 per core and load test.',
      },
      {
        mistake: 'Ignoring memory when adding workers.',
        why: 'The kernel’s OOM killer terminates processes when RAM runs out, which looks like random crashes.',
        fix: 'Measure per-worker memory and leave headroom (about 20–30 %).',
      },
    ],
    bestPractices: [
      'Make the worker count configurable (`WEB_CONCURRENCY` or a setting).',
      'Measure, do not guess: load test with realistic traffic.',
      'Prefer more small containers over one huge one on orchestrated platforms.',
    ],
    realWorld:
      'An API with a 1 GB embedding model kept crashing on a 4 GB instance with 4 workers. Reducing to 2 workers stopped the OOM kills; later the team moved the model to a dedicated inference service so the API could go back to 4 light workers.',
    quiz: [
      {
        question: 'Reasonable starting worker count for an async FastAPI app on a 4-core VM?',
        options: ['1', '4', '9', '64'],
        answer: 1,
        explanation: 'About one per core, then adjust after load testing.',
      },
      {
        question: 'A 700 MB-per-worker app with 6 workers needs roughly…',
        options: ['700 MB', '1.4 GB', '4.2 GB + overhead', 'It depends only on CPU'],
        answer: 2,
        explanation: 'Memory scales with workers: 6 × 700 MB.',
      },
      {
        question: 'Why did the counter demo never show 6 visits?',
        options: ['A bug in FastAPI', 'Each worker process has its own copy of the global variable', 'Requests were lost', 'curl caches responses'],
        answer: 1,
        explanation: 'Processes do not share memory.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'reverse-proxy',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'Reverse Proxies',
    summary: 'A front-door server (Nginx, Caddy, Traefik, a cloud load balancer) that receives all traffic and forwards it to your app.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['what-is-a-server', 'production-servers', 'http-headers'],
    related: ['nginx-reverse-proxy', 'https-tls-certificates', 'load-balancing', 'api-gateway'],
    keywords: ['reverse proxy', 'proxy', 'TLS termination', 'X-Forwarded-For', 'Traefik', 'Caddy', 'Nginx', 'load balancer'],
    learningObjectives: [
      'Explain what a reverse proxy is and how it differs from a forward proxy',
      'List the jobs a reverse proxy takes over (TLS, routing, static files, buffering, limits)',
      'Understand why the app needs X-Forwarded-* headers',
    ],
    what:
      'A **reverse proxy** is a server that sits **in front of** your application. Clients connect to it, and it forwards ("proxies") each request to your FastAPI server, then passes the response back. Clients never talk to Uvicorn directly.\n\n(A *forward* proxy is the opposite: it sits in front of *clients*, like a company proxy that employees’ browsers go through.)',
    why:
      'Uvicorn is excellent at running Python apps but is not designed to be the internet-facing front door. A reverse proxy handles:\n- **TLS/HTTPS termination**: certificates and encryption.\n- **Routing**: `api.example.com` → API, `example.com` → frontend, `/grafana` → monitoring.\n- **Load balancing** across several app instances.\n- **Buffering slow clients** so a slow mobile upload does not tie up a Python worker.\n- **Limits and protection**: max body size, timeouts, basic rate limiting, blocking bad bots.\n- **Static files and compression**, served faster than Python can.',
    how:
      '1. DNS points `api.example.com` at the proxy’s IP.\n2. The proxy accepts the HTTPS connection and decrypts it.\n3. It chooses an upstream (e.g. `http://127.0.0.1:8000` or `http://api:8000`) and forwards the request over plain HTTP on the private network.\n4. Because the app now sees the **proxy** as the client, the proxy adds headers describing the original request: `X-Forwarded-For` (client IP), `X-Forwarded-Proto` (http/https), `Host`.\n5. Uvicorn, started with `--proxy-headers` and told which proxy IPs to trust (`--forwarded-allow-ips`), uses these headers so `request.client.host` and `request.url.scheme` are correct.',
    when:
      'On any VM/VPS deployment (Nginx or Caddy), and implicitly on every cloud platform (Render, Cloud Run, AWS ALB, Azure Front Door are reverse proxies you do not manage).',
    whenNot:
      'On PaaS/serverless platforms you usually do **not** add your own Nginx; the platform already provides TLS and routing. Adding another layer only adds latency and config.',
    where:
      'Nginx (most common), Caddy (automatic HTTPS), Traefik (auto-configures from Docker/Kubernetes labels), HAProxy, Envoy, and cloud load balancers (AWS ALB, Google Cloud Load Balancing, Azure Application Gateway).',
    analogy:
      'A hotel reception desk. Guests (clients) never wander the corridors to find staff; they talk to reception, which checks them in (TLS), sends requests to the right department (routing) and notes who asked (X-Forwarded-For).',
    visual: {
      type: 'sequence',
      title: 'A request through a reverse proxy',
      actors: [
        { id: 'browser', label: 'Browser', icon: 'Globe', color: 'sky' },
        { id: 'proxy', label: 'Nginx :443', icon: 'Shield', color: 'violet' },
        { id: 'app', label: 'Uvicorn :8000', icon: 'Server', color: 'emerald' },
      ],
      steps: [
        { from: 'browser', to: 'proxy', label: 'HTTPS GET /orders', detail: 'Encrypted request to the public IP on port 443.' },
        { from: 'proxy', to: 'proxy', label: 'decrypt TLS', detail: 'Nginx holds the certificate and decrypts the request.' },
        { from: 'proxy', to: 'app', label: 'HTTP GET /orders', detail: 'Forwarded over the private network, with headers describing the original request.', payload: 'Host: api.example.com\nX-Forwarded-For: 203.0.113.7\nX-Forwarded-Proto: https' },
        { from: 'app', to: 'proxy', label: '200 OK', detail: 'FastAPI answers. With --proxy-headers it knows the real client IP and that the original scheme was https.' },
        { from: 'proxy', to: 'browser', label: 'HTTPS 200 OK', detail: 'Nginx encrypts the response and sends it back.' },
      ],
    },
    explanation: [
      {
        heading: 'Proxy vs load balancer vs API gateway',
        body: 'The terms overlap:\n- A **reverse proxy** forwards requests to one or more backends.\n- A **load balancer** is a reverse proxy focused on spreading traffic across many instances and health-checking them.\n- An **API gateway** adds API-level features: authentication, rate limits per API key, request transformation (m17 *API Gateway*).\nNginx can play all three roles at a basic level.',
      },
      {
        heading: 'Buffering protects Python workers',
        body: 'A client on a slow mobile connection may take seconds to upload a request or download a response. The proxy buffers the full request before forwarding it and absorbs the slow download afterwards, so your Uvicorn worker is busy only for the few milliseconds of real work.',
      },
    ],
    examples: [
      {
        id: 'proxy-headers-concept',
        title: 'What the app sees with and without trusted proxy headers',
        language: 'text',
        code: `Without --proxy-headers / untrusted proxy:
  request.client.host  -> 172.18.0.5      (the proxy container)
  request.url.scheme   -> http

With --proxy-headers and the proxy trusted:
  request.client.host  -> 203.0.113.7     (the real visitor)
  request.url.scheme   -> https           (from X-Forwarded-Proto)`,
        description: 'Why this matters: rate limiting by IP, audit logs, and redirect URLs (http vs https) all depend on it. The next topic shows a real measured run.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Trusting `X-Forwarded-For` from anyone (`--forwarded-allow-ips="*"`) while the app is also reachable directly.',
        why: 'Attackers can send a fake `X-Forwarded-For` to spoof their IP and dodge IP-based rate limits.',
        fix: 'Only trust your proxy’s address, or make sure the app is reachable *only* through the proxy.',
      },
      {
        mistake: 'Exposing Uvicorn’s port publicly next to the proxy.',
        why: 'Clients can bypass TLS, limits and logging.',
        fix: 'Bind the app to localhost/private network; open only 80/443 in the firewall.',
      },
    ],
    bestPractices: [
      'Terminate TLS at the proxy; keep app traffic on a private network.',
      'Set body-size limits and timeouts at the proxy.',
      'Forward Host, X-Forwarded-For and X-Forwarded-Proto; run Uvicorn with --proxy-headers.',
    ],
    realWorld:
      'A single VPS runs Caddy on ports 80/443, the React build as static files at `example.com`, and proxies `api.example.com` to a FastAPI container on the private Docker network. Caddy renews the certificates automatically.',
    quiz: [
      {
        question: 'Where does a reverse proxy sit?',
        options: ['In front of clients', 'In front of servers, receiving client traffic', 'Inside the database', 'In the browser'],
        answer: 1,
        explanation: 'Reverse proxies face the internet on behalf of servers.',
      },
      {
        question: 'Which header carries the original client IP?',
        options: ['Host', 'X-Forwarded-For', 'Content-Type', 'Authorization'],
        answer: 1,
        explanation: 'X-Forwarded-For lists the client IP (and any proxies).',
      },
      {
        question: 'On Google Cloud Run, should you add your own Nginx for HTTPS?',
        options: ['Yes, always', 'Usually not: the platform already terminates TLS and routes traffic', 'Only on Fridays', 'Cloud Run does not support HTTPS'],
        answer: 1,
        explanation: 'Managed platforms provide the proxy layer.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'nginx-reverse-proxy',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'Nginx as a Reverse Proxy (and root_path)',
    summary: 'A working nginx.conf for FastAPI, correct proxy headers, trusted IPs, and serving under a path prefix.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['reverse-proxy', 'docker-compose'],
    related: ['https-tls-certificates', 'websockets', 'load-balancing', 'domain-dns-configuration'],
    keywords: ['nginx', 'nginx.conf', 'proxy_pass', 'proxy_set_header', 'upstream', 'X-Forwarded-Proto', 'forwarded-allow-ips', 'root_path', '--root-path', 'websocket upgrade'],
    learningObjectives: [
      'Write an Nginx server block that proxies to FastAPI with the right headers',
      'Use `--proxy-headers` and `--forwarded-allow-ips` correctly and avoid IP spoofing',
      'Support WebSockets through Nginx',
      'Serve the app under a prefix like `/api/v1` with `--root-path`',
    ],
    what:
      '**Nginx** (pronounced "engine-x") is a fast, widely used web server and reverse proxy configured with text files. A `server` block describes a site; `location` blocks match URL paths; `proxy_pass` forwards matching requests to an **upstream** (your Uvicorn).',
    why:
      'It is the default choice on VMs and in many Docker setups: mature, very efficient with thousands of connections, and well documented. Getting the few proxy lines right is what makes client IPs, HTTPS redirects, WebSockets and docs URLs work correctly.',
    how:
      '1. `upstream fastapi_app { server api:8000; }` names the backend(s). Several `server` lines = load balancing.\n2. `server { listen 80; server_name api.example.com; }` matches requests for that host.\n3. `location / { proxy_pass http://fastapi_app; }` forwards everything.\n4. `proxy_set_header` lines pass the original Host, client IP and scheme.\n5. Uvicorn is started with `--proxy-headers --forwarded-allow-ips=<proxy IP>` so it believes those headers only when they come from Nginx.',
    when:
      'Self-managed servers (VPS, EC2, on-premises) and Docker Compose deployments where you control the front door.',
    whenNot:
      'Managed platforms (Render, Railway, Cloud Run, App Service) already have a proxy; if you just want automatic HTTPS with minimal config on a VPS, **Caddy** is simpler (next topic).',
    where:
      '`/etc/nginx/sites-available/` on Ubuntu servers, or mounted as `/etc/nginx/conf.d/default.conf` in the `nginx` Docker image.',
    explanation: [
      {
        heading: 'Trusting proxy headers: what we measured',
        body: 'We ran Nginx and the API in Docker Compose with an endpoint returning `request.client.host`:\n\n- Default (`fastapi run --proxy-headers`, trusts only `127.0.0.1`): the app reported **172.18.0.5**, which is Nginx’s container IP, because Nginx is not 127.0.0.1 inside Docker, so its headers were ignored.\n- With `--forwarded-allow-ips "*"`: the app reported **172.18.0.1**, the real caller (our host machine).\n- But with Nginx using `$proxy_add_x_forwarded_for` *and* trust `*`, a request carrying a fake `X-Forwarded-For: 6.6.6.6` made the app report **6.6.6.6**: spoofed!\n- With Nginx setting `X-Forwarded-For $remote_addr` (overwrite, do not append), the fake header was ignored and the app again reported 172.18.0.1.\n\n**Rule**: the *edge* proxy (the first one facing the internet) should overwrite X-Forwarded-For with `$remote_addr`; trust only your proxy’s IP/network in Uvicorn (`--forwarded-allow-ips="172.18.0.0/16"` or the env var `FORWARDED_ALLOW_IPS`) and never expose the app port directly. If Nginx itself sits behind a cloud load balancer, use `$proxy_add_x_forwarded_for` there and trust the load balancer’s range.',
      },
      {
        heading: 'Serving under a path prefix: root_path',
        body: 'Sometimes the proxy publishes the app under a prefix, e.g. `https://example.com/api/v1/items`, and **strips** `/api/v1` before forwarding `/items` to FastAPI. FastAPI must know the prefix so the docs page and `openapi.json` produce correct URLs. Start the server with `fastapi run main.py --root-path /api/v1` (or `uvicorn --root-path`).\n\nIn Nginx, stripping is done with a trailing slash: `location /api/v1/ { proxy_pass http://fastapi_app/; }`.\n\n> `FastAPI(root_path=...)` in code is **deprecated** in FastAPI 0.165 (it warns: *"Configure the server’s root path instead, for example with `fastapi run --root-path /api/v1`"*).',
      },
      {
        heading: 'Common directives',
        body: '- `client_max_body_size 10m;` bigger uploads are rejected with 413 before reaching Python.\n- `proxy_read_timeout 60s;` how long to wait for your app’s response (raise it for slow endpoints or streaming).\n- `proxy_buffering off;` for Server-Sent Events / streaming responses.\n- `nginx -t` tests the config; `nginx -s reload` applies it without dropping connections.',
      },
    ],
    examples: [
      {
        id: 'nginx-conf',
        title: 'nginx.conf for a FastAPI upstream (with WebSockets)',
        language: 'nginx',
        filename: 'nginx/default.conf',
        code: `map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

upstream fastapi_app {
    server api:8000;
}

server {
    listen 80;
    server_name api.example.com;

    client_max_body_size 10m;

    location / {
        proxy_pass http://fastapi_app;
        proxy_http_version 1.1;

        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket support
        proxy_set_header Upgrade    $http_upgrade;
        proxy_set_header Connection $connection_upgrade;

        proxy_read_timeout 60s;
    }
}`,
        lineByLine: [
          { lines: '1-4', text: 'Helper variable: if the client asked to upgrade (WebSocket), send `Connection: upgrade`, otherwise `close`.' },
          { lines: '6-8', text: 'The upstream group. `api:8000` is the Compose service name; on a VM it would be `127.0.0.1:8000`. Add more `server` lines to load-balance.' },
          { lines: '11-12', text: 'Listen on port 80 for this host name. A TLS version adds `listen 443 ssl;` and certificate paths (see next topic).' },
          { lines: '14', text: 'Reject request bodies over 10 MB at the proxy.' },
          { lines: '17-18', text: 'Forward to the upstream using HTTP/1.1 (needed for keep-alive and WebSockets).' },
          { lines: '20', text: 'Keep the original Host header so FastAPI builds correct absolute URLs.' },
          { lines: '21-22', text: 'Real client IP. We *overwrite* X-Forwarded-For with `$remote_addr` because this Nginx is the edge proxy, which blocks spoofing.' },
          { lines: '23', text: 'Tell the app whether the original request was http or https.' },
          { lines: '26-27', text: 'Pass WebSocket upgrade headers through.' },
          { lines: '29', text: 'Max time to wait for the app to respond.' },
        ],
        run: 'docker compose exec nginx nginx -t\ncurl -s -H "X-Forwarded-For: 6.6.6.6" localhost:8080/whoami',
        output: `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
{"client_ip":"172.18.0.1","scheme":"http"}`,
        outputNote: 'Real output (nginx:alpine in Docker Compose, API started with `--proxy-headers --forwarded-allow-ips "*"` and only reachable through Nginx). The spoofed 6.6.6.6 was ignored; 172.18.0.1 is the real caller on the Docker network.',
      },
      {
        id: 'root-path-run',
        title: 'Running behind a prefix with --root-path',
        language: 'python',
        filename: 'rp_main.py',
        code: `from fastapi import FastAPI, Request

app = FastAPI()


@app.get("/items")
def items(request: Request):
    return {"root_path": request.scope.get("root_path"), "path": request.url.path}`,
        description: 'The proxy strips `/api/v1` and forwards `/items`. The app is told about the prefix with `--root-path`.',
        run: 'fastapi run rp_main.py --port 8105 --root-path /api/v1\ncurl -s localhost:8105/items\ncurl -s localhost:8105/openapi.json | python -c "import json,sys; print(json.load(sys.stdin)[\'servers\'])"',
        output: `{"root_path":"/api/v1","path":"/api/v1/items"}
[{'url': '/api/v1'}]`,
        outputNote: 'Real output. The app now knows its public path is /api/v1/items, and openapi.json advertises the /api/v1 server so /docs sends "Try it out" requests to the right URL. Requesting /api/v1/items directly on Uvicorn returned 404: the proxy, not the app, must strip the prefix.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `proxy_set_header X-Forwarded-Proto $scheme;`.',
        why: 'The app thinks every request is http, so redirects (e.g. trailing-slash redirects) point to `http://` URLs and break behind HTTPS.',
        fix: 'Forward the scheme and run Uvicorn with --proxy-headers.',
      },
      {
        mistake: 'WebSockets fail with 400/426 through Nginx.',
        why: 'Nginx does not forward `Upgrade`/`Connection` headers by default and uses HTTP/1.0 upstream.',
        fix: 'Add `proxy_http_version 1.1` and the Upgrade/Connection headers.',
      },
      {
        mistake: 'Docs at `/api/v1/docs` load but "Try it out" calls the wrong URL.',
        why: 'FastAPI does not know about the prefix the proxy strips.',
        fix: 'Start the server with `--root-path /api/v1`.',
      },
    ],
    bestPractices: [
      'Always run `nginx -t` before reloading.',
      'Edge proxy: overwrite X-Forwarded-For; trust only proxy IPs in Uvicorn.',
      'Keep timeouts and body limits explicit.',
      'Redirect HTTP→HTTPS at the proxy once TLS is set up.',
    ],
    realWorld:
      'A company runs one Nginx in front of three services on one server: `/api/` → FastAPI (with `--root-path /api`), `/admin/` → an internal dashboard, and `/` → static React files from `/var/www/app`, all over HTTPS with Let’s Encrypt certificates.',
    quiz: [
      {
        question: 'Which directive forwards requests to the FastAPI upstream?',
        options: ['listen', 'proxy_pass', 'server_name', 'root'],
        answer: 1,
        explanation: '`proxy_pass http://fastapi_app;`',
      },
      {
        question: 'Why did the API see Nginx’s IP (172.18.0.5) by default inside Docker?',
        options: ['Nginx did not send headers', 'Uvicorn trusts proxy headers only from 127.0.0.1 by default, and Nginx had a different IP', 'Docker hides IPs', 'FastAPI ignores headers'],
        answer: 1,
        explanation: 'Set --forwarded-allow-ips to include the proxy’s address.',
      },
      {
        question: 'The proxy serves the app at /api/v1 and strips the prefix. How do you tell FastAPI?',
        options: ['FastAPI(prefix="/api/v1")', 'fastapi run main.py --root-path /api/v1', 'Rename all routes', 'Nothing is needed'],
        answer: 1,
        explanation: 'Use the server option; `FastAPI(root_path=...)` in code is deprecated.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'https-tls-certificates',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'HTTPS and SSL/TLS Certificates',
    summary: 'Encrypt traffic with free certificates from Let’s Encrypt, using Certbot with Nginx or Caddy’s automatic HTTPS.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['http-vs-https', 'reverse-proxy'],
    related: ['nginx-reverse-proxy', 'domain-dns-configuration', 'production-security'],
    keywords: ['https', 'ssl', 'tls', 'certificate', "let's encrypt", 'certbot', 'caddy', 'HSTS', 'acme'],
    learningObjectives: [
      'Explain what a TLS certificate proves and what HTTPS protects',
      'Obtain and auto-renew a Let’s Encrypt certificate with Certbot for Nginx',
      'Get automatic HTTPS with a three-line Caddyfile',
      'Know that managed platforms do this for you',
    ],
    what:
      '**HTTPS** is HTTP sent inside an encrypted **TLS** connection (TLS is the modern name for SSL; people still say "SSL certificate"). A **certificate** is a signed file that says "this public key belongs to `api.example.com`", signed by a **Certificate Authority (CA)** that browsers trust. **Let’s Encrypt** is a free, automated CA; certificates last 90 days and are renewed automatically.',
    why:
      'Without HTTPS, anyone on the network path (public Wi-Fi, ISPs) can read and modify traffic: passwords, JWTs, personal data. Browsers mark HTTP sites as "Not secure", many APIs (OAuth, payment providers, webhooks) require HTTPS, and secure cookies only work over it.',
    how:
      '1. Your domain’s DNS points to your server (next topic).\n2. A client for the **ACME** protocol (Certbot, or Caddy built-in) asks Let’s Encrypt for a certificate.\n3. Let’s Encrypt verifies you control the domain, usually with an **HTTP-01 challenge** (it fetches a token from `http://yourdomain/.well-known/acme-challenge/...` on port 80) or a **DNS-01 challenge** (a TXT record).\n4. The certificate and private key are saved on the server; the proxy is configured to use them on port 443.\n5. A timer renews certificates before they expire.',
    when:
      'Always, for anything on the public internet, including APIs only used by your own mobile app.',
    whenNot:
      'You do not manage certificates yourself on PaaS/serverless platforms: Render, Railway, Cloud Run, App Runner, Azure App Service/Container Apps provision and renew them for their default domains and for custom domains you verify.',
    where:
      'Certbot on Ubuntu + Nginx VPSs; Caddy and Traefik in Docker setups; AWS Certificate Manager on load balancers; managed platforms everywhere else.',
    explanation: [
      {
        heading: 'Option A: Certbot + Nginx (Ubuntu)',
        body: '```bash\nsudo apt install certbot python3-certbot-nginx\nsudo certbot --nginx -d api.example.com\n# Certbot edits your nginx config: adds listen 443 ssl, the cert paths,\n# and (if you agree) an HTTP→HTTPS redirect.\n\nsudo certbot renew --dry-run   # test automatic renewal\n```\nCertbot installs a systemd timer that renews certificates automatically. (Commands are illustrative: they need a real domain pointing at the server.)',
      },
      {
        heading: 'Option B: Caddy (automatic HTTPS)',
        body: 'Caddy obtains and renews certificates for every site address in its config with no extra commands. Just make sure ports 80 and 443 are reachable and DNS points to the server.',
      },
      {
        heading: 'HSTS',
        body: 'After HTTPS works, add the `Strict-Transport-Security` header (via the proxy or a FastAPI middleware, see *Production Security*). Browsers then refuse plain HTTP for your domain for the given time, stopping downgrade attacks.',
      },
    ],
    examples: [
      {
        id: 'caddyfile',
        title: 'A complete Caddyfile with automatic HTTPS',
        language: 'text',
        filename: 'Caddyfile',
        code: `api.example.com {
	encode gzip zstd
	reverse_proxy api:8000
}`,
        lineByLine: [
          { lines: '1', text: 'The site address. Because it is a real domain name, Caddy automatically gets a Let’s Encrypt certificate for it, serves HTTPS on 443 and redirects HTTP→HTTPS.' },
          { lines: '2', text: 'Compress responses.' },
          { lines: '3', text: 'Forward to the FastAPI container. Caddy sets X-Forwarded-For/Proto/Host headers automatically.' },
        ],
        run: 'docker run --rm -v "$PWD/Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile',
        output: 'Valid configuration',
        outputNote: 'Real output of `caddy validate` (Caddy v2.11.9). Actually obtaining a certificate needs a public domain, so that part could not be run here.',
      },
      {
        id: 'nginx-tls-block',
        title: 'What the HTTPS server block looks like (Nginx)',
        language: 'nginx',
        code: `server {
    listen 80;
    server_name api.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name api.example.com;

    ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}`,
        description: 'Port 80 only redirects; port 443 serves TLS using the files Certbot created. Illustrative (paths exist only after Certbot runs).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Blocking port 80 in the firewall.',
        why: 'The HTTP-01 challenge and the HTTP→HTTPS redirect need port 80.',
        fix: 'Open 80 and 443; redirect 80 to 443.',
      },
      {
        mistake: 'Hitting Let’s Encrypt rate limits while experimenting.',
        why: 'Repeated failed or duplicate certificate requests are limited.',
        fix: 'Use the staging environment (`certbot --staging` / Caddy `acme_ca` staging) while testing.',
      },
      {
        mistake: 'Mixed content: an HTTPS page calling `http://api...`.',
        why: 'Browsers block insecure requests from secure pages.',
        fix: 'Use HTTPS URLs everywhere; make the API generate https links (X-Forwarded-Proto).',
      },
    ],
    bestPractices: [
      'Automate renewal and monitor certificate expiry.',
      'Redirect all HTTP to HTTPS and enable HSTS once stable.',
      'Use TLS 1.2+ only (modern Nginx/Caddy defaults are fine).',
    ],
    realWorld:
      'A freelancer deploys a client’s FastAPI app on a small VPS with Docker Compose and Caddy. The only TLS "configuration" is the domain name in the Caddyfile; certificates have renewed silently for two years.',
    quiz: [
      {
        question: 'What does a TLS certificate prove?',
        options: ['That the server is fast', 'That a public key belongs to a domain, vouched for by a trusted CA', 'That the code has no bugs', 'That the user is logged in'],
        answer: 1,
        explanation: 'Certificates bind identity (domain) to a key.',
      },
      {
        question: 'How long are Let’s Encrypt certificates typically valid?',
        options: ['1 day', 'About 90 days, renewed automatically', '10 years', 'Forever'],
        answer: 1,
        explanation: 'Short lifetimes encourage automation.',
      },
      {
        question: 'Which statement about Caddy is true?',
        options: ['It cannot do HTTPS', 'It obtains and renews certificates automatically for site addresses', 'It requires Certbot', 'It only serves static files'],
        answer: 1,
        explanation: 'Automatic HTTPS is Caddy’s headline feature.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'domain-dns-configuration',
    moduleId: 'm16',
    groupId: 'm16-serving',
    title: 'Domains and DNS Configuration',
    summary: 'Point api.yourdomain.com at your server or platform with A, AAAA and CNAME records.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['what-is-a-url', 'localhost-and-ports'],
    related: ['https-tls-certificates', 'cloud-deployment-overview', 'deploy-render'],
    keywords: ['dns', 'domain', 'A record', 'AAAA', 'CNAME', 'TTL', 'nameserver', 'dig', 'subdomain', 'registrar'],
    learningObjectives: [
      'Explain what DNS does',
      'Choose between an A record and a CNAME record',
      'Configure a subdomain for an API on a VPS or a platform',
      'Check records with `dig` and understand TTL/propagation',
    ],
    what:
      'The **Domain Name System (DNS)** is the internet’s phone book: it turns names like `api.example.com` into IP addresses like `203.0.113.10`. You buy a domain from a **registrar** (Namecheap, Cloudflare, Porkbun, Google/Squarespace…), and you create **records** at your DNS provider:\n\n- **A record**: name → IPv4 address (`api` → `203.0.113.10`).\n- **AAAA record**: name → IPv6 address.\n- **CNAME record**: name → *another name* (`api` → `my-app.onrender.com`). The other name’s IP is used.\n- **TXT record**: arbitrary text, used for domain verification and email security.',
    why:
      'Users and frontends should call `https://api.myapp.com`, not an IP or a platform’s random URL. A domain lets you move to another server or cloud by changing one record, and HTTPS certificates are issued for domain names.',
    how:
      '1. Decide where the API runs: a server with a fixed IP (VPS/EC2 Elastic IP) or a platform hostname.\n2. At your DNS provider: VPS → **A record** `api` → server IP. Platform → **CNAME** `api` → the hostname the platform shows you.\n3. In the platform, add the custom domain; it verifies the record (sometimes with an extra TXT record) and issues a certificate.\n4. Resolvers cache answers for the record’s **TTL** (time to live, e.g. 300 s). Changes are visible once caches expire, which is usually minutes and occasionally longer.',
    when:
      'Before you share the API with real clients or configure HTTPS on a VM.',
    whenNot:
      'A CNAME cannot be placed on the bare **apex** domain (`example.com`) under strict DNS rules. Use an A record, or your DNS provider’s ALIAS/ANAME/"CNAME flattening" feature, for the apex.',
    where:
      'Every production API. Common layout: `example.com` (website), `app.example.com` (frontend), `api.example.com` (FastAPI), `staging-api.example.com` (staging).',
    analogy:
      'A contacts app. You call "Mom", not the number. If Mom changes phone number, you update the contact once (DNS record) and everyone who uses "Mom" keeps reaching her.',
    explanation: [
      {
        heading: 'How a lookup works',
        body: '1. The browser asks a **resolver** (from your ISP, or 1.1.1.1/8.8.8.8) for `api.example.com`.\n2. If not cached, the resolver asks the root servers → the `.com` servers → your domain’s **authoritative nameservers** (set at the registrar).\n3. The nameserver answers with the record (e.g. A 203.0.113.10) and its TTL.\n4. The resolver caches it for the TTL and returns the IP; the browser connects.',
      },
      {
        heading: 'Registrar vs DNS provider',
        body: 'The **registrar** is where you bought the domain; it records which **nameservers** are authoritative. The DNS records themselves live at the DNS provider (often the same company, or Cloudflare/Route 53). To move DNS, change the nameservers at the registrar.',
      },
    ],
    examples: [
      {
        id: 'dns-records',
        title: 'Typical records (zone file notation)',
        language: 'text',
        code: `; name        TTL   type   value
api            300   A      203.0.113.10                 ; VPS with a fixed IP
staging-api    300   CNAME  my-api-staging.onrender.com.  ; platform hostname
www            300   CNAME  example.com.
@              300   TXT    "verification-token-from-platform"`,
        description: '`@` means the apex domain itself. Values are examples (203.0.113.0/24 is a documentation-only IP range).',
      },
      {
        id: 'dig-check',
        title: 'Checking DNS from your terminal',
        language: 'bash',
        code: `dig +short api.example.com A
dig +short staging-api.example.com CNAME
nslookup api.example.com        # Windows alternative`,
        output: `203.0.113.10
my-api-staging.onrender.com.`,
        outputNote: 'Illustrative output for the example records above; your own domain will show its real values.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Pointing an A record at an EC2 instance’s auto-assigned public IP.',
        why: 'That IP changes when the instance stops/starts, so your domain points nowhere.',
        fix: 'Use an Elastic IP, or put a load balancer in front and use a CNAME/ALIAS.',
      },
      {
        mistake: 'Setting a CNAME on the apex domain.',
        why: 'It conflicts with other required apex records (SOA/NS) and many providers reject it.',
        fix: 'Use A/AAAA or ALIAS/flattening for the apex; use CNAMEs for subdomains.',
      },
      {
        mistake: 'Lowering the TTL only after making a change.',
        why: 'Resolvers already cached the old record with the old long TTL.',
        fix: 'Lower the TTL a day before planned migrations.',
      },
    ],
    bestPractices: [
      'Use subdomains per environment (`api`, `staging-api`).',
      'Keep TTLs short (300 s) for records you might change.',
      'Enable DNSSEC and registrar lock on important domains.',
    ],
    realWorld:
      'A team moves its API from Render to Cloud Run by adding the custom domain in Cloud Run, then switching the `api` CNAME. After the 5-minute TTL most clients hit Cloud Run; the old service stays up a day to catch stragglers.',
    quiz: [
      {
        question: 'Your API runs on Render at my-api.onrender.com. Which record for api.example.com?',
        options: ['A record to 127.0.0.1', 'CNAME to my-api.onrender.com', 'TXT record with the URL', 'MX record'],
        answer: 1,
        explanation: 'Platform hostnames are targeted with CNAMEs.',
      },
      {
        question: 'What does TTL control?',
        options: ['Certificate lifetime', 'How long resolvers may cache the record', 'Request timeout', 'Token expiry'],
        answer: 1,
        explanation: 'TTL = time to live in caches.',
      },
      {
        question: 'An A record maps a name to…',
        options: ['Another name', 'An IPv4 address', 'An email server', 'A text value'],
        answer: 1,
        explanation: 'A → IPv4, AAAA → IPv6, CNAME → name.',
      },
    ],
  },
];
