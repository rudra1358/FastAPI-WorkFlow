import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm13',
  number: 13,
  title: 'Asynchronous Programming',
  shortTitle: 'Async',
  tagline: 'Serve many requests at once by never waiting idly.',
  description:
    'Most of the time a web API is **waiting** — for a database, another API, a file. *Asynchronous programming* lets one Python process use that waiting time to serve other requests. FastAPI is built on it, which is a big reason it is fast.\n\nThis module explains the ideas from zero: sync vs async, blocking vs non-blocking, `async`, `await`, coroutines and the **event loop**; then concurrency vs parallelism (and Python\'s GIL). You will see how FastAPI runs `async def` endpoints on the event loop and plain `def` endpoints in a **thread pool**, and learn exactly when to use each.\n\nThe most important lesson is backed by a **real timing experiment**: 5 concurrent requests to an `async def` endpoint that calls `time.sleep(1)` took **5.04 s**, while `asyncio.sleep(1)` took **1.01 s** and a plain `def` endpoint took **1.05 s**. Async only helps when you wait without blocking — and it never speeds up CPU-heavy work.',
  icon: 'Timer',
  color: 'sky',
  difficulty: 'intermediate',
  dependsOn: ['m02', 'm05'],
  outcomes: [
    'Explain sync vs async and blocking vs non-blocking with everyday examples',
    'Use async, await, coroutines and asyncio.gather correctly',
    'Describe what the event loop does and why one blocking call freezes it',
    'Distinguish concurrency from parallelism and explain the GIL',
    'Choose between async def and def endpoints, and use run_in_threadpool for blocking libraries',
    'Make async database queries and HTTP calls (httpx.AsyncClient)',
    'Recognise when async improves performance and when CPU-bound work needs processes or a task queue',
  ],
  groups: [
    {
      id: 'm13-foundations',
      title: 'Async foundations',
      description: 'Sync vs async, blocking, async/await, coroutines and the event loop.',
    },
    {
      id: 'm13-concurrency',
      title: 'Concurrency, parallelism & threads',
      description: 'Doing many things at once: concurrency, parallelism, the GIL and thread pools.',
    },
    {
      id: 'm13-fastapi',
      title: 'Async in FastAPI',
      description: 'async endpoints, def vs async def, async database queries and async HTTP calls.',
    },
    {
      id: 'm13-performance',
      title: 'Mistakes & performance',
      description: 'The blocking mistakes that kill performance (measured!) and when async actually helps.',
    },
  ],
  visual: {
    type: 'custom',
    title: 'Synchronous vs asynchronous request handling',
    caption: 'Watch a synchronous worker handle requests one by one while an asynchronous worker overlaps their waiting time.',
    component: 'sync-vs-async',
  },
};
export default mod;
