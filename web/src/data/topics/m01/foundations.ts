import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "what-is-frontend",
    moduleId: "m01",
    groupId: "m01-foundations",
    title: "What Is Frontend Development?",
    summary: "The frontend is the part of an application users see and touch - pages, buttons, forms - running in the browser or on the phone.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 8,
    prerequisites: [],
    related: ["what-is-backend", "what-is-a-client", "frontend-backend-communication"],
    keywords: ["frontend", "front-end", "client side", "UI", "HTML", "CSS", "JavaScript", "React", "browser"],
    learningObjectives: [
      "Define frontend development and name its core technologies",
      "Explain what the frontend can and cannot be trusted with",
      "Describe how a frontend gets its data from a backend",
    ],
    what: `**Frontend development** is building the part of an application that people **see and interact with**: the layout, text, buttons, forms, animations. It is also called the *client side*, because it runs on the user's device (the client).

For websites the frontend is built with three technologies the browser understands:
- **HTML** - the structure and content (headings, buttons, inputs),
- **CSS** - the look (colours, spacing, layout),
- **JavaScript** - the behaviour (what happens when you click).

Frameworks like **React**, Vue, Angular or Svelte make large frontends easier to build. Mobile apps (Swift, Kotlin, Flutter) are frontends too.`,
    why: "Users need a friendly way to use a system. Nobody wants to type raw HTTP requests to order a pizza - the frontend turns those operations into buttons and forms, and turns raw data into readable pages.",
    how: `1. The browser downloads HTML, CSS and JavaScript files from a web server.
2. It draws the page from HTML + CSS.
3. JavaScript waits for events (clicks, typing).
4. When data is needed, JavaScript sends a request to a **backend API** and updates the page with the answer.`,
    when: "Whenever humans interact with your system through a screen.",
    whenNot: "The frontend must **never** be trusted with secrets or with enforcing rules. Anyone can open the browser's developer tools, read the JavaScript, and change or skip it. Prices, permissions and validation must be (re)checked on the backend.",
    where: "The React app that calls your FastAPI backend, the mobile app that loads your API's data, the Swagger UI page FastAPI generates at `/docs` (a small frontend for your API).",
    analogy: "In a restaurant, the frontend is the dining room: menus, tables, decor and the waiter you talk to. You never see the kitchen.",
    explanation: [
      {
        heading: "Frontend vs backend in one table of bullets",
        body: `- **Runs on:** frontend - the user's device; backend - servers you control.
- **Built with:** frontend - HTML/CSS/JS (React...); backend - Python (FastAPI), Node, Java, Go...
- **Trust:** frontend - none (users control it); backend - trusted, enforces rules.
- **Talks to:** frontend - the backend via HTTP; backend - databases, other services.`,
      },
      {
        heading: "Why this matters for a FastAPI developer",
        body: "As a backend developer you build the API the frontend calls. You need to know what the frontend sends (URLs, JSON bodies, headers) and what it expects back (JSON, status codes) - and you must assume a malicious user could send *anything* instead.",
      },
    ],
    examples: [
      {
        id: "frontend-button-page",
        title: "A tiny frontend: one button that asks the backend for data",
        language: "html",
        filename: "index.html",
        description: "HTML defines a button and a paragraph; JavaScript calls a backend API when the button is clicked and replaces the paragraph text with the book title (\"Title: Dune\" with the demo backend from the next topic). Loading this page from a different origin than the API also requires CORS to be enabled on the backend (Module 11).",
        code: `<!DOCTYPE html>
<html>
  <body>
    <h1>Book finder</h1>
    <button id="load">Load book #1</button>
    <p id="result">Click the button...</p>

    <script>
      document.getElementById("load").addEventListener("click", async () => {
        const response = await fetch("http://127.0.0.1:8000/books/1");
        const book = await response.json();
        document.getElementById("result").textContent = \`Title: \${book.title}\`;
      });
    </script>
  </body>
</html>`,
        lineByLine: [
          {
            lines: "4-6",
            text: "HTML: a heading, a button and a paragraph that will show the result.",
          },
          {
            lines: "9",
            text: "JavaScript: run this function when the button is clicked.",
          },
          {
            lines: "10",
            text: "`fetch` sends an HTTP GET request to the backend endpoint `/books/1`.",
          },
          {
            lines: "11",
            text: "Parse the JSON text of the response into a JavaScript object.",
          },
          {
            lines: "12",
            text: "Update the page - only this paragraph changes, the page does not reload.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Putting API keys or secrets in frontend code.",
        why: "Every user can read the JavaScript the browser downloads.",
        fix: "Keep secrets on the backend; the frontend calls your backend, which calls the third-party service.",
      },
      {
        mistake: "Validating input only in the frontend.",
        why: "Attackers can send requests directly with curl or scripts, skipping your form.",
        fix: "Always validate on the backend (FastAPI + Pydantic do this for you).",
      },
    ],
    bestPractices: [
      "Treat the frontend as untrusted; use frontend validation only for user convenience.",
      "Agree on the API contract (URLs, JSON shapes, status codes) with frontend developers - FastAPI's /docs helps.",
    ],
    realWorld: "On an online shop, the product grid, the cart icon with its item count and the checkout form are all frontend. When you press *Add to cart*, the frontend sends `POST /cart/items` to the backend and updates the counter with the response.",
    quiz: [
      {
        question: "Which three technologies does every browser understand natively?",
        options: ["Python, SQL, JSON", "HTML, CSS, JavaScript", "React, Vue, Angular", "HTTP, TCP, IP"],
        answer: 1,
        explanation: "React, Vue etc. are built on top of HTML, CSS and JavaScript.",
      },
      {
        question: "Why must you not rely on frontend validation alone?",
        options: [
          "It is slow",
          "Users can bypass or modify frontend code",
          "Browsers do not support it",
          "It costs money",
        ],
        answer: 1,
        explanation: "The frontend runs on the user's machine, so it is fully under their control.",
      },
      {
        question: "Where does frontend code run?",
        options: ["On the database server", "On the user's device", "In the cloud only", "Inside FastAPI"],
        answer: 1,
        explanation: "Frontend code runs on the client: the browser or the mobile device.",
      },
    ],
  },
  {
    id: "what-is-backend",
    moduleId: "m01",
    groupId: "m01-foundations",
    title: "What Is Backend Development?",
    summary: "The backend is the hidden part of an application that stores data, enforces rules and answers the frontend's requests - and it is what you will build with FastAPI.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["what-is-frontend"],
    related: ["what-is-a-server", "what-is-an-api", "client-server-architecture"],
    keywords: ["backend", "back-end", "server side", "API", "database", "business logic", "FastAPI"],
    learningObjectives: [
      "Define backend development and list its responsibilities",
      "Explain why rules and data live on the backend",
      "Recognise a minimal backend written with FastAPI",
    ],
    what: `**Backend development** is building the part of an application that runs **on servers**, out of the user's sight. The backend:
- **stores and retrieves data** (in databases),
- **enforces business rules** ("you can only cancel your own orders", "stock cannot go below zero"),
- **authenticates users** (who are you?) and **authorises** actions (are you allowed?),
- **talks to other systems** (payment providers, email services, ML models),
- and exposes all of this through an **API** that frontends call.`,
    why: "Data must be shared by all users and protected from all users. A phone cannot hold the entire product catalogue, and a browser cannot be trusted to decide whether a payment succeeded. Those jobs need a central, trusted program: the backend.",
    how: `1. A backend program runs continuously on a server, listening for requests.
2. A request arrives (e.g. \`GET /books/1\`).
3. The backend checks it (valid input? logged in? allowed?).
4. It does the work: reads/writes the database, calculates, calls other services.
5. It sends back a response - usually JSON - with a status code saying whether it worked.`,
    when: "As soon as an app needs shared data, accounts, payments, security, or heavy computation (like running an ML model).",
    whenNot: "A purely static website (a portfolio, documentation) may need no custom backend at all - static files on a hosting service are enough.",
    where: "Every app you use: the service that stores your messages, processes your payment, recommends your next video, or returns a prediction from a machine-learning model.",
    analogy: "The backend is the restaurant kitchen: it keeps the ingredients (data), follows the recipes (business rules), checks orders are valid, and sends dishes (responses) out to the dining room (frontend).",
    explanation: [
      {
        heading: "Typical backend building blocks",
        body: `- **Web framework** - receives HTTP requests and routes them to your code (FastAPI, Django, Flask, Express...).
- **Database** - stores data permanently (PostgreSQL, MySQL, MongoDB...).
- **Authentication** - logins, tokens, passwords (hashed!).
- **Background workers / queues** - slow jobs like sending emails.
- **Infrastructure** - servers, containers, load balancers.`,
      },
      {
        heading: "What a backend developer actually does",
        body: "Designs endpoints and data models, writes the logic behind them, connects to databases, secures the API, writes tests, and deploys and monitors the service. This course follows exactly that path.",
      },
      {
        heading: "See it for real (preview)",
        body: "The example below is a complete backend with four endpoints in about 30 lines of FastAPI. Do not worry about the syntax yet - Modules 3-5 explain every line. Just notice the *shape*: URLs mapped to Python functions that return data.",
      },
    ],
    examples: [
      {
        id: "backend-preview",
        title: "A tiny book backend (preview)",
        language: "python",
        filename: "main.py",
        description: "Four endpoints: a welcome message, read one book, create a book, and search. Data lives in a Python dict for now; later modules add a real database.",
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

books = {1: {"id": 1, "title": "Dune"}}


class BookIn(BaseModel):
    title: str


@app.get("/")
def home():
    return {"message": "Hello from the backend"}


@app.get("/books/{book_id}")
def read_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    return books[book_id]


@app.post("/books", status_code=201)
def create_book(book: BookIn):
    new_id = max(books) + 1
    books[new_id] = {"id": new_id, "title": book.title}
    return books[new_id]


@app.get("/search")
def search(q: str, limit: int = 10):
    return {"q": q, "limit": limit}`,
        run: "fastapi dev main.py",
        request: `curl -i http://127.0.0.1:8000/
curl -i http://127.0.0.1:8000/books/1
curl -i http://127.0.0.1:8000/books/99`,
        output: `$ curl -i http://127.0.0.1:8000/
HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 20:07:49 GMT
server: uvicorn
content-length: 36
content-type: application/json

{"message":"Hello from the backend"}

$ curl -i http://127.0.0.1:8000/books/1
HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 20:07:49 GMT
server: uvicorn
content-length: 23
content-type: application/json

{"id":1,"title":"Dune"}

$ curl -i http://127.0.0.1:8000/books/99
HTTP/1.1 404 Not Found
date: Sat, 05 Dec 2026 20:07:49 GMT
server: uvicorn
content-length: 27
content-type: application/json

{"detail":"Book not found"}`,
        outputNote: "Real responses captured from this exact app running under Uvicorn (our capture used port 8765 because 8000 was busy; responses are identical). The date header will differ.",
        lineByLine: [
          {
            lines: "4",
            text: "Create the application object.",
          },
          {
            lines: "6",
            text: "A dict acts as a mini database.",
          },
          {
            lines: "13-15",
            text: "`GET /` returns a welcome message as JSON.",
          },
          {
            lines: "18-22",
            text: "`GET /books/{book_id}` returns one book, or a 404 error if it does not exist - a business rule enforced by the backend.",
          },
          {
            lines: "25-29",
            text: "`POST /books` creates a book from the JSON the client sends and returns it with status 201 Created.",
          },
          {
            lines: "32-34",
            text: "`GET /search?q=...` reads query parameters.",
          },
        ],
        executionSteps: [
          "The server is started and waits for requests.",
          "curl sends `GET /books/1`.",
          "FastAPI matches the URL to `read_book` and converts \"1\" into the integer 1.",
          "The function finds the book in the dict and returns it.",
          "FastAPI turns the dict into JSON and sends `200 OK` with the body `{\"id\":1,\"title\":\"Dune\"}`.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Thinking the backend is \"just a database\".",
        why: "The database only stores data; the backend decides who may read or change it and how.",
        fix: "Think of the backend as the gatekeeper and rule-keeper in front of the data.",
      },
      {
        mistake: "Trusting values the frontend sends (like a price or a user id).",
        why: "Clients can send anything.",
        fix: "Recompute or look up trusted values on the backend; derive the user from their auth token.",
      },
    ],
    bestPractices: [
      "Keep all business rules and security checks on the backend.",
      "Expose a clear, documented API; FastAPI generates docs automatically.",
      "Return correct status codes so clients can react properly.",
    ],
    realWorld: "When you transfer money in a banking app, the frontend only collects the amount and recipient. The backend checks your session, verifies your balance, records the transaction in the database inside a safe transaction, calls the payment network, and only then answers `201 Created`.",
    quiz: [
      {
        question: "Which job belongs to the backend?",
        options: [
          "Choosing the button colour",
          "Checking that a user may delete an order",
          "Animating a menu",
          "Rendering HTML in the browser",
        ],
        answer: 1,
        explanation: "Authorisation is a business rule and must run on the trusted backend.",
      },
      {
        question: "What does a backend usually send back to a frontend?",
        options: ["Python code", "A database file", "An HTTP response, often with JSON data", "A screenshot"],
        answer: 2,
        explanation: "Backends answer HTTP requests with responses, usually JSON for APIs.",
      },
      {
        question: "Which is a backend framework?",
        options: ["React", "CSS", "FastAPI", "HTML"],
        answer: 2,
        explanation: "FastAPI is a Python web framework for building backend APIs.",
      },
    ],
  },
  {
    id: "what-is-a-client",
    moduleId: "m01",
    groupId: "m01-foundations",
    title: "What Is a Client?",
    summary: "A client is any program that sends a request and waits for an answer - a browser, a mobile app, curl, a Python script, or even another server.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 10,
    prerequisites: ["what-is-frontend"],
    related: ["what-is-a-server", "client-server-architecture", "http-request"],
    keywords: ["client", "browser", "curl", "user agent", "HTTP client", "httpx", "requests", "Postman"],
    learningObjectives: [
      "Define a client by its role (it starts the conversation)",
      "Name several kinds of HTTP clients",
      "Send a request with curl and with Python",
    ],
    what: "A **client** is a program that **starts** a conversation by sending a request to a server and then waits for the response. \"Client\" describes a *role*, not a type of device: a browser is a client, a mobile app is a client, the command-line tool `curl` is a client - and a backend calling another API is acting as a client at that moment.",
    why: "Knowing who the clients of your API are tells you what they send and expect. During development you will constantly act as a client yourself - with curl, Swagger UI, Python scripts and tests - to try your endpoints.",
    how: `1. The client knows the server's address (a URL).
2. It opens a network connection to the server.
3. It sends an HTTP request: a method, a path, headers and maybe a body.
4. It waits for the response and then does something with it (shows a page, prints JSON, saves data).`,
    when: "Every time you test or use an API you are using a client. Pick the tool by situation: the browser for simple GETs, Swagger UI (`/docs`) for interactive testing, curl for quick terminal checks, Python (httpx) for scripts and tests.",
    whenNot: "A client cannot receive requests out of the blue - it only gets answers to requests it sent. (Real-time pushes need extra techniques such as WebSockets, Module 14.)",
    where: "Browsers and mobile apps calling your FastAPI backend; `TestClient` in your tests (m15); your backend calling a payment API with `httpx`; monitoring tools pinging `/health`.",
    analogy: "A customer at a shop counter. The customer always speaks first (\"Do you have book #1?\"), then waits for the shopkeeper's answer.",
    explanation: [
      {
        heading: "Common HTTP clients",
        body: `- **Browser** - loads pages and runs frontend code that calls APIs.
- **curl** - command-line client, installed on most systems.
- **Postman / Insomnia / Bruno** - graphical API clients.
- **Swagger UI** - FastAPI's built-in interactive docs at \`/docs\`.
- **Python \`httpx\` / \`requests\`** - clients in code.
- **FastAPI \`TestClient\`** - a client for tests that calls your app without a network.`,
      },
      {
        heading: "The User-Agent header",
        body: "Clients usually identify themselves in the `User-Agent` header: `curl/8.5.0`, `Mozilla/5.0 ...` for browsers, `python-httpx/0.29` for httpx. Servers can log it, but must never trust it - it is easy to fake.",
      },
      {
        heading: "Sending a request by hand",
        body: "An HTTP request is just text sent over a network connection. The Python example below opens a raw TCP connection and writes the request text itself - no HTTP library at all - to prove there is no magic.",
      },
    ],
    examples: [
      {
        id: "client-curl",
        title: "curl as a client",
        language: "bash",
        description: "`-i` tells curl to include the response status line and headers, not just the body.",
        code: "curl -i http://127.0.0.1:8000/books/1",
        output: `HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 20:07:49 GMT
server: uvicorn
content-length: 23
content-type: application/json

{"id":1,"title":"Dune"}`,
        outputNote: "Real response from the demo backend (see \"What Is Backend Development?\"). The date will differ.",
      },
      {
        id: "client-raw-socket",
        title: "A client written by hand with a socket",
        language: "python",
        filename: "raw_client.py",
        description: "Builds the HTTP request text manually, sends it over a TCP connection, and prints exactly what the server sends back.",
        code: `import socket

request = (
    "GET /books/1 HTTP/1.1\\r\\n"
    "Host: 127.0.0.1:8000\\r\\n"
    "Accept: application/json\\r\\n"
    "Connection: close\\r\\n"
    "\\r\\n"
)

with socket.create_connection(("127.0.0.1", 8000)) as sock:
    sock.sendall(request.encode())       # send raw text over the network
    response = b""
    while chunk := sock.recv(4096):      # read until the server closes
        response += chunk

print(response.decode())`,
        run: "python raw_client.py",
        output: `HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 23
content-type: application/json
connection: close

{"id":1,"title":"Dune"}`,
        outputNote: "Real output against the demo backend. Not runnable in the browser (it needs a network socket and a running server).",
        lineByLine: [
          {
            lines: "3-9",
            text: "The request is plain text: a request line, headers, and an empty line (`\\r\\n\\r\\n`) that ends the headers.",
          },
          {
            lines: "11",
            text: "Open a TCP connection to the server's address and port.",
          },
          {
            lines: "12",
            text: "Send the text as bytes.",
          },
          {
            lines: "13-15",
            text: "Read the answer in chunks until the server closes the connection (we asked for `Connection: close`).",
          },
          {
            lines: "17",
            text: "Print the raw response: status line, headers, blank line, JSON body.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Thinking \"client\" means \"customer\" or \"user\".",
        why: "In networking it means the program that sends requests.",
        fix: "Ask \"who starts the conversation?\" - that side is the client.",
      },
      {
        mistake: "Assuming only browsers call your API.",
        why: "Scripts, bots and attackers call APIs directly.",
        fix: "Design and secure your API for any client.",
      },
    ],
    bestPractices: [
      "Get comfortable with at least curl and Swagger UI for testing endpoints.",
      "Use `curl -i` (or `-v`) to see status codes and headers, not only bodies.",
    ],
    realWorld: "A weather API serves a website (browser client), an Android app (mobile client), a smart-home hub (device client) and a partner company's backend (server acting as a client) - all through the same endpoints.",
    quiz: [
      {
        question: "What makes a program a client?",
        options: [
          "It has a screen",
          "It sends requests and waits for responses",
          "It runs in a browser",
          "It stores data",
        ],
        answer: 1,
        explanation: "Client is a role: the side that initiates the request.",
      },
      {
        question: "Your FastAPI backend calls Stripe's API. In that exchange your backend is...",
        options: ["The server", "The client", "The database", "The frontend"],
        answer: 1,
        explanation: "Whoever sends the request is the client for that exchange.",
      },
      {
        question: "What does `curl -i` add to the output?",
        options: ["Indentation", "The status line and response headers", "Images", "Nothing"],
        answer: 1,
        explanation: "-i includes the response head (status and headers).",
      },
    ],
  },
  {
    id: "what-is-a-server",
    moduleId: "m01",
    groupId: "m01-foundations",
    title: "What Is a Server?",
    summary: "A server is a program (and the machine running it) that waits for requests and answers them - like Uvicorn running your FastAPI app.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 10,
    prerequisites: ["what-is-a-client"],
    related: ["client-server-architecture", "localhost-and-ports", "what-is-backend"],
    keywords: ["server", "web server", "Uvicorn", "listen", "host", "machine", "cloud", "process"],
    learningObjectives: [
      "Distinguish the server program from the server machine",
      "Explain what \"listening on a port\" means",
      "Start a real server and read its log",
    ],
    what: `The word **server** means two related things:
- a **server program** - software that waits ("listens") for requests and answers them, e.g. **Uvicorn** running your FastAPI app, Nginx, PostgreSQL;
- a **server machine** - the computer that runs such programs, often in a data centre or the cloud.

A server never starts a conversation; it *serves* whoever asks.`,
    why: "Clients need somewhere always-on to send their requests. The server is that place: it holds the backend code, has access to the database, and is reachable at a known address.",
    how: `1. The server program starts and asks the operating system to **listen** on an address and **port** (e.g. \`127.0.0.1:8000\`).
2. It waits. When a client connects, it reads the request.
3. It passes the request to your application code (FastAPI), gets a response and writes it back.
4. It keeps running, handling many clients - often many at the same time.`,
    when: "Any time you build a backend, you need a server program to run it. During development it runs on your laptop; in production on a cloud server or container platform.",
    whenNot: "Do not confuse \"server\" with \"powerful hardware\". Your laptop running `fastapi dev` is a server. And a server does not have to be a web server - database servers and mail servers speak other protocols.",
    where: "`fastapi dev main.py` and `uvicorn main:app` start a server process; in production Uvicorn/Gunicorn run inside Docker containers on cloud machines (m16).",
    analogy: "A shop with its door open: the shopkeeper (server program) stands at the counter of a building (server machine) at a known street address (IP and port), waiting for customers (clients).",
    explanation: [
      {
        heading: "Uvicorn and FastAPI: who does what?",
        body: `- **Uvicorn** (the server) handles the network: accepts connections, reads raw HTTP bytes, writes responses.
- **FastAPI** (the framework/application) decides *what* to answer: routing, validation, your functions.

\`fastapi dev main.py\` is a convenience command that starts Uvicorn for you.`,
      },
      {
        heading: "One machine, many servers",
        body: "One computer can run a web server on port 8000, a database server on port 5432 and a cache on port 6379 at the same time. The port tells the OS which program should receive each connection.",
      },
      {
        heading: "Reading the server log",
        body: "Each line like `127.0.0.1:41998 - \"GET /books/1 HTTP/1.1\" 200 OK` shows the client's address and port, the request line, and the response status. Learn to read it - it is your first debugging tool.",
      },
    ],
    examples: [
      {
        id: "server-uvicorn-log",
        title: "Start a server and watch it handle requests",
        language: "bash",
        description: "Start Uvicorn with the demo backend from \"What Is Backend Development?\", then send a few requests from another terminal (curl). The server prints one log line per request.",
        code: `uvicorn main:app --port 8765
# in a second terminal:
curl http://127.0.0.1:8765/
curl http://127.0.0.1:8765/books/1
curl http://127.0.0.1:8765/books/99`,
        output: `INFO:     Started server process [3308]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8765 (Press CTRL+C to quit)
INFO:     127.0.0.1:41984 - "GET / HTTP/1.1" 200 OK
INFO:     127.0.0.1:41998 - "GET /books/1 HTTP/1.1" 200 OK
INFO:     127.0.0.1:42002 - "GET /books/99 HTTP/1.1" 404 Not Found`,
        outputNote: "Real Uvicorn 0.55 output (process id and client ports change every run). Press CTRL+C to stop the server. The default port is 8000; we chose 8765 here.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Closing the terminal running the server and wondering why requests fail.",
        why: "The server process stopped; nothing listens on the port any more.",
        fix: "Keep the server terminal open and use a second terminal for requests.",
      },
      {
        mistake: "Thinking the server reloads automatically in production.",
        why: "Auto-reload (`fastapi dev`, `--reload`) is a development feature.",
        fix: "Use `fastapi run` / Uvicorn without reload in production and redeploy to update.",
      },
    ],
    bestPractices: [
      "Keep an eye on the server log while developing.",
      "Use `fastapi dev` (auto-reload) locally and `fastapi run` or Uvicorn workers in production.",
    ],
    realWorld: "A startup runs its FastAPI app in three containers behind a load balancer. Each container runs a Uvicorn server process listening on port 8000; the load balancer is itself a server that forwards client requests to them.",
    quiz: [
      {
        question: "Which statement is true?",
        options: [
          "A server must be a big expensive machine",
          "A server program waits for requests and answers them",
          "A server sends requests first",
          "Servers only serve web pages",
        ],
        answer: 1,
        explanation: "Server is a role: it listens and responds.",
      },
      {
        question: "In a FastAPI project, what is Uvicorn?",
        options: ["A database", "The server program that runs the app", "A frontend framework", "A type checker"],
        answer: 1,
        explanation: "Uvicorn is an ASGI server; FastAPI is the application framework it runs.",
      },
      {
        question: "What does the log line `\"GET /books/99 HTTP/1.1\" 404 Not Found` tell you?",
        options: [
          "The server crashed",
          "A client requested /books/99 and got a 404 response",
          "Book 99 was created",
          "The port is wrong",
        ],
        answer: 1,
        explanation: "It shows the request line and the status code returned.",
      },
    ],
  },
  {
    id: "client-server-architecture",
    moduleId: "m01",
    groupId: "m01-foundations",
    title: "Client-Server Architecture",
    summary: "The design behind the web: many clients send requests to a central server that owns the data and the rules, and every exchange is a request followed by a response.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["what-is-a-client", "what-is-a-server"],
    related: ["what-is-http", "rest-api", "button-click-journey"],
    keywords: ["client-server", "architecture", "request-response", "stateless", "centralised", "multi-tier", "three-tier"],
    learningObjectives: [
      "Describe the client-server model and the request-response cycle",
      "Explain the typical three-tier setup (client, application server, database)",
      "List advantages and limits of the model",
    ],
    what: `**Client-server architecture** is a way of organising software in which:
- **clients** (browsers, apps) ask for things,
- a **server** (your backend) owns the data and logic and answers,
- and every interaction is a **request** from the client followed by a **response** from the server.

Most web apps are **three-tier**: client -> application server (FastAPI) -> database server.`,
    why: "Centralising data and rules on a server means one source of truth: every user sees the same orders and stock, security is enforced in one trusted place, and you can update the backend without users installing anything.",
    how: `1. A client sends a request over the network.
2. The application server processes it - often asking the database server for data (the backend acts as a client of the database here).
3. The application server builds a response and sends it back.
4. The connection is finished (or reused); the server keeps no memory of the conversation unless you store it - HTTP is **stateless**.`,
    when: "This is the default architecture for web and mobile apps, APIs, and ML model serving.",
    whenNot: "Peer-to-peer systems (file sharing, some video calls) have no central server. Purely offline apps need no server at all.",
    where: "Every FastAPI project: browser/mobile clients -> FastAPI app (application tier) -> PostgreSQL (data tier). Larger systems add caches, queues and more services, but the request-response idea stays.",
    analogy: "A library: many readers (clients) ask the librarian (server) for books. The books (data) stay in the library; readers get copies of what they ask for, and the librarian enforces the rules (\"members only\").",
    explanation: [
      {
        heading: "Stateless requests",
        body: "HTTP servers treat each request independently: request #2 does not automatically know about request #1. That is why clients send identifying information (like an auth token in a header) with **every** request. Statelessness makes it easy to run several copies of a server behind a load balancer (Module 17).",
      },
      {
        heading: "Advantages",
        body: `- One source of truth for data.
- Security and rules enforced centrally.
- Clients can be simple and many (web, iOS, Android) sharing one API.
- Servers can be scaled and updated independently.`,
      },
      {
        heading: "Limits",
        body: "- The server is a central point of failure (mitigated by running several copies).\n- Every action needs a network round trip.\n- The server cannot push to clients without extra techniques (WebSockets, server-sent events).",
      },
    ],
    visual: {
      type: "sequence",
      title: "Three-tier request-response",
      caption: "A browser asks the backend, which asks the database, and the answer flows back.",
      actors: [
        {
          id: "browser",
          label: "Browser (client)",
          icon: "Globe",
          color: "sky",
        },
        {
          id: "api",
          label: "FastAPI server",
          icon: "Server",
          color: "emerald",
        },
        {
          id: "db",
          label: "Database server",
          icon: "Database",
          color: "orange",
        },
      ],
      steps: [
        {
          from: "browser",
          to: "api",
          label: "GET /books/1",
          detail: "The client starts the exchange with an HTTP request.",
        },
        {
          from: "api",
          to: "db",
          label: "SELECT * FROM books WHERE id = 1",
          detail: "The backend becomes a client of the database and asks for the row.",
        },
        {
          from: "db",
          to: "api",
          label: "row (1, 'Dune')",
          detail: "The database returns the data.",
        },
        {
          from: "api",
          to: "browser",
          label: "200 OK {\"id\":1,\"title\":\"Dune\"}",
          detail: "The backend turns the row into JSON and answers. The browser never talks to the database directly.",
          payload: "{\"id\": 1, \"title\": \"Dune\"}",
        },
      ],
    },
    examples: [
      {
        id: "client-server-log",
        title: "One server, many requests",
        language: "text",
        description: "The server's access log after several different client requests. Each line is a complete, independent request-response cycle.",
        code: `INFO:     127.0.0.1:41984 - "GET / HTTP/1.1" 200 OK
INFO:     127.0.0.1:41998 - "GET /books/1 HTTP/1.1" 200 OK
INFO:     127.0.0.1:42002 - "GET /books/99 HTTP/1.1" 404 Not Found
INFO:     127.0.0.1:42016 - "POST /books HTTP/1.1" 201 Created
INFO:     127.0.0.1:42026 - "GET /search?q=red%20shoes&limit=3 HTTP/1.1" 200 OK`,
        outputNote: "Real Uvicorn access log captured from the demo backend.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Letting the frontend connect directly to the database.",
        why: "Database credentials would be exposed and every rule bypassed.",
        fix: "Clients talk only to the backend API; only the backend talks to the database.",
      },
      {
        mistake: "Assuming the server remembers the previous request.",
        why: "HTTP is stateless.",
        fix: "Send the needed context (auth token, ids) with every request.",
      },
    ],
    bestPractices: [
      "Keep the database private; expose only an API.",
      "Design stateless endpoints so you can run several server copies.",
    ],
    realWorld: "A food-delivery company has a customer app, a restaurant tablet app and a courier app - three different clients - all calling the same FastAPI backend, which coordinates orders stored in one PostgreSQL database.",
    quiz: [
      {
        question: "In a three-tier web app, who talks to the database?",
        options: ["The browser", "The backend server", "Every client", "Nobody"],
        answer: 1,
        explanation: "Only the trusted backend connects to the database.",
      },
      {
        question: "What does \"HTTP is stateless\" mean?",
        options: [
          "Servers have no memory chips",
          "Each request is handled independently, without built-in memory of earlier ones",
          "Responses have no status codes",
          "Data is never stored",
        ],
        answer: 1,
        explanation: "Context must be sent with each request or stored explicitly (database, cache).",
      },
      {
        question: "Which is an advantage of client-server architecture?",
        options: [
          "No network needed",
          "A single source of truth for data and rules",
          "Clients can access the database directly",
          "Servers never fail",
        ],
        answer: 1,
        explanation: "Centralised data and rules is the main benefit.",
      },
    ],
  },
];
