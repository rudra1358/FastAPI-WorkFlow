# AI Chatbot Backend

A ChatGPT-style backend: API-key auth, conversations and messages in SQLite, an LLM
provider abstraction, streaming answers (Server-Sent Events), per-user rate limiting,
clean 502/504 errors and token usage stored per message.

## Run offline (no key, no GPU)

```bash
python -m venv .venv
.venv\Scripts\activate             # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
fastapi dev app/main.py             # http://127.0.0.1:8000 = chat page, /docs = API
pytest -q
```

The default `LLM_PROVIDER=echo` repeats your message, so you can build and test everything offline.

## Use a real LLM

Copy `.env.example` to `.env` and set `LLM_PROVIDER=openai` plus ONE provider:

| Provider | LLM_BASE_URL | Cost |
|---|---|---|
| Ollama (local) | `http://localhost:11434/v1` | free, runs on your machine (3B model ~2 GB VRAM, 8B Q4 ~5 GB) |
| OpenRouter | `https://openrouter.ai/api/v1` | some free models (rate-limited), others pay-per-token |
| Groq | `https://api.groq.com/openai/v1` | free tier with rate limits |
| OpenAI | `https://api.openai.com/v1` | pay-per-token |

Prices and free tiers change often - check each provider's pricing page.
Never commit `.env`; on a host (Render, Railway, ...) set the variables in its dashboard.
