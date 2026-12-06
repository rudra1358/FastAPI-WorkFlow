import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/rag-document-qa/README.md?raw';
import requirements from '../../../../examples/ml/rag-document-qa/requirements.txt?raw';
import requirementsOptional from '../../../../examples/ml/rag-document-qa/requirements-optional.txt?raw';
import envExample from '../../../../examples/ml/rag-document-qa/.env.example?raw';
import configPy from '../../../../examples/ml/rag-document-qa/app/config.py?raw';
import authPy from '../../../../examples/ml/rag-document-qa/app/auth.py?raw';
import schemasPy from '../../../../examples/ml/rag-document-qa/app/schemas.py?raw';
import parsersPy from '../../../../examples/ml/rag-document-qa/app/ingestion/parsers.py?raw';
import chunkingPy from '../../../../examples/ml/rag-document-qa/app/ingestion/chunking.py?raw';
import embedderBasePy from '../../../../examples/ml/rag-document-qa/app/embeddings/base.py?raw';
import hashingPy from '../../../../examples/ml/rag-document-qa/app/embeddings/hashing.py?raw';
import stEmbedderPy from '../../../../examples/ml/rag-document-qa/app/embeddings/sentence_transformers_embedder.py?raw';
import storeBasePy from '../../../../examples/ml/rag-document-qa/app/vectorstore/base.py?raw';
import numpyStorePy from '../../../../examples/ml/rag-document-qa/app/vectorstore/numpy_store.py?raw';
import qdrantStorePy from '../../../../examples/ml/rag-document-qa/app/vectorstore/qdrant_store.py?raw';
import llmBasePy from '../../../../examples/ml/rag-document-qa/app/llm/base.py?raw';
import openaiCompatiblePy from '../../../../examples/ml/rag-document-qa/app/llm/openai_compatible.py?raw';
import fakeLlmPy from '../../../../examples/ml/rag-document-qa/app/llm/fake.py?raw';
import ragPy from '../../../../examples/ml/rag-document-qa/app/rag.py?raw';
import documentsRouterPy from '../../../../examples/ml/rag-document-qa/app/routers/documents.py?raw';
import qaRouterPy from '../../../../examples/ml/rag-document-qa/app/routers/qa.py?raw';
import mainPy from '../../../../examples/ml/rag-document-qa/app/main.py?raw';
import conftestPy from '../../../../examples/ml/rag-document-qa/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/rag-document-qa/tests/test_api.py?raw';
import testIngestionPy from '../../../../examples/ml/rag-document-qa/tests/test_ingestion.py?raw';
import indexHtml from '../../../../examples/ml/rag-document-qa/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/rag-document-qa/Dockerfile?raw';
import compose from '../../../../examples/ml/rag-document-qa/docker-compose.yml?raw';
import handbookMd from '../../../../examples/ml/rag-document-qa/sample_docs/employee_handbook.md?raw';

