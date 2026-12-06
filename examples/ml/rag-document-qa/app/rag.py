"""The Retrieval-Augmented Generation pipeline.

    question --embed--> query vector --search--> top-k chunks --prompt--> LLM --> grounded answer
                                                       \\------------------------> sources (citations)

*Hallucination* = an LLM confidently inventing facts. RAG reduces it by *grounding*:
the model is told to answer ONLY from retrieved passages and to cite them, and we skip
the LLM entirely when nothing relevant was found. It reduces - not eliminates - the
risk, which is why we always return the sources so a human can check.
"""
import re
from collections.abc import AsyncGenerator
from dataclasses import dataclass

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

from app.embeddings.base import Embedder
from app.llm.base import ChatMessage, LLMProvider
from app.vectorstore.base import SearchHit, VectorStore

NO_ANSWER = "I couldn't find an answer to that in the uploaded documents."

SYSTEM_PROMPT = (
    "You answer questions using ONLY the numbered context passages provided. "
    "Cite the passages you used like [1] or [2]. "
    f'If the context does not contain the answer, reply exactly: "{NO_ANSWER}" '
    "Never use outside knowledge and never invent facts."
)


@dataclass
class RAGAnswer:
    answer: str
    mode: str  # "llm" | "extractive" | "no-context"
    hits: list[SearchHit]


def build_messages(question: str, hits: list[SearchHit]) -> list[ChatMessage]:
    context = "\n\n".join(
        f"[{n}] (source: {h.chunk.filename}, chunk {h.chunk.chunk_index})\n{h.chunk.text}" for n, h in enumerate(hits, 1)
    )
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"},
    ]


def _content_words(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in ENGLISH_STOP_WORDS and len(w) > 1}


def _sentences(text: str) -> list[str]:
    """Split a chunk into sentences: by paragraph, by FAQ question lines, then by . ! ?"""
    sentences = []
    for paragraph in re.split(r"\n\s*\n", text):
        for line in re.split(r"(?<=\?)\s*\n", paragraph):  # "How do I...?\nAnswer" -> 2 parts
            sentences += re.split(r"(?<=[.!?])\s+", " ".join(line.split()))  # also re-joins wrapped lines
    return [s for s in sentences if s]


def extractive_answer(question: str, hits: list[SearchHit], max_sentences: int = 2) -> str:
    """Offline fallback (no LLM): quote the sentences that share the most words with the question.

    A sentence right after a matching question (FAQ style) gets that question's score too.
    """
    question_words = _content_words(question)
    scored, seen = [], set()
    for n, hit in enumerate(hits, 1):
        previous_overlap = 0
        for sentence in _sentences(hit.chunk.text):
            overlap = len(question_words & _content_words(sentence))
            if sentence.endswith("?"):  # a question is not an answer, but its answer follows it
                previous_overlap = overlap
                continue
            total, previous_overlap = overlap + previous_overlap, 0
            if sentence.startswith("#") or sentence in seen or total == 0:  # skip headings + duplicates
                continue
            seen.add(sentence)
            scored.append((total + hit.score, n, sentence))
    if not scored:
        return NO_ANSWER
    best = sorted(scored, key=lambda s: s[0], reverse=True)[:max_sentences]
    return " ".join(f"{sentence} [{n}]" for _, n, sentence in best)


class RAGPipeline:
    def __init__(self, embedder: Embedder, store: VectorStore, llm: LLMProvider | None, min_score: float):
        self.embedder = embedder
        self.store = store
        self.llm = llm  # None -> offline extractive mode
        self.min_score = min_score

    def retrieve(self, question: str, top_k: int) -> list[SearchHit]:
        query_vector = self.embedder.embed([question])[0]
        hits = self.store.search(query_vector, top_k)
        return [h for h in hits if h.score >= self.min_score]  # drop irrelevant chunks

    async def answer(self, question: str, top_k: int) -> RAGAnswer:
        hits = self.retrieve(question, top_k)
        if not hits:
            # Grounding guard: no relevant context -> don't even ask the LLM (it would guess).
            return RAGAnswer(NO_ANSWER, "no-context", [])
        if self.llm is None:
            return RAGAnswer(extractive_answer(question, hits), "extractive", hits)
        return RAGAnswer(await self.llm.complete(build_messages(question, hits)), "llm", hits)

    def stream_answer(self, question: str, top_k: int) -> tuple[list[SearchHit], str, AsyncGenerator[str]]:
        hits = self.retrieve(question, top_k)
        if not hits:
            return [], "no-context", _words(NO_ANSWER)
        if self.llm is None:
            return hits, "extractive", _words(extractive_answer(question, hits))
        return hits, "llm", self.llm.stream(build_messages(question, hits))


async def _words(text: str) -> AsyncGenerator[str]:
    for i, word in enumerate(text.split(" ")):
        yield word if i == 0 else " " + word
