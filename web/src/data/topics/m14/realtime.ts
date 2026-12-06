import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'websockets',
    moduleId: 'm14',
    groupId: 'm14-realtime',
    title: 'WebSockets',
    summary: 'Keep one connection open so client and server can send messages to each other at any time — chats, live dashboards, multiplayer games.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    prerequisites: ['what-is-http', 'async-endpoints', 'python-async-await'],
    related: ['server-sent-events', 'streaming-responses', 'long-running-tasks', 'redis-integration'],
    keywords: ['websocket', 'ws://', 'wss://', 'real-time', 'chat', 'broadcast', 'bidirectional', 'websocket_connect'],
    learningObjectives: [
      'Explain how a WebSocket differs from normal HTTP request/response',
      'Write a WebSocket endpoint that accepts, receives and sends messages',
      'Handle disconnects and broadcast to many clients with a connection manager',
      'Test a WebSocket endpoint with TestClient.websocket_connect',
      'Know the scaling limits (one process memory, need for Redis pub/sub)',
    ],
    what:
      'A **WebSocket** is a long-lived, two-way connection between a client (usually a browser) and a server.\n\nWith normal HTTP the client must ask every time and the server can only answer. With a WebSocket, after one initial *handshake*, **both sides can send messages whenever they want** over the same open connection, with very little overhead per message.\n\nURLs start with `ws://` (or `wss://` for encrypted, like `https://`). In FastAPI you declare one with `@app.websocket("/ws")`.',
    why:
      'Real-time features need the server to *push* data: a new chat message from someone else, a price change, "your build finished". With plain HTTP the browser would have to poll every second (wasteful, delayed). A WebSocket delivers the message instantly and lets the client talk back on the same connection.',
    how:
      '1. The browser sends a normal HTTP `GET` with headers `Upgrade: websocket` and `Connection: Upgrade` (the **handshake**).\n2. FastAPI routes it to your `@app.websocket` function, which calls `await websocket.accept()`. The server answers `101 Switching Protocols`.\n3. From now on the TCP connection carries WebSocket *frames* (text or bytes) in both directions.\n4. Your function usually loops: `await websocket.receive_text()` waits for the next client message; `await websocket.send_text(...)` sends one.\n5. When the client closes the tab, `receive_text()` raises `WebSocketDisconnect`; you clean up (remove it from the list of active connections).',
    when:
      'Chat and collaboration (Google-Docs-style editing), multiplayer games, live trading/price tickers where the client also sends data, live ML inference on audio/video streams, notifications when the client also needs to send messages.',
    whenNot:
      '- One-way server → client updates (progress, notifications, LLM token streaming): **Server-Sent Events** are simpler and work over plain HTTP.\n- Occasional updates (once a minute): simple polling is fine.\n- Normal CRUD: use regular HTTP endpoints — they are cacheable, easier to secure, test and document.',
    where:
      'Slack/Discord-style chat, live sports scores, collaborative whiteboards, Uber-style live location, Jupyter kernels, real-time speech-to-text where audio chunks stream up and text streams down.',
    analogy:
      'HTTP is sending letters: every question needs a new letter and the server can only reply. A WebSocket is a phone call: once connected, both people can talk at any moment until someone hangs up.',
    explanation: [
      {
        heading: 'The WebSocket API in FastAPI',
        body: '- `await websocket.accept()` — finish the handshake (required before sending/receiving).\n- `await websocket.receive_text()` / `receive_bytes()` / `receive_json()` — wait for the next message.\n- `await websocket.send_text(s)` / `send_bytes(b)` / `send_json(obj)` — send a message.\n- `await websocket.close(code=1008)` — close with a code (1000 = normal, 1008 = policy violation).\n- `WebSocketDisconnect` — exception raised when the client goes away; `.code` tells you why.',
      },
      {
        heading: 'Path params, query params and dependencies work',
        body: '`@app.websocket("/ws/{room}")` receives `room` like any path parameter. Query parameters, `Depends(...)`, `Cookie`, `Header` also work. Note: browsers **cannot set custom headers** on WebSocket connections, so auth tokens are usually sent as a query parameter (`?token=...`), a cookie, or in the first message after connecting.',
      },
      {
        heading: 'Authentication',
        body: '```python\n@app.websocket("/ws")\nasync def ws(websocket: WebSocket, token: str | None = None):\n    user = verify_token(token)\n    if user is None:\n        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)\n        return\n    await websocket.accept()\n    ...\n```\nClose **before** accepting so unauthenticated clients never get a working connection.',
      },
      {
        heading: 'Scaling: the in-memory manager problem',
        body: 'The `ConnectionManager` below keeps connections in a Python list. That only works inside **one** process. With several workers or servers, a user connected to worker A will not receive messages broadcast on worker B. The standard fix is a **pub/sub** channel (Redis Pub/Sub, NATS, Kafka): every worker publishes messages to Redis and subscribes to receive everyone else\'s, then forwards them to its own local connections. Load balancers must also support WebSockets (long-lived connections, `Upgrade` header).',
      },
      {
        heading: 'Browser side (JavaScript)',
        body: '```javascript\nconst ws = new WebSocket("ws://localhost:8000/ws/ada");\nws.onmessage = (event) => console.log("got:", event.data);\nws.onopen = () => ws.send("hello");\n```',
      },
    ],
    visual: {
      type: 'custom',
      title: 'Handshake, then messages in both directions',
      caption: 'One upgrade request, then a long-lived two-way channel.',
      component: 'websocket',
    },
    syntax: '@app.websocket("/ws")\nasync def ws_endpoint(websocket: WebSocket):\n    await websocket.accept()\n    while True:\n        data = await websocket.receive_text()\n        await websocket.send_text(data)',
    examples: [
      {
        id: 'ws-chat',
        title: 'Chat room with broadcast and disconnect handling',
        language: 'python',
        filename: 'chat.py',
        description: 'Every message from one user is broadcast to everyone connected. When someone leaves, the others are told. Tested with `TestClient.websocket_connect`, which opens real WebSocket sessions against the app in memory.',
        code: `from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()


class ConnectionManager:
    def __init__(self) -> None:
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket) -> None:
        self.active.remove(ws)

    async def broadcast(self, message: str) -> None:
        for ws in self.active:
            await ws.send_text(message)


manager = ConnectionManager()


@app.websocket("/ws/{username}")
async def chat(websocket: WebSocket, username: str):
    await manager.connect(websocket)
    try:
        while True:
            text = await websocket.receive_text()
            await manager.broadcast(f"{username}: {text}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        await manager.broadcast(f"{username} left")


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    with client.websocket_connect("/ws/ada") as ws_ada:
        with client.websocket_connect("/ws/bob") as ws_bob:
            ws_ada.send_text("hello")
            print("ada got:", ws_ada.receive_text())
            print("bob got:", ws_bob.receive_text())
        print("ada got:", ws_ada.receive_text())
    print("active connections:", len(manager.active))`,
        lineByLine: [
          { lines: '1', text: '`WebSocket` is the connection object; `WebSocketDisconnect` is raised when the client leaves.' },
          { lines: '6-19', text: 'A small manager that remembers open connections and can send a message to all of them.' },
          { lines: '10-12', text: '`accept()` completes the handshake. Only then can we send/receive.' },
          { lines: '25-26', text: 'A WebSocket route. `username` is a normal path parameter.' },
          { lines: '28-31', text: 'The main loop: wait for a message from this client, then broadcast it to everyone.' },
          { lines: '32-34', text: 'When the client disconnects, remove it and tell the others.' },
          { lines: '39-45', text: 'Two simulated users. Ada sends "hello"; both receive it. When Bob\'s block ends, Bob disconnects and Ada is notified.' },
        ],
        executionSteps: [
          'Ada opens `ws://.../ws/ada`; the handshake succeeds and `manager.active` has 1 connection.',
          'Bob opens `ws://.../ws/bob`; now there are 2 connections.',
          'Ada sends "hello". Her loop receives it and broadcasts "ada: hello" to both connections.',
          'Bob closes the connection. His loop gets `WebSocketDisconnect`, removes him and broadcasts "bob left" to Ada.',
          'Ada closes too; her handler removes her. 0 active connections remain.',
        ],
        run: 'python chat.py   # or: fastapi dev chat.py and connect from a browser',
        output: `ada got: ada: hello
bob got: ada: hello
ada got: bob left
active connections: 0`,
        outputNote: 'Real output from FastAPI 0.165 with TestClient.websocket_connect.',
      },
      {
        id: 'ws-json-test',
        title: 'Testing a JSON WebSocket in pytest',
        language: 'python',
        filename: 'test_chat.py',
        description: 'The same testing API inside pytest. `websocket_connect` is a context manager; `send_json`/`receive_json` handle (de)serialization.',
        code: `from fastapi import FastAPI, WebSocket
from fastapi.testclient import TestClient

app = FastAPI()


@app.websocket("/ws/echo")
async def echo(websocket: WebSocket):
    await websocket.accept()
    data = await websocket.receive_json()
    await websocket.send_json({"echo": data, "length": len(data["text"])})
    await websocket.close()


def test_echo():
    client = TestClient(app)
    with client.websocket_connect("/ws/echo") as ws:
        ws.send_json({"text": "hi"})
        assert ws.receive_json() == {"echo": {"text": "hi"}, "length": 2}`,
        lineByLine: [
          { lines: '7-12', text: 'Receive one JSON message, reply with JSON, then close the connection normally.' },
          { lines: '15-19', text: 'Open a test WebSocket, send JSON, and assert on the JSON reply.' },
        ],
        run: 'pytest test_chat.py -q',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `await websocket.accept()`.',
        why: 'The handshake is never completed; sending or receiving raises an error and the client sees the connection fail.',
        fix: 'Call `accept()` first (after any authentication checks).',
      },
      {
        mistake: 'Not catching `WebSocketDisconnect`.',
        why: 'Dead connections stay in your manager list; the next broadcast fails or errors fill the log.',
        fix: 'Wrap the receive loop in `try/except WebSocketDisconnect` and remove the connection.',
      },
      {
        mistake: 'Running blocking code (e.g. `time.sleep`, sync DB calls) in the WebSocket loop.',
        why: 'WebSocket handlers are async; blocking freezes all connections on that worker.',
        fix: 'Use async libraries or `await run_in_threadpool(func)`.',
      },
      {
        mistake: 'Assuming the in-memory connection list works with multiple workers.',
        why: 'Each process has its own list; broadcasts only reach clients on the same process.',
        fix: 'Use Redis Pub/Sub (or similar) to fan out messages across processes.',
      },
    ],
    bestPractices: [
      'Authenticate before `accept()`; use `wss://` in production.',
      'Validate incoming messages with Pydantic (`Model.model_validate_json(text)`).',
      'Send periodic pings / handle timeouts so dead connections are cleaned up.',
      'Use a pub/sub backend when scaling beyond one process.',
      'Prefer SSE when you only need server → client updates.',
    ],
    realWorld:
      'A customer-support widget opens `wss://api.example.com/ws/support?token=...`. Agents and customers exchange messages instantly. The API runs on 6 pods; each pod publishes incoming messages to a Redis channel per conversation and forwards channel messages to its local sockets, so it does not matter which pod each person is connected to.',
    quiz: [
      {
        question: 'What makes WebSockets different from normal HTTP?',
        options: ['They use XML', 'After a handshake, both sides can send messages at any time over one open connection', 'They are always faster for file downloads', 'They do not use TCP'],
        answer: 1,
        explanation: 'WebSockets are bidirectional and long-lived; HTTP is one request → one response.',
      },
      {
        question: 'What happens when a client closes the browser tab during `await websocket.receive_text()`?',
        options: ['The function returns None', 'WebSocketDisconnect is raised', 'The server crashes', 'Nothing; it waits forever'],
        answer: 1,
        explanation: 'Starlette raises WebSocketDisconnect so you can clean up.',
      },
      {
        question: 'How do you test a WebSocket endpoint with FastAPI\'s TestClient?',
        options: ['client.get("/ws")', 'client.websocket_connect("/ws") as a context manager', 'It is impossible', 'client.post("/ws", json=...)'],
        answer: 1,
        explanation: 'websocket_connect opens a test session with send_*/receive_* methods.',
      },
      {
        question: 'You only need to push build progress from server to browser. Simplest fit?',
        options: ['WebSockets', 'Server-Sent Events', 'GraphQL', 'FTP'],
        answer: 1,
        explanation: 'One-way server → client streams are what SSE is designed for.',
      },
    ],
    challenge: {
      title: 'Rooms',
      description: 'Change the chat so `/ws/{room}/{username}` only broadcasts to users in the same room. Store connections in a `dict[str, list[WebSocket]]`.',
      hints: ['Use `self.rooms.setdefault(room, []).append(ws)` when connecting.', 'Broadcast loops over `self.rooms[room]` only.'],
      solution: `from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()


class RoomManager:
    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, room: str, ws: WebSocket) -> None:
        await ws.accept()
        self.rooms.setdefault(room, []).append(ws)

    def disconnect(self, room: str, ws: WebSocket) -> None:
        self.rooms[room].remove(ws)

    async def broadcast(self, room: str, message: str) -> None:
        for ws in self.rooms.get(room, []):
            await ws.send_text(message)


manager = RoomManager()


@app.websocket("/ws/{room}/{username}")
async def chat(websocket: WebSocket, room: str, username: str):
    await manager.connect(room, websocket)
    try:
        while True:
            text = await websocket.receive_text()
            await manager.broadcast(room, f"{username}: {text}")
    except WebSocketDisconnect:
        manager.disconnect(room, websocket)
        await manager.broadcast(room, f"{username} left")`,
      solutionExplanation: 'Grouping connections by room means a broadcast only iterates over sockets in that room.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'streaming-responses',
    moduleId: 'm14',
    groupId: 'm14-realtime',
    title: 'Streaming Responses',
    summary: 'Send a response piece by piece from a generator with StreamingResponse — big exports, slow computations, LLM tokens.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['http-response', 'async-endpoints', 'python-functions'],
    related: ['server-sent-events', 'file-responses', 'websockets'],
    keywords: ['StreamingResponse', 'generator', 'yield', 'chunked', 'csv export', 'stream', 'llm streaming'],
    learningObjectives: [
      'Explain what streaming means at the HTTP level',
      'Return a StreamingResponse from a sync or async generator',
      'Stream a CSV export with a download header',
      'Consume a streamed response with httpx / TestClient',
    ],
    what:
      'A **streaming response** sends the body in **chunks** while it is still being produced, instead of building the whole body first.\n\nIn FastAPI you return `StreamingResponse(generator, media_type=...)`. A **generator** is a function that uses `yield` to hand out values one at a time; each yielded string/bytes becomes one chunk sent to the client.',
    why:
      '- **Memory**: exporting 1 million rows as one string could use gigabytes; streaming keeps only one chunk in memory.\n- **Time to first byte**: the client starts receiving immediately (e.g. the first words of an LLM answer) instead of waiting for everything.\n- **Long outputs**: logs, progress, generated text can be shown live.',
    how:
      '1. You write a generator (`def` or `async def`) that `yield`s chunks.\n2. You return `StreamingResponse(gen(), media_type="text/plain")`.\n3. FastAPI sends status + headers right away, with `Transfer-Encoding: chunked` (no `Content-Length`, since the size is unknown).\n4. Starlette iterates the generator: each chunk is written to the network as soon as it is yielded. Sync generators are iterated in a thread pool so they do not block the event loop.\n5. When the generator ends, the response ends. If the client disconnects early, the generator is stopped.',
    when:
      'Large CSV/JSON-lines exports, proxying a big file from another service, LLM token streaming, log tailing, any output produced gradually.',
    whenNot:
      'Small JSON responses (use a normal return). Files that already exist on disk (use `FileResponse`, which is optimised and sets Content-Length). Two-way communication (use WebSockets). Note: once streaming has started you **cannot change the status code** — errors in the middle can only be signalled inside the stream.',
    where:
      'ChatGPT-style APIs streaming tokens, "Download as CSV" buttons in admin panels, streaming audio/video, AI image generation progress.',
    analogy:
      'Watching a video online starts while it is still downloading (streaming), instead of downloading the whole movie first. The server sends one piece at a time.',
    explanation: [
      {
        heading: 'Sync vs async generators',
        body: '- `def gen(): yield ...` — fine for blocking work (reading files, DB cursors); Starlette runs it in a thread pool.\n- `async def gen(): yield ...` — use when you `await` inside (async DB, `httpx.AsyncClient`, `asyncio.sleep`). Never put blocking calls in an async generator.',
      },
      {
        heading: 'Download headers',
        body: 'Add `Content-Disposition: attachment; filename="users.csv"` so browsers save the stream as a file. Set the right `media_type` (`text/csv`, `application/x-ndjson`, `application/octet-stream`).',
      },
      {
        heading: 'Streaming through proxies',
        body: 'Some reverse proxies (Nginx) buffer responses by default, which hides streaming. For live streams disable buffering (`proxy_buffering off;` or header `X-Accel-Buffering: no`).',
      },
      {
        heading: 'Reading a stream on the client',
        body: 'With httpx (and TestClient) use `with client.stream("GET", url) as r:` and iterate `r.iter_lines()` / `r.iter_bytes()`. A plain `client.get()` waits for the whole body.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Chunks leave as soon as they are yielded',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'api', label: 'StreamingResponse', icon: 'Server', color: 'emerald' },
        { id: 'gen', label: 'Generator', icon: 'Repeat', color: 'violet' },
      ],
      steps: [
        { from: 'client', to: 'api', label: 'GET /count?n=3', detail: 'The client asks for a slow, gradually produced response.' },
        { from: 'api', to: 'client', label: '200 + headers', detail: 'Status and headers are sent immediately, with chunked transfer encoding.' },
        { from: 'gen', to: 'api', label: 'yield "chunk 1"', detail: 'The generator produces the first piece.' },
        { from: 'api', to: 'client', label: 'chunk 1', detail: 'It is written to the network right away; the client can display it.' },
        { from: 'gen', to: 'api', label: 'yield "chunk 2", "chunk 3"', detail: 'More pieces follow, each sent as soon as it exists.' },
        { from: 'api', to: 'client', label: 'end of stream', detail: 'The generator finishes, so the response ends.' },
      ],
    },
    examples: [
      {
        id: 'streaming-basic',
        title: 'Async generator stream and a CSV export',
        language: 'python',
        filename: 'stream.py',
        code: `import asyncio
import csv
import io

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


async def count_slowly(n: int):
    for i in range(1, n + 1):
        yield f"chunk {i}\\n"
        await asyncio.sleep(0.1)  # pretend each piece takes time


@app.get("/count")
async def count(n: int = 3):
    return StreamingResponse(count_slowly(n), media_type="text/plain")


def csv_rows():
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["id", "name"])
    for i in range(1, 4):
        writer.writerow([i, f"user{i}"])
        yield buffer.getvalue()
        buffer.seek(0)
        buffer.truncate(0)


@app.get("/export.csv")
def export_csv():
    return StreamingResponse(
        csv_rows(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="users.csv"'},
    )


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    with client.stream("GET", "/count", params={"n": 3}) as r:
        print(r.status_code, r.headers["content-type"])
        for line in r.iter_lines():
            print("received:", line)
    r = client.get("/export.csv")
    print(r.headers["content-type"], "|", r.headers["content-disposition"])
    print(r.text)`,
        lineByLine: [
          { lines: '11-14', text: 'An async generator: yields a line, then awaits (non-blocking) before the next one.' },
          { lines: '17-19', text: 'Return a StreamingResponse wrapping the generator object (note the call `count_slowly(n)`).' },
          { lines: '22-30', text: 'A sync generator that writes CSV rows into a small in-memory buffer, yields the text, then empties the buffer, so memory stays tiny no matter how many rows.' },
          { lines: '33-39', text: 'Stream with CSV media type and a Content-Disposition header so browsers download it as users.csv.' },
          { lines: '45-48', text: '`client.stream(...)` + `iter_lines()` reads the response piece by piece.' },
        ],
        executionSteps: [
          '`GET /count?n=3` → FastAPI sends 200 and headers.',
          'The generator yields "chunk 1\\n", which is sent; it sleeps 0.1 s; yields "chunk 2\\n"; and so on.',
          'After the third chunk the generator ends and the response is complete.',
          '`GET /export.csv` streams the header row + 3 rows produced by the sync generator (run in a thread pool).',
        ],
        run: 'python stream.py',
        output: `200 text/plain; charset=utf-8
received: chunk 1
received: chunk 2
received: chunk 3
text/csv; charset=utf-8 | attachment; filename="users.csv"
id,name
1,user1
2,user2
3,user3
`,
        outputNote: 'Real output from FastAPI 0.165 / Starlette 1.10. csv.writer uses \\r\\n line endings, so the CSV text contains carriage returns.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Passing the generator function instead of calling it: `StreamingResponse(count_slowly)`.',
        why: 'StreamingResponse needs an iterable (the generator object), not the function.',
        fix: 'Call it: `StreamingResponse(count_slowly(n))`.',
      },
      {
        mistake: 'Using `time.sleep` or blocking DB calls inside an `async def` generator.',
        why: 'It blocks the event loop and stalls every request on that worker.',
        fix: 'Use `await asyncio.sleep` / async libraries, or make it a normal `def` generator.',
      },
      {
        mistake: 'Trying to return a 500 status after an error halfway through the stream.',
        why: 'The status line was already sent with the first chunk.',
        fix: 'Validate everything before starting the stream; for mid-stream errors send an error marker inside the stream and log it.',
      },
    ],
    bestPractices: [
      'Validate input and check permissions before returning the StreamingResponse.',
      'Choose a precise media_type and add Content-Disposition for downloads.',
      'Keep chunks reasonably sized (KBs, not single bytes).',
      'For files on disk prefer FileResponse; for event streams prefer SSE.',
    ],
    realWorld:
      'An analytics dashboard offers "Export all orders". The endpoint runs a server-side database cursor and streams CSV rows as they are fetched. A 2 GB export starts downloading in under a second and the API process never uses more than a few MB of memory.',
    quiz: [
      {
        question: 'What is the main memory benefit of streaming a large export?',
        options: ['The file is compressed', 'Only one chunk needs to be in memory at a time', 'The database is faster', 'Nothing'],
        answer: 1,
        explanation: 'Chunks are produced, sent and discarded one by one.',
      },
      {
        question: 'Which header does a streaming response usually NOT have, because the size is unknown?',
        options: ['Content-Type', 'Content-Length', 'Date', 'Server'],
        answer: 1,
        explanation: 'Chunked transfer encoding is used instead of a known Content-Length.',
      },
      {
        question: 'How do you read a stream incrementally with TestClient/httpx?',
        options: ['client.get(url).json()', 'with client.stream("GET", url) as r: for line in r.iter_lines()', 'client.websocket_connect(url)', 'You cannot'],
        answer: 1,
        explanation: 'stream() + iter_lines()/iter_bytes() read chunks as they arrive.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'server-sent-events',
    moduleId: 'm14',
    groupId: 'm14-realtime',
    title: 'Server-Sent Events (SSE)',
    summary: 'Push a live stream of events from server to browser over plain HTTP with text/event-stream — FastAPI 0.165 has built-in EventSourceResponse.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['streaming-responses'],
    related: ['websockets', 'long-running-tasks'],
    keywords: ['sse', 'EventSource', 'EventSourceResponse', 'ServerSentEvent', 'text/event-stream', 'push', 'live updates', 'llm streaming'],
    learningObjectives: [
      'Describe the SSE wire format (data:, event:, id:, retry:)',
      'Use FastAPI\'s built-in EventSourceResponse with a generator',
      'Send typed events with ServerSentEvent (event name, id, raw text, comments)',
      'Build SSE manually with StreamingResponse and know when to choose SSE vs WebSockets',
    ],
    what:
      '**Server-Sent Events (SSE)** is a web standard for a **one-way** stream of messages from server to client over a normal HTTP response with content type `text/event-stream`.\n\nEach event is a few text lines ending with a blank line:\n```text\nevent: build\ndata: {"text": "Build started"}\nid: 1\n\n```\nBrowsers read it with the built-in `EventSource` JavaScript API, which also **reconnects automatically**.\n\nFastAPI 0.165 ships built-in support: `from fastapi.sse import EventSourceResponse, ServerSentEvent`.',
    why:
      'Many "real-time" features are only server → client: progress bars, notifications, live logs, stock tickers, LLM token streaming. SSE gives you that with plain HTTP — works through most proxies, uses normal auth cookies/headers, auto-reconnects — and is much simpler than WebSockets.',
    how:
      '1. Declare the endpoint with `response_class=EventSourceResponse` and write it as a generator (`yield`).\n2. Each yielded value is encoded into the SSE format: plain objects/Pydantic models become `data: <JSON>`; `ServerSentEvent(...)` lets you set `event`, `id`, `retry`, `comment` or `raw_data` (unencoded text).\n3. FastAPI sends events as they are yielded and, when the generator is idle, sends keep-alive `: ping` comments (every 15 s) so proxies do not close the connection.\n4. In the browser, `new EventSource("/progress")` receives each event in `onmessage` (or `addEventListener("build", ...)` for named events).\n5. If the connection drops, the browser reconnects and sends the last `id` in the `Last-Event-ID` header so you can resume.',
    when:
      'Server → client updates: job progress, notifications, live dashboards, log tailing, streaming LLM responses (most LLM APIs use SSE).',
    whenNot:
      'When the client must also send frequent messages on the same channel (chat, games) → WebSockets. Binary data → WebSockets or plain streaming. Note: browsers limit open HTTP/1.1 connections per domain (about 6), so many SSE tabs can exhaust them; HTTP/2 removes this limit.',
    where:
      'OpenAI/Anthropic-style streaming completions, GitHub Actions live logs, deployment dashboards, notification bells, the MCP protocol (SSE over POST).',
    analogy:
      'A radio broadcast: the station (server) talks, your radio (browser) listens. If the signal drops, the radio tunes back in automatically. You cannot talk back over the radio — for that you need a phone call (WebSocket).',
    explanation: [
      {
        heading: 'The wire format',
        body: '- `data: ...` — the payload (multiple `data:` lines are joined with newlines).\n- `event: name` — event type; without it the browser fires the generic `message` event.\n- `id: 42` — event id; the browser sends it back as `Last-Event-ID` when reconnecting.\n- `retry: 5000` — how many ms the browser waits before reconnecting.\n- `: comment` — ignored by clients; used as a keep-alive ping.\n- An empty line ends the event.',
      },
      {
        heading: 'Built-in EventSourceResponse (FastAPI 0.165)',
        body: 'In this FastAPI version `fastapi.sse` provides:\n- `EventSourceResponse` — use as `response_class=`; the endpoint must `yield`. Works with any HTTP method (GET, POST).\n- `ServerSentEvent` — a Pydantic model with `data`, `raw_data`, `event`, `id`, `retry`, `comment`.\n- Data is **always JSON-encoded**: `data="hello"` is sent as `data: "hello"` (with quotes). Use `raw_data=` to send text unchanged.\n- If you annotate the return type (e.g. `AsyncIterable[Progress]`), items are validated and documented in OpenAPI.\n\nOlder FastAPI versions do not have this; people used the third-party `sse-starlette` package or a manual `StreamingResponse` (shown below).',
      },
      {
        heading: 'Browser side',
        body: '```javascript\nconst source = new EventSource("/progress");\nsource.onmessage = (e) => {\n  const p = JSON.parse(e.data);\n  progressBar.value = p.percent;\n};\nsource.addEventListener("build", (e) => console.log("build event", e.data));\n```\n`EventSource` only supports GET without custom headers; for POST or Authorization headers, use `fetch()` and read the stream, or a small library such as `@microsoft/fetch-event-source`.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'One request, many events',
      actors: [
        { id: 'browser', label: 'Browser (EventSource)', icon: 'Globe', color: 'sky' },
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
      ],
      steps: [
        { from: 'browser', to: 'api', label: 'GET /progress (Accept: text/event-stream)', detail: 'EventSource opens a normal HTTP request and keeps it open.' },
        { from: 'api', to: 'browser', label: '200 text/event-stream', detail: 'Headers are sent; the response stays open.' },
        { from: 'api', to: 'browser', label: 'data: {"step":1,"percent":33}', detail: 'The generator yields the first event; the browser fires onmessage.' },
        { from: 'api', to: 'browser', label: ': ping', detail: 'If nothing happens for a while, a keep-alive comment keeps proxies from closing the connection.' },
        { from: 'api', to: 'browser', label: 'data: {"step":3,"percent":99}', detail: 'More events follow until the generator ends.' },
        { from: 'browser', to: 'api', label: 'reconnect with Last-Event-ID', detail: 'If the connection drops, the browser reconnects automatically and tells the server the last id it saw.' },
      ],
    },
    examples: [
      {
        id: 'sse-builtin',
        title: 'Built-in SSE: EventSourceResponse + ServerSentEvent',
        language: 'python',
        filename: 'sse.py',
        code: `import asyncio
from collections.abc import AsyncIterable

from fastapi import FastAPI
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel

app = FastAPI()


class Progress(BaseModel):
    step: int
    percent: int


@app.get("/progress", response_class=EventSourceResponse)
async def progress() -> AsyncIterable[Progress]:
    for step in range(1, 4):
        await asyncio.sleep(0.1)
        yield Progress(step=step, percent=step * 33)


@app.get("/notifications", response_class=EventSourceResponse)
async def notifications():
    yield ServerSentEvent(data={"text": "Build started"}, event="build", id="1")
    yield ServerSentEvent(raw_data="plain text, not JSON", event="log", id="2")
    yield ServerSentEvent(comment="keep-alive")


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    r = client.get("/progress")
    print(r.headers["content-type"])
    print(r.text)
    print("-----")
    print(client.get("/notifications").text)`,
        lineByLine: [
          { lines: '5', text: 'Built-in SSE support in FastAPI 0.165: the response class and an event model.' },
          { lines: '11-13', text: 'A Pydantic model for the event payload.' },
          { lines: '16-20', text: '`response_class=EventSourceResponse` + `yield` = an SSE endpoint. Each Progress object becomes `data: <JSON>`.' },
          { lines: '23-27', text: '`ServerSentEvent` controls the other fields: event name, id, raw (non-JSON) data, comment lines.' },
        ],
        executionSteps: [
          '`GET /progress` → FastAPI sees EventSourceResponse and a generator, and sends `200 text/event-stream`.',
          'Each `yield Progress(...)` is serialized with Pydantic and written as `data: {...}` followed by a blank line.',
          '`/notifications` yields ServerSentEvent objects, which are written with `event:`, `data:`, `id:` lines or as a `:` comment.',
        ],
        run: 'python sse.py',
        output: `text/event-stream; charset=utf-8
data: {"step":1,"percent":33}

data: {"step":2,"percent":66}

data: {"step":3,"percent":99}


-----
event: build
data: {"text": "Build started"}
id: 1

event: log
data: plain text, not JSON
id: 2

: keep-alive
`,
        outputNote: 'Real output from FastAPI 0.165.2. Note how Pydantic models are serialized compactly, while a plain dict in ServerSentEvent(data=...) is JSON-encoded with spaces.',
      },
      {
        id: 'sse-manual',
        title: 'Manual SSE with StreamingResponse (works in any version)',
        language: 'python',
        filename: 'sse_manual.py',
        code: `import asyncio
import json

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


async def event_stream():
    for i in range(1, 3):
        payload = json.dumps({"tick": i})
        yield f"event: tick\\ndata: {payload}\\n\\n"
        await asyncio.sleep(0.1)


@app.get("/ticks")
async def ticks():
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache"},
    )


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    r = TestClient(app).get("/ticks")
    print(r.headers["content-type"])
    print(r.text)`,
        lineByLine: [
          { lines: '10-14', text: 'Format each event by hand: `event:` line, `data:` line, then a blank line (two newlines) to end it.' },
          { lines: '17-23', text: 'A normal StreamingResponse with the SSE media type and no-cache.' },
        ],
        run: 'python sse_manual.py',
        output: `text/event-stream; charset=utf-8
event: tick
data: {"tick": 1}

event: tick
data: {"tick": 2}

`,
        outputNote: 'Real output. Here you are responsible for escaping newlines in data and sending keep-alive pings yourself.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting the blank line between events.',
        why: 'The client keeps buffering and never fires the event.',
        fix: 'End each event with `\\n\\n` — or use EventSourceResponse which does it for you.',
      },
      {
        mistake: 'Expecting `data="hello"` to arrive as `hello` with EventSourceResponse.',
        why: 'The built-in implementation always JSON-encodes `data`, so it arrives as `"hello"`.',
        fix: 'Parse with `JSON.parse` on the client, or use `raw_data="hello"`.',
      },
      {
        mistake: 'Using SSE for chat where the client sends many messages.',
        why: 'SSE is one-way; the client would need separate POST requests for every message.',
        fix: 'Use WebSockets for heavy two-way traffic.',
      },
    ],
    bestPractices: [
      'Use the built-in `EventSourceResponse` when your FastAPI version has `fastapi.sse` (0.165 does); otherwise a manual StreamingResponse.',
      'Give events ids so clients can resume with `Last-Event-ID`.',
      'Disable proxy buffering for SSE routes (Nginx: `X-Accel-Buffering: no`).',
      'Stop the generator when the work is done so the connection closes.',
    ],
    realWorld:
      'An LLM chat backend calls a model provider with streaming enabled and re-yields each token as a ServerSentEvent. The React frontend reads the stream and appends tokens to the message bubble, so users see the answer forming word by word.',
    quiz: [
      {
        question: 'Which content type identifies an SSE response?',
        options: ['application/json', 'text/event-stream', 'multipart/form-data', 'application/sse+xml'],
        answer: 1,
        explanation: 'SSE uses text/event-stream.',
      },
      {
        question: 'With FastAPI\'s EventSourceResponse, how is `ServerSentEvent(data="hi")` sent?',
        options: ['data: hi', 'data: "hi"', 'hi', 'event: hi'],
        answer: 1,
        explanation: 'data is always JSON-encoded, so strings get quotes. Use raw_data for unencoded text.',
      },
      {
        question: 'What does the browser do with the event `id`?',
        options: ['Nothing', 'Sends it back as Last-Event-ID when it reconnects', 'Uses it as a cookie', 'Shows it to the user'],
        answer: 1,
        explanation: 'That lets the server resume the stream after a dropped connection.',
      },
      {
        question: 'SSE vs WebSockets: which statement is true?',
        options: ['SSE is two-way', 'SSE is one-way server → client over plain HTTP with auto-reconnect', 'WebSockets cannot send JSON', 'SSE needs a special port'],
        answer: 1,
        explanation: 'SSE is simpler but one-directional.',
      },
    ],
  },
];
