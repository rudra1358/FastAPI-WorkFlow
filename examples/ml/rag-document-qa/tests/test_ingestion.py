import numpy as np
import pytest

from app.embeddings.hashing import HashingEmbedder
from app.ingestion.chunking import chunk_text
from app.ingestion.parsers import ParsingError, parse_document
from app.vectorstore.base import Chunk, DocumentInfo
from app.vectorstore.numpy_store import NumpyVectorStore
from tests.conftest import make_pdf


def test_chunks_overlap_and_cover_everything():
    words = [f"w{i}" for i in range(250)]
    chunks = chunk_text(" ".join(words), chunk_size=100, overlap=20)
    assert [len(c.split()) for c in chunks] == [100, 100, 90]
    assert chunks[1].split()[0] == "w80"  # starts 20 words before chunk 0 ended
    assert chunks[-1].split()[-1] == "w249"


def test_short_text_is_one_chunk_and_empty_is_none():
    assert chunk_text("just a few words", 100, 20) == ["just a few words"]
    assert chunk_text("   \n ", 100, 20) == []


def test_invalid_overlap_is_rejected():
    with pytest.raises(ValueError):
        chunk_text("a b c", chunk_size=10, overlap=10)


def test_parse_pdf_keeps_page_numbers():
    pages = parse_document("report.pdf", make_pdf(["Revenue grew in March", "Costs fell in April"]))
    assert [(p.page, p.text) for p in pages] == [(1, "Revenue grew in March"), (2, "Costs fell in April")]


@pytest.mark.parametrize(
    ("name", "data", "status"),
    [("photo.png", b"\x89PNG", 415), ("notes.txt", b"\xff\xfe\xfa", 400), ("empty.md", b"   ", 422), ("bad.pdf", b"nope", 400)],
)
def test_parser_errors(name, data, status):
    with pytest.raises(ParsingError) as err:
        parse_document(name, data)
    assert err.value.status_code == status


def test_embeddings_are_unit_length_and_similar_texts_score_higher():
    emb = HashingEmbedder()
    v = emb.embed(["vacation days per year", "annual vacation days", "laptop disk encryption"])
    assert np.allclose(np.linalg.norm(v, axis=1), 1)
    assert v[0] @ v[1] > v[0] @ v[2]


def test_numpy_store_search_delete_and_persist(tmp_path):
    emb = HashingEmbedder()
    store = NumpyVectorStore(tmp_path, emb.dimension)
    texts = ["vacation days per year", "laptop disk encryption"]
    chunks = [Chunk("d1", "a.md", i, None, t) for i, t in enumerate(texts)]
    store.add(DocumentInfo("d1", "a.md", 2, 40, "now"), chunks, emb.embed(texts))

    hit = store.search(emb.embed(["how many vacation days"])[0], top_k=1)[0]
    assert hit.chunk.text == "vacation days per year"

    reloaded = NumpyVectorStore(tmp_path, emb.dimension)  # simulates a server restart
    assert len(reloaded.chunks) == 2 and reloaded.documents()[0].filename == "a.md"
    assert reloaded.delete("d1") is True
    assert reloaded.search(emb.embed(["vacation"])[0], 3) == []


def test_extractive_answer_quotes_the_answer_after_a_matching_faq_question():
    from app.rag import extractive_answer
    from app.vectorstore.base import SearchHit

    text = "How do I reset my password?\nOpen the account page and click Reset.\n\nWhere is the office?\nIn Berlin."
    hit = SearchHit(Chunk("d", "faq.txt", 0, None, text), score=0.5)
    assert extractive_answer("How can I reset my password?", [hit]) == "Open the account page and click Reset. [1]"
