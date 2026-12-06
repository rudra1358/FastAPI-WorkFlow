import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/ai-chatbot-backend/README.md?raw';
import requirements from '../../../../examples/ml/ai-chatbot-backend/requirements.txt?raw';
import envExample from '../../../../examples/ml/ai-chatbot-backend/.env.example?raw';
import configPy from '../../../../examples/ml/ai-chatbot-backend/app/config.py?raw';
import dbPy from '../../../../examples/ml/ai-chatbot-backend/app/db.py?raw';
import modelsPy from '../../../../examples/ml/ai-chatbot-backend/app/models.py?raw';
import schemasPy from '../../../../examples/ml/ai-chatbot-backend/app/schemas.py?raw';
import securityPy from '../../../../examples/ml/ai-chatbot-backend/app/security.py?raw';
import rateLimitPy from '../../../../examples/ml/ai-chatbot-backend/app/rate_limit.py?raw';
import chatServicePy from '../../../../examples/ml/ai-chatbot-backend/app/chat_service.py?raw';
import llmBasePy from '../../../../examples/ml/ai-chatbot-backend/app/llm/base.py?raw';
import echoPy from '../../../../examples/ml/ai-chatbot-backend/app/llm/echo.py?raw';
import openaiCompatiblePy from '../../../../examples/ml/ai-chatbot-backend/app/llm/openai_compatible.py?raw';
import factoryPy from '../../../../examples/ml/ai-chatbot-backend/app/llm/factory.py?raw';
import authRouterPy from '../../../../examples/ml/ai-chatbot-backend/app/routers/auth.py?raw';
import conversationsRouterPy from '../../../../examples/ml/ai-chatbot-backend/app/routers/conversations.py?raw';
import mainPy from '../../../../examples/ml/ai-chatbot-backend/app/main.py?raw';
import conftestPy from '../../../../examples/ml/ai-chatbot-backend/tests/conftest.py?raw';
import testChatPy from '../../../../examples/ml/ai-chatbot-backend/tests/test_chat.py?raw';
import testAuthPy from '../../../../examples/ml/ai-chatbot-backend/tests/test_auth.py?raw';
import testProviderPy from '../../../../examples/ml/ai-chatbot-backend/tests/test_openai_provider.py?raw';
import testRateLimitPy from '../../../../examples/ml/ai-chatbot-backend/tests/test_rate_limit.py?raw';
import indexHtml from '../../../../examples/ml/ai-chatbot-backend/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/ai-chatbot-backend/Dockerfile?raw';
import compose from '../../../../examples/ml/ai-chatbot-backend/docker-compose.yml?raw';

