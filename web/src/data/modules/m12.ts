import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm12',
  number: 12,
  title: 'Error Handling and Exceptions',
  shortTitle: 'Errors',
  tagline: 'Turn every failure into a clear, safe, consistent HTTP response.',
  description:
    'Things go wrong in every real API: a user asks for an order that does not exist, sends a negative quantity, forgets their token, or your own code has a bug. How your API **reports** these problems decides whether frontend developers can handle them — and whether attackers learn secrets from your stack traces.\n\nThis module starts with Python exceptions and `HTTPException`, then shows how to create your own exception classes, register **exception handlers**, customise the default **422 validation error**, and add a **catch-all handler** that hides internal details. You will learn exactly when to answer 400, 401, 403, 404, 422 or 500.\n\nFinally you will design a consistent **error envelope** (and meet the RFC 9457 "problem details" standard), log errors properly with `logger.exception`, and learn to read tracebacks and debug FastAPI apps. Every handler in this module was run with `TestClient` and shows real output.',
  icon: 'AlertTriangle',
  color: 'rose',
  difficulty: 'intermediate',
  dependsOn: ['m05', 'm06'],
  outcomes: [
    'Raise HTTPException with the right status code, detail and headers',
    'Create custom exception classes and convert them to responses with @app.exception_handler',
    'Customise the default 422 RequestValidationError response',
    'Choose correctly between 400, 401, 403, 404, 422 and 500',
    'Add a global handler that logs the full error but never leaks internals to clients',
    'Design a consistent error envelope (or RFC 9457 problem details) and debug failures from tracebacks',
  ],
  groups: [
    {
      id: 'm12-basics',
      title: 'Exceptions & status codes',
      description: 'What exceptions are, HTTPException, and which status code to use for which problem.',
    },
    {
      id: 'm12-handlers',
      title: 'Exception handlers',
      description: 'Custom exceptions, @app.exception_handler, validation errors and the global catch-all.',
    },
    {
      id: 'm12-production',
      title: 'Production error handling',
      description: 'Consistent error bodies, logging errors and debugging techniques.',
    },
  ],
  visual: {
    type: 'custom',
    title: 'How an error travels through FastAPI',
    caption: 'Follow an exception from the line that raised it, through the matching exception handler, to the JSON response the client receives.',
    component: 'error-flow',
  },
};
export default mod;
