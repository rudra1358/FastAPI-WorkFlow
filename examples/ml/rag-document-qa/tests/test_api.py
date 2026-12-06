import json

import httpx
import pytest

from app.llm.fake import FakeLLM
from app.llm.openai_compatible import OpenAICompatibleProvider
from app.rag import NO_ANSWER
from tests.conftest import KEY, make_pdf


def parse_sse(text: str) -> list[tuple[str, object]]:
    events = []
    for block in text.strip().split("\n\n"):
        fields = dict(line.split(": ", 1) for line in block.splitlines())
        events.append((fields["event"], json.loads(fields["data"])))
    return events


def test_auth_required(client):
    assert client.get("/documents").status_code == 401
    assert client.get("/documents", headers={"X-API-Key": "wrong"}).status_code == 401
    assert client.get("/health").status_code == 200  # health stays public


def test_upload_list_delete(client, uploaded):
    docs = client.get("/documents", headers=KEY).json()
    assert [d["doc_id"] for d in docs] == [uploaded]
    assert docs[0]["chunks"] >= 1
    assert client.delete(f"/documents/{uploaded}", headers=KEY).status_code == 204
    assert client.delete(f"/documents/{uploaded}", headers=KEY).status_code == 404


def test_upload_pdf(client):
    pdf = make_pdf(["The parking garage opens at 7 am.", "Visitors must register at reception."])
    r = client.post("/documents", files={"file": ("rules.pdf", pdf, "application/pdf")}, headers=KEY)
    assert r.status_code == 201
    hits = client.get("/search", params={"q": "when does the parking garage open"}, headers=KEY).json()
    assert hits[0]["page"] == 1 and "7 am" in hits[0]["text"]


def test_upload_rejects_unsupported_type(client):
    r = client.post("/documents", files={"file": ("x.docx", b"PK..", "application/octet-stream")}, headers=KEY)
    assert r.status_code == 415


def test_ask_extractive_mode_returns_answer_and_sources(client, uploaded):
    r = client.post("/ask", json={"question": "How many vacation days do full-time employees get?"}, headers=KEY)
    body = r.json()
    assert body["mode"] == "extractive"
    assert "25 paid vacation days" in body["answer"]
    src = body["sources"][0]
    assert src["doc_id"] == uploaded and src["filename"] == "handbook.md" and src["score"] > 0


def test_unrelated_question_is_not_answered(client, uploaded):
    body = client.post("/ask", json={"question": "Who won the football world cup in 1990?"}, headers=KEY).json()
    assert body == {"question": "Who won the football world cup in 1990?", "answer": NO_ANSWER, "mode": "no-context", "sources": []}


def test_llm_mode_sends_grounded_prompt(client, uploaded):
    fake = FakeLLM()
    client.app.state.rag.llm = fake
    body = client.post("/ask", json={"question": "How many vacation days?", "top_k": 2}, headers=KEY).json()
    assert body["mode"] == "llm" and body["answer"] == fake.answer
    system, user = fake.calls[0]
    assert "ONLY the numbered context passages" in system["content"]
    assert user["content"].startswith("Context:\n[1] (source: handbook.md, chunk")
    assert user["content"].endswith("Question: How many vacation days?")


def test_llm_is_not_called_without_relevant_context(client, uploaded):
    fake = FakeLLM()
    client.app.state.rag.llm = fake
    client.post("/ask", json={"question": "quantum chromodynamics lattice"}, headers=KEY)
    assert fake.calls == []  # grounding guard: nothing relevant -> no LLM call, no hallucination


def test_stream_sends_sources_then_deltas_then_done(client, uploaded):
    client.app.state.rag.llm = FakeLLM("Twenty-five days [1].")
    r = client.post("/ask/stream", json={"question": "vacation days per year"}, headers=KEY)
    events = parse_sse(r.text)
    assert events[0][0] == "sources" and events[0][1][0]["filename"] == "handbook.md"
    assert "".join(d["content"] for e, d in events if e == "delta").strip() == "Twenty-five days [1]."
    assert events[-1] == ("done", {"mode": "llm"})


def test_llm_timeout_becomes_504(client, uploaded):
    def handler(request):
        raise httpx.ReadTimeout("slow", request=request)

    client.app.state.rag.llm = OpenAICompatibleProvider("http://llm/v1", "m", transport=httpx.MockTransport(handler))
    r = client.post("/ask", json={"question": "vacation days"}, headers=KEY)
    assert r.status_code == 504
    r = client.post("/ask/stream", json={"question": "vacation days"}, headers=KEY)
    assert r.status_code == 504


@pytest.mark.anyio
async def test_openai_provider_streams_with_mock_transport():
    def handler(request):
        assert json.loads(request.content)["temperature"] == 0
        body = 'data: {"choices":[{"delta":{"content":"25 "}}]}\n\ndata: {"choices":[{"delta":{"content":"days"}}]}\n\ndata: [DONE]\n\n'
        return httpx.Response(200, content=body.encode())

    provider = OpenAICompatibleProvider("http://llm/v1", "m", transport=httpx.MockTransport(handler))
    assert [t async for t in provider.stream([{"role": "user", "content": "q"}])] == ["25 ", "days"]


def test_validation(client):
    assert client.post("/ask", json={"question": "   "}, headers=KEY).status_code == 422
    assert client.post("/ask", json={"question": "x", "top_k": 50}, headers=KEY).status_code == 422


def test_store_survives_restart(settings, uploaded):
    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app(settings)) as fresh:
        assert len(fresh.get("/documents", headers=KEY).json()) == 1
