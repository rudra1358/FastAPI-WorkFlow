# RAG Document Q&A

Upload `.txt`, `.md` or `.pdf` files, then ask questions. Answers are grounded in your
documents and always come with **sources** (document id, chunk, similarity score).

Pipeline: parse -> chunk (with overlap) -> embed -> vector store -> retrieve top-k ->
answer (LLM with a grounded prompt, or an offline extractive fallback) -> stream to the UI.

## Run offline (default)

```bash
python -m venv .venv
.venv\Scripts\activate              # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
fastapi dev app/main.py              # http://127.0.0.1:8000  (API key: dev-secret-key)
pytest -q
```

Try it with the fictional documents in `sample_docs/`.

| Component | Default (offline, tested) | Production swap (optional) |
|---|---|---|
| Embeddings | `HashingVectorizer` (lexical, 4096 dims) | `sentence-transformers/all-MiniLM-L6-v2` (semantic, 384 dims) |
| Vector store | NumPy matrix persisted in `data/` | Qdrant (`app/vectorstore/qdrant_store.py`), Chroma, pgvector |
| Answering | extractive: quotes the best sentences | any OpenAI-compatible LLM (Ollama, OpenRouter, Groq, OpenAI) |

The optional pieces are written against the same interfaces but are NOT exercised by the tests.

## Use a real LLM

```bash
# Ollama on your laptop (free): install from ollama.com, then
ollama pull llama3.2:3b
set LLM_PROVIDER=openai             # PowerShell: $env:LLM_PROVIDER="openai"
fastapi dev app/main.py
```

For hosted providers set `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY` in `.env`
(see `.env.example`). Check each provider's current pricing.

## Use Qdrant

Add `qdrant-client` to `requirements.txt`, set `VECTOR_STORE=qdrant` and
`QDRANT_URL=http://qdrant:6333` in `.env`, then `docker compose --profile qdrant up --build`.