const project: Project = {
  id: 'ai-chatbot-backend',
  title: 'AI Chatbot Backend (LLM provider abstraction + streaming)',
  track: 'ml',
  level: 'advanced',
  levelLabel: 'Advanced',
  icon: 'Bot',
  color: 'indigo',
  summary:
    'A ChatGPT-style backend: API-key users, conversations and messages in SQLite, one provider interface for Ollama/OpenRouter/Groq/OpenAI (plain httpx against /v1/chat/completions), token-by-token streaming over Server-Sent Events, per-user rate limiting, clean 502/504 errors and token usage stored per message.',
  objective:
    'Understand what really sits between a chat UI and a large language model: LLM APIs are stateless (you resend the history), answers can be streamed, providers fail and time out, every token costs money or GPU time, and secrets must never touch the code. You build it all offline with a fake provider, then point it at a real model by changing three environment variables.',
  features: [
    'LLMProvider interface with two implementations: EchoProvider (offline, default, used in tests) and OpenAICompatibleProvider (httpx; works with Ollama at http://localhost:11434/v1, OpenRouter, Groq, OpenAI)',
    'Conversations + messages in SQLite via SQLAlchemy 2.0; history endpoints; auto-title from the first message; cascade delete',
    'Context building: system prompt + last N messages + new message (MAX_HISTORY_MESSAGES)',
    'POST …/messages/stream: SSE events delta → done (or error), parsed from the provider’s own SSE stream; the stream is “primed” so failures before the first token become real 502/504 responses',
    'API-key auth (X-API-Key): keys shown once, only SHA-256 hashes stored; users only see their own conversations (404 otherwise)',
    'Per-user sliding-window rate limiter dependency → 429 with Retry-After',
    'Provider errors mapped by one exception handler: timeout → 504, unreachable/HTTP error/malformed reply → 502; nothing is saved on failure',
    'Token usage (prompt/completion/total), model and latency stored per assistant message; GET /usage totals; estimates flagged when the provider sends none',
    'Chat frontend that reads the stream with fetch + ReadableStream; 23 pytest tests (httpx.MockTransport for the real provider)',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 + pydantic-settings (SecretStr)', 'SQLAlchemy 2.1 + SQLite', 'httpx 0.29 (AsyncClient, streaming, MockTransport)', 'StreamingResponse / SSE', 'pytest + AnyIO', 'Docker Compose (+ optional Ollama)'],
  prerequisites: ['async-http-requests', 'streaming-responses', 'api-keys', 'rate-limiting', 'sqlalchemy-models', 'custom-exception-handlers', 'secrets-management'],
  architecture: {
    type: 'sequence',
    title: 'One streamed chat message',
    caption: 'The backend sits between the browser and the LLM: it authenticates, limits, builds the context, relays the stream and records the cost.',
    actors: [
      { id: 'ui', label: 'Browser', icon: 'Globe', color: 'sky' },
      { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
      { id: 'db', label: 'SQLite', icon: 'Database', color: 'orange' },
      { id: 'llm', label: 'LLM provider', icon: 'BrainCircuit', color: 'violet' },
    ],
    steps: [
      { from: 'ui', to: 'api', label: 'POST /conversations/1/messages/stream', detail: 'Body {"content": "..."} and header X-API-Key. fetch() is used (not EventSource) because we need POST and a custom header.', payload: '{"content": "And in one sentence?"}' },
      { from: 'api', to: 'api', label: 'auth + rate limit + validation', detail: 'Hash the key and look up the user (401), check the per-user sliding window (429 + Retry-After), validate the message (422).' },
      { from: 'api', to: 'db', label: 'load history', detail: 'Check the conversation belongs to this user (404 otherwise) and read the last N messages.' },
      { from: 'api', to: 'llm', label: 'POST /v1/chat/completions stream=true', detail: 'System prompt + history + new message. stream_options.include_usage asks for token counts in the last chunk.', payload: '{"model":"llama3.2:3b","messages":[...],"stream":true}' },
      { from: 'llm', to: 'api', label: 'data: {"choices":[{"delta":{"content":"Fast"}}]}', detail: 'The FIRST chunk is awaited before responding ("priming"). If the provider times out here, the client gets a proper 504 instead of an empty 200 stream.' },
      { from: 'api', to: 'ui', label: 'event: delta …', detail: 'Each provider chunk is re-sent as our own SSE event. The UI appends the text as it arrives.', payload: 'event: delta\ndata: {"content": "FastAPI "}' },
      { from: 'llm', to: 'api', label: 'usage + [DONE]', detail: 'Final chunk carries prompt/completion tokens, then the literal [DONE].' },
      { from: 'api', to: 'db', label: 'save user + assistant message', detail: 'Both messages in one transaction with model, tokens and latency, using a fresh session (the request session may already be closed).' },
      { from: 'api', to: 'ui', label: 'event: done', detail: 'The saved assistant message, including total_tokens and latency_ms.', payload: 'event: done\ndata: {"id": 4, "total_tokens": 35, ...}' },
    ],
  },
  folderStructure: `ai-chatbot-backend/
├── app/
│   ├── main.py               # app factory, lifespan, LLMError -> 502/504 handler
│   ├── config.py             # env vars only (SecretStr for the LLM key)
│   ├── db.py                 # engine/session factory on app.state
│   ├── models.py             # User, Conversation, Message (+ token usage)
│   ├── schemas.py
│   ├── security.py           # API keys: generate, hash, get_current_user
│   ├── rate_limit.py         # in-memory sliding window per user
│   ├── chat_service.py       # ownership check, context building, save_turn
│   ├── llm/
│   │   ├── base.py           # LLMProvider, Usage, StreamChunk, LLMError/LLMTimeoutError
│   │   ├── echo.py           # offline fake provider
│   │   ├── openai_compatible.py   # httpx client for any /v1/chat/completions
│   │   └── factory.py
│   └── routers/
│       ├── auth.py           # register, me
│       └── conversations.py  # CRUD, send, stream (SSE), usage
├── frontend/index.html       # chat UI consuming the stream
├── tests/                    # 23 tests, no network
├── Dockerfile
├── docker-compose.yml        # api (+ optional ollama profile)
└── .env.example`,
  steps: [
    {
      id: 'llm-basics',
      title: '1. What you need to know about LLM APIs (no deep learning required)',
      body: `- A *large language model* (LLM) predicts text one **token** (a word piece, ~4 characters of English) at a time.
- Almost every provider speaks the same **OpenAI Chat Completions** format: \`POST {base_url}/chat/completions\` with \`{"model": ..., "messages": [{"role": "system"|"user"|"assistant", "content": ...}]}\`.
- The API is **stateless**: it remembers nothing. To have a conversation you send the whole history every time — so we store it in our database.
- You pay (or spend GPU time) per token, for the history you resend AND the answer.

Realistic options for a 6 GB laptop GPU: **Ollama** with a 3B model (~2 GB) or an 8B model quantised to 4 bits (~5 GB), free. Hosted: **OpenRouter** (some free, rate-limited models), **Groq** (free tier), **OpenAI** (paid). Prices change — check each pricing page.`,
    },
    {
      id: 'interface',
      title: '2. Define the provider interface and a fake provider first',
      body: `\`LLMProvider\` has \`complete(messages)\` and \`stream(messages)\`. Routes depend only on it. \`EchoProvider\` replies "Echo: <your message>" and streams word by word — so the whole backend, frontend and test suite work offline with no key. Errors are our own types: \`LLMTimeoutError\` (→ 504) and \`LLMError\` (→ 502).`,
      code: [{ language: 'python', filename: 'app/llm/base.py (excerpt)', code: `class LLMProvider(ABC):
    @abstractmethod
    async def complete(self, messages: list[ChatMessage]) -> Completion: ...

    @abstractmethod
    def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[StreamChunk]: ...` }],
    },
    {
      id: 'provider',
      title: '3. Implement the OpenAI-compatible provider with httpx',
      body: `One \`httpx.AsyncClient\` per app (created in lifespan, closed on shutdown) reuses connections. We translate every failure into our error types so a stack trace never leaks to clients: \`httpx.TimeoutException\` → \`LLMTimeoutError\`, other \`httpx.HTTPError\` (DNS, connection refused) → \`LLMError\`, status ≥ 400 → \`LLMError\` with a short snippet.

For streaming the provider sends **Server-Sent Events**: lines starting with \`data: \`, a JSON chunk each, ending with \`data: [DONE]\`. Lines starting with \`:\` are keep-alive comments.`,
      code: [{ language: 'python', filename: 'app/llm/openai_compatible.py (excerpt)', code: `async with self.client.stream("POST", "/chat/completions", json=payload) as response:
    async for line in response.aiter_lines():
        if not line.startswith("data:"):
            continue
        data = line.removeprefix("data:").strip()
        if data == "[DONE]":
            break
        chunk = json.loads(data)
        choices = chunk.get("choices") or []
        delta = (choices[0].get("delta") or {}).get("content") if choices else None
        yield StreamChunk(delta=delta or "", usage=_usage_from(chunk.get("usage")))` }],
    },
    {
      id: 'db',
      title: '4. Store users, conversations and messages (with token usage)',
      body: `Each assistant \`Message\` stores \`model\`, \`prompt_tokens\`, \`completion_tokens\`, \`total_tokens\`, \`usage_estimated\` and \`latency_ms\` — the data you need for cost dashboards and per-user quotas. The session factory lives on \`app.state\`, so tests can point the app at a temporary SQLite file through \`create_app(settings)\`.

\`build_context()\` sends only the last \`MAX_HISTORY_MESSAGES\` messages: long chats would otherwise exceed the model’s *context window* and cost more on every turn.`,
    },
    {
      id: 'auth-limit',
      title: '5. API keys and a per-user rate limiter',
      body: `\`POST /auth/register\` returns a random key **once**; only its SHA-256 hash is stored (fine for long random keys; human passwords need argon2/bcrypt). \`APIKeyHeader\` adds an Authorize button to /docs.

\`enforce_rate_limit\` is a dependency on the two message endpoints: a sliding window of timestamps per user. Over the limit → **429** with a \`Retry-After\` header. It lives in process memory, so it only works with one worker — with several workers or servers use Redis.`,
      output: `# RATE_LIMIT_REQUESTS=20, one request already sent, then 22 more in a row
# (LLM unreachable, so the allowed ones return 502)
502 502 502 502 502 502 502 502 502 502 502 502 502 502 502 502 502 502 502 429 429 429
HTTP/1.1 429 Too Many Requests
retry-after: 60
{"detail":"Rate limit exceeded. Slow down."}`,
    },
    {
      id: 'stream',
      title: '6. Stream answers with StreamingResponse (and prime the stream)',
      body: `Once a streaming response has started, its status code (200) is already sent. So we **await the first chunk before returning** the \`StreamingResponse\`: a timeout or connection error at that point raises \`LLMError\` and the exception handler returns a real 502/504. Failures *after* streaming started are sent as an \`event: error\` inside the stream.

The generator saves the turn with a **fresh DB session** after the last chunk, and \`finally: await chunks.aclose()\` closes the provider stream even if the browser disconnects.`,
      code: [{ language: 'python', filename: 'app/routers/conversations.py (excerpt)', code: `chunks = llm.stream(context)
try:
    first = await anext(chunks)          # provider errors here -> 502/504 JSON
except StopAsyncIteration:
    first = None

async def event_stream():
    ...
    async for chunk in prepend(first, chunks):
        yield sse("delta", {"content": chunk.delta})
    ...
    yield sse("done", done)

return StreamingResponse(event_stream(), media_type="text/event-stream")` }],
    },
    {
      id: 'e2e',
      title: '7. Run against a real OpenAI-compatible server',
      body: 'During verification the backend was pointed at a small local OpenAI-compatible test server (it streams a fixed sentence word by word with real SSE framing and usage) — the same wire format Ollama and OpenRouter use. With Ollama you would only change LLM_BASE_URL and LLM_MODEL.',
      code: [{ language: 'bash', code: `LLM_PROVIDER=openai LLM_BASE_URL=http://127.0.0.1:8090/v1 LLM_MODEL=fake-llama fastapi run app/main.py
curl -sN localhost:8000/conversations/1/messages/stream -H "X-API-Key: $KEY" \\
  -H 'content-type: application/json' -d '{"content":"And in one sentence?"}'` }],
      output: `event: delta
data: {"content": "FastAPI "}

event: delta
data: {"content": "is "}

...

event: delta
data: {"content": "APIs. "}

event: done
data: {"id": 4, "role": "assistant", "content": "FastAPI is a modern Python web framework for building APIs. ", "created_at": "2026-12-05T20:09:44.282465Z", "model": "fake-llama", "prompt_tokens": 23, "completion_tokens": 12, "total_tokens": 35, "usage_estimated": false, "latency_ms": 522}`,
    },
    {
      id: 'errors',
      title: '8. Verify the failure modes',
      body: 'The same server with a model that answers after 5 s and LLM_TIMEOUT_SECONDS=2, then a base URL where nothing listens:',
      output: `HTTP/1.1 504 Gateway Timeout
{"detail":"The LLM provider timed out."}        # /messages
HTTP/1.1 504 Gateway Timeout
{"detail":"The LLM provider timed out."}        # /messages/stream (primed -> real status)
HTTP/1.1 502 Bad Gateway
{"detail":"Could not reach the LLM provider (ConnectError)."}`,
    },
    {
      id: 'frontend',
      title: '9. Consume the stream in the browser',
      body: `\`EventSource\` only supports GET without custom headers, so the frontend uses \`fetch\` and reads \`res.body\` with a \`TextDecoderStream\`. SSE events are separated by a blank line; an incomplete event at the end of a read is kept in a buffer for the next read. Errors before streaming arrive as normal JSON (401/404/429/502/504).`,
      code: [{ language: 'javascript', filename: 'frontend/index.html (excerpt)', code: `const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
let buffer = "";
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += value;
  const events = buffer.split("\\n\\n");
  buffer = events.pop();               // keep the incomplete event
  for (const raw of events) { /* event: delta | done | error */ }
}` }],
    },
    {
      id: 'tests',
      title: '10. Test everything without a network',
      body: `- The app runs with \`EchoProvider\` and a temp SQLite file per test.
- Failing providers are injected by replacing \`app.state.llm\` (timeout → 504, error → 502, mid-stream failure → error event).
- \`OpenAICompatibleProvider\` is tested with **httpx.MockTransport**: a function that receives the real \`httpx.Request\` and returns a fake response (JSON or an SSE body), or raises \`httpx.ReadTimeout\`/\`ConnectError\`.
- Async tests use AnyIO’s pytest plugin (\`pytestmark = pytest.mark.anyio\`), which ships with FastAPI.`,
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: `.......................                                                  [100%]
23 passed in 0.94s`,
    },
  ],
  files: [
    { path: 'app/routers/conversations.py', language: 'python', code: conversationsRouterPy, explanation: 'Conversation CRUD, the normal send endpoint, the primed SSE stream endpoint and usage totals.' },
    { path: 'app/llm/openai_compatible.py', language: 'python', code: openaiCompatiblePy, explanation: 'httpx client for any OpenAI-compatible server: non-streaming and streaming calls, error translation, usage parsing with fallback estimate.' },
    { path: 'app/llm/base.py', language: 'python', code: llmBasePy, explanation: 'The provider contract, data classes for Usage/Completion/StreamChunk, error types with their HTTP status, token estimate.' },
    { path: 'app/llm/echo.py', language: 'python', code: echoPy, explanation: 'Offline fake provider used by default and in tests.' },
    { path: 'app/llm/factory.py', language: 'python', code: factoryPy, explanation: 'Chooses the provider from settings.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'App factory: lifespan creates DB, provider and limiter; one exception handler maps LLMError to 502/504.' },
    { path: 'app/chat_service.py', language: 'python', code: chatServicePy, explanation: 'Ownership check (404 for others), context window trimming, saving the user+assistant turn in one transaction.' },
    { path: 'app/security.py', language: 'python', code: securityPy, explanation: 'API key generation, hashing and the current-user dependency.' },
    { path: 'app/rate_limit.py', language: 'python', code: rateLimitPy, explanation: 'Thread-safe sliding-window limiter with an injectable clock (for tests) and the 429 dependency.' },
    { path: 'app/models.py', language: 'python', code: modelsPy, explanation: 'SQLAlchemy 2.0 models including per-message token usage and latency.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Request/response models; message validation; UTC datetimes (SQLite drops time zones).' },
    { path: 'app/db.py', language: 'python', code: dbPy, explanation: 'Session factory and the get_db dependency.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Every setting from env vars; the provider key is a SecretStr.' },
    { path: 'app/routers/auth.py', language: 'python', code: authRouterPy, explanation: 'Register (key shown once) and /auth/me.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Per-test settings, client, registered user, conversation and an SSE parser.' },
    { path: 'tests/test_chat.py', language: 'python', code: testChatPy, explanation: 'Messages, history trimming, streaming, provider failures and usage.' },
    { path: 'tests/test_openai_provider.py', language: 'python', code: testProviderPy, explanation: 'The real HTTP provider tested with httpx.MockTransport.' },
    { path: 'tests/test_auth.py', language: 'python', code: testAuthPy, explanation: 'Registration, 401s, isolation between users.' },
    { path: 'tests/test_rate_limit.py', language: 'python', code: testRateLimitPy, explanation: 'Limiter unit test with a fake clock + 429 through the API.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Chat UI: register, conversations sidebar, streaming bubbles with token/latency info.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'Provider settings for Ollama, OpenRouter and Groq. Real keys go only in .env (gitignored) or the host’s secret settings.' },
    { path: 'docker-compose.yml', language: 'yaml', code: compose, explanation: 'API with a persistent volume; optional Ollama service via a profile (GPU block commented).' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Non-root image with a writable /data folder for SQLite.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Dependencies — no vendor SDK needed.' },
    { path: 'README.md', language: 'text', code: readme, explanation: 'Quick start and provider table.' },
  ],
  endpoints: [
    { method: 'POST', path: '/auth/register', description: 'Create a user; the API key is returned once.', request: `{"username": "alice"}`, response: `{"username":"alice","api_key":"sk-chat-E9_bJoB87qM6HzHJWC1eGkZm60cbwp35"}` },
    { method: 'POST', path: '/conversations', description: 'Start a conversation.', auth: true, request: '{}', response: `{"id":1,"title":null,"created_at":"2026-12-05T20:09:43.719118Z"}` },
    { method: 'POST', path: '/conversations/{id}/messages', description: 'Send a message and get the full answer (rate limited).', auth: true, request: `{"content": "What is FastAPI?"}`, response: `{"user_message":{"id":1,"role":"user","content":"What is FastAPI?","created_at":"2026-12-05T20:09:43.742967Z","model":null,"prompt_tokens":null,"completion_tokens":null,"total_tokens":null,"usage_estimated":false,"latency_ms":null},"assistant_message":{"id":2,"role":"assistant","content":"FastAPI is a modern Python web framework for building APIs.","created_at":"2026-12-05T20:09:43.743306Z","model":"fake-llama","prompt_tokens":23,"completion_tokens":12,"total_tokens":35,"usage_estimated":false,"latency_ms":7}}` },
    { method: 'POST', path: '/conversations/{id}/messages/stream', description: 'Same, streamed as Server-Sent Events: delta…, then done (or error).', auth: true, request: `{"content": "And in one sentence?"}`, response: `event: delta
data: {"content": "FastAPI "}

...

event: done
data: {"id": 4, "role": "assistant", "content": "FastAPI is a modern Python web framework for building APIs. ", "model": "fake-llama", "prompt_tokens": 23, "completion_tokens": 12, "total_tokens": 35, "usage_estimated": false, "latency_ms": 522, ...}` },
    { method: 'GET', path: '/conversations', description: 'List my conversations (newest first).', auth: true, response: `[{"id":1,"title":"What is FastAPI?","created_at":"2026-12-05T20:09:43.719118Z"}]` },
    { method: 'GET', path: '/conversations/{id}', description: 'Conversation with all messages; 404 for other users’ conversations.', auth: true },
    { method: 'DELETE', path: '/conversations/{id}', description: 'Delete a conversation and its messages (204).', auth: true },
    { method: 'GET', path: '/usage', description: 'Token totals for the current user.', auth: true, response: `{"assistant_messages":2,"prompt_tokens":46,"completion_tokens":24,"total_tokens":70}` },
    { method: 'GET', path: '/health', description: 'Provider and model in use.', response: `{"status":"ok","llm_provider":"openai","model":"fake-llama"}` },
  ],
  testing: `\`\`\`bash
pytest -v
\`\`\`

\`\`\`text
tests/test_auth.py::test_register_returns_key_once_and_me_works PASSED
tests/test_auth.py::test_duplicate_username_conflicts PASSED
tests/test_auth.py::test_missing_and_wrong_keys_are_401 PASSED
tests/test_auth.py::test_users_cannot_see_each_others_conversations PASSED
tests/test_chat.py::test_send_message_stores_both_messages_with_usage PASSED
tests/test_chat.py::test_history_is_sent_to_the_model_and_trimmed PASSED
tests/test_chat.py::test_validation_rejects_blank_message PASSED
tests/test_chat.py::test_unknown_conversation_is_404 PASSED
tests/test_chat.py::test_delete_conversation PASSED
tests/test_chat.py::test_streaming_sends_deltas_then_done_and_persists PASSED
tests/test_chat.py::test_provider_timeout_is_504 PASSED
tests/test_chat.py::test_provider_error_is_502_and_nothing_is_saved PASSED
tests/test_chat.py::test_stream_failure_before_first_chunk_is_a_real_http_error PASSED
tests/test_chat.py::test_stream_failure_mid_stream_becomes_an_error_event PASSED
tests/test_chat.py::test_usage_totals PASSED
tests/test_openai_provider.py::test_complete_parses_content_and_usage PASSED
tests/test_openai_provider.py::test_stream_parses_sse_chunks_and_final_usage PASSED
tests/test_openai_provider.py::test_http_error_becomes_llm_error PASSED
tests/test_openai_provider.py::test_timeout_becomes_llm_timeout_error PASSED
tests/test_openai_provider.py::test_connection_refused_becomes_llm_error PASSED
tests/test_openai_provider.py::test_missing_usage_is_estimated PASSED
tests/test_rate_limit.py::test_limiter_allows_then_blocks_then_recovers PASSED
tests/test_rate_limit.py::test_api_returns_429_with_retry_after PASSED
============================== 23 passed in 0.68s ==============================
\`\`\`

No test needs a network, an API key or a GPU.`,
  commonErrors: [
    { mistake: 'Committing an API key in .env or config.py', why: 'Anyone with repository access (or a public GitHub repo scanner) can spend your credits.', fix: 'Read keys from env vars only (SecretStr), keep .env in .gitignore, set secrets in the hosting dashboard, and rotate any key that was ever committed.' },
    { mistake: 'Streaming endpoint returns 200 and an empty body when the LLM is down', why: 'The StreamingResponse was returned before talking to the provider, so the status code was already 200.', fix: 'Prime the stream: await the first chunk before returning, and send later failures as an error event.' },
    { mistake: 'sqlalchemy.orm.exc.DetachedInstanceError / "session is closed" inside the stream generator', why: 'The generator runs after the route returned; relying on the request’s session there is fragile.', fix: 'Copy what you need into plain values first and open a fresh session (session_factory()) inside the generator.' },
    { mistake: 'The UI shows nothing until the whole answer is done', why: 'A proxy (nginx) buffers the response, or the client uses res.json()/res.text().', fix: 'Send Cache-Control: no-cache and X-Accel-Buffering: no; read res.body with a reader in the browser.' },
    { mistake: 'httpx.ConnectError / 502 "Could not reach the LLM provider" with Ollama in Docker', why: 'Inside a container, localhost is the container itself.', fix: 'Use the compose service name (http://ollama:11434/v1) or host.docker.internal on Docker Desktop.' },
    { mistake: '401 from OpenRouter/Groq', why: 'Missing or wrong LLM_API_KEY, or the key has no credits/access to that model.', fix: 'Check the key and model name in the provider dashboard; the backend reports it as 502 with "HTTP 401" in the detail.' },
    { mistake: 'Rate limit does not work with several workers', why: 'Each worker process has its own in-memory counters.', fix: 'Run one worker per container, or move the counters to Redis (INCR + EXPIRE).' },
  ],
  deployment: `**Docker**

\`\`\`bash
docker compose up --build                       # API with the Echo provider (no key)
docker compose --profile ollama up --build      # + a local Ollama server
docker compose exec ollama ollama pull llama3.2:3b
# then in .env: LLM_PROVIDER=openai, LLM_BASE_URL=http://ollama:11434/v1, LLM_MODEL=llama3.2:3b
\`\`\`

The API image was built during verification; the compose stack with Ollama was not run here (no GPU, no model download).

**Render / Railway (hosted LLM)**

1. Deploy the Dockerfile as a Web Service.
2. Set env vars in the dashboard: \`LLM_PROVIDER=openai\`, \`LLM_BASE_URL\` (e.g. \`https://openrouter.ai/api/v1\`), \`LLM_MODEL\`, \`LLM_API_KEY\` (as a secret), \`ALLOW_REGISTRATION=false\` once your users exist.
3. Attach a persistent disk for \`/data\` (SQLite) or switch \`DATABASE_URL\` to managed PostgreSQL (add \`psycopg[binary]\`).
4. Keep one instance/worker while the rate limiter is in memory.

A free hosting tier cannot run a local LLM; use a hosted provider and check current pricing and free-tier limits.`,
  sourcePath: 'examples/ml/ai-chatbot-backend',
  scopeNote:
    'Fully implemented and tested offline: auth, conversations, history, streaming, rate limiting, error mapping and usage tracking, with the Echo provider and httpx.MockTransport. The OpenAI-compatible provider was additionally verified end to end against a local OpenAI-compatible TEST server (real HTTP + SSE), including timeout (504) and connection-refused (502) cases — not against a real LLM, so the example answers are canned. Ollama/OpenRouter/Groq use the same wire format but were not called here. Rate limiting is per-process; tables are created with create_all (use Alembic in production). The frontend was not tested in a browser.',
};

export default project;
