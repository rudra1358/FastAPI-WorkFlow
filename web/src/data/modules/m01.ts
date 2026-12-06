import type { Module } from '../../types/content';

const mod: Module = {
  id: "m01",
  number: 1,
  title: "Understanding Backend Development",
  shortTitle: "Backend Basics",
  tagline: "What happens between clicking a button and seeing the result - explained from absolute zero.",
  description: `Before writing a single line of FastAPI you need a mental picture of **how the web works**: who the *client* is, what a *server* does, and what actually travels between them when you click a button.

This module builds that picture step by step: frontend vs backend, clients and servers, APIs and endpoints, the HTTP protocol (requests, responses, methods, status codes, headers, bodies), URLs and their parameters, JSON, and finally ports and \`localhost\` - the address of your own computer, where your first FastAPI app will run.

Everything here is **conceptual** and framework-independent. You will see real raw HTTP messages captured from a running server, and a few small Python examples you can run in the browser. FastAPI appears only as a preview - Module 3 introduces it properly.`,
  icon: "Network",
  color: "sky",
  difficulty: "beginner",
  dependsOn: [],
  outcomes: [
    "Explain the roles of frontend, backend, client and server in a web application",
    "Describe step by step what happens when a user clicks a button that loads data",
    "Read and write raw HTTP requests and responses (method, URL, headers, body, status)",
    "Pick the right HTTP method and status code for an operation",
    "Break a URL into scheme, host, port, path, query and fragment, and tell query from path parameters",
    "Read and write JSON, and explain what makes an API RESTful",
    "Explain localhost and ports, and why your dev server runs at http://127.0.0.1:8000",
  ],
  groups: [
    {
      id: "m01-foundations",
      title: "The big picture",
      description: "Frontend, backend, clients, servers and how they fit together.",
    },
    {
      id: "m01-communication",
      title: "How the pieces talk",
      description: "What happens on a button click, APIs, endpoints, REST and JSON.",
    },
    {
      id: "m01-http",
      title: "HTTP in depth",
      description: "The protocol of the web: requests, responses, methods, status codes, headers, bodies and HTTPS.",
    },
    {
      id: "m01-addresses",
      title: "URLs, parameters, ports and localhost",
      description: "How a request finds the right machine, program and resource.",
    },
  ],
  visual: {
    type: "custom",
    title: "The request-response cycle",
    caption: "User -> Frontend -> HTTP request -> Backend server -> Processing -> Response -> Frontend -> User. Press play to follow one click through the whole system.",
    component: "request-response",
  },
};

export default mod;
