import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "button-click-journey",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "What Happens When You Click a Button?",
    summary: "Follow one click on \"Save\" all the way from the browser to the database and back, step by step - the single most useful mental model in web development.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["client-server-architecture"],
    related: ["frontend-backend-communication", "http-request", "http-response", "localhost-and-ports"],
    keywords: ["button click", "request lifecycle", "DNS", "TCP", "TLS", "fetch", "round trip", "what happens when"],
    learningObjectives: [
      "Describe every stage of a button click's journey in order",
      "Identify which parts run in the browser, on the network and on the server",
      "Relate each stage to the topics of this course",
    ],
    what: "When you click a button like **Add book** on a website, a chain of events runs in less than a second: JavaScript builds an HTTP request, the network delivers it to a server, the backend validates it and saves data, and a response travels back so the page can update. Knowing this chain lets you find *where* something broke.",
    why: "Every bug report sounds the same: \"I clicked the button and nothing happened.\" Was the request never sent? Blocked by CORS? Rejected with 422? Crashed with 500? Slow in the database? The journey tells you where to look - browser dev tools, server logs, or the database.",
    how: `1. **Event** - the browser detects the click and runs the JavaScript handler.
2. **Build request** - JavaScript collects the form data, converts it to JSON and calls \`fetch()\`.
3. **Find the server** - DNS turns the domain name (api.example.com) into an IP address.
4. **Connect** - a TCP connection is opened to that IP and port; for HTTPS a TLS handshake encrypts it.
5. **Send** - the HTTP request (method, path, headers, JSON body) travels to the server.
6. **Server receives** - Uvicorn reads the bytes and hands a request object to FastAPI.
7. **Route + validate** - FastAPI finds the matching endpoint and validates the JSON with Pydantic (bad data -> 422).
8. **Business logic** - your function runs: checks permissions, talks to the database.
9. **Database** - the row is inserted and an id is returned.
10. **Response** - FastAPI serialises the result to JSON with a status code (201 Created).
11. **Back to the browser** - the response travels back over the same connection.
12. **Update the page** - JavaScript reads the JSON and updates the screen; the user sees the new book.`,
    when: "Use this model whenever you debug, design an endpoint, or explain a performance problem (which step is slow?).",
    where: "Browser DevTools -> Network tab shows steps 2-5 and 11 for every request (method, URL, status, timing, request and response bodies). Uvicorn's log shows steps 6-10 from the server side.",
    analogy: "Ordering at a restaurant with a tablet: you tap \"order pasta\" (click), the tablet sends the order slip (request) to the kitchen (server), the chef checks it is on the menu (validation), cooks it using the pantry (database), and a waiter brings the dish back (response) to your table, where you see it (page update).",
    explanation: [
      {
        heading: "Where each step lives",
        body: "- **Browser:** event, building the request, updating the page.\n- **Network:** DNS, TCP/TLS connection, transporting bytes.\n- **Server:** Uvicorn (HTTP parsing), FastAPI (routing, validation, serialisation), your code, the database.",
      },
      {
        heading: "What can go wrong at each step",
        body: `- JavaScript error -> no request at all (check the browser console).
- DNS / connection failure -> "Failed to fetch" (server down, wrong URL or port).
- CORS blocked -> the browser refuses to give the response to JavaScript (Module 11).
- 422 -> the JSON did not match the expected shape.
- 401/403 -> not logged in / not allowed.
- 500 -> a bug or crash in backend code (check server logs).
- Slow -> often the database step.`,
      },
      {
        heading: "How long does it take?",
        body: "On a typical connection: DNS and connection setup a few to tens of milliseconds (reused after the first request), the server work anywhere from 1 ms to hundreds of milliseconds, and the network round trip 10-100 ms depending on distance. Users notice delays above ~100-200 ms.",
      },
    ],
    visual: {
      type: "sequence",
      title: "One click on \"Add book\", step by step",
      caption: "Step through to see what each component does and what data moves between them.",
      actors: [
        {
          id: "user",
          label: "User",
          icon: "User",
          color: "pink",
        },
        {
          id: "browser",
          label: "Browser + JavaScript",
          icon: "Globe",
          color: "sky",
        },
        {
          id: "dns",
          label: "DNS",
          icon: "Search",
          color: "slate",
        },
        {
          id: "server",
          label: "Uvicorn + FastAPI",
          icon: "Server",
          color: "emerald",
        },
        {
          id: "db",
          label: "Database",
          icon: "Database",
          color: "orange",
        },
      ],
      steps: [
        {
          from: "user",
          to: "browser",
          label: "click \"Add book\"",
          detail: "The browser fires a click event. The JavaScript handler attached to the button starts running.",
        },
        {
          from: "browser",
          to: "browser",
          label: "build JSON + fetch()",
          detail: "JavaScript reads the form input and builds a JSON body. It calls fetch() with method POST and the URL of the API endpoint.",
          payload: "{\"title\": \"Neuromancer\"}",
        },
        {
          from: "browser",
          to: "dns",
          label: "where is api.books.com?",
          detail: "Computers connect to IP addresses, not names. The browser asks DNS to translate the domain (cached after the first time). For localhost this step is skipped - it always means 127.0.0.1.",
        },
        {
          from: "dns",
          to: "browser",
          label: "203.0.113.10",
          detail: "DNS answers with the server's IP address.",
        },
        {
          from: "browser",
          to: "server",
          label: "TCP connect (+ TLS for HTTPS)",
          detail: "The browser opens a connection to IP:port (443 for HTTPS). With HTTPS, a TLS handshake verifies the server's certificate and sets up encryption.",
        },
        {
          from: "browser",
          to: "server",
          label: "POST /books",
          detail: "The HTTP request is sent: request line, headers (Content-Type, Content-Length, maybe Authorization) and the JSON body.",
          payload: `POST /books HTTP/1.1
Host: api.books.com
Content-Type: application/json

{"title": "Neuromancer"}`,
        },
        {
          from: "server",
          to: "server",
          label: "route + validate",
          detail: "Uvicorn parses the bytes; FastAPI matches POST /books to create_book() and validates the body against the BookIn model. Invalid data would stop here with 422.",
        },
        {
          from: "server",
          to: "db",
          label: "INSERT INTO books ...",
          detail: "Your function runs the business logic and asks the database to store the new book.",
        },
        {
          from: "db",
          to: "server",
          label: "new id = 2",
          detail: "The database confirms the insert and returns the generated id.",
        },
        {
          from: "server",
          to: "browser",
          label: "201 Created",
          detail: "FastAPI converts the returned dict to JSON and sends the response with status 201 and a Content-Type header.",
          payload: `HTTP/1.1 201 Created
content-type: application/json

{"id":2,"title":"Neuromancer"}`,
        },
        {
          from: "browser",
          to: "user",
          label: "page shows the new book",
          detail: "JavaScript checks the status, parses the JSON and updates the list on screen - without reloading the page.",
        },
      ],
    },
    examples: [
      {
        id: "click-raw-exchange",
        title: "The actual bytes of the click's request and response",
        language: "http",
        description: "This is the raw HTTP request a browser sends for the click above (simplified: real browsers add more headers such as User-Agent and Origin), and the real raw response from the demo backend.",
        code: `POST /books HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json
Content-Length: 24
Connection: close

{"title": "Neuromancer"}`,
        output: `HTTP/1.1 201 Created
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 30
content-type: application/json
connection: close

{"id":2,"title":"Neuromancer"}`,
        outputNote: "Real response captured by sending this exact request to the demo backend over a socket. The date will differ.",
        lineByLine: [
          {
            lines: "1",
            text: "Request line: method POST, path /books, protocol version.",
          },
          {
            lines: "2-5",
            text: "Headers: which host, that the body is JSON, how many bytes it has, and that the connection can close afterwards.",
          },
          {
            lines: "6",
            text: "An empty line separates headers from the body.",
          },
          {
            lines: "7",
            text: "The JSON body with the new book's data.",
          },
        ],
        executionSteps: [
          "Uvicorn reads the request line and headers, then exactly Content-Length (24) bytes of body.",
          "FastAPI matches POST /books to create_book().",
          "Pydantic parses the JSON and validates that title is a string.",
          "The function stores the book with the next id (2) and returns it.",
          "FastAPI sends 201 Created with the JSON body and headers.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Debugging only in the frontend code.",
        why: "The problem may be on the network or server.",
        fix: "Open DevTools -> Network: check the request was sent, its status code and its response body; then check the server log.",
      },
      {
        mistake: "Assuming a click always reaches the server.",
        why: "JavaScript errors, CORS or a wrong URL can stop it early.",
        fix: "Look for the request in the Network tab first.",
      },
    ],
    bestPractices: [
      "Keep the browser's Network tab open while developing.",
      "Return clear status codes and error messages so the frontend can show useful feedback.",
      "Log each request on the server (Uvicorn does this by default).",
    ],
    realWorld: "A user reports that \"Save profile\" does nothing. DevTools shows the request returned 422 with `\"loc\": [\"body\", \"birth_date\"]`: the frontend sent dates as \"05/12/1990\" while the API expects \"1990-12-05\". Knowing the journey turned a vague complaint into a one-line fix.",
    quiz: [
      {
        question: "Which step turns a domain name into an IP address?",
        options: ["TLS", "DNS", "JSON parsing", "Routing"],
        answer: 1,
        explanation: "DNS (Domain Name System) resolves names to IP addresses.",
      },
      {
        question: "The click's request reached the server, but the JSON had a wrong field type. What does FastAPI return?",
        options: ["200", "404", "422", "500"],
        answer: 2,
        explanation: "FastAPI validates the body before calling your function and returns 422 for invalid data.",
      },
      {
        question: "Where can you see the request method, URL, status and response body of each click?",
        options: ["In the database", "In the browser DevTools Network tab", "In the HTML source", "In pip list"],
        answer: 1,
        explanation: "The Network tab records every HTTP request the page makes.",
      },
      {
        question: "Which component converts your function's return value into JSON?",
        options: ["The browser", "DNS", "FastAPI", "The database"],
        answer: 2,
        explanation: "FastAPI serialises return values into a JSON response.",
      },
    ],
  },
  {
    id: "frontend-backend-communication",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "How Frontend and Backend Communicate",
    summary: "Frontends and backends talk by exchanging HTTP requests and responses, almost always carrying JSON - here is what that looks like from JavaScript.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["button-click-journey"],
    related: ["what-is-json", "what-is-an-api", "http-headers"],
    keywords: ["fetch", "AJAX", "JSON", "API call", "CORS", "axios", "SPA", "request-response"],
    learningObjectives: [
      "Explain that frontend and backend communicate only through HTTP messages",
      "Read a JavaScript fetch call and identify method, URL, headers and body",
      "Know what CORS is at a high level and why it appears",
    ],
    what: "The frontend and the backend are separate programs, often on different machines and written in different languages. They communicate in exactly one way: the frontend sends **HTTP requests** to the backend's **API**, and the backend sends **HTTP responses** back. The data inside is usually **JSON**, which both JavaScript and Python understand.",
    why: "Because they only share a contract - URLs, methods, JSON shapes and status codes - each side can be built, deployed and changed independently. A React frontend, an iOS app and a partner's script can all use the same FastAPI backend.",
    how: `1. JavaScript calls \`fetch(url, { method, headers, body })\`.
2. The browser sends the HTTP request.
3. The backend answers with a status code, headers and a JSON body.
4. JavaScript checks \`response.status\` (or \`response.ok\`) and parses the body with \`await response.json()\`.
5. The page is updated with the data.`,
    when: "Every dynamic operation in a modern web app - loading lists, saving forms, logging in, searching - is a request to the backend.",
    whenNot: "Do not send secrets or business rules to the frontend \"to save a request\". And not everything has to be JSON: file downloads, images and HTML pages are sent with other content types.",
    where: "React/Vue/Angular apps calling `/api/...` endpoints, mobile apps calling the same API, Swagger UI calling your FastAPI app from the browser.",
    analogy: "Two colleagues in different countries who only communicate by letters written in a shared language (JSON) using a standard envelope format (HTTP). Each can reorganise their own office freely as long as the letters keep the same format.",
    explanation: [
      {
        heading: "The contract",
        body: `Both sides must agree on:
- the **URL and method** (\`POST /books\`),
- the **request body** shape (\`{"title": string}\`),
- the **response** shape and **status codes** (\`201\` + \`{"id": int, "title": string}\`, \`422\` on bad input).

FastAPI publishes this contract automatically as OpenAPI at \`/openapi.json\` and as interactive docs at \`/docs\`.`,
      },
      {
        heading: "CORS in one paragraph",
        body: "Browsers protect users by blocking JavaScript on site A (e.g. `http://localhost:5173`) from reading responses from site B (`http://localhost:8000`) unless B explicitly allows it with CORS headers such as `Access-Control-Allow-Origin`. This is a browser rule - curl and Python are not affected. You will enable it in FastAPI with `CORSMiddleware` (Module 11).",
      },
      {
        heading: "Same data, two languages",
        body: `\`\`\`text
JavaScript object        JSON text                     Python dict
{id: 2, ok: true}   <->  {"id": 2, "ok": true}   <->  {"id": 2, "ok": True}
\`\`\`
JSON is the neutral format in the middle.`,
      },
    ],
    visual: {
      type: "custom",
      title: "The request-response cycle",
      caption: "User -> Frontend -> HTTP request -> Backend -> Processing -> Response -> Frontend -> User.",
      component: "request-response",
    },
    examples: [
      {
        id: "fetch-post-get",
        title: "Calling the backend from JavaScript with fetch",
        language: "javascript",
        filename: "fetch_demo.mjs",
        description: "Create a book with POST, read the status, headers and JSON body, then request a book that does not exist.",
        code: `const API = "http://127.0.0.1:8000";

// 1. Send a POST request with a JSON body
const response = await fetch(\`\${API}/books\`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Project Hail Mary" }),
});

// 2. Inspect the response
console.log(response.status, response.statusText);
console.log(response.headers.get("content-type"));
const book = await response.json();   // parse the JSON text into a JS object
console.log(book);

// 3. A request that fails
const missing = await fetch(\`\${API}/books/999\`);
console.log(missing.status, await missing.json());`,
        run: "node fetch_demo.mjs",
        output: `201 Created
application/json
{ id: 2, title: 'Project Hail Mary' }
404 { detail: 'Book not found' }`,
        outputNote: "Real output from Node.js 22 (fetch works the same in browsers) against the demo backend from \"What Is Backend Development?\" (captured on port 8765).",
        lineByLine: [
          {
            lines: "4-8",
            text: "fetch() with method, a Content-Type header and a JSON string body - `JSON.stringify` converts the JS object to JSON text.",
          },
          {
            lines: "11-12",
            text: "The status code/text and a response header.",
          },
          {
            lines: "13",
            text: "`response.json()` parses the JSON body into a JavaScript object.",
          },
          {
            lines: "17-18",
            text: "A 404 is still a normal response: fetch does not throw, so always check the status.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting `Content-Type: application/json` when sending JSON.",
        why: "The backend may not parse the body as JSON and returns 422.",
        fix: "Always send the header together with `JSON.stringify(body)`.",
      },
      {
        mistake: "Assuming fetch throws on 404/500.",
        why: "fetch only throws on network failures; HTTP errors are normal responses.",
        fix: "Check `response.ok` or `response.status`.",
      },
      {
        mistake: "Blaming the backend for a CORS error.",
        why: "The request often succeeded; the browser just refused to show the response to JavaScript.",
        fix: "Configure CORS on the backend for your frontend's origin.",
      },
    ],
    bestPractices: [
      "Agree on the API contract first; use FastAPI's /docs as shared documentation.",
      "Always check status codes on the frontend.",
      "Keep request/response JSON shapes small and consistent.",
    ],
    realWorld: "A React dashboard developed at `http://localhost:5173` calls a FastAPI backend at `http://localhost:8000/api/stats`. The backend enables CORS for the dashboard's origin, and both teams use `/docs` as the single source of truth for the API.",
    quiz: [
      {
        question: "Which format do frontends and backends most commonly exchange?",
        options: ["Python pickle", "JSON", "Excel", "SQL"],
        answer: 1,
        explanation: "JSON is language-neutral and native to JavaScript.",
      },
      {
        question: "fetch() returns a response with status 404. What happens?",
        options: [
          "fetch throws an exception",
          "The response is returned normally; you must check the status",
          "The browser reloads",
          "The backend restarts",
        ],
        answer: 1,
        explanation: "HTTP error statuses are normal responses for fetch.",
      },
      {
        question: "CORS restrictions are enforced by...",
        options: ["The database", "The browser", "curl", "Python"],
        answer: 1,
        explanation: "CORS is a browser security policy; non-browser clients ignore it.",
      },
    ],
  },
  {
    id: "what-is-an-api",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "What Is an API?",
    summary: "An API is a contract for how programs talk to each other; a web API exposes that contract over HTTP so any client can use your backend.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["what-is-backend"],
    related: ["what-is-an-endpoint", "rest-api", "what-is-json"],
    keywords: ["API", "application programming interface", "web API", "contract", "interface", "OpenAPI", "documentation"],
    learningObjectives: [
      "Define API in general and web API in particular",
      "Explain why an API hides internal details",
      "Recognise an API's contract: operations, inputs, outputs and errors",
    ],
    what: `**API** stands for **Application Programming Interface**: a defined set of operations one program offers to others, with clear inputs, outputs and errors - *without* exposing how it works inside.

- A Python library has an API: the functions you can call (\`statistics.mean(...)\`).
- A **web API** offers operations over **HTTP**: you send a request to a URL and get a response, usually JSON. This is what FastAPI builds - the "API" in its name.`,
    why: "APIs let programs cooperate without knowing each other's internals. Your frontend does not need to know you use PostgreSQL; a weather app does not need to know how forecasts are computed. As long as the contract stays the same, either side can change freely.",
    how: `1. The provider defines operations ("get a book", "create an order") and documents them.
2. Each operation has an address (endpoint), accepted inputs and possible outputs/errors.
3. Clients call the operations following the contract.
4. The provider can rewrite its internals at any time without breaking clients - as long as the contract is kept.`,
    when: "Build a web API whenever other programs (your frontend, mobile apps, partners, other services, ML consumers) need to use your system's data or functionality.",
    whenNot: "An API is not a database dump: do not expose every table and field \"just in case\". Expose only the operations clients need, and never internal or secret fields.",
    where: "Your FastAPI backend's endpoints; public APIs like GitHub, Stripe or OpenWeather; internal microservices calling each other; ML model-serving APIs returning predictions.",
    analogy: "A restaurant menu. It lists what you can order (operations), what you must specify (inputs: size, sauce) and what you get (outputs). You do not need to know the recipe or enter the kitchen.",
    explanation: [
      {
        heading: "Library API vs web API",
        body: `- **Library API:** you call functions in the same program: \`statistics.mean(scores)\`.
- **Web API:** you call operations over the network: \`GET /api/greeting?name=Ada\` -> \`{"message": "Hello, Ada!"}\`.

Same idea - a documented contract - but the web API works across machines and programming languages.`,
      },
      {
        heading: "Parts of a web API contract",
        body: `- endpoints (URL + HTTP method),
- request inputs (path/query parameters, headers, JSON body),
- response outputs (JSON shape, status codes),
- authentication rules,
- error format.

FastAPI writes this contract for you as an **OpenAPI** document and shows it at \`/docs\`.`,
      },
      {
        heading: "API styles",
        body: "**REST** (resources + HTTP methods - this course's focus), **GraphQL** (one endpoint, client describes the data it wants), **gRPC** (binary, high-performance service-to-service) and **WebSockets** (real-time, two-way).",
      },
    ],
    examples: [
      {
        id: "api-library-analogy",
        title: "Every library has an API",
        language: "python",
        filename: "api_concept.py",
        description: "Use the API of Python's statistics module: documented functions, documented results, documented errors - and no need to read its source code.",
        code: `import statistics

# The "API" of the statistics module: documented functions you can call
# without knowing (or caring) how they work inside.
scores = [72, 85, 90, 66, 85]
print("mean  :", statistics.mean(scores))
print("median:", statistics.median(scores))
print("mode  :", statistics.mode(scores))

# Calling it wrongly gives a clear, documented error - part of the contract too
try:
    statistics.mean([])
except statistics.StatisticsError as e:
    print("error :", e)`,
        output: `mean  : 79.6
median: 85
mode  : 85
error : mean requires at least one data point`,
        runnable: true,
        lineByLine: [
          {
            lines: "5-8",
            text: "Three operations of the module's API, each with a clear input (a list of numbers) and output.",
          },
          {
            lines: "11-14",
            text: "Errors are part of the contract: an empty list raises a documented StatisticsError.",
          },
        ],
      },
      {
        id: "api-web-greeting",
        title: "A web API with one operation (FastAPI preview)",
        language: "python",
        filename: "main.py",
        description: "The same idea over HTTP. The contract: `GET /api/greeting` with an optional `name` query parameter returns a JSON message.",
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/api/greeting")
def greeting(name: str = "world"):
    return {"message": f"Hello, {name}!"}`,
        run: "fastapi dev main.py",
        request: `GET /api/greeting?name=Ada
GET /api/greeting`,
        output: `200 application/json {'message': 'Hello, Ada!'}
{'message': 'Hello, world!'}`,
        outputNote: "Real results from FastAPI's TestClient: status code, content type and parsed JSON for the first call, parsed JSON for the second.",
        lineByLine: [
          {
            lines: "6",
            text: "The endpoint: method GET, path /api/greeting.",
          },
          {
            lines: "7",
            text: "Input: an optional text parameter `name` (default \"world\").",
          },
          {
            lines: "8",
            text: "Output: a JSON object with a message.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Changing the response shape without warning clients.",
        why: "Frontends and partners break - the contract was broken.",
        fix: "Keep contracts stable; add fields instead of renaming/removing, and version the API for breaking changes.",
      },
      {
        mistake: "Thinking \"API\" only means web APIs.",
        why: "Every library, OS and service exposes an API.",
        fix: "Think \"interface + contract\"; web APIs are one kind.",
      },
    ],
    bestPractices: [
      "Design the API around what clients need, not around your database tables.",
      "Document it (FastAPI does this automatically) and keep it consistent.",
      "Treat API changes as contract changes.",
    ],
    realWorld: "A ride-sharing company exposes one internal API for pricing. The rider app, the driver app and the finance reports all call `POST /prices/estimate`. When the data-science team switches to a new ML pricing model, no client changes - the contract stayed the same.",
    quiz: [
      {
        question: "What does API stand for?",
        options: [
          "Automatic Python Integration",
          "Application Programming Interface",
          "Advanced Protocol Internet",
          "App Page Index",
        ],
        answer: 1,
        explanation: "Application Programming Interface.",
      },
      {
        question: "What is the main benefit of an API contract?",
        options: [
          "It makes code run faster",
          "Clients can use a system without knowing its internals",
          "It replaces the database",
          "It removes the need for HTTP",
        ],
        answer: 1,
        explanation: "The contract hides implementation details so both sides can evolve independently.",
      },
      {
        question: "Where does FastAPI publish your API's contract automatically?",
        options: ["In requirements.txt", "As OpenAPI at /openapi.json and docs at /docs", "In the database", "Nowhere"],
        answer: 1,
        explanation: "FastAPI generates an OpenAPI schema and interactive documentation.",
      },
    ],
  },
  {
    id: "what-is-an-endpoint",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "What Is an Endpoint?",
    summary: "An endpoint is one specific operation of an API: a URL path combined with an HTTP method, like GET /products/{id}.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 10,
    prerequisites: ["what-is-an-api", "what-is-a-url"],
    related: ["http-methods", "rest-api", "url-parameters-concept"],
    keywords: ["endpoint", "route", "path operation", "URL", "method + path", "handler"],
    learningObjectives: [
      "Define an endpoint as method + path",
      "Explain why the same path can be several endpoints",
      "Map endpoints to handler functions in a FastAPI app",
    ],
    what: `An **endpoint** is a single operation your API offers, identified by **an HTTP method plus a URL path**:
- \`GET /products\` - list products
- \`GET /products/{product_id}\` - read one product
- \`POST /products\` - create a product

\`/products\` appears twice, but \`GET /products\` and \`POST /products\` are **different endpoints**. In FastAPI each endpoint is connected to one Python function, called a *handler* (FastAPI's docs call the pair a *path operation*).`,
    why: "Endpoints are the vocabulary of your API. Clients need exact, predictable addresses for each operation, and you need a clear place in your code where each operation is handled.",
    how: `1. A request arrives with a method and a path, e.g. \`GET /products/7\`.
2. The framework compares it against all registered endpoints (in FastAPI: in the order you defined them).
3. \`{product_id}\` in a pattern matches the varying part, so \`/products/7\` matches \`/products/{product_id}\`.
4. The matching handler is called; no match gives **404 Not Found**, a matching path with the wrong method gives **405 Method Not Allowed**.`,
    when: "Create one endpoint per distinct operation a client needs.",
    whenNot: "Do not create endpoints named after actions with verbs for every little thing (`/getProduct`, `/createProduct`, `/deleteProduct`) - use one resource path with different methods (see REST APIs).",
    where: "Every `@app.get(...)`, `@app.post(...)` etc. in FastAPI defines an endpoint. They are listed at `/docs`.",
    analogy: "In a big office building (the API), each endpoint is a specific counter with a sign: \"Counter 3 - collect parcels\" (GET /parcels/{id}), \"Counter 4 - send parcels\" (POST /parcels). Same building, different services.",
    explanation: [
      {
        heading: "Endpoint vs URL vs route",
        body: "- **URL** - the full address: `https://api.shop.com/products/7?currency=EUR`.\n- **Path** - just `/products/7`.\n- **Route / endpoint** - the pattern + method your code registers: `GET /products/{product_id}`. Many URLs match one route.",
      },
      {
        heading: "404 vs 405",
        body: "- **404 Not Found** - no endpoint has this path (or the specific item does not exist).\n- **405 Method Not Allowed** - the path exists, but not with this method (e.g. `DELETE /books/1` when only GET is defined). The response includes an `Allow` header listing permitted methods.",
      },
    ],
    examples: [
      {
        id: "endpoints-list",
        title: "Three endpoints and how FastAPI sees them",
        language: "python",
        filename: "main.py",
        description: "Define three endpoints, then (in a small test script) list the registered routes and call two of them with FastAPI's TestClient.",
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/products")
def list_products():
    return [{"id": 1, "name": "Keyboard"}]


@app.get("/products/{product_id}")
def get_product(product_id: int):
    return {"id": product_id, "name": "Keyboard"}


@app.post("/products")
def create_product():
    return {"id": 2, "name": "New product"}`,
        request: `GET /products/7
POST /products`,
        output: `['GET'] /products -> list_products
['GET'] /products/{product_id} -> get_product
['POST'] /products -> create_product
{'id': 7, 'name': 'Keyboard'}
{'id': 2, 'name': 'New product'}`,
        outputNote: "Real output: the first three lines list each route's methods, path and handler name (from app.routes); the last two are the JSON returned by GET /products/7 and POST /products.",
        lineByLine: [
          {
            lines: "6-8",
            text: "Endpoint 1: GET /products -> list_products().",
          },
          {
            lines: "11-13",
            text: "Endpoint 2: GET /products/{product_id} -> get_product(). `{product_id}` matches any value in that position.",
          },
          {
            lines: "16-18",
            text: "Endpoint 3: POST /products - same path as endpoint 1, different method, different handler.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Thinking `/products` is one endpoint.",
        why: "Each method on a path is a separate endpoint with its own handler.",
        fix: "Always name endpoints as METHOD + path.",
      },
      {
        mistake: "Putting verbs in paths (`/createProduct`).",
        why: "The HTTP method already expresses the action; verb paths multiply endpoints and confuse clients.",
        fix: "Use nouns for paths and methods for actions.",
      },
    ],
    bestPractices: [
      "Name paths with plural nouns: `/products`, `/orders/{order_id}`.",
      "Keep one handler per endpoint, focused on one operation.",
      "Check `/docs` to see the complete list of your endpoints.",
    ],
    realWorld: "GitHub's API has endpoints like `GET /repos/{owner}/{repo}/issues` (list issues) and `POST /repos/{owner}/{repo}/issues` (create one). Thousands of tools integrate with GitHub using exactly these method + path pairs.",
    quiz: [
      {
        question: "Which two are DIFFERENT endpoints?",
        options: [
          "GET /books and GET /books",
          "GET /books and POST /books",
          "GET /books/1 and GET /books/2 (with route /books/{id})",
          "None of these",
        ],
        answer: 1,
        explanation: "Same path, different methods = different endpoints. /books/1 and /books/2 are two URLs matching ONE endpoint.",
      },
      {
        question: "The path exists but only for GET, and you send DELETE. What status do you get?",
        options: ["404", "405", "422", "500"],
        answer: 1,
        explanation: "405 Method Not Allowed.",
      },
      {
        question: "In FastAPI, what is connected to each endpoint?",
        options: ["A database table", "A handler function", "An HTML file", "A port"],
        answer: 1,
        explanation: "Each path operation decorator registers one function as the handler.",
      },
    ],
  },
  {
    id: "rest-api",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "REST APIs",
    summary: "REST is the most common style for web APIs: everything is a resource with a URL, and the HTTP method says what to do with it.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["what-is-an-endpoint", "http-methods"],
    related: ["http-status-codes", "what-is-json", "url-parameters-concept"],
    keywords: ["REST", "RESTful", "resource", "CRUD", "stateless", "uniform interface", "Roy Fielding", "API design"],
    learningObjectives: [
      "Explain resources, representations and the uniform interface",
      "Design REST endpoints for a resource (CRUD)",
      "Recognise non-RESTful designs and fix them",
    ],
    what: `**REST** (REpresentational State Transfer) is an architectural style for APIs, described by Roy Fielding in 2000. In practice a **RESTful API** means:
- **Resources** - every "thing" (book, user, order) has its own URL: \`/books\`, \`/books/42\`.
- **HTTP methods as verbs** - \`GET\` reads, \`POST\` creates, \`PUT\`/\`PATCH\` update, \`DELETE\` deletes.
- **Representations** - you exchange representations of resources, usually JSON.
- **Stateless** - every request contains everything needed to handle it.
- **Standard status codes** - 200, 201, 404, 422... mean what HTTP says they mean.`,
    why: "A shared style makes APIs predictable. A developer who sees `GET /books/42` instantly knows what it does, and can guess `DELETE /books/42` without reading docs. Caches, proxies, browsers and tools understand the standard methods and codes too.",
    how: `For one resource, five endpoints cover all CRUD (Create, Read, Update, Delete) operations:
\`\`\`text
GET    /books          list books           -> 200 + array
POST   /books          create a book        -> 201 + created book
GET    /books/{id}     read one book        -> 200 or 404
PUT    /books/{id}     replace a book       -> 200 or 404
PATCH  /books/{id}     change some fields   -> 200 or 404
DELETE /books/{id}     delete a book        -> 204 or 404
\`\`\`
Related resources nest: \`GET /authors/{id}/books\`. Filtering, sorting and paging use query parameters: \`GET /books?genre=sci-fi&page=2\`.`,
    when: "For most CRUD-style business APIs - the default choice with FastAPI.",
    whenNot: "When clients need very flexible queries across many related objects (GraphQL may fit better), real-time two-way communication (WebSockets), or very high-performance internal service calls (gRPC). Some operations are naturally actions; a pragmatic `POST /orders/{id}/cancel` is fine.",
    where: "Most public APIs (GitHub, Stripe, Twilio), internal company APIs, and ML serving (`POST /predictions` creates a prediction resource).",
    analogy: "A well-organised library: every book has a fixed shelf location (URL), and there is a small, universal set of things you can do with any book - look at it, add one, replace it, update its label, remove it (methods). You do not need a special form for each book.",
    explanation: [
      {
        heading: "RESTful vs not",
        body: `\`\`\`text
Not RESTful                     RESTful
GET  /getAllBooks               GET    /books
POST /createBook                POST   /books
GET  /getBook?id=42             GET    /books/42
POST /updateBook                PATCH  /books/42
GET  /deleteBook?id=42          DELETE /books/42
\`\`\`
The last one is even dangerous: crawlers and browsers prefetch GET links, so a GET must never delete anything.`,
      },
      {
        heading: "Naming rules",
        body: `- Plural nouns: \`/books\`, not \`/book\` or \`/getBooks\`.
- Lowercase, hyphens for multi-word: \`/order-items\`.
- Ids in the path, options in the query: \`/books/42\`, \`/books?sort=title\`.
- Nest only one level deep where it helps: \`/users/7/orders\`.`,
      },
      {
        heading: "Safe and idempotent",
        body: "- **Safe** methods do not change data: GET (and HEAD, OPTIONS).\n- **Idempotent** methods give the same result if repeated: GET, PUT, DELETE. Sending `DELETE /books/42` twice leaves the book deleted (the second call returns 404, but the state is the same).\n- **POST is neither**: repeating it creates two books.",
      },
    ],
    examples: [
      {
        id: "rest-crud-exchange",
        title: "A RESTful create, then a read of a missing resource",
        language: "http",
        description: "Two real exchanges with the demo backend: creating a resource returns 201 with the new representation; reading a resource that does not exist returns 404.",
        code: `POST /books HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json
Content-Length: 24
Connection: close

{"title": "Neuromancer"}


GET /books/99 HTTP/1.1
Host: 127.0.0.1:8000
Connection: close`,
        output: `HTTP/1.1 201 Created
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 30
content-type: application/json
connection: close

{"id":2,"title":"Neuromancer"}


HTTP/1.1 404 Not Found
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 27
content-type: application/json
connection: close

{"detail":"Book not found"}`,
        outputNote: "Real raw responses captured from the demo backend; the two exchanges are separated by blank lines. Dates will differ. See \"HTTP Methods\" for a full CRUD example with PUT, PATCH and DELETE.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Using GET for operations that change data.",
        why: "GET must be safe; caches, prefetchers and crawlers may call it automatically.",
        fix: "Use POST/PUT/PATCH/DELETE for changes.",
      },
      {
        mistake: "Returning 200 with `{\"error\": ...}` for failures.",
        why: "Clients and tools rely on status codes.",
        fix: "Return the right 4xx/5xx code with an error body.",
      },
      {
        mistake: "Verbs in URLs for standard CRUD.",
        why: "Duplicates what HTTP methods already express.",
        fix: "Nouns in paths, verbs as methods.",
      },
    ],
    bestPractices: [
      "Model your API around resources and their CRUD operations.",
      "Use correct methods and status codes (201 for create, 204 for delete).",
      "Use query parameters for filtering, sorting and pagination.",
      "Version breaking changes (`/v1/books`).",
    ],
    realWorld: "Stripe's API is a classic REST design: `POST /v1/customers` creates a customer, `GET /v1/customers/{id}` reads it, `POST /v1/customers/{id}` updates it, `DELETE /v1/customers/{id}` deletes it. Developers can guess endpoints for new resources because the pattern never changes.",
    quiz: [
      {
        question: "Which is the RESTful way to delete order 15?",
        options: ["GET /deleteOrder?id=15", "POST /orders/delete/15", "DELETE /orders/15", "DELETE /deleteOrder"],
        answer: 2,
        explanation: "Resource URL + DELETE method.",
      },
      {
        question: "Which status code should a successful create return?",
        options: ["200", "201", "204", "302"],
        answer: 1,
        explanation: "201 Created signals that a new resource was created.",
      },
      {
        question: "Which method is NOT idempotent?",
        options: ["GET", "PUT", "DELETE", "POST"],
        answer: 3,
        explanation: "Repeating a POST typically creates another resource.",
      },
      {
        question: "Where do filters like genre and page belong?",
        options: [
          "In the path: /books/sci-fi/2",
          "In the query string: /books?genre=sci-fi&page=2",
          "In a custom header",
          "In the response",
        ],
        answer: 1,
        explanation: "Optional modifiers of a collection request go in query parameters.",
      },
    ],
  },
  {
    id: "what-is-json",
    moduleId: "m01",
    groupId: "m01-communication",
    title: "What Is JSON?",
    summary: "JSON is the text format APIs use to exchange data - objects, arrays, strings, numbers, booleans and null - and Python converts it to and from dicts and lists.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: [],
    related: ["request-body-concept", "http-response", "frontend-backend-communication"],
    keywords: [
      "JSON",
      "JavaScript Object Notation",
      "json.dumps",
      "json.loads",
      "serialization",
      "deserialization",
      "null",
      "application/json",
    ],
    learningObjectives: [
      "Read and write valid JSON",
      "Map JSON types to Python types",
      "Convert between JSON text and Python objects with json.dumps / json.loads",
      "Spot common JSON syntax errors",
    ],
    what: `**JSON** (JavaScript Object Notation) is a simple **text** format for structured data. It has six kinds of values:
- **object** \`{"key": value}\` -> Python \`dict\`
- **array** \`[1, 2]\` -> Python \`list\`
- **string** \`"text"\` (double quotes only) -> \`str\`
- **number** \`42\`, \`9.99\` -> \`int\` / \`float\`
- **boolean** \`true\` / \`false\` -> \`True\` / \`False\`
- **null** -> \`None\``,
    why: "Clients and servers are written in different languages. They need a neutral format both can read and write. JSON is human-readable, compact, and supported by every language - so it became the standard for web APIs. The HTTP header `Content-Type: application/json` says a body is JSON.",
    how: "- **Serialisation** (Python -> JSON text): `json.dumps(obj)`. FastAPI does this automatically with your return values.\n- **Deserialisation / parsing** (JSON text -> Python): `json.loads(text)`. FastAPI does this automatically for request bodies (and validates them with Pydantic).\n- The text travels inside the HTTP body as bytes.",
    when: "For request and response bodies of APIs, config files, logs, storing small documents.",
    whenNot: "JSON cannot represent everything directly: no dates (send ISO strings like `\"2025-01-31\"`), no sets, no binary data (use base64 or separate file uploads), and no comments. For very large or binary datasets, other formats (CSV, Parquet, Protocol Buffers) are more efficient.",
    where: "Every FastAPI request body and response; `/openapi.json`; `package.json`, VS Code settings; ML prediction inputs and outputs (`{\"features\": [5.1, 3.5, 1.4, 0.2]}` -> `{\"prediction\": \"setosa\"}`).",
    analogy: "JSON is like a standard shipping label format: whatever language the sender and receiver speak, they both know where to find the address, the weight and the contents.",
    explanation: [
      {
        heading: "Valid JSON rules",
        body: `- Keys must be **double-quoted** strings: \`{"name": "Ada"}\` - not \`{name: 'Ada'}\`.
- No trailing commas: \`[1, 2,]\` is invalid.
- \`true\`, \`false\`, \`null\` are lowercase.
- No comments.`,
      },
      {
        heading: "JSON vs Python dict",
        body: "They look similar but are different things: a **dict** is a Python object in memory; **JSON** is text. `{\"ok\": True}` in Python becomes the text `{\"ok\": true}` in JSON.",
      },
      {
        heading: "A typical API response",
        body: `\`\`\`json
{
  "id": 7,
  "title": "Dune",
  "price": 9.99,
  "in_stock": true,
  "tags": ["sci-fi", "classic"],
  "author": {"name": "Frank Herbert"},
  "isbn": null
}
\`\`\``,
      },
    ],
    examples: [
      {
        id: "json-dumps-loads",
        title: "Converting between Python and JSON",
        language: "python",
        filename: "json_demo.py",
        description: "Serialise a dict to JSON text, parse JSON text into a dict, pretty-print, and catch invalid JSON.",
        code: `import json

# Python dict -> JSON text (what a server sends)
book = {"id": 1, "title": "Dune", "price": 9.99, "in_stock": True, "tags": ["sci-fi"], "isbn": None}
text = json.dumps(book)
print(text)
print(type(text).__name__)

# JSON text -> Python dict (what a server does with a request body)
incoming = '{"title": "Neuromancer", "price": 12.5, "in_stock": false}'
data = json.loads(incoming)
print(data)
print(type(data).__name__, data["title"], data["in_stock"])

# Pretty-printing for humans
print(json.dumps({"user": {"id": 7, "roles": ["admin"]}}, indent=2))

# Broken JSON raises an error (single quotes are NOT valid JSON)
try:
    json.loads("{'title': 'Dune'}")
except json.JSONDecodeError as e:
    print("Invalid JSON:", e)`,
        output: `{"id": 1, "title": "Dune", "price": 9.99, "in_stock": true, "tags": ["sci-fi"], "isbn": null}
str
{'title': 'Neuromancer', 'price': 12.5, 'in_stock': False}
dict Neuromancer False
{
  "user": {
    "id": 7,
    "roles": [
      "admin"
    ]
  }
}
Invalid JSON: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)`,
        runnable: true,
        lineByLine: [
          {
            lines: "4-7",
            text: "`json.dumps` turns the dict into a JSON **string**: True -> true, None -> null.",
          },
          {
            lines: "10-13",
            text: "`json.loads` parses JSON text (like a request body) into a dict: false -> False.",
          },
          {
            lines: "16",
            text: "`indent=2` produces human-friendly formatting.",
          },
          {
            lines: "19-22",
            text: "Single quotes are not valid JSON, so parsing raises JSONDecodeError.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Using single quotes in JSON.",
        why: "JSON requires double quotes; parsers reject it.",
        fix: "Use `json.dumps` to produce JSON instead of writing it by hand.",
      },
      {
        mistake: "Calling `str(my_dict)` to make JSON.",
        why: "That gives Python syntax (`True`, `None`, single quotes), not JSON.",
        fix: "Use `json.dumps(my_dict)`.",
      },
      {
        mistake: "Sending dates or Decimal values with json.dumps.",
        why: "`TypeError: Object of type datetime is not JSON serializable`.",
        fix: "Convert to ISO strings - FastAPI/Pydantic do this for you automatically.",
      },
    ],
    bestPractices: [
      "Let FastAPI handle JSON conversion; return dicts or Pydantic models.",
      "Use consistent key naming (snake_case or camelCase - pick one).",
      "Represent dates as ISO 8601 strings.",
    ],
    realWorld: "An ML API receives `{\"sepal_length\": 5.1, \"sepal_width\": 3.5, \"petal_length\": 1.4, \"petal_width\": 0.2}` and responds with `{\"species\": \"setosa\", \"confidence\": 0.98}`. Both sides only need to agree on these JSON shapes.",
    quiz: [
      {
        question: "Which is valid JSON?",
        options: ["{'a': 1}", "{\"a\": True}", "{\"a\": null}", "{a: 1}"],
        answer: 2,
        explanation: "Keys need double quotes, booleans are lowercase, and null is valid.",
      },
      {
        question: "What does `json.loads('{\"x\": [1, 2]}')` return?",
        options: ["A string", "A dict with a list value", "A tuple", "JSON"],
        answer: 1,
        explanation: "loads parses JSON text into Python objects: {'x': [1, 2]}.",
      },
      {
        question: "Python `None` becomes which JSON value?",
        options: ["None", "\"None\"", "null", "0"],
        answer: 2,
        explanation: "None maps to null.",
      },
    ],
    challenge: {
      title: "Round trip",
      description: "Parse `'{\"items\": [{\"name\": \"pen\", \"qty\": 2}, {\"name\": \"book\", \"qty\": 1}]}'`, add an item `{\"name\": \"bag\", \"qty\": 3}`, compute the total quantity, and print the updated data as JSON together with the total.",
      hints: ["json.loads -> dict; data[\"items\"].append(...)", "sum(i[\"qty\"] for i in data[\"items\"])"],
      solution: `import json

data = json.loads('{"items": [{"name": "pen", "qty": 2}, {"name": "book", "qty": 1}]}')
data["items"].append({"name": "bag", "qty": 3})
total = sum(i["qty"] for i in data["items"])
print(json.dumps(data))
print("total:", total)  # total: 6`,
    },
  },
];
