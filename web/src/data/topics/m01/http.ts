import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "what-is-http",
    moduleId: "m01",
    groupId: "m01-http",
    title: "What Is HTTP?",
    summary: "HTTP is the language of the web: a simple text-based protocol where a client sends a request and the server sends back exactly one response.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["client-server-architecture"],
    related: ["http-request", "http-response", "http-vs-https", "http-methods"],
    keywords: ["HTTP", "HyperText Transfer Protocol", "protocol", "HTTP/1.1", "HTTP/2", "HTTP/3", "TCP", "stateless"],
    learningObjectives: [
      "Define HTTP and the idea of a protocol",
      "Describe the request-response pattern and statelessness",
      "Recognise HTTP/1.1, HTTP/2 and HTTP/3 at a high level",
    ],
    what: `**HTTP** (HyperText Transfer Protocol) is the set of rules browsers, apps and servers use to exchange data on the web. A **protocol** is an agreed format for a conversation - like the rules for writing a postal address so any post office can deliver a letter.

HTTP's conversation is always the same:
1. the **client** sends a **request** (what it wants),
2. the **server** sends back one **response** (the result).`,
    why: "Without a shared protocol, every browser would need special code for every website. HTTP gives the whole web one common language, so any client can talk to any server - including the API you are about to build.",
    how: `1. The client opens a **TCP connection** to the server (TCP guarantees the bytes arrive complete and in order).
2. It sends a request as text: a **request line** (method, path, version), **headers**, an empty line, and an optional **body**.
3. The server replies with a **status line** (version, status code, reason), headers, an empty line, and an optional body.
4. The connection may be reused for more requests (keep-alive) or closed.

Each request is independent: HTTP is **stateless**.`,
    when: "Every time a browser loads a page, an app calls an API, or a service calls another service over the web.",
    whenNot: "HTTP's one-request-one-response model is awkward for real-time pushes (chat, live prices) - WebSockets or server-sent events are better there (Module 14). Never send sensitive data over plain HTTP on the internet - use HTTPS.",
    where: "Every FastAPI endpoint is an HTTP endpoint; Uvicorn is an HTTP server; curl, browsers and httpx are HTTP clients.",
    analogy: "Ordering by post with a standard form: you fill in the order form (request) in a fixed layout, and the shop always replies with a standard reply slip (response) that starts with a code like \"200 OK - shipped\" or \"404 - we do not sell that\".",
    explanation: [
      {
        heading: "Versions",
        body: `- **HTTP/1.1** (1997) - text-based, still everywhere, what you see in raw examples.
- **HTTP/2** (2015) - binary framing, many requests in parallel over one connection.
- **HTTP/3** (2022) - runs over QUIC (UDP) for faster connections on unreliable networks.

The *meaning* (methods, status codes, headers) is identical in all versions. Your FastAPI code does not change - the servers and proxies handle the wire format.`,
      },
      {
        heading: "Statelessness and how apps still \"remember\" you",
        body: "The server does not remember previous requests. To stay logged in, the client sends a token or cookie in a header with **every** request, and the server looks it up each time (Module 10).",
      },
      {
        heading: "Anatomy at a glance",
        body: `\`\`\`text
REQUEST                         RESPONSE
GET /books/1 HTTP/1.1           HTTP/1.1 200 OK            <- first line
Host: 127.0.0.1:8000            content-type: application/json  <- headers
Accept: application/json        content-length: 23
                                                            <- empty line
(no body)                       {"id":1,"title":"Dune"}   <- body
\`\`\``,
      },
    ],
    examples: [
      {
        id: "http-raw-get",
        title: "A complete HTTP exchange, byte for byte",
        language: "http",
        description: "This is the entire request a client sends to read book 1, and the server's entire response. Nothing is hidden - HTTP/1.1 really is this readable.",
        code: `GET /books/1 HTTP/1.1
Host: 127.0.0.1:8000
Accept: application/json
Connection: close`,
        output: `HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 23
content-type: application/json
connection: close

{"id":1,"title":"Dune"}`,
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
        lineByLine: [
          {
            lines: "1",
            text: "Request line: method GET, path /books/1, protocol HTTP/1.1.",
          },
          {
            lines: "2",
            text: "Host header: which site the client wants (one server can host many).",
          },
          {
            lines: "3",
            text: "Accept: the client prefers JSON.",
          },
          {
            lines: "4",
            text: "Connection: close - ask the server to close the connection after responding.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Thinking HTTP is the same as HTML.",
        why: "HTML is a document format; HTTP is the protocol that transports documents, JSON, images and anything else.",
        fix: "HTTP = delivery service, HTML/JSON = what is in the package.",
      },
      {
        mistake: "Expecting the server to remember earlier requests.",
        why: "HTTP is stateless.",
        fix: "Send identification (tokens, cookies) with every request.",
      },
    ],
    bestPractices: [
      "Learn to read raw requests and responses - it makes debugging much easier.",
      "Use `curl -v` or the browser's Network tab to see real HTTP traffic.",
    ],
    realWorld: "When a mobile banking app shows your balance, it sends `GET /accounts/123/balance` with an `Authorization` header over HTTPS. The server checks the token, reads the balance and replies `200 OK` with a small JSON body - a single HTTP round trip.",
    quiz: [
      {
        question: "How many responses does a server send to one HTTP request?",
        options: ["Zero or more", "Exactly one", "Two", "As many as it wants"],
        answer: 1,
        explanation: "HTTP is strictly one request -> one response.",
      },
      {
        question: "What separates the headers from the body in an HTTP message?",
        options: ["A comma", "An empty line", "The word BODY", "A semicolon"],
        answer: 1,
        explanation: "An empty line (CRLF CRLF) marks the end of the headers.",
      },
      {
        question: "Which part of an HTTP request contains the method?",
        options: ["The body", "A header", "The first (request) line", "The URL fragment"],
        answer: 2,
        explanation: "The request line holds method, path and version.",
      },
    ],
  },
  {
    id: "http-vs-https",
    moduleId: "m01",
    groupId: "m01-http",
    title: "HTTP vs HTTPS",
    summary: "HTTPS is HTTP inside an encrypted TLS tunnel: nobody in between can read or change the data, and certificates prove you are talking to the real server.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["what-is-http"],
    related: ["http-headers", "localhost-and-ports"],
    keywords: ["HTTPS", "TLS", "SSL", "certificate", "encryption", "port 443", "Let's Encrypt", "padlock", "man-in-the-middle"],
    learningObjectives: [
      "Explain what HTTPS adds to HTTP (encryption, integrity, authentication)",
      "Describe the TLS handshake at a high level",
      "Know when plain HTTP is acceptable and where TLS is usually terminated",
    ],
    what: `**HTTPS** = HTTP + **TLS** (Transport Layer Security; its old name was SSL). The HTTP messages are exactly the same, but they travel inside an encrypted connection. HTTPS gives three guarantees:
- **Confidentiality** - eavesdroppers see only scrambled bytes.
- **Integrity** - nobody can secretly modify the data in transit.
- **Authentication** - a **certificate** proves the server really owns the domain.

HTTP uses port **80** by default, HTTPS port **443**.`,
    why: "On plain HTTP, anyone on the path - public Wi-Fi, a compromised router, an ISP - can read passwords and tokens or inject content. Browsers mark HTTP sites as \"Not secure\", and many features (and app stores) require HTTPS.",
    how: `1. The client connects to port 443 and starts a **TLS handshake**.
2. The server presents its **certificate** (its public key, signed by a trusted Certificate Authority such as Let's Encrypt).
3. The client checks the signature, the domain name and the expiry date.
4. Both sides agree on a shared secret key; from now on everything is encrypted.
5. Normal HTTP requests and responses flow through the encrypted tunnel.`,
    when: "Always for anything on the internet - every production API should be HTTPS only.",
    whenNot: "Plain HTTP is fine on `localhost` during development (traffic never leaves your machine) and often between a load balancer and your app inside a private network, because TLS is usually **terminated** at the edge.",
    where: "In production, HTTPS is typically handled by a reverse proxy or platform in front of FastAPI (Nginx, Traefik, a cloud load balancer, Caddy). Uvicorn keeps speaking plain HTTP behind it (Module 16).",
    analogy: "HTTP is a postcard: every postal worker can read it. HTTPS is a sealed, tamper-evident envelope with an ID check on the recipient: only the right person can open it, and you would notice if someone tampered with it.",
    explanation: [
      {
        heading: "What HTTPS does NOT hide",
        body: "Observers can still see *which server* you connect to (IP address and usually the domain name) and roughly how much data flows. The path, query string, headers and body are encrypted.",
      },
      {
        heading: "Certificates",
        body: "A certificate binds a domain name (`api.example.com`) to a public key and is signed by a Certificate Authority the browser trusts. **Let's Encrypt** issues them for free and tools like Caddy or Certbot renew them automatically. An expired or mismatched certificate makes browsers show a big warning.",
      },
      {
        heading: "TLS termination",
        body: `\`\`\`text
Client --HTTPS--> Load balancer / Nginx --HTTP--> Uvicorn + FastAPI
          (encrypted on the internet)   (private network)
\`\`\`
Run Uvicorn with \`--proxy-headers\` (and trusted forwarded IPs) so FastAPI knows the original request was HTTPS.`,
      },
    ],
    examples: [
      {
        id: "https-curl-verbose",
        title: "Watching the TLS handshake with curl -v",
        language: "bash",
        description: "`-v` (verbose) prints connection details. The lines starting with `*` show TLS being negotiated and the certificate being checked before any HTTP is sent.",
        code: "curl -v https://example.com/ -o /dev/null",
        output: `*   Trying 93.184.215.14:443...
* Connected to example.com (93.184.215.14) port 443
* ALPN: curl offers h2,http/1.1
* TLSv1.3 (OUT), TLS handshake, Client hello (1):
* TLSv1.3 (IN), TLS handshake, Server hello (2):
* TLSv1.3 (IN), TLS handshake, Certificate (11):
* TLSv1.3 (IN), TLS handshake, Finished (20):
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
* Server certificate:
*  subject: CN=www.example.org
*  expire date: ...
*  issuer: C=US; O=DigiCert Inc; CN=DigiCert Global G2 TLS RSA SHA256 2020 CA1
*  SSL certificate verify ok.
> GET / HTTP/2
> Host: example.com
< HTTP/2 200`,
        outputNote: "Illustrative, abbreviated output - the IP address, TLS details and certificate issuer vary by site, curl version and network. Not captured in our sandbox (outbound traffic goes through a proxy there).",
      },
    ],
    commonMistakes: [
      {
        mistake: "Disabling certificate verification (`verify=False`, `curl -k`) to \"fix\" errors.",
        why: "It removes the authentication guarantee - a man-in-the-middle could impersonate the server.",
        fix: "Fix the certificate (or trust the correct CA) instead.",
      },
      {
        mistake: "Serving an API over plain HTTP in production.",
        why: "Tokens and passwords travel readable.",
        fix: "Put TLS in front of the app and redirect HTTP to HTTPS.",
      },
      {
        mistake: "Thinking HTTPS makes the API itself secure.",
        why: "It only protects data in transit; auth, validation and authorisation are still your job.",
        fix: "Use HTTPS *and* proper authentication/authorisation.",
      },
    ],
    bestPractices: [
      "HTTPS everywhere on the internet; HTTP only on localhost/private networks.",
      "Automate certificate renewal (Let's Encrypt, managed certificates).",
      "Terminate TLS at a reverse proxy/load balancer and configure proxy headers.",
    ],
    realWorld: "A FastAPI service on a cloud platform: the platform's load balancer holds the certificate for `api.myshop.com` and terminates TLS; containers run `fastapi run` on port 8000 over plain HTTP inside the private network. Customers only ever see `https://`.",
    quiz: [
      {
        question: "What is the default port for HTTPS?",
        options: ["80", "8000", "443", "22"],
        answer: 2,
        explanation: "HTTPS uses 443; HTTP uses 80.",
      },
      {
        question: "What does a TLS certificate prove?",
        options: [
          "That the server is fast",
          "That the server controls the domain name",
          "That the API has no bugs",
          "That the client is logged in",
        ],
        answer: 1,
        explanation: "It binds the domain to a public key, signed by a trusted authority.",
      },
      {
        question: "Which part of an HTTPS request can an eavesdropper still see?",
        options: ["The JSON body", "The Authorization header", "The server's IP address", "The query string"],
        answer: 2,
        explanation: "The destination IP (and usually domain) is visible; the HTTP content is encrypted.",
      },
    ],
  },
  {
    id: "http-request",
    moduleId: "m01",
    groupId: "m01-http",
    title: "The HTTP Request",
    summary: "An HTTP request has four parts - method, target URL, headers and an optional body - and together they tell the server exactly what the client wants.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["what-is-http"],
    related: ["http-methods", "http-headers", "request-body-concept", "url-parameters-concept", "http-response"],
    keywords: ["HTTP request", "request line", "method", "path", "headers", "body", "Host", "Content-Type"],
    learningObjectives: [
      "Name and identify the parts of an HTTP request",
      "Write a raw HTTP request by hand",
      "Map each part of a request to where FastAPI reads it",
    ],
    what: `An **HTTP request** is the message a client sends to a server. It has:
1. **Request line** - \`METHOD /path?query HTTP/1.1\` - *what* to do and *to which resource*.
2. **Headers** - \`Name: value\` lines with metadata (who I am, what format I send/accept, my credentials).
3. **Empty line** - marks the end of the headers.
4. **Body** (optional) - the data being sent, e.g. JSON for creating something.`,
    why: "Every piece of information your endpoint receives comes from one of these parts. When you write FastAPI code you are really saying \"read this value from the path / the query / a header / the body\".",
    how: `Where FastAPI reads each part (preview of Module 5):
- method + path -> which endpoint runs (\`@app.post("/books")\`),
- path parameters -> \`/books/{book_id}\` -> \`book_id: int\`,
- query parameters -> \`?q=shoes\` -> \`q: str\`,
- headers -> \`user_agent: Annotated[str | None, Header()]\`,
- body -> a Pydantic model parameter \`book: BookIn\`.`,
    when: "Understand this before designing any endpoint: decide which data belongs in the path, query, headers or body.",
    whenNot: "Never put secrets (passwords, tokens) in the URL path or query - URLs are logged and stored in browser history. Use headers or the body. GET requests should not carry a body.",
    where: "DevTools -> Network -> a request -> *Headers* and *Payload* tabs; Swagger UI's \"Try it out\" shows the curl command it generates; FastAPI's `Request` object gives raw access when needed.",
    analogy: "A parcel: the address label is the request line (where and what service), the stickers (\"Fragile\", \"Express\", sender ID) are headers, and the box contents are the body.",
    explanation: [
      {
        heading: "Required and common headers",
        body: `- \`Host\` - required in HTTP/1.1; which site.
- \`Content-Type\` - format of the body (\`application/json\`).
- \`Content-Length\` - body size in bytes.
- \`Accept\` - formats the client can handle.
- \`Authorization\` - credentials (\`Bearer <token>\`).
- \`User-Agent\` - client software.`,
      },
      {
        heading: "What happens with bad input",
        body: "If the body does not match what the endpoint expects, FastAPI answers **422 Unprocessable Content** and explains exactly which field is wrong - see the second example, where an empty JSON object `{}` was sent but `title` is required.",
      },
    ],
    examples: [
      {
        id: "request-anatomy-post",
        title: "A request with all four parts",
        language: "http",
        description: "Creating a book: request line, four headers, empty line, JSON body.",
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
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
        lineByLine: [
          {
            lines: "1",
            text: "Request line: method POST, target /books, HTTP version.",
          },
          {
            lines: "2",
            text: "Host: which server/site.",
          },
          {
            lines: "3",
            text: "Content-Type: the body is JSON.",
          },
          {
            lines: "4",
            text: "Content-Length: the body is 24 bytes - the server reads exactly that many.",
          },
          {
            lines: "5",
            text: "Connection: close after the response.",
          },
          {
            lines: "6",
            text: "The empty line ends the headers.",
          },
          {
            lines: "7",
            text: "The body: the data for the new book.",
          },
        ],
      },
      {
        id: "request-invalid-body",
        title: "A request whose body is missing a required field",
        language: "http",
        description: "The same endpoint with an empty JSON object. The backend rejects it before running any business logic.",
        code: `POST /books HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json
Content-Length: 2
Connection: close

{}`,
        output: `HTTP/1.1 422 Unprocessable Content
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 88
content-type: application/json
connection: close

{"detail":[{"type":"missing","loc":["body","title"],"msg":"Field required","input":{}}]}`,
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
        lineByLine: [
          {
            lines: "7",
            text: "`{}` is valid JSON, but it lacks the required `title` field.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Sending JSON without `Content-Type: application/json`.",
        why: "The server may not treat the body as JSON.",
        fix: "Always set the header (fetch, curl `-H`, httpx `json=` does it for you).",
      },
      {
        mistake: "Putting a password in the query string (`/login?password=...`).",
        why: "URLs end up in logs, proxies and history.",
        fix: "Send credentials in the body or the Authorization header over HTTPS.",
      },
      {
        mistake: "Sending a body with GET.",
        why: "Many servers, proxies and clients ignore or reject it.",
        fix: "Use query parameters for GET; use POST for complex queries if needed.",
      },
    ],
    bestPractices: [
      "Identifiers in the path, options in the query, data in the body, metadata/credentials in headers.",
      "Inspect requests in DevTools or with `curl -v` while developing.",
    ],
    realWorld: "A to-do app's \"save\" sends `PATCH /todos/31` with `Authorization: Bearer eyJ...`, `Content-Type: application/json` and body `{\"done\": true}`. The id is in the path, the user's identity in a header and the change in the body - each part doing its job.",
    quiz: [
      {
        question: "Which part of a request says which resource is targeted?",
        options: ["The body", "The path in the request line", "The User-Agent header", "The status code"],
        answer: 1,
        explanation: "The target (path + query) is in the request line.",
      },
      {
        question: "Where should a bearer token be sent?",
        options: ["In the query string", "In the Authorization header", "In the path", "In the Host header"],
        answer: 1,
        explanation: "Credentials belong in the Authorization header.",
      },
      {
        question: "What does Content-Length tell the server?",
        options: ["How long to wait", "How many bytes the body has", "How many headers there are", "The URL length"],
        answer: 1,
        explanation: "It tells the server how many bytes of body to read.",
      },
    ],
  },
  {
    id: "http-response",
    moduleId: "m01",
    groupId: "m01-http",
    title: "The HTTP Response",
    summary: "An HTTP response is the server's answer: a status line with a code, headers describing the content, and usually a body - JSON, in the case of APIs.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["http-request"],
    related: ["http-status-codes", "http-headers", "what-is-json"],
    keywords: ["HTTP response", "status line", "status code", "response headers", "response body", "Content-Type", "Allow"],
    learningObjectives: [
      "Name and identify the parts of an HTTP response",
      "Read a status line and the most important response headers",
      "Explain how FastAPI builds a response from your return value",
    ],
    what: `An **HTTP response** is the message a server sends back. It has:
1. **Status line** - \`HTTP/1.1 200 OK\`: the protocol version, a 3-digit **status code** and a short reason phrase.
2. **Headers** - metadata: \`content-type\`, \`content-length\`, \`date\`, \`server\`, maybe \`set-cookie\`, \`allow\`, \`location\`...
3. **Empty line**.
4. **Body** (optional) - the actual content; for APIs usually JSON.`,
    why: "The client decides what to do based on the response: show data (200), show \"not found\" (404), ask the user to log in (401), or show a form error (422). A clear, correct response is half of a good API.",
    how: `In FastAPI:
1. Your function returns a value (dict, list, Pydantic model).
2. FastAPI converts it to JSON (the body).
3. It sets \`content-type: application/json\` and \`content-length\`.
4. It uses status 200 by default, or the \`status_code=\` you declared (e.g. 201), or the code from an \`HTTPException\` you raised.
5. Uvicorn adds \`date\` and \`server\` and sends the bytes.`,
    when: "Every request gets a response - including errors. Design both the success and error responses of every endpoint.",
    whenNot: "Do not return 200 for failures with an `\"error\"` field in the body; do not put huge payloads in a single response when pagination or streaming would be better.",
    where: "DevTools -> Network -> Response / Headers; `response.status_code`, `response.headers` and `response.json()` in TestClient or httpx.",
    analogy: "The reply slip from a shop: at the top a code (\"200 - here is your order\", \"404 - not in stock\"), a few notes about the package (headers), and the package itself (body).",
    explanation: [
      {
        heading: "Useful response headers",
        body: `- \`content-type\` - format of the body.
- \`content-length\` - size in bytes.
- \`location\` - URL of a newly created resource or a redirect target.
- \`allow\` - methods permitted on this path (sent with 405).
- \`set-cookie\` - store a cookie in the browser.
- \`cache-control\` - how long the response may be cached.`,
      },
      {
        heading: "Empty bodies",
        body: "Some responses have no body: **204 No Content** (e.g. after DELETE) and **304 Not Modified**. Headers are still sent.",
      },
    ],
    examples: [
      {
        id: "response-anatomy-ok",
        title: "A successful response",
        language: "http",
        description: "The response to `GET /books/1`. Look at the parts: status line, headers, empty line, JSON body.",
        code: `GET /books/1 HTTP/1.1
Host: 127.0.0.1:8000
Accept: application/json
Connection: close`,
        output: `HTTP/1.1 200 OK
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 23
content-type: application/json
connection: close

{"id":1,"title":"Dune"}`,
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
      },
      {
        id: "response-405-allow",
        title: "An error response with a helpful header",
        language: "http",
        description: "The demo backend has no DELETE endpoint for books. The response says so with status 405 and an `allow` header listing the methods that do work.",
        code: `DELETE /books/1 HTTP/1.1
Host: 127.0.0.1:8000
Connection: close`,
        output: `HTTP/1.1 405 Method Not Allowed
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
allow: GET
content-length: 31
content-type: application/json
connection: close

{"detail":"Method Not Allowed"}`,
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Only reading the body and ignoring the status code.",
        why: "An error body can look like data.",
        fix: "Check the status code first, then parse the body.",
      },
      {
        mistake: "Returning HTML error pages from a JSON API.",
        why: "Clients expect JSON and fail to parse.",
        fix: "Return JSON errors (FastAPI does this by default with `{\"detail\": ...}`).",
      },
    ],
    bestPractices: [
      "Always return an accurate status code.",
      "Keep a consistent JSON error format across the API.",
      "Use 201 + the created resource for POST, 204 for DELETE with no body.",
    ],
    realWorld: "A file-storage API responds to `POST /files` with `201 Created`, a `location: /files/8f3a` header pointing to the new file, and a JSON body with its metadata - the client can show it immediately and knows where to fetch it later.",
    quiz: [
      {
        question: "What is in the first line of a response?",
        options: [
          "The method and path",
          "Protocol version, status code and reason phrase",
          "The JSON body",
          "The Host header",
        ],
        answer: 1,
        explanation: "The status line: e.g. HTTP/1.1 404 Not Found.",
      },
      {
        question: "Which header tells the client the body is JSON?",
        options: ["accept", "content-type: application/json", "server", "date"],
        answer: 1,
        explanation: "content-type describes the format of the body.",
      },
      {
        question: "Which response normally has no body?",
        options: ["200 OK", "201 Created", "204 No Content", "404 Not Found"],
        answer: 2,
        explanation: "204 means success with no content.",
      },
    ],
  },
  {
    id: "http-methods",
    moduleId: "m01",
    groupId: "m01-http",
    title: "HTTP Methods: GET, POST, PUT, PATCH, DELETE",
    summary: "The method is the verb of a request: GET reads, POST creates, PUT replaces, PATCH partially updates and DELETE removes - see all five working on one resource.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 20,
    prerequisites: ["http-request"],
    related: ["rest-api", "http-status-codes", "what-is-an-endpoint"],
    keywords: ["GET", "POST", "PUT", "PATCH", "DELETE", "HTTP verbs", "CRUD", "idempotent", "safe", "HEAD", "OPTIONS"],
    learningObjectives: [
      "Choose the correct method for read, create, replace, partial update and delete",
      "Explain the difference between PUT and PATCH",
      "Explain safe and idempotent methods",
      "Match methods to CRUD operations and typical status codes",
    ],
    what: `The **HTTP method** (also called *verb*) tells the server what kind of action the client wants:
- **GET** - read data. Must not change anything. No body.
- **POST** - create a new resource (or trigger a processing action). Has a body.
- **PUT** - replace a resource completely with the body sent.
- **PATCH** - change only the fields sent in the body.
- **DELETE** - remove a resource.

Less common: **HEAD** (GET without body), **OPTIONS** (which methods are allowed? used by CORS).`,
    why: "Methods give the same URL several meanings in a standard, predictable way, and they carry guarantees (safe, idempotent) that browsers, caches, proxies and retry logic depend on.",
    how: `CRUD mapping and typical responses:
\`\`\`text
Create  POST   /tasks        -> 201 Created + new task
Read    GET    /tasks        -> 200 + list
        GET    /tasks/{id}   -> 200 or 404
Update  PUT    /tasks/{id}   -> 200 (full replacement) or 404
        PATCH  /tasks/{id}   -> 200 (partial update) or 404
Delete  DELETE /tasks/{id}   -> 204 No Content or 404
\`\`\``,
    when: "Pick the method by intent: reading -> GET; creating -> POST; full replacement where the client sends the whole object -> PUT; small edits like toggling `done` -> PATCH; removing -> DELETE.",
    whenNot: "Do not use GET for anything that changes data. Do not use POST for everything - you lose the meaning and the safety/idempotency guarantees. Do not use PUT when the client only sends some fields (missing fields would be reset).",
    where: "FastAPI has one decorator per method: `@app.get`, `@app.post`, `@app.put`, `@app.patch`, `@app.delete`. HTML forms can only send GET and POST; JavaScript and API clients can send all.",
    analogy: "A shared notebook of recipes: GET = read a recipe; POST = add a new recipe page; PUT = tear out a page and write a completely new one in its place; PATCH = correct one ingredient with a pen; DELETE = remove the page.",
    explanation: [
      {
        heading: "PUT vs PATCH",
        body: `Current task: \`{"title": "Learn HTTP", "done": false}\`.
- \`PUT {"done": true}\` -> the whole task is replaced; with our model \`title\` is required, so this would fail with 422 (or, with defaults, the title would be lost).
- \`PATCH {"done": true}\` -> only \`done\` changes; the title stays.

In the example, PUT sends the full object and PATCH sends one field.`,
      },
      {
        heading: "Safe and idempotent",
        body: `- **Safe** (no changes): GET, HEAD, OPTIONS.
- **Idempotent** (repeating has the same effect as doing it once): GET, HEAD, OPTIONS, PUT, DELETE.
- **Neither**: POST (repeat = another resource). PATCH is not guaranteed idempotent.

Idempotency matters for retries: a client can safely retry a timed-out PUT or DELETE, but retrying a POST may create duplicates.`,
      },
      {
        heading: "Method not allowed",
        body: "If a path exists but the method does not, the server replies **405 Method Not Allowed** with an `allow` header - see \"The HTTP Response\".",
      },
    ],
    examples: [
      {
        id: "methods-crud-tasks",
        title: "All five methods on one resource",
        language: "python",
        filename: "main.py",
        description: "A small task API with GET, POST, PUT, PATCH and DELETE. A test script then calls each endpoint in sequence with FastAPI's TestClient and prints method, status code and response body.",
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

tasks = {1: {"id": 1, "title": "Learn HTTP", "done": False}}


class TaskIn(BaseModel):
    title: str
    done: bool = False


class TaskPatch(BaseModel):
    title: str | None = None
    done: bool | None = None


@app.get("/tasks")                       # READ the whole collection
def list_tasks():
    return list(tasks.values())


@app.post("/tasks", status_code=201)     # CREATE a new task
def create_task(task: TaskIn):
    new_id = max(tasks, default=0) + 1
    tasks[new_id] = {"id": new_id, **task.model_dump()}
    return tasks[new_id]


@app.put("/tasks/{task_id}")             # REPLACE a task completely
def replace_task(task_id: int, task: TaskIn):
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    tasks[task_id] = {"id": task_id, **task.model_dump()}
    return tasks[task_id]


@app.patch("/tasks/{task_id}")           # UPDATE only some fields
def update_task(task_id: int, changes: TaskPatch):
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    tasks[task_id].update(changes.model_dump(exclude_unset=True))
    return tasks[task_id]


@app.delete("/tasks/{task_id}", status_code=204)   # DELETE a task
def delete_task(task_id: int):
    if tasks.pop(task_id, None) is None:
        raise HTTPException(status_code=404, detail="Task not found")`,
        request: `GET /tasks
POST /tasks {"title": "Learn FastAPI"}
PUT /tasks/1 {"title": "Learn HTTP well", "done": true}
PATCH /tasks/2 {"done": true}
DELETE /tasks/1
GET /tasks
DELETE /tasks/1`,
        output: `GET    /tasks                          -> 200 [{"id":1,"title":"Learn HTTP","done":false}]
POST   /tasks {"title":"Learn FastAPI"} -> 201 {"id":2,"title":"Learn FastAPI","done":false}
PUT    /tasks/1 (full object)          -> 200 {"id":1,"title":"Learn HTTP well","done":true}
PATCH  /tasks/2 {"done":true}          -> 200 {"id":2,"title":"Learn FastAPI","done":true}
DELETE /tasks/1                        -> 204 
GET    /tasks                          -> 200 [{"id":2,"title":"Learn FastAPI","done":true}]
DELETE /tasks/1 (again)                -> 404 {"detail":"Task not found"}`,
        outputNote: "Real responses captured with FastAPI 0.165's TestClient, in this order. Note the empty body for 204 and the 404 when deleting the same task twice.",
        lineByLine: [
          {
            lines: "6",
            text: "In-memory storage: one task to start with.",
          },
          {
            lines: "9-11",
            text: "The full shape of a task, used by POST and PUT (title required).",
          },
          {
            lines: "14-16",
            text: "For PATCH every field is optional, so the client may send just one.",
          },
          {
            lines: "19-21",
            text: "GET the collection: safe, changes nothing.",
          },
          {
            lines: "24-28",
            text: "POST creates a task with the next id and answers 201.",
          },
          {
            lines: "31-36",
            text: "PUT replaces the whole task with the body.",
          },
          {
            lines: "39-44",
            text: "PATCH updates only the fields the client actually sent (`exclude_unset=True`).",
          },
          {
            lines: "47-50",
            text: "DELETE removes the task and answers 204 with no body; unknown id -> 404.",
          },
        ],
        executionSteps: [
          "GET /tasks returns the single starting task (200).",
          "POST creates task 2 with done defaulting to false (201).",
          "PUT replaces task 1 completely with the new title and done=true (200).",
          "PATCH changes only `done` of task 2; its title is untouched (200).",
          "DELETE removes task 1 (204, empty body).",
          "GET /tasks now lists only task 2.",
          "Deleting task 1 again returns 404 - DELETE is idempotent: the state is the same, but the response says it is already gone.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Using GET with side effects (`GET /tasks/1/delete`).",
        why: "Crawlers, prefetchers and caches may call GET URLs automatically.",
        fix: "Use DELETE /tasks/1.",
      },
      {
        mistake: "Using PUT for partial updates.",
        why: "Fields the client did not send are reset or rejected.",
        fix: "Use PATCH for partial updates.",
      },
      {
        mistake: "Returning 200 + a body for DELETE when nothing useful is returned.",
        why: "Not wrong, but 204 communicates intent more clearly.",
        fix: "Use `status_code=204` and return nothing.",
      },
    ],
    bestPractices: [
      "GET for reads, POST for creates, PUT for full replacement, PATCH for partial updates, DELETE for removal.",
      "Return 201 for creates and 204 for deletes without a body.",
      "Make PUT and DELETE idempotent so clients can retry safely.",
    ],
    realWorld: "A project-management tool: dragging a card to *Done* sends `PATCH /cards/88 {\"status\": \"done\"}`; editing the whole card in a dialog sends `PUT /cards/88` with every field; archiving sends `DELETE /cards/88`; the board loads with `GET /boards/3/cards`.",
    quiz: [
      {
        question: "You want to change only a user's email. Which method fits best?",
        options: ["GET", "POST", "PUT", "PATCH"],
        answer: 3,
        explanation: "PATCH applies a partial update.",
      },
      {
        question: "Which method must never change server data?",
        options: ["GET", "POST", "PUT", "DELETE"],
        answer: 0,
        explanation: "GET is a safe method.",
      },
      {
        question: "Why is it risky for a client to automatically retry a POST?",
        options: [
          "POST is slow",
          "POST is not idempotent - it may create duplicates",
          "POST has no body",
          "Servers block retries",
        ],
        answer: 1,
        explanation: "Each POST may create a new resource.",
      },
      {
        question: "Typical status code for a successful DELETE without body?",
        options: ["200", "201", "204", "404"],
        answer: 2,
        explanation: "204 No Content.",
      },
    ],
    challenge: {
      title: "Choose the methods",
      description: "For a library API, write the method and path for: (1) list all books, (2) add a book, (3) see book 12, (4) fix only the title of book 12, (5) replace all data of book 12, (6) remove book 12.",
      hints: ["Collection path: /books; item path: /books/{id}.", "Partial vs full update: PATCH vs PUT."],
      solution: `1. GET    /books
2. POST   /books
3. GET    /books/12
4. PATCH  /books/12
5. PUT    /books/12
6. DELETE /books/12`,
    },
  },
  {
    id: "http-status-codes",
    moduleId: "m01",
    groupId: "m01-http",
    title: "HTTP Status Codes",
    summary: "Three-digit codes that summarise the result of every request: 2xx success, 3xx redirect, 4xx client mistake, 5xx server failure - and which ones an API should use when.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["http-response"],
    related: ["http-methods", "rest-api", "python-exceptions"],
    keywords: ["status code", "200", "201", "204", "400", "401", "403", "404", "409", "422", "500", "HTTPStatus", "HTTPException"],
    learningObjectives: [
      "Classify status codes by their first digit",
      "Choose the right code for common API situations",
      "Tell 401 from 403 and 400 from 422",
      "See how FastAPI produces each code",
    ],
    what: `A **status code** is the 3-digit number in the response's first line. The first digit gives the class:
- **1xx** informational (rare in APIs)
- **2xx success** - 200 OK, 201 Created, 204 No Content
- **3xx redirection** - 301 Moved Permanently, 304 Not Modified, 307 Temporary Redirect
- **4xx client error** - the request was wrong: 400, 401, 403, 404, 405, 409, 422, 429
- **5xx server error** - the server failed: 500, 502, 503, 504`,
    why: "Clients (and monitoring tools) react to the code before reading the body: retry on 503, redirect to login on 401, show a field error on 422, alert on-call engineers on 500 spikes. Wrong codes break all of that.",
    how: `In FastAPI:
- success code: default **200**, or \`@app.post(..., status_code=201)\`;
- expected errors: \`raise HTTPException(status_code=404, detail="...")\`;
- invalid input: **422** produced automatically by validation;
- wrong method on an existing path: **405**, unknown path: **404**, automatically;
- unhandled exception in your code: **500**.`,
    when: "Every endpoint should document and return its success code and its expected error codes.",
    whenNot: "Do not invent your own numbers (e.g. 299, 499) or always return 200 with an error flag. Do not expose internal details (stack traces) in 500 bodies.",
    where: "`fastapi.status` has named constants (`status.HTTP_404_NOT_FOUND`), Python's `http.HTTPStatus` lists all codes, /docs shows the documented responses of each endpoint.",
    analogy: "Traffic lights with more detail: green family (2xx) - go, it worked; detour signs (3xx) - go elsewhere; \"you made a mistake\" signs (4xx) - fix your request; \"road closed by us\" signs (5xx) - our fault, try later.",
    explanation: [
      {
        heading: "The codes you will use most",
        body: `- **200 OK** - successful read/update.
- **201 Created** - resource created (POST).
- **204 No Content** - success, nothing to return (DELETE).
- **400 Bad Request** - malformed or logically invalid request.
- **401 Unauthorized** - not authenticated (no/invalid token). Really means *unauthenticated*.
- **403 Forbidden** - authenticated but not allowed.
- **404 Not Found** - resource does not exist.
- **405 Method Not Allowed** - wrong method for the path.
- **409 Conflict** - clashes with current state (username taken).
- **422 Unprocessable Content** - well-formed but fails validation (FastAPI's validation errors).
- **429 Too Many Requests** - rate limit hit.
- **500 Internal Server Error** - bug/crash.
- **502/503/504** - gateway or service unavailable/timeout (often infrastructure).`,
      },
      {
        heading: "401 vs 403",
        body: "401: \"Who are you?\" - log in or send a valid token. 403: \"I know who you are, and you may not do this.\"",
      },
      {
        heading: "400 vs 422",
        body: "FastAPI uses **422** when the request is syntactically fine but the data does not match the expected types/rules. Use **400** yourself for other bad requests, e.g. a business rule like \"start date must be before end date\" (some teams use 422 for those too - be consistent).",
      },
    ],
    examples: [
      {
        id: "status-httpstatus",
        title: "Python knows every status code",
        language: "python",
        filename: "status_codes.py",
        description: "The standard library's HTTPStatus enum lists codes with their official phrases.",
        code: `from http import HTTPStatus

for code in (200, 201, 204, 301, 304, 400, 401, 403, 404, 405, 409, 422, 429, 500, 502, 503):
    status = HTTPStatus(code)
    print(code, status.phrase)

print(HTTPStatus.NOT_FOUND.value, HTTPStatus.NOT_FOUND.description)`,
        output: `200 OK
201 Created
204 No Content
301 Moved Permanently
304 Not Modified
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
405 Method Not Allowed
409 Conflict
422 Unprocessable Content
429 Too Many Requests
500 Internal Server Error
502 Bad Gateway
503 Service Unavailable
404 Nothing matches the given URI`,
        runnable: true,
        lineByLine: [
          {
            lines: "1",
            text: "HTTPStatus is an enum of all standard codes.",
          },
          {
            lines: "3-5",
            text: "Look up each code and print its reason phrase.",
          },
          {
            lines: "7",
            text: "Each member also has a longer description.",
          },
        ],
      },
      {
        id: "status-fastapi",
        title: "Producing status codes in FastAPI",
        language: "python",
        filename: "main.py",
        description: "201 for creation, 409 for a duplicate, 404 for a missing user - plus the codes FastAPI produces on its own (422, 405, 500). A test script sent each request with TestClient.",
        code: `from fastapi import FastAPI, HTTPException, status

app = FastAPI()
users = {"ada": {"username": "ada"}}


@app.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(username: str):
    if username in users:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="Username taken")
    users[username] = {"username": username}
    return users[username]


@app.get("/users/{username}")
def get_user(username: str):
    if username not in users:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")
    return users[username]


@app.get("/crash")
def crash():
    return 1 / 0          # a bug -> 500 Internal Server Error`,
        request: `GET /users/ada
GET /users/bob
POST /users?username=bob
POST /users?username=bob
POST /users
PUT /users/ada
GET /crash`,
        output: `GET  /users/ada             -> 200 {"username":"ada"}
GET  /users/bob             -> 404 {"detail":"User not found"}
POST /users?username=bob    -> 201 {"username":"bob"}
POST /users?username=bob    -> 409 {"detail":"Username taken"}
POST /users                 -> 422 {"detail":[{"type":"missing","loc":["query","username"],"msg":"Field required","input":null}]}
PUT  /users/ada             -> 405 {"detail":"Method Not Allowed"}
GET  /crash                 -> 500 Internal Server Error`,
        outputNote: "Real responses from FastAPI 0.165's TestClient (configured not to re-raise server exceptions, so the 500 is visible as a client would see it).",
        lineByLine: [
          {
            lines: "1",
            text: "`status` provides readable constants like HTTP_201_CREATED.",
          },
          {
            lines: "7",
            text: "The success code for this endpoint is 201 instead of the default 200.",
          },
          {
            lines: "9-10",
            text: "A duplicate username is a conflict with the current state -> 409.",
          },
          {
            lines: "17-18",
            text: "Unknown user -> 404.",
          },
          {
            lines: "22-24",
            text: "A bug (division by zero) is not handled -> FastAPI/Starlette answer 500.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Returning 200 with `{\"error\": \"not found\"}`.",
        why: "Clients, caches and monitoring treat it as success.",
        fix: "Raise `HTTPException(404, ...)`.",
      },
      {
        mistake: "Using 401 when the user is logged in but lacks permission.",
        why: "The client will try to log in again, pointlessly.",
        fix: "Use 403 for \"not allowed\".",
      },
      {
        mistake: "Letting expected errors become 500s.",
        why: "500 means \"our bug\"; it hides the real cause and triggers alerts.",
        fix: "Catch expected cases and return the appropriate 4xx.",
      },
    ],
    bestPractices: [
      "Use the most specific correct code; stick to well-known ones.",
      "Use `status.HTTP_...` constants for readability.",
      "Keep 5xx for genuine server failures and monitor them.",
      "Document error responses of each endpoint.",
    ],
    realWorld: "A mobile app's API client has one rule per class: on 401 refresh the token and retry once; on 422 highlight the form fields from `detail[].loc`; on 429 wait and retry; on 5xx show \"something went wrong, try again\" and report to Sentry. That only works because the backend uses codes correctly.",
    quiz: [
      {
        question: "A user is logged in but tries to delete someone else's post. Which code?",
        options: ["400", "401", "403", "404"],
        answer: 2,
        explanation: "Authenticated but not permitted -> 403 Forbidden.",
      },
      {
        question: "What does a 5xx code mean?",
        options: ["The client sent bad data", "The server failed to handle a valid request", "Redirect", "Success"],
        answer: 1,
        explanation: "5xx codes indicate server-side failures.",
      },
      {
        question: "What does FastAPI return when a required query parameter is missing?",
        options: ["400", "404", "422", "500"],
        answer: 2,
        explanation: "Validation errors produce 422 Unprocessable Content.",
      },
      {
        question: "Registering a username that already exists should return...",
        options: ["200", "201", "409", "500"],
        answer: 2,
        explanation: "409 Conflict: the request clashes with the current state.",
      },
    ],
  },
  {
    id: "http-headers",
    moduleId: "m01",
    groupId: "m01-http",
    title: "HTTP Headers",
    summary: "Headers are the key-value metadata lines of requests and responses: content types, authentication, caching, client identity, CORS and more.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 14,
    prerequisites: ["http-request", "http-response"],
    related: ["request-body-concept", "http-vs-https", "frontend-backend-communication"],
    keywords: [
      "headers",
      "Content-Type",
      "Authorization",
      "Accept",
      "User-Agent",
      "Cache-Control",
      "custom header",
      "X-",
      "case-insensitive",
    ],
    learningObjectives: [
      "Explain what headers are and where they appear",
      "Recognise the most important request and response headers",
      "Read request headers and set response headers in FastAPI",
    ],
    what: "**Headers** are `Name: value` lines between the first line and the body of every HTTP message. They carry **metadata** - information *about* the message, not the main data itself. Header names are **case-insensitive** (`Content-Type` = `content-type`).",
    why: "The same body can mean different things depending on context: is it JSON or a form? Who sent it? Is it allowed to be cached? Is the user logged in? Headers answer those questions without mixing them into your data.",
    how: "- **Request headers** tell the server about the client and the body: `Content-Type`, `Authorization`, `Accept`, `User-Agent`, `Origin`, `Cookie`.\n- **Response headers** tell the client about the result: `Content-Type`, `Content-Length`, `Location`, `Set-Cookie`, `Cache-Control`, `Allow`, CORS headers like `Access-Control-Allow-Origin`.\n- Custom headers are allowed (`X-Request-ID`, `X-Server-Name`) - the `X-` prefix is a common, though no longer required, convention.",
    when: "Use headers for metadata: authentication tokens, content negotiation, caching, tracing ids, API keys, rate-limit info.",
    whenNot: "Do not put the main business data in headers (they have size limits and are poorly documented) and do not trust client-sent headers like `User-Agent` or `X-Forwarded-For` for security decisions without care.",
    where: "`Authorization: Bearer <JWT>` (m10), `X-API-Key` (m10), CORS headers (m11), `X-Process-Time` added by middleware (m11), `Content-Type: multipart/form-data` for uploads (m05).",
    analogy: "The outside of an envelope: stamps, \"Priority\", \"Do not bend\", the return address. The postal service acts on them without opening the letter (the body).",
    explanation: [
      {
        heading: "Headers you must know",
        body: `- \`Content-Type\` - format of the body (\`application/json\`, \`multipart/form-data\`, \`text/html\`).
- \`Accept\` - formats the client wants back.
- \`Authorization\` - credentials (\`Bearer eyJ...\`).
- \`User-Agent\` - client software.
- \`Cookie\` / \`Set-Cookie\` - browser cookies.
- \`Cache-Control\` - caching rules.
- \`Location\` - URL of a created resource or redirect.
- \`Origin\` + \`Access-Control-Allow-*\` - CORS.`,
      },
      {
        heading: "Header names in FastAPI",
        body: "HTTP header names use hyphens (`User-Agent`), which are not valid in Python names. FastAPI converts automatically: a parameter `user_agent` reads the `User-Agent` header.",
      },
    ],
    examples: [
      {
        id: "headers-fastapi",
        title: "Reading request headers and setting a response header",
        language: "python",
        filename: "main.py",
        description: "The endpoint echoes two request headers and adds a custom response header. A TestClient call sends custom User-Agent and Accept-Language headers and prints selected response headers.",
        code: `from typing import Annotated

from fastapi import FastAPI, Header, Response

app = FastAPI()


@app.get("/whoami")
def whoami(
    response: Response,
    user_agent: Annotated[str | None, Header()] = None,
    accept_language: Annotated[str | None, Header()] = None,
):
    response.headers["X-Server-Name"] = "demo-api"     # a custom response header
    return {"user_agent": user_agent, "accept_language": accept_language}`,
        request: `GET /whoami
User-Agent: MyBrowser/1.0
Accept-Language: en-GB`,
        output: `200 {'user_agent': 'MyBrowser/1.0', 'accept_language': 'en-GB'}
content-type: application/json
content-length: 56
x-server-name: demo-api`,
        outputNote: "Real output from FastAPI 0.165's TestClient: status and JSON body, then three response headers.",
        lineByLine: [
          {
            lines: "3",
            text: "`Header` marks a parameter as coming from a header; `Response` lets us modify the outgoing response.",
          },
          {
            lines: "11",
            text: "`user_agent` is read from the `User-Agent` header (underscore -> hyphen automatically). Optional, defaults to None.",
          },
          {
            lines: "12",
            text: "Same for `Accept-Language`.",
          },
          {
            lines: "14",
            text: "Add a custom header to the response.",
          },
          {
            lines: "15",
            text: "The body is JSON; FastAPI sets content-type and content-length for us.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting the `Bearer ` prefix in `Authorization`.",
        why: "OAuth2 bearer token parsing expects `Bearer <token>`; without it you get 401.",
        fix: "Send `Authorization: Bearer <token>`.",
      },
      {
        mistake: "Trusting `X-Forwarded-For` for client IPs blindly.",
        why: "Any client can set it.",
        fix: "Only trust it when set by your own proxy (configure trusted proxies).",
      },
      {
        mistake: "Putting large data in headers.",
        why: "Servers limit header sizes (often ~8 KB) and reject large ones.",
        fix: "Put data in the body.",
      },
    ],
    bestPractices: [
      "Always send correct `Content-Type` for bodies.",
      "Use `Authorization` for credentials, never the URL.",
      "Add a request-id header for tracing requests across services.",
    ],
    realWorld: "A microservice platform adds `X-Request-ID: 7c1e...` at the edge. Every service copies it into its logs and forwards it, so engineers can follow one user's request through ten services when debugging.",
    quiz: [
      {
        question: "Which header describes the format of the body being sent?",
        options: ["Accept", "Content-Type", "Host", "Allow"],
        answer: 1,
        explanation: "Content-Type describes the body; Accept describes what the client wants back.",
      },
      {
        question: "Are header names case-sensitive?",
        options: ["Yes", "No", "Only in HTTPS", "Only for custom headers"],
        answer: 1,
        explanation: "Header names are case-insensitive.",
      },
      {
        question: "In FastAPI, which parameter name reads the `X-Request-ID` header with `Header()`?",
        options: ["X-Request-ID", "x_request_id", "xRequestId", "request-id"],
        answer: 1,
        explanation: "FastAPI maps underscores to hyphens; names are case-insensitive.",
      },
    ],
  },
  {
    id: "request-body-concept",
    moduleId: "m01",
    groupId: "m01-http",
    title: "The Request Body",
    summary: "The body is the data a client sends with POST, PUT and PATCH requests - usually a JSON object describing the thing to create or change.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["http-request", "what-is-json"],
    related: ["http-headers", "http-methods", "request-body"],
    keywords: ["request body", "payload", "JSON body", "form data", "multipart", "Content-Type", "Content-Length"],
    learningObjectives: [
      "Explain what a request body is and which methods use it",
      "Name the common body formats and their Content-Type",
      "Send a JSON body with curl and see the server validate it",
    ],
    what: "The **request body** (also called *payload*) is the data part of a request, after the headers and the empty line. It carries the content the client wants the server to store or process - typically a JSON object like `{\"title\": \"Dune Messiah\"}`. The `Content-Type` header says how to read it, and `Content-Length` how many bytes it has.",
    why: "URLs are for *addressing* resources and are limited in size and structure. Real data - a new user with ten fields, an order with many items, an image - needs a proper container: the body.",
    how: `1. The client serialises the data (e.g. \`JSON.stringify\`) and sets \`Content-Type\`.
2. The bytes are sent after the headers.
3. The server reads \`Content-Length\` bytes and parses them according to \`Content-Type\`.
4. FastAPI then validates the parsed data against a Pydantic model (m05/m06) and gives your function a typed object - or responds 422.`,
    when: "With POST (create), PUT (replace) and PATCH (update), and for actions that need input data (e.g. `POST /predict` with features).",
    whenNot: "GET and DELETE requests normally have no body - use path and query parameters instead. Do not use the body for identifiers that belong in the path (`PUT /books/42`, not `PUT /books` with `{\"id\": 42}` only).",
    where: "JSON bodies for most API calls; `application/x-www-form-urlencoded` for classic HTML forms and the OAuth2 login form (m10); `multipart/form-data` for file uploads (m05).",
    analogy: "If the request line and headers are the envelope, the body is the letter inside.",
    explanation: [
      {
        heading: "Common body formats",
        body: `- \`application/json\` - \`{"title": "Dune"}\` - APIs.
- \`application/x-www-form-urlencoded\` - \`title=Dune&year=1965\` - simple HTML forms.
- \`multipart/form-data\` - several parts, including files - uploads.
- \`text/plain\`, \`application/octet-stream\` - raw text or bytes.`,
      },
      {
        heading: "Body vs query parameters",
        body: "Query: small, optional modifiers visible in the URL (`?page=2`). Body: the actual data, can be large and nested, not logged as part of the URL.",
      },
      {
        heading: "Size limits",
        body: "Servers and proxies limit body size (e.g. Nginx defaults to 1 MB). Large files should be uploaded as multipart or directly to object storage.",
      },
    ],
    examples: [
      {
        id: "body-curl-post",
        title: "Sending a JSON body with curl",
        language: "bash",
        description: "`-X POST` sets the method, `-H` adds the Content-Type header, `-d` provides the body.",
        code: `curl -i -X POST http://127.0.0.1:8000/books \\
  -H "Content-Type: application/json" \\
  -d '{"title": "Dune Messiah"}'`,
        output: `HTTP/1.1 201 Created
date: Sat, 05 Dec 2026 20:07:49 GMT
server: uvicorn
content-length: 31
content-type: application/json

{"id":2,"title":"Dune Messiah"}`,
        outputNote: "Real response from the demo backend. The date will differ, and the id depends on how many books were created before.",
      },
      {
        id: "body-invalid",
        title: "A body that fails validation",
        language: "http",
        description: "The body `{}` is valid JSON but lacks the required `title`. The error's `loc` says exactly where: in the body, field title.",
        code: `POST /books HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json
Content-Length: 2
Connection: close

{}`,
        output: `HTTP/1.1 422 Unprocessable Content
date: Sat, 05 Dec 2026 19:54:15 GMT
server: uvicorn
content-length: 88
content-type: application/json
connection: close

{"detail":[{"type":"missing","loc":["body","title"],"msg":"Field required","input":{}}]}`,
        outputNote: "Real raw response captured by sending this exact request over a socket to the demo backend (see \"What Is Backend Development?\"). The date will differ.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Sending form data when the API expects JSON (or vice versa).",
        why: "The server cannot parse it and returns 422.",
        fix: "Match the Content-Type the endpoint expects (see /docs).",
      },
      {
        mistake: "Wrong Content-Length when crafting requests by hand.",
        why: "The server waits for more bytes or cuts the body off.",
        fix: "Let your HTTP client compute it.",
      },
      {
        mistake: "Putting secrets in the URL instead of the body.",
        why: "URLs are logged.",
        fix: "Send sensitive data in the body over HTTPS.",
      },
    ],
    bestPractices: [
      "Use JSON bodies for API data; multipart for files.",
      "Keep bodies focused on the data of the operation; ids go in the path.",
      "Validate bodies on the server (FastAPI + Pydantic do this automatically).",
    ],
    realWorld: "A checkout sends `POST /orders` with a body `{\"items\": [{\"sku\": \"KB-01\", \"qty\": 1}], \"shipping_address\": {...}, \"coupon\": \"WELCOME10\"}` - nested, structured data that would be impossible to fit sensibly into a URL.",
    quiz: [
      {
        question: "Which methods typically carry a request body?",
        options: ["GET and DELETE", "POST, PUT and PATCH", "Only GET", "HEAD and OPTIONS"],
        answer: 1,
        explanation: "Create and update operations send data in the body.",
      },
      {
        question: "Which header tells the server how to parse the body?",
        options: ["Accept", "Content-Type", "Host", "Authorization"],
        answer: 1,
        explanation: "Content-Type describes the body format.",
      },
      {
        question: "In the 422 example, what does `\"loc\": [\"body\", \"title\"]` mean?",
        options: [
          "The title header is wrong",
          "The title field in the body is the problem",
          "The URL is wrong",
          "The server crashed",
        ],
        answer: 1,
        explanation: "loc points to the location of the invalid input.",
      },
    ],
  },
];
