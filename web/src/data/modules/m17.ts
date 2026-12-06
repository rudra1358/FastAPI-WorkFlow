import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm17',
  number: 17,
  title: 'Industry-Level Architecture',
  shortTitle: 'Architecture',
  tagline: 'How real backend systems are organised, scaled and kept reliable, and how to choose the right amount of complexity.',
  description:
    '**Architecture** is the big-picture shape of a system: how the code is split into parts, how those parts talk, where data lives, and how the whole thing survives traffic spikes and failures.\n\nThis module has two halves. First, **inside one codebase**: monoliths and modular monoliths, layered and clean architecture, the repository pattern, the service layer and DTOs, all shown with verified FastAPI + SQLAlchemy code. Second, **across many machines**: environments, request IDs and observability, distributed-systems basics, message queues, Redis, database scaling, load balancers, API gateways, retries, circuit breakers and idempotency, finishing with a worked system-design example.\n\n> Honest advice that runs through every topic: **complexity has a cost**. A student or early-stage project should start as a well-structured (modular) monolith on one server. Microservices, sharding and Kafka solve problems of large teams and huge traffic, and they create new problems of their own.\n\nYou should have finished deployment (m16) and databases (m09) first.',
  icon: 'Building2',
  color: 'indigo',
  difficulty: 'industry',
  dependsOn: ['m16', 'm09'],
  outcomes: [
    'Compare monolith, modular monolith and microservices and justify which one a given team should use',
    'Structure a FastAPI codebase in layers with a repository, a service layer and separate request/response DTOs',
    'Design per-environment configuration (dev/test/staging/prod) with safety checks',
    'Trace a request across services with request IDs, structured logs, metrics and OpenTelemetry traces',
    'Explain network failures, CAP and eventual consistency, and use queues, Redis, retries, circuit breakers and idempotency keys correctly',
    'Scale a system: indexes, read replicas, partitioning, sharding, load balancers, API gateways and stateless horizontal scaling',
    'Work through a small system design (URL shortener) from requirements to scaling plan',
  ],
  groups: [
    {
      id: 'm17-styles',
      title: 'Architecture styles',
      description: 'Monolith, modular monolith and microservices: what they are and when each one makes sense.',
    },
    {
      id: 'm17-code',
      title: 'Organising the code',
      description: 'Layers, clean architecture, repositories, services and DTOs inside one FastAPI project.',
    },
    {
      id: 'm17-environments',
      title: 'Environments & observability',
      description: 'Per-environment settings, dev/staging/prod separation, request IDs, logs, metrics and traces.',
    },
    {
      id: 'm17-distributed',
      title: 'Distributed systems & reliability',
      description: 'Network failures, consistency, queues, Redis, retries, circuit breakers and idempotency.',
    },
    {
      id: 'm17-scale',
      title: 'Scaling & system design',
      description: 'Horizontal scaling, load balancing, database scaling, API gateways and a worked design.',
    },
  ],
  visual: {
    type: 'pipeline',
    title: 'A typical production request path',
    caption: 'Most real backends are some version of this chain. Each stage is a topic in this module.',
    stages: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky', detail: 'Browser, mobile app or another service sends an HTTPS request.' },
      { id: 'lb', label: 'Load balancer / gateway', icon: 'Shuffle', color: 'violet', detail: 'Terminates HTTPS, checks auth and rate limits, adds a request ID and picks a healthy API instance.', output: 'X-Request-ID: 9f2c…' },
      { id: 'api', label: 'FastAPI instances', icon: 'Server', color: 'emerald', detail: 'Several identical, stateless copies. Inside each: router → service layer → repository.' },
      { id: 'cache', label: 'Redis', icon: 'Zap', color: 'rose', detail: 'Cache for hot reads, rate-limit counters, sessions and simple queues.' },
      { id: 'db', label: 'PostgreSQL', icon: 'Database', color: 'orange', detail: 'Primary for writes, read replicas for heavy reads, indexes on hot columns.' },
      { id: 'queue', label: 'Queue + workers', icon: 'Inbox', color: 'amber', detail: 'Slow or follow-up work (emails, reports, ML jobs) is published to a queue and processed by workers.' },
      { id: 'obs', label: 'Observability', icon: 'Activity', color: 'cyan', detail: 'Logs, metrics and traces from every stage, linked by the request ID.' },
    ],
  },
};

export default mod;
