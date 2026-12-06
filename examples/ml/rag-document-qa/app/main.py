"""RAG document Q&A service: wiring of embedder + vector store + LLM, auth and errors."""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse

from app.auth import require_api_key
from app.config import Settings, get_settings
from app.embeddings.base import Embedder
from app.llm.base import LLMError, LLMProvider
from app.rag import RAGPipeline
from app.routers import documents, qa
from app.vectorstore.base import VectorStore

FRONTEND = Path(__file__).resolve().parent.parent / "frontend" / "index.html"


def build_embedder(settings: Settings) -> Embedder:
    if settings.embedder == "sentence-transformers":
        from app.embeddings.sentence_transformers_embedder import SentenceTransformerEmbedder

        return SentenceTransformerEmbedder()
    from app.embeddings.hashing import HashingEmbedder

    return HashingEmbedder()


def build_store(settings: Settings, dimension: int) -> VectorStore:
    if settings.vector_store == "qdrant":
        from app.vectorstore.qdrant_store import QdrantVectorStore

        return QdrantVectorStore(settings.qdrant_url, dimension)
    from app.vectorstore.numpy_store import NumpyVectorStore

    return NumpyVectorStore(settings.data_dir, dimension)


def build_llm(settings: Settings) -> LLMProvider | None:
    if settings.llm_provider == "openai":
        from app.llm.openai_compatible import OpenAICompatibleProvider

        return OpenAICompatibleProvider(
            settings.llm_base_url, settings.llm_model, settings.llm_api_key.get_secret_value(), settings.llm_timeout_seconds
        )
    return None  # offline extractive mode


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        embedder = build_embedder(settings)
        llm = build_llm(settings)
        app.state.rag = RAGPipeline(embedder, build_store(settings, embedder.dimension), llm, settings.min_score)
        yield
        if llm:
            await llm.aclose()

    app = FastAPI(title="RAG Document Q&A", version="1.0.0", lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: settings
    # Every document/QA route requires a valid API key.
    protected = [Depends(require_api_key)]
    app.include_router(documents.router, dependencies=protected)
    app.include_router(qa.router, dependencies=protected)

    @app.exception_handler(LLMError)
    async def llm_error(request: Request, exc: LLMError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": str(exc)})

    @app.get("/health", tags=["ops"])
    def health(request: Request) -> dict:
        rag: RAGPipeline = request.app.state.rag
        return {
            "status": "ok",
            "embedder": rag.embedder.name,
            "answer_mode": "llm" if rag.llm else "extractive",
            "documents": len(rag.store.documents()),
        }

    @app.get("/", include_in_schema=False)
    def frontend() -> FileResponse:
        return FileResponse(FRONTEND)

    return app


app = create_app()