const project: Project = {
  id: 'rag-document-qa',
  title: 'RAG Document Q&A',
  track: 'ml',
  level: 'industry',
  levelLabel: 'Industry level',
  icon: 'FileSearch',
  color: 'violet',
  summary:
    'Upload .txt/.md/.pdf files and ask questions about them. Documents are parsed, split into overlapping chunks, embedded and stored in a vector store; each question retrieves the most similar chunks and the answer comes back — streamed — with source references (document, chunk, score).',
  objective:
    'Build Retrieval-Augmented Generation from first principles: why chunking and overlap matter, what an embedding and cosine similarity are, how a vector store searches, how a grounded prompt reduces hallucinations, and how to design every component behind an interface so the offline defaults (hashing embeddings, NumPy store, extractive answers) can be swapped for sentence-transformers, Qdrant and a real LLM.',
  features: [
    'POST /documents: .txt/.md (UTF-8) and .pdf via pypdf (page numbers kept); 415/400/413/422 for unsupported, undecodable, too large or text-less files',
    'Word-window chunking with overlap (default 120 words, 30 overlap) that preserves line breaks',
    'Embedder interface: HashingVectorizer (offline default, no fitting) | sentence-transformers all-MiniLM-L6-v2 (optional)',
    'VectorStore interface: NumPy cosine store persisted atomically to data/ (default) | Qdrant (optional); Chroma/pgvector fit the same interface',
    'Retrieval with a minimum similarity score; GET /search shows exactly what the model would see',
    'Grounded prompt (answer ONLY from numbered passages, cite [n], say you don’t know) and a guard that skips the LLM when nothing relevant was retrieved',
    'Answering: offline extractive mode (quotes the best sentences, FAQ-aware) by default, or any OpenAI-compatible LLM (Ollama, OpenRouter, Groq, OpenAI)',
    'POST /ask → answer + sources; POST /ask/stream → SSE: sources first, then deltas, then done',
    'API-key authentication (constant-time comparison); frontend with upload, streaming answer and expandable sources; 24 pytest tests',
  ],
  techStack: ['FastAPI 0.165', 'scikit-learn HashingVectorizer', 'NumPy', 'pypdf', 'httpx (OpenAI-compatible LLMs)', 'StreamingResponse / SSE', 'pytest + AnyIO', 'Docker Compose (+ optional Qdrant)', 'optional: sentence-transformers, qdrant-client'],
  prerequisites: ['file-uploads', 'streaming-responses', 'api-keys', 'async-http-requests', 'loading-models-lifespan', 'cpu-bound-inference'],
  architecture: {
    type: 'pipeline',
    title: 'Indexing (upload) and answering (ask)',
    caption: 'Upload runs stages 1–4 once per document; every question runs stages 5–8.',
    stages: [
      { id: 'parse', label: '1. Parse', icon: 'FileText', color: 'sky', detail: 'Decide by extension. Text files must be UTF-8; PDFs are read page by page with pypdf. Scanned PDFs have no text layer → 422 (needs OCR).', output: '[PageText(page=None, text="# Northwind Labs ...")]' },
      { id: 'chunk', label: '2. Chunk with overlap', icon: 'Scissors', color: 'amber', detail: '120-word windows that step forward by 90 words, so each border region appears in two chunks and no sentence is lost at a cut.', output: 'employee_handbook.md → 4 chunks' },
      { id: 'embed', label: '3. Embed', icon: 'Binary', color: 'teal', detail: 'Each chunk becomes a unit-length vector. Default: hashed word/bigram counts (4096 dims, lexical). Optional: MiniLM (384 dims, semantic).', output: 'array (4, 4096) float32' },
      { id: 'store', label: '4. Vector store', icon: 'Database', color: 'orange', detail: 'Vectors + chunk metadata appended and saved atomically (temp file + rename).' },
      { id: 'retrieve', label: '5. Retrieve', icon: 'Search', color: 'violet', detail: 'Embed the question, dot product with every chunk vector (= cosine similarity), keep the top-k above MIN_SCORE.', output: 'laptop_faq.txt chunk 2, score 0.2' },
      { id: 'guard', label: '6. Grounding guard', icon: 'ShieldCheck', color: 'rose', detail: 'No relevant chunk → answer "I couldn’t find…" WITHOUT calling the LLM, so it cannot make something up.' },
      { id: 'generate', label: '7. Generate', icon: 'BrainCircuit', color: 'indigo', detail: 'LLM mode: system prompt with grounding rules + numbered passages + question, temperature 0. Offline mode: extractive answer.', output: 'Report it to it-help@northwind.example immediately ... [1]' },
      { id: 'respond', label: '8. Answer + sources', icon: 'Quote', color: 'emerald', detail: 'The answer plus every passage used (doc id, filename, chunk, page, score, text) so a human can verify it.' },
    ],
  },
  folderStructure: `rag-document-qa/
├── app/
│   ├── main.py                 # wiring: build_embedder / build_store / build_llm, auth, errors
│   ├── config.py               # chunking, retrieval, provider settings
│   ├── auth.py                 # X-API-Key check
│   ├── schemas.py
│   ├── rag.py                  # RAGPipeline, grounded prompt, extractive answers
│   ├── ingestion/
│   │   ├── parsers.py          # txt / md / pdf -> text (per page)
│   │   └── chunking.py         # overlapping word windows
│   ├── embeddings/
│   │   ├── base.py             # Embedder interface
│   │   ├── hashing.py          # offline default
│   │   └── sentence_transformers_embedder.py   # OPTIONAL
│   ├── vectorstore/
│   │   ├── base.py             # VectorStore interface + Chunk/SearchHit
│   │   ├── numpy_store.py      # default, persisted to data/
│   │   └── qdrant_store.py     # OPTIONAL
│   ├── llm/                    # base, openai_compatible, fake (tests)
│   └── routers/
│       ├── documents.py        # upload, list, delete
│       └── qa.py               # search, ask, ask/stream
├── sample_docs/                # fictional handbook + IT FAQ for demos
├── frontend/index.html
├── tests/                      # 24 tests (builds PDFs in memory)
├── Dockerfile
└── docker-compose.yml          # api (+ qdrant profile)`,
  steps: [
    {
      id: 'why-rag',
      title: '1. Why RAG? Hallucination and grounding',
      body: `An LLM only knows what was in its training data. Ask it about *your* company handbook and it will often **hallucinate**: produce a fluent, confident, invented answer.

**Retrieval-Augmented Generation** fixes the knowledge problem by searching your documents first and pasting the relevant passages into the prompt. **Grounding** means the model is instructed to use only those passages and cite them. It reduces hallucination but does not eliminate it — which is why the API always returns the sources and skips the LLM entirely when nothing relevant was found.`,
    },
    {
      id: 'parse-chunk',
      title: '2. Parse and chunk with overlap',
      body: `Why not embed the whole document? One vector for 20 pages blurs every topic together, and prompts have a size limit. Chunks of about a paragraph match questions precisely.

Why overlap? If the answer sentence sits on the border between two chunks, overlap guarantees it appears complete in at least one. Each "word" keeps its trailing whitespace, so chunks preserve line breaks (useful for FAQs and headings). Real systems often chunk by tokens or by headings; words are a clear first approximation.`,
      code: [{ language: 'python', filename: 'app/ingestion/chunking.py (excerpt)', code: `words = re.findall(r"\\S+\\s*", text)
step = chunk_size - overlap
for start in range(0, len(words), step):
    chunks.append("".join(words[start : start + chunk_size]).strip())
    if start + chunk_size >= len(words):
        break` }],
      output: `>>> [len(c.split()) for c in chunk_text(" ".join(f"w{i}" for i in range(250)), 100, 20)]
[100, 100, 90]      # chunk 1 starts at w80: 20 words of overlap`,
    },
    {
      id: 'embed',
      title: '3. Embeddings behind an interface',
      body: `An **embedding** turns text into a vector so that similar texts get similar vectors. With unit-length vectors, **cosine similarity** is just a dot product: 1 = same direction, 0 = unrelated.

The offline default, \`HashingVectorizer\`, hashes each word and word pair to one of 4096 columns. It needs no download and no fitting (TF-IDF would have to be refit whenever documents change), but it is **lexical**: "vacation" and "annual leave" do not match. The optional \`SentenceTransformerEmbedder\` (all-MiniLM-L6-v2, 22M parameters, ~90 MB, fast on CPU) understands meaning. Vectors from different embedders are not compatible — re-index after switching.`,
      code: [{ language: 'python', filename: 'app/embeddings/hashing.py (excerpt)', code: `self.vectorizer = HashingVectorizer(
    n_features=dimension, ngram_range=(1, 2), stop_words="english",
    alternate_sign=False, norm="l2",     # unit length -> dot product == cosine
)` }],
    },
    {
      id: 'store',
      title: '4. A vector store you can read in 80 lines',
      body: `\`NumpyVectorStore\` keeps one matrix of vectors plus a list of chunk records. Search is \`scores = vectors @ query\` and an argsort. It persists to \`data/vectors.npy\` + \`data/chunks.json\` by writing temp files and renaming them (a crash mid-write cannot corrupt the store) and uses a lock because uploads and searches run in parallel threads.

Brute force is fine up to roughly 100k chunks. Beyond that, a vector database (Qdrant, pgvector, Chroma…) builds an approximate index (HNSW) and adds metadata filtering and replication. \`qdrant_store.py\` implements the same interface.`,
    },
    {
      id: 'prompt',
      title: '5. The grounded prompt and the guard',
      body: `\`RAGPipeline.answer()\` retrieves, drops chunks below \`MIN_SCORE\`, and returns the fixed "couldn’t find" message **without calling the LLM** when nothing is left. Otherwise it builds this prompt (temperature 0):`,
      code: [{ language: 'text', code: `system: You answer questions using ONLY the numbered context passages provided.
        Cite the passages you used like [1] or [2]. If the context does not contain the
        answer, reply exactly: "I couldn't find an answer to that in the uploaded documents."
        Never use outside knowledge and never invent facts.
user:   Context:
        [1] (source: laptop_faq.txt, chunk 2)
        What should I do if my laptop is lost or stolen? Report it to ...

        Question: What should I do if my laptop is stolen?` }],
    },
    {
      id: 'extractive',
      title: '6. Offline answers without an LLM',
      body: `With \`LLM_PROVIDER=none\` (default) the API returns an **extractive** answer: it splits the retrieved chunks into sentences and quotes the ones sharing the most content words with the question. A sentence directly after a matching FAQ question inherits that question’s score, so "What should I do if my laptop is stolen?" quotes the answer, not the question. It is honest (it can only quote your documents) but cannot rephrase or combine facts like an LLM.`,
      code: [{ language: 'bash', code: `curl -s localhost:8000/ask -H "X-API-Key: dev-secret-key" -H 'content-type: application/json' \\
  -d '{"question": "How many vacation days can I carry over?", "top_k": 2}'` }],
      output: `{"question":"How many vacation days can I carry over?","answer":"Full-time employees receive 25 paid vacation days per calendar year. [1] Up to 5 unused vacation days can be carried over into the first quarter of the next year; remaining days expire on March 31. [1]","mode":"extractive","sources":[{"ref":1,"doc_id":"e470fd9e2e11","filename":"employee_handbook.md","chunk_index":1,"page":null,"score":0.4156,"text":"..."},{"ref":2,"doc_id":"e470fd9e2e11","filename":"employee_handbook.md","chunk_index":2,"page":null,"score":0.2242,"text":"..."}]}`,
    },
    {
      id: 'stream',
      title: '7. Stream the answer, sources first',
      body: `\`POST /ask/stream\` sends an \`event: sources\` first (the UI shows citations immediately), then \`delta\` events, then \`done\`. As in the chatbot project, the token stream is **primed** before returning, so an LLM timeout becomes a real 504.`,
      code: [{ language: 'bash', code: `curl -sN localhost:8000/ask/stream -H "X-API-Key: dev-secret-key" -H 'content-type: application/json' \\
  -d '{"question": "How do I connect to the VPN?", "top_k": 1}'` }],
      output: `event: sources
data: [{"ref": 1, "doc_id": "99e8c6ec6e3c", "filename": "laptop_faq.txt", "chunk_index": 0, "page": null, "score": 0.1419, "text": "Northwind Labs IT Helpdesk - Laptop FAQ ..."}]

event: delta
data: {"content": "Open"}

event: delta
data: {"content": " the"}

...

event: delta
data: {"content": " [1]"}

event: done
data: {"mode": "extractive"}`,
    },
    {
      id: 'llm',
      title: '8. Plug in a real LLM',
      body: `Set \`LLM_PROVIDER=openai\` and point \`LLM_BASE_URL\` at Ollama (\`http://localhost:11434/v1\`, free, e.g. \`llama3.2:3b\` fits easily in 6 GB VRAM) or a hosted provider. The provider code is the same httpx client as in the chatbot project. The answer \`mode\` becomes \`"llm"\`. This path was verified against a local OpenAI-compatible test server (plumbing only — the canned answer was not about the documents) and with \`FakeLLM\` in the tests, which records the exact prompt.`,
    },
    {
      id: 'tests',
      title: '9. Tests',
      body: 'Tests use a temp data dir and smaller chunks. A helper builds a valid two-page PDF in memory (no PDF library) to test pypdf parsing and page numbers. FakeLLM checks the grounded prompt and that the LLM is NOT called without context; httpx.MockTransport simulates a provider timeout (→ 504) and an SSE stream.',
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: `........................                                                 [100%]
24 passed in 0.37s`,
    },
  ],
  files: [
    { path: 'app/rag.py', language: 'python', code: ragPy, explanation: 'The heart of the project: retrieval with a score threshold, grounded prompt, grounding guard, extractive answers and streaming variants.' },
    { path: 'app/routers/documents.py', language: 'python', code: documentsRouterPy, explanation: 'Upload → parse → chunk → embed → store (in a worker thread), list and delete.' },
    { path: 'app/routers/qa.py', language: 'python', code: qaRouterPy, explanation: '/search (retrieval only), /ask, /ask/stream with sources-first SSE and stream priming.' },
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Builds embedder, store and LLM from settings (optional backends imported lazily), protects routers with the API key, maps LLM errors to 502/504.' },
    { path: 'app/ingestion/parsers.py', language: 'python', code: parsersPy, explanation: 'txt/md/pdf parsing with precise error codes; PDF pages keep their numbers.' },
    { path: 'app/ingestion/chunking.py', language: 'python', code: chunkingPy, explanation: 'Overlapping word windows, with a diagram in the docstring.' },
    { path: 'app/embeddings/base.py', language: 'python', code: embedderBasePy, explanation: 'Embedder interface.' },
    { path: 'app/embeddings/hashing.py', language: 'python', code: hashingPy, explanation: 'Offline default embedder.' },
    { path: 'app/embeddings/sentence_transformers_embedder.py', language: 'python', code: stEmbedderPy, explanation: 'OPTIONAL semantic embedder (not run in tests).' },
    { path: 'app/vectorstore/base.py', language: 'python', code: storeBasePy, explanation: 'VectorStore interface and the Chunk / SearchHit / DocumentInfo records.' },
    { path: 'app/vectorstore/numpy_store.py', language: 'python', code: numpyStorePy, explanation: 'Default store: matrix search, atomic persistence, thread lock, embedder-mismatch check.' },
    { path: 'app/vectorstore/qdrant_store.py', language: 'python', code: qdrantStorePy, explanation: 'OPTIONAL Qdrant implementation (not run in tests).' },
    { path: 'app/llm/openai_compatible.py', language: 'python', code: openaiCompatiblePy, explanation: 'OpenAI-compatible client (temperature 0) with streaming and error translation.' },
    { path: 'app/llm/base.py', language: 'python', code: llmBasePy, explanation: 'Provider interface and error types.' },
    { path: 'app/llm/fake.py', language: 'python', code: fakeLlmPy, explanation: 'Test double that records prompts.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'Settings incl. comma-separated API_KEYS (NoDecode) and a chunking sanity check.' },
    { path: 'app/auth.py', language: 'python', code: authPy, explanation: 'Constant-time API key check.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Ask request and response/source models.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Fixtures, sample handbook text and an in-memory PDF builder.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'Auth, upload/list/delete, PDF, ask (extractive + LLM), grounding guard, streaming, 504, persistence.' },
    { path: 'tests/test_ingestion.py', language: 'python', code: testIngestionPy, explanation: 'Chunking, parser errors, embeddings, store persistence and the extractive heuristic.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Upload, document list, streaming answer and expandable sources.' },
    { path: 'sample_docs/employee_handbook.md', language: 'text', code: handbookMd, explanation: 'Fictional sample document used for the outputs on this page.' },
    { path: 'docker-compose.yml', language: 'yaml', code: compose, explanation: 'API with a data volume; Qdrant behind a profile.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Non-root image, single worker (in-memory store).' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Default dependencies.' },
    { path: 'requirements-optional.txt', language: 'text', code: requirementsOptional, explanation: 'sentence-transformers and qdrant-client.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'All settings.' },
    { path: 'README.md', language: 'text', code: readme, explanation: 'Quick start and the default-vs-production table.' },
  ],
  endpoints: [
    { method: 'POST', path: '/documents', description: 'Upload a .txt, .md or .pdf (multipart field "file").', auth: true, request: 'curl -H "X-API-Key: dev-secret-key" -F "file=@sample_docs/employee_handbook.md" localhost:8000/documents', response: `{"doc_id":"24c065443be2","filename":"employee_handbook.md","chunks":4,"characters":1852,"uploaded_at":"2026-12-05T20:15:24+00:00"}` },
    { method: 'GET', path: '/documents', description: 'List indexed documents.', auth: true, response: `[{"doc_id":"24c065443be2","filename":"employee_handbook.md","chunks":4,"characters":1852,"uploaded_at":"2026-12-05T20:15:24+00:00"},{"doc_id":"99e8c6ec6e3c","filename":"laptop_faq.txt","chunks":3,"characters":1474,"uploaded_at":"2026-12-05T20:15:24+00:00"}]` },
    { method: 'DELETE', path: '/documents/{doc_id}', description: 'Remove a document and its chunks (204, or 404).', auth: true },
    { method: 'GET', path: '/search?q=vacation%20carry%20over&top_k=1', description: 'Retrieval only — what the LLM would see.', auth: true, response: `[{"ref":1,"doc_id":"24c065443be2","filename":"employee_handbook.md","chunk_index":1,"page":null,"score":0.1916,"text":"and use the company VPN for all internal systems.\\n\\nThe company pays a one-time home office allowance of 500 EUR ..."}]` },
    { method: 'POST', path: '/ask', description: 'Answer + sources.', auth: true, request: `{"question": "What should I do if my laptop is stolen?", "top_k": 1}`, response: `{"question":"What should I do if my laptop is stolen?","answer":"Report it to it-help@northwind.example immediately, even outside working hours. [1]","mode":"extractive","sources":[{"ref":1,"doc_id":"99e8c6ec6e3c","filename":"laptop_faq.txt","chunk_index":2,"page":null,"score":0.2,"text":"handbook.\\n\\nWhat should I do if my laptop is lost or stolen?\\nReport it to it-help@northwind.example immediately, even outside working hours. ..."}]}` },
    { method: 'POST', path: '/ask (not in the documents)', description: 'Grounding guard: nothing relevant → no LLM call.', auth: true, request: `{"question": "What is the capital of France?"}`, response: `{"question":"What is the capital of France?","answer":"I couldn't find an answer to that in the uploaded documents.","mode":"no-context","sources":[]}` },
    { method: 'POST', path: '/ask/stream', description: 'SSE: sources, delta…, done (or error).', auth: true, request: `{"question": "How do I connect to the VPN?", "top_k": 1}` },
    { method: 'GET', path: '/health', description: 'Public status.', response: `{"status":"ok","embedder":"hashing-4096","answer_mode":"extractive","documents":2}` },
  ],
  testing: `\`\`\`bash
pytest -v
\`\`\`

\`\`\`text
tests/test_api.py::test_auth_required PASSED
tests/test_api.py::test_upload_list_delete PASSED
tests/test_api.py::test_upload_pdf PASSED
tests/test_api.py::test_upload_rejects_unsupported_type PASSED
tests/test_api.py::test_ask_extractive_mode_returns_answer_and_sources PASSED
tests/test_api.py::test_unrelated_question_is_not_answered PASSED
tests/test_api.py::test_llm_mode_sends_grounded_prompt PASSED
tests/test_api.py::test_llm_is_not_called_without_relevant_context PASSED
tests/test_api.py::test_stream_sends_sources_then_deltas_then_done PASSED
tests/test_api.py::test_llm_timeout_becomes_504 PASSED
tests/test_api.py::test_openai_provider_streams_with_mock_transport PASSED
tests/test_api.py::test_validation PASSED
tests/test_api.py::test_store_survives_restart PASSED
tests/test_ingestion.py::test_chunks_overlap_and_cover_everything PASSED
tests/test_ingestion.py::test_short_text_is_one_chunk_and_empty_is_none PASSED
tests/test_ingestion.py::test_invalid_overlap_is_rejected PASSED
tests/test_ingestion.py::test_parse_pdf_keeps_page_numbers PASSED
tests/test_ingestion.py::test_parser_errors[photo.png-\\x89PNG-415] PASSED
tests/test_ingestion.py::test_parser_errors[notes.txt-\\xff\\xfe\\xfa-400] PASSED
tests/test_ingestion.py::test_parser_errors[empty.md-   -422] PASSED
tests/test_ingestion.py::test_parser_errors[bad.pdf-nope-400] PASSED
tests/test_ingestion.py::test_embeddings_are_unit_length_and_similar_texts_score_higher PASSED
tests/test_ingestion.py::test_numpy_store_search_delete_and_persist PASSED
tests/test_ingestion.py::test_extractive_answer_quotes_the_answer_after_a_matching_faq_question PASSED
============================== 24 passed in 0.36s ==============================
\`\`\``,
  commonErrors: [
    { mistake: 'Retrieval finds nothing for an obvious question', why: 'The default hashing embedder is lexical: it only matches shared words ("vacation" vs "annual leave" do not match), or MIN_SCORE is too high.', fix: 'Check GET /search to see the scores, lower MIN_SCORE a little, or switch to the sentence-transformers embedder.' },
    { mistake: 'RuntimeError: Stored vectors come from a different embedder', why: 'You switched EMBEDDER; old 4096-dim vectors cannot be compared with new 384-dim ones.', fix: 'Delete the data/ folder and re-upload the documents (re-index).' },
    { mistake: 'Upload of a scanned PDF returns 422 "No extractable text found"', why: 'Scanned PDFs are images with no text layer; pypdf can only extract real text.', fix: 'Run OCR first (e.g. Tesseract/ocrmypdf) or upload the source document.' },
    { mistake: 'The LLM answers from general knowledge or invents details', why: 'The prompt did not restrict it to the context, temperature was high, or irrelevant chunks were included.', fix: 'Use the grounded system prompt, temperature 0, a score threshold, and always show the sources to the user.' },
    { mistake: 'Answers cut sentences in half / miss facts at chunk borders', why: 'Chunks without overlap, or chunks far too small.', fix: 'Use overlap (here 30 of 120 words) and chunk sizes around a paragraph.' },
    { mistake: 'Documents disappear when running two workers or after redeploying', why: 'The NumPy store lives in one process and on the container filesystem.', fix: 'Single worker + persistent volume for /data, or move to a vector database such as Qdrant or pgvector.' },
    { mistake: '415 for a .md file uploaded from the browser', why: 'Not here — this API decides by extension, because browsers send text/markdown, text/x-markdown or application/octet-stream inconsistently.', fix: 'If you add Content-Type checks, accept all common variants or rely on the extension + parsing.' },
  ],
  deployment: `**Docker (default, offline)**

\`\`\`bash
docker compose up --build        # http://localhost:8000, data persisted in the rag-data volume
\`\`\`

The API image was built during verification.

**With Qdrant (optional, not run here)**

1. Add \`qdrant-client\` to requirements.txt and rebuild.
2. In \`.env\`: \`VECTOR_STORE=qdrant\` and \`QDRANT_URL=http://qdrant:6333\`.
3. \`docker compose --profile qdrant up --build\` — Qdrant’s dashboard is at http://localhost:6333/dashboard.

In production you would also store document metadata in a SQL database (the Qdrant class keeps it in memory for simplicity).

**Render / Railway:** deploy the Dockerfile, attach a persistent disk at \`/data\`, set \`API_KEYS\` to a long random value and, for LLM answers, \`LLM_PROVIDER=openai\`, \`LLM_BASE_URL\`, \`LLM_MODEL\`, \`LLM_API_KEY\` as secrets. Managed Qdrant Cloud and pgvector on managed PostgreSQL are common choices — check current pricing.`,
  sourcePath: 'examples/ml/rag-document-qa',
  scopeNote:
    'Default, offline and fully tested: hashing embeddings (lexical, not semantic), a NumPy vector store persisted to disk, and EXTRACTIVE answers that quote document sentences — no LLM involved, so answers are not rephrased and some questions get "couldn’t find". The LLM path is implemented with the same OpenAI-compatible httpx client and was tested with a FakeLLM and httpx.MockTransport, plus a plumbing check against a local OpenAI-compatible test server; it was not run against a real LLM. The sentence-transformers embedder and Qdrant store are real code behind the same interfaces but were not executed. Sample documents are fictional. The frontend was not tested in a browser.',
};

export default project;
