import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm05',
  number: 5,
  title: 'Routing and API Endpoints',
  shortTitle: 'Routing',
  tagline: 'Map URLs and HTTP methods to Python functions — and control exactly what goes in and comes out.',
  description:
    'This is where you start building real APIs. **Routing** is how FastAPI decides which of your functions handles an incoming request, based on the URL path and the HTTP method.\n\nYou will build endpoints for every common method (**GET, POST, PUT, PATCH, DELETE**), receive data from every part of a request (**path, query string, JSON body, headers, cookies, forms and files**), validate it with `Query()` / `Path()` and `Annotated`, and shape responses with **response models, status codes and custom response classes**.\n\nEvery topic follows the same pattern: concept → why it exists → when to use it → syntax → a working example → the exact request → the real response → common mistakes. Module 6 then goes deep into Pydantic models, and Module 7 shows how to split these routes across files.',
  icon: 'Route',
  color: 'indigo',
  difficulty: 'beginner',
  dependsOn: ['m04'],
  outcomes: [
    'Build GET, POST, PUT, PATCH and DELETE endpoints with correct status codes',
    'Explain how FastAPI matches routes and why route order matters',
    'Receive path, query, body, header, cookie, form and file data with validation',
    'Predict whether a function parameter is read from the path, query string or body',
    'Filter and document output with response models',
    'Return JSON, HTML, plain text and redirects, and set headers and cookies',
  ],
  groups: [
    { id: 'm05-basics', title: 'Routes & HTTP methods', description: 'What routing is, endpoints, the five main HTTP methods, and route order.' },
    { id: 'm05-params', title: 'Parameters & bodies', description: 'Path, query and body parameters, defaults, optional values, validation, and mixing them.' },
    { id: 'm05-responses', title: 'Responses, headers & cookies', description: 'Response models, status codes, custom response classes, headers and cookies.' },
    { id: 'm05-files', title: 'Forms & file uploads', description: 'HTML form data, single and multiple file uploads.' },
  ],
  visual: {
    type: 'custom',
    title: 'How FastAPI matches a route',
    caption: 'The router checks each route in order: path pattern first, then HTTP method, then parameter validation.',
    component: 'route-matching',
  },
};

export default mod;
