import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "what-is-a-url",
    moduleId: "m01",
    groupId: "m01-addresses",
    title: "What Is a URL?",
    summary: "A URL is the full address of a resource on the web: scheme, host, port, path, query and fragment - each part with its own job.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["what-is-http"],
    related: ["url-parameters-concept", "what-is-an-endpoint", "localhost-and-ports"],
    keywords: ["URL", "URI", "scheme", "host", "domain", "port", "path", "query string", "fragment", "urlparse"],
    learningObjectives: [
      "Name every part of a URL and what it does",
      "Split a URL into parts with Python's urllib.parse",
      "Know which parts the server receives",
    ],
    what: `A **URL** (Uniform Resource Locator) is a complete web address:

\`\`\`text
https://api.shop.com:443/products/42/reviews?sort=newest&limit=5#top
└─┬─┘   └────┬─────┘└┬┘└────────┬─────────┘└────────┬────────┘└┬┘
scheme     host    port       path               query      fragment
\`\`\`
- **scheme** - the protocol: \`http\` or \`https\`.
- **host** - the domain name or IP address of the server.
- **port** - which program on that machine (default 80 for http, 443 for https, so usually omitted).
- **path** - which resource on the server.
- **query** - optional key=value parameters after \`?\`, separated by \`&\`.
- **fragment** - after \`#\`, used only by the browser (never sent to the server).`,
    why: "The URL is how a client says *where* to send a request and *what* it wants. As an API designer you decide what your paths and query parameters look like; as a debugger you need to spot a wrong host, port or path instantly.",
    how: `1. The browser/client reads the scheme to choose HTTP or HTTPS.
2. It resolves the host to an IP address (DNS) and connects to the port.
3. It sends the **path + query** in the request line (\`GET /products/42/reviews?sort=newest&limit=5\`) and the host in the \`Host\` header.
4. The server's router uses the path to pick an endpoint, and the query to read options.`,
    when: "Whenever you call or design an endpoint. Paths identify resources; query strings carry options.",
    whenNot: "Do not put secrets in URLs (they are logged and stored in history), and do not cram large data into query strings (servers limit URL length, often to ~8 KB).",
    where: "Your FastAPI app's routes define paths (`/products/{product_id}`); the base URL (`http://127.0.0.1:8000`) changes per environment; frontends keep the base URL in configuration.",
    analogy: "A postal address: country/delivery method (scheme), city and street (host), building entrance (port), apartment and room (path), and a note like \"leave at the back door\" (query). The fragment is a sticky note you keep for yourself - the post office never sees it.",
    explanation: [
      {
        heading: "URL vs URI vs path",
        body: "A **URI** is the general term for an identifier; a URL is a URI that also says how to reach it. In everyday API work people say \"URL\" for the full address and \"path\" or \"route\" for the part after the host.",
      },
      {
        heading: "Special characters and encoding",
        body: "URLs may only contain certain characters. Spaces and symbols are **percent-encoded**: a space becomes `%20` (or `+` in query strings), `&` becomes `%26`. Servers decode them automatically - FastAPI gives you the decoded text.",
      },
      {
        heading: "Absolute and relative",
        body: "`https://api.shop.com/products` is absolute. `/products` is relative to the current host - frontends often use relative URLs when the API is on the same domain.",
      },
    ],
    examples: [
      {
        id: "url-parse",
        title: "Taking a URL apart in Python",
        language: "python",
        filename: "url_demo.py",
        description: "`urllib.parse.urlparse` splits a URL into its components - the same split every HTTP client and server performs.",
        code: `from urllib.parse import urlparse

url = "https://api.shop.com:443/products/42/reviews?sort=newest&limit=5#top"
parts = urlparse(url)

print("scheme  :", parts.scheme)
print("host    :", parts.hostname)
print("port    :", parts.port)
print("path    :", parts.path)
print("query   :", parts.query)
print("fragment:", parts.fragment)`,
        output: `scheme  : https
host    : api.shop.com
port    : 443
path    : /products/42/reviews
query   : sort=newest&limit=5
fragment: top`,
        runnable: true,
        lineByLine: [
          {
            lines: "1",
            text: "Import the URL parser from the standard library.",
          },
          {
            lines: "3-4",
            text: "Parse a URL that has every possible part.",
          },
          {
            lines: "6-11",
            text: "Each attribute holds one component. Note the query is still one raw string - see the next topic for splitting it.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Calling `localhost:8000/items` without `http://` in code.",
        why: "Many clients cannot guess the scheme and fail.",
        fix: "Always use full URLs: `http://localhost:8000/items`.",
      },
      {
        mistake: "Expecting the server to see `#fragment`.",
        why: "Browsers never send fragments.",
        fix: "Use query parameters for data the server needs.",
      },
      {
        mistake: "Building URLs with string concatenation and unescaped user input.",
        why: "Spaces and `&` break the URL or change its meaning.",
        fix: "Use `urlencode`/`quote` or let the HTTP client build query strings (`params=`).",
      },
    ],
    bestPractices: [
      "Keep paths lowercase, noun-based and predictable.",
      "Keep the base URL in configuration, not hard-coded.",
      "Let libraries encode query strings for you.",
    ],
    realWorld: "A frontend has `API_BASE_URL=http://localhost:8000` in development and `https://api.myapp.com` in production. All calls are `${API_BASE_URL}/products/42`, so switching environments changes only scheme, host and port - never the paths.",
    quiz: [
      {
        question: "In `https://shop.com/items/7?color=red#reviews`, what is the path?",
        options: ["shop.com", "/items/7", "color=red", "reviews"],
        answer: 1,
        explanation: "The path is the part after the host and before ?.",
      },
      {
        question: "Which part is never sent to the server?",
        options: ["Path", "Query", "Fragment", "Host"],
        answer: 2,
        explanation: "The fragment stays in the browser.",
      },
      {
        question: "What is the default port of an https URL?",
        options: ["80", "443", "8000", "8080"],
        answer: 1,
        explanation: "HTTPS defaults to 443.",
      },
    ],
  },
  {
    id: "url-parameters-concept",
    moduleId: "m01",
    groupId: "m01-addresses",
    title: "Query and Path Parameters (the URL concept)",
    summary: "Two ways to put variable data into a URL: path parameters identify a resource (/users/7), query parameters adjust the request (?page=2&sort=price).",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["what-is-a-url"],
    related: ["path-parameters", "query-parameters", "rest-api", "what-is-an-endpoint"],
    keywords: [
      "query parameters",
      "path parameters",
      "query string",
      "URL parameters",
      "?",
      "&",
      "percent encoding",
      "parse_qs",
      "urlencode",
    ],
    learningObjectives: [
      "Tell path parameters from query parameters",
      "Decide which to use for a given value",
      "Parse and build query strings safely in Python",
    ],
    what: `- A **path parameter** is a variable *segment of the path*. In \`/users/7/orders\`, the \`7\` changes from user to user. API docs write the pattern as \`/users/{user_id}/orders\`.
- **Query parameters** are \`key=value\` pairs after the \`?\`, joined with \`&\`: \`?status=shipped&page=2\`. They are usually optional and can appear in any order. A key may repeat (\`tag=gift&tag=urgent\`).

Both arrive at the server as **text**. (How FastAPI declares them is covered in Module 5: \`path-parameters\` and \`query-parameters\`.)`,
    why: "Endpoints need input. Putting identity in the path and options in the query makes URLs readable, bookmarkable and cacheable, and keeps one endpoint flexible: `/products?category=books&sort=price&page=3`.",
    how: "1. The server router matches the path against patterns: `/users/{user_id}/orders` matches `/users/7/orders` and captures `user_id = \"7\"`.\n2. The query string is split on `&` and `=` and percent-decoded into key/value pairs.\n3. The framework converts the text to the declared types (FastAPI: `user_id: int`, `page: int = 1`).",
    when: "Rule of thumb:\n- **Path** - the value *identifies* which resource: ids, slugs, usernames. Required.\n- **Query** - the value *modifies* the request: filters, search terms, sorting, pagination, formats. Usually optional with defaults.",
    whenNot: "Neither is the place for secrets or for large/complex data - use headers and the request body. Avoid deep nesting of path parameters (`/a/{x}/b/{y}/c/{z}/d/{w}`).",
    where: "`GET /repos/{owner}/{repo}` (path) on GitHub, `GET /search?q=fastapi&page=2` (query), `GET /users/{user_id}/orders?status=shipped` (both).",
    analogy: "Path = the exact shelf and box in a warehouse (`aisle 7, box 42`). Query = instructions for picking (`only red ones, sorted by size, first 10`).",
    explanation: [
      {
        heading: "Side by side",
        body: `\`\`\`text
GET /users/7/orders?status=shipped&page=2
          │              └───── query: status="shipped", page="2"
          └─ path parameter: user_id="7"
\`\`\``,
      },
      {
        heading: "Everything is text",
        body: "`page=2` arrives as the string `\"2\"`. Frameworks convert it using your type declarations; without that you would call `int()` yourself and handle errors.",
      },
      {
        heading: "Encoding",
        body: "Values with spaces or symbols must be encoded: `q=red shoes & socks` becomes `q=red+shoes+%26+socks`. Otherwise the `&` would start a new parameter.",
      },
    ],
    examples: [
      {
        id: "url-params-parse",
        title: "Reading query and path parameters by hand",
        language: "python",
        filename: "url_params_demo.py",
        description: "Parse the query string, build one safely, and extract a path parameter with a pattern - a miniature version of what a web framework's router does.",
        code: `import re
from urllib.parse import parse_qs, urlencode, urlparse, quote

url = "https://api.shop.com/users/7/orders?status=shipped&page=2&tag=gift&tag=urgent"
parts = urlparse(url)

# QUERY parameters: key=value pairs after the "?"
query = parse_qs(parts.query)
print(query)
print("page is text:", repr(query["page"][0]))

# Building a query string safely (spaces and & get encoded)
print("?" + urlencode({"q": "red shoes & socks", "page": 1}))
print(quote("C++ & Python books"))

# PATH parameters: pieces of the path itself, matched by a pattern
pattern = re.compile(r"^/users/(?P<user_id>[^/]+)/orders$")
match = pattern.match(parts.path)
print(match.groupdict())`,
        output: `{'status': ['shipped'], 'page': ['2'], 'tag': ['gift', 'urgent']}
page is text: '2'
?q=red+shoes+%26+socks&page=1
C%2B%2B%20%26%20Python%20books
{'user_id': '7'}`,
        runnable: true,
        lineByLine: [
          {
            lines: "4-5",
            text: "A URL with one path parameter (7) and four query values.",
          },
          {
            lines: "8-9",
            text: "`parse_qs` returns a dict of lists - lists because a key (like tag) can repeat.",
          },
          {
            lines: "10",
            text: "Values are strings: '2', not 2.",
          },
          {
            lines: "13-14",
            text: "`urlencode` and `quote` encode spaces and special characters so they cannot break the URL.",
          },
          {
            lines: "17-19",
            text: "A regex pattern with a named group plays the role of the route `/users/{user_id}/orders` and captures user_id='7'.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Putting filters in the path (`/products/red/large/page/2`).",
        why: "Rigid, order-dependent and hard to make optional.",
        fix: "`/products?color=red&size=large&page=2`.",
      },
      {
        mistake: "Putting the resource id in the query (`/users?id=7`) for a single-resource endpoint.",
        why: "Less RESTful and less clear.",
        fix: "`/users/7`.",
      },
      {
        mistake: "Forgetting that values are strings.",
        why: "`\"10\" > \"9\"` is False as strings.",
        fix: "Convert (FastAPI does it via type hints).",
      },
    ],
    bestPractices: [
      "Identify with the path, refine with the query.",
      "Give query parameters sensible defaults.",
      "Let your client library encode parameters (e.g. httpx `params=`).",
    ],
    realWorld: "An online shop's category page calls `GET /categories/laptops/products?brand=lenovo&max_price=1200&sort=price&page=1`. The category in the path picks the resource collection; the query refines it, and changing a filter only changes the query.",
    quiz: [
      {
        question: "Which value belongs in the path?",
        options: ["sort=price", "page=3", "the order id 1042", "search term"],
        answer: 2,
        explanation: "Identifiers go in the path.",
      },
      {
        question: "What does `parse_qs(\"tag=a&tag=b\")` return?",
        options: ["{'tag': 'b'}", "{'tag': ['a', 'b']}", "['a', 'b']", "An error"],
        answer: 1,
        explanation: "Keys can repeat, so values are lists.",
      },
      {
        question: "How is a space usually encoded in a query string?",
        options: ["_", "+ or %20", "&", "#"],
        answer: 1,
        explanation: "Spaces become + (form encoding) or %20.",
      },
    ],
  },
  {
    id: "localhost-and-ports",
    moduleId: "m01",
    groupId: "m01-addresses",
    title: "Localhost and Ports",
    summary: "localhost (127.0.0.1) is your own computer; a port is the numbered door a program listens on - together they explain http://127.0.0.1:8000.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 14,
    prerequisites: ["what-is-a-server", "what-is-a-url"],
    related: ["http-vs-https", "client-server-architecture"],
    keywords: ["localhost", "127.0.0.1", "port", "8000", "0.0.0.0", "IP address", "address already in use", "loopback"],
    learningObjectives: [
      "Explain what localhost and 127.0.0.1 mean",
      "Explain what a port is and name common default ports",
      "Choose between 127.0.0.1 and 0.0.0.0 as a bind address",
      "Fix \"address already in use\"",
    ],
    what: `- **localhost** is a special name that always means *this computer*. It resolves to the **loopback** address \`127.0.0.1\` (IPv6: \`::1\`). Traffic to it never leaves your machine.
- A **port** is a number from 0 to 65535 that identifies *which program* on a machine should receive a connection. An IP address finds the computer; the port finds the program.

So \`http://127.0.0.1:8000\` means: "use HTTP, connect to my own computer, and talk to whatever program listens on port 8000" - your FastAPI dev server.`,
    why: "During development you run the client (browser) and the server on the same machine. localhost lets them talk without a network, and ports let several servers (API, database, frontend dev server) run side by side.",
    how: `1. A server asks the OS to **bind** to an address and port, e.g. \`127.0.0.1:8000\`, and listens.
2. Only one program can listen on a given address+port at a time.
3. A client connects to that address and port; the OS hands the connection to the listening program.
4. If nothing listens, the client gets "connection refused".`,
    when: "Every local development session: `fastapi dev main.py` serves at `http://127.0.0.1:8000`, Swagger UI at `http://127.0.0.1:8000/docs`.",
    whenNot: "Other devices (your phone, a teammate's laptop) cannot reach your `127.0.0.1` - for them it means *their own* machine. To be reachable from outside, bind to `0.0.0.0` (all network interfaces) - only on trusted networks or inside containers.",
    where: "Common ports: 80 (HTTP), 443 (HTTPS), 22 (SSH), 5432 (PostgreSQL), 3306 (MySQL), 6379 (Redis), 8000 (FastAPI/Uvicorn default), 5173 (Vite) and 3000 (React dev servers). Docker maps ports with `-p 8000:8000` (m16).",
    analogy: "localhost is your own home address. Ports are the numbered doors of your home: door 8000 leads to the API, door 5432 to the database. A visitor (client) needs both the address and the right door.",
    explanation: [
      {
        heading: "127.0.0.1 vs 0.0.0.0",
        body: `- \`--host 127.0.0.1\` (the default) - only programs on your machine can connect. Safe for development.
- \`--host 0.0.0.0\` - listen on all network interfaces, so other machines (or Docker's port mapping) can connect. \`fastapi run\` uses this by default because it is meant for production/containers.

\`0.0.0.0\` is a bind address, not an address you type into a browser.`,
      },
      {
        heading: "Choosing a port",
        body: "Ports below 1024 usually need admin rights. For development pick anything above 1024 that is free: `uvicorn main:app --port 8001` or `fastapi dev main.py --port 8001`.",
      },
      {
        heading: "\"Address already in use\"",
        body: "Another process - often an old server you forgot in another terminal - already listens on the port. Stop it (CTRL+C in its terminal), or find it: `lsof -i :8000` (Linux/macOS) or `netstat -ano | findstr :8000` (Windows), or simply use another port.",
      },
    ],
    examples: [
      {
        id: "port-in-use",
        title: "Starting a second server on a busy port",
        language: "bash",
        description: "A server is already running on port 8765. Starting another one on the same port fails.",
        code: "uvicorn main:app --port 8765",
        output: `INFO:     Started server process [31941]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
ERROR:    [Errno 98] error while attempting to bind on address ('127.0.0.1', 8765): address already in use
INFO:     Waiting for application shutdown.
INFO:     Application shutdown complete.`,
        outputNote: "Real Uvicorn 0.55 output. Errno 98 is Linux's code; macOS and Windows show different numbers with the same meaning.",
      },
      {
        id: "port-check",
        title: "Is anything listening on a port?",
        language: "python",
        filename: "port_check.py",
        description: "Try to connect to two local ports and resolve the name localhost.",
        code: `import socket

for port in (8765, 9999):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(1)
        result = s.connect_ex(("127.0.0.1", port))   # 0 means "connected"
        state = "something is listening" if result == 0 else "nothing is listening"
        print(f"127.0.0.1:{port} -> {state}")

print("localhost resolves to:", socket.gethostbyname("localhost"))`,
        run: "python port_check.py",
        output: `127.0.0.1:8765 -> something is listening
127.0.0.1:9999 -> nothing is listening
localhost resolves to: 127.0.0.1`,
        outputNote: "Real output with a demo server running on port 8765. Not runnable in the browser (it needs real network sockets).",
        lineByLine: [
          {
            lines: "4-5",
            text: "Create a TCP socket with a one-second timeout.",
          },
          {
            lines: "6",
            text: "`connect_ex` returns 0 if a program accepted the connection, an error number otherwise.",
          },
          {
            lines: "10",
            text: "The name localhost resolves to the loopback address 127.0.0.1.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Opening `http://0.0.0.0:8000` in the browser.",
        why: "0.0.0.0 is a bind address meaning \"all interfaces\", not a destination.",
        fix: "Browse to `http://127.0.0.1:8000` or `http://localhost:8000`.",
      },
      {
        mistake: "Telling a teammate to open `http://localhost:8000`.",
        why: "localhost is *their* machine.",
        fix: "Share your LAN IP with the server bound to 0.0.0.0, or deploy it.",
      },
      {
        mistake: "Using `https://` for the local dev server.",
        why: "The dev server speaks plain HTTP; the TLS handshake fails.",
        fix: "Use `http://` locally.",
      },
    ],
    bestPractices: [
      "Bind to 127.0.0.1 in development; 0.0.0.0 only in containers or deliberately.",
      "Use the default 8000 unless it is taken; keep ports in configuration.",
      "Stop old servers before starting new ones.",
    ],
    realWorld: "A developer runs PostgreSQL on 5432, Redis on 6379, the FastAPI backend on 8000 and the React frontend on 5173 - four servers on one laptop, all reached through localhost and distinguished only by port.",
    quiz: [
      {
        question: "What does 127.0.0.1 refer to?",
        options: ["Google's server", "Your own computer", "The router", "Any computer on the network"],
        answer: 1,
        explanation: "It is the loopback address: this machine.",
      },
      {
        question: "What is a port used for?",
        options: [
          "Identifying the program on a machine that receives the connection",
          "Encrypting traffic",
          "Storing data",
          "Naming domains",
        ],
        answer: 0,
        explanation: "IP finds the machine, the port finds the program.",
      },
      {
        question: "Your server fails with \"address already in use\". Most likely cause?",
        options: ["No internet", "Another process already listens on that port", "Wrong Python version", "Missing JSON"],
        answer: 1,
        explanation: "Only one program can listen on an address+port.",
      },
      {
        question: "Which --host lets other machines reach your dev server?",
        options: ["127.0.0.1", "localhost", "0.0.0.0", "::1"],
        answer: 2,
        explanation: "0.0.0.0 listens on all interfaces.",
      },
    ],
  },
];
