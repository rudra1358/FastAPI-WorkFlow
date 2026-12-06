import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm14',
  number: 14,
  title: 'Advanced FastAPI Features',
  shortTitle: 'Advanced',
  tagline: 'Background work, real-time connections, files, caching, rate limits and integrations: the features real products need.',
  description:
    'So far your API answers a request with one JSON response and forgets about it. Real products need more: send an email *after* answering, push live updates to a browser, stream a big CSV file, serve images and HTML, page through millions of rows, protect a login form from brute-force attacks, cache slow answers, talk to other APIs and receive webhooks from payment providers.\n\nThis module is a toolbox. Each topic is one feature with a clear purpose, a practical use case and **verified, runnable code** (tested with FastAPI 0.165 and `TestClient`).\n\nYou need dependency injection (m08) and async basics (m13) first. Testing these features properly is covered next in m15, and running them in production (multiple workers, Redis, Docker) in m16 and m17.',
  icon: 'Sparkles',
  color: 'violet',
  difficulty: 'advanced',
  dependsOn: ['m08', 'm13'],
  outcomes: [
    'Run work after the response with BackgroundTasks, and know when to switch to a real task queue (Celery, ARQ, RQ)',
    'Build real-time features with WebSockets, Server-Sent Events and streaming responses',
    'Serve, upload and validate files safely; serve static assets and Jinja2 HTML templates',
    'Manage startup/shutdown resources with lifespan and app.state; customise the OpenAPI docs; version an API',
    'Implement pagination (offset and cursor), filtering, safe sorting, rate limiting and caching (in-memory, HTTP headers, Redis)',
    'Integrate external APIs, verify webhook signatures, send emails, schedule jobs and expose GraphQL',
  ],
  groups: [
    {
      id: 'm14-background',
      title: 'Background & long-running work',
      description: 'Do work after the response, run long jobs with status polling, task queues, scheduled jobs and sending emails.',
    },
    {
      id: 'm14-realtime',
      title: 'Real-time & streaming',
      description: 'WebSockets for two-way chat, streaming responses for big or slow output, Server-Sent Events for live updates.',
    },
    {
      id: 'm14-files',
      title: 'Files, static assets & HTML',
      description: 'Send files, accept uploads safely, serve CSS/JS/images and render HTML pages with Jinja2.',
    },
    {
      id: 'm14-app',
      title: 'Lifecycle, docs & versioning',
      description: 'Startup and shutdown with lifespan, shared resources on app.state, custom OpenAPI docs and API versions.',
    },
    {
      id: 'm14-data',
      title: 'Data patterns & performance',
      description: 'Pagination, filtering, sorting, rate limiting, caching and Redis.',
    },
    {
      id: 'm14-integrations',
      title: 'Integrations',
      description: 'Call other APIs reliably, receive signed webhooks and offer a GraphQL endpoint.',
    },
  ],
  visual: {
    type: 'pipeline',
    title: 'Where the advanced features sit around a request',
    caption: 'A request flows left to right. Each stage shows which advanced feature acts there.',
    stages: [
      {
        id: 'startup',
        label: 'Startup (lifespan)',
        icon: 'Power',
        color: 'violet',
        detail: 'Before any request: the lifespan function opens shared resources (HTTP client, Redis pool, ML model, scheduler) and stores them on app.state.',
        output: 'app.state.http, app.state.redis',
      },
      {
        id: 'guard',
        label: 'Guard',
        icon: 'Shield',
        color: 'rose',
        detail: 'Rate limiting rejects abusive clients with 429. Webhook endpoints verify an HMAC signature before trusting the body.',
        output: '429 Too Many Requests',
      },
      {
        id: 'cache',
        label: 'Cache',
        icon: 'Zap',
        color: 'amber',
        detail: 'Check an in-memory or Redis cache first; answer 304 Not Modified if the client already has the latest version (ETag).',
        output: 'cache HIT / MISS',
      },
      {
        id: 'handler',
        label: 'Handler',
        icon: 'Cpu',
        color: 'sky',
        detail: 'Your endpoint: pagination, filtering and sorting of data, calls to external APIs, file uploads, GraphQL resolvers.',
        output: 'Page[Product]',
      },
      {
        id: 'respond',
        label: 'Response style',
        icon: 'Send',
        color: 'emerald',
        detail: 'Plain JSON, a FileResponse, a StreamingResponse, Server-Sent Events, a Jinja2 HTML page, or an upgraded WebSocket connection.',
        output: 'JSON / file / stream / HTML',
      },
      {
        id: 'after',
        label: 'After the response',
        icon: 'Clock',
        color: 'teal',
        detail: 'BackgroundTasks run small jobs (send an email); bigger jobs go to a task queue such as Celery; a scheduler runs periodic jobs.',
        output: 'email sent, job done',
      },
    ],
  },
};

export default mod;
