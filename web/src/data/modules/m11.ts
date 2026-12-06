import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm11',
  number: 11,
  title: 'Middleware and CORS',
  shortTitle: 'Middleware',
  tagline: 'Run code around every request — and let browsers safely call your API.',
  description:
    'Some jobs must happen for **every** request: logging, timing, adding security headers, catching crashes, checking the `Host` header. Writing that code inside every endpoint would be repetitive and easy to forget. **Middleware** solves this: it is a layer that wraps your whole application, sees each request on the way in and each response on the way out.\n\nIn this module you will learn how the request/response lifecycle flows through middleware layers, write middleware three ways (`@app.middleware("http")`, `BaseHTTPMiddleware`, pure ASGI), and prove with real output that the **last middleware added runs first**.\n\nThe second half covers **CORS** — the browser security rule that blocks your React app on `localhost:5173` from calling your API on `localhost:8000` until the API explicitly allows it. You will send real preflight requests with `TestClient` and read the exact response headers.\n\nWe finish with practical, production-ready middleware: request logging, `X-Process-Time` timing, error handling, `TrustedHostMiddleware`, `GZipMiddleware` and `HTTPSRedirectMiddleware`.',
  icon: 'Layers',
  color: 'lime',
  difficulty: 'intermediate',
  dependsOn: ['m05'],
  outcomes: [
    'Explain what middleware is and trace a request through every layer',
    'Write middleware with @app.middleware("http"), BaseHTTPMiddleware and a pure ASGI class',
    'Predict middleware execution order (last added = outermost = runs first)',
    'Explain the same-origin policy, preflight OPTIONS requests and why browsers block calls',
    'Configure CORSMiddleware with explicit origins, methods, headers and credentials safely',
    'Add request logging, timing, error-handling, trusted-host, GZip and HTTPS-redirect middleware',
  ],
  groups: [
    {
      id: 'm11-basics',
      title: 'Middleware fundamentals',
      description: 'What middleware is, the request/response lifecycle, three ways to write it, and the order it runs in.',
    },
    {
      id: 'm11-cors',
      title: 'CORS',
      description: 'Why browsers block cross-origin requests and how to allow exactly the right origins, methods, headers and credentials.',
    },
    {
      id: 'm11-practical',
      title: 'Practical middleware',
      description: 'Logging, timing, error handling and the built-in security/performance middleware you will use in production.',
    },
  ],
  visual: {
    type: 'custom',
    title: 'The middleware onion',
    caption: 'A request passes inward through every middleware layer to your endpoint, and the response passes back outward through the same layers in reverse.',
    component: 'middleware-onion',
  },
};
export default mod;
