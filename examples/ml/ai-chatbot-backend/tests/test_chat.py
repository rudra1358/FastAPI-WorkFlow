import json

from app.llm.base import LLMError, LLMTimeoutError
from tests.conftest import parse_sse


def test_send_message_stores_both_messages_with_usage(client, auth_headers, conversation_id):
    r = client.post(f"/conversations/{conversation_id}/messages", json={"content": "Hello there"}, headers=auth_headers)
    assert r.status_code == 200
    turn = r.json()
    assert turn["assistant_message"]["content"] == "Echo: Hello there"
    assert turn["assistant_message"]["total_tokens"] > 0
    assert turn["assistant_message"]["usage_estimated"] is True  # Echo has no real tokenizer

    detail = client.get(f"/conversations/{conversation_id}", headers=auth_headers).json()
    assert detail["title"] == "Hello there"  # auto-title from the first message
    assert [m["role"] for m in detail["messages"]] == ["user", "assistant"]


def test_history_is_sent_to_the_model_and_trimmed(client, auth_headers, conversation_id):
    seen = []

    class SpyProvider:
        model = "spy"

        async def complete(self, messages):
            seen.append(messages)
            from app.llm.base import Completion, Usage

            return Completion(content="ok", model="spy", usage=Usage(10, 1))

    client.app.state.llm = SpyProvider()
    for i in range(4):
        client.post(f"/conversations/{conversation_id}/messages", json={"content": f"msg {i}"}, headers=auth_headers)
    last_context = seen[-1]
    assert last_context[0]["role"] == "system"
    # max_history_messages=4 in the test settings -> system + 4 history + the new message
    assert len(last_context) == 6
    assert last_context[-1] == {"role": "user", "content": "msg 3"}


def test_validation_rejects_blank_message(client, auth_headers, conversation_id):
    r = client.post(f"/conversations/{conversation_id}/messages", json={"content": "   "}, headers=auth_headers)
    assert r.status_code == 422


def test_unknown_conversation_is_404(client, auth_headers):
    r = client.post("/conversations/999/messages", json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 404


def test_delete_conversation(client, auth_headers, conversation_id):
    assert client.delete(f"/conversations/{conversation_id}", headers=auth_headers).status_code == 204
    assert client.get(f"/conversations/{conversation_id}", headers=auth_headers).status_code == 404


def test_streaming_sends_deltas_then_done_and_persists(client, auth_headers, conversation_id):
    with client.stream(
        "POST", f"/conversations/{conversation_id}/messages/stream", json={"content": "stream me please"}, headers=auth_headers
    ) as r:
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("text/event-stream")
        body = r.read().decode()
    events = parse_sse(body)
    deltas = [json.loads(d)["content"] for e, d in events if e == "delta"]
    assert "".join(deltas) == "Echo: stream me please"
    assert events[-1][0] == "done"
    done = json.loads(events[-1][1])
    assert done["role"] == "assistant" and done["total_tokens"] > 0

    messages = client.get(f"/conversations/{conversation_id}", headers=auth_headers).json()["messages"]
    assert messages[-1]["content"] == "Echo: stream me please"


class FailingProvider:
    model = "broken"

    def __init__(self, exc: Exception, fail_after: int = 0):
        self.exc, self.fail_after = exc, fail_after

    async def complete(self, messages):
        raise self.exc

    async def stream(self, messages):
        from app.llm.base import StreamChunk

        for i in range(self.fail_after):
            yield StreamChunk(delta=f"part{i} ")
        raise self.exc


def test_provider_timeout_is_504(client, auth_headers, conversation_id):
    client.app.state.llm = FailingProvider(LLMTimeoutError("The LLM provider timed out."))
    r = client.post(f"/conversations/{conversation_id}/messages", json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 504
    assert r.json() == {"detail": "The LLM provider timed out."}


def test_provider_error_is_502_and_nothing_is_saved(client, auth_headers, conversation_id):
    client.app.state.llm = FailingProvider(LLMError("LLM provider returned HTTP 500: boom"))
    r = client.post(f"/conversations/{conversation_id}/messages", json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 502
    assert client.get(f"/conversations/{conversation_id}", headers=auth_headers).json()["messages"] == []


def test_stream_failure_before_first_chunk_is_a_real_http_error(client, auth_headers, conversation_id):
    client.app.state.llm = FailingProvider(LLMTimeoutError("The LLM provider timed out."))
    r = client.post(f"/conversations/{conversation_id}/messages/stream", json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 504


def test_stream_failure_mid_stream_becomes_an_error_event(client, auth_headers, conversation_id):
    client.app.state.llm = FailingProvider(LLMError("connection lost"), fail_after=2)
    r = client.post(f"/conversations/{conversation_id}/messages/stream", json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 200  # already streaming when it failed
    events = parse_sse(r.text)
    assert [e for e, _ in events] == ["delta", "delta", "error"]
    assert json.loads(events[-1][1])["status_code"] == 502


def test_usage_totals(client, auth_headers, conversation_id):
    for text in ["one", "two"]:
        client.post(f"/conversations/{conversation_id}/messages", json={"content": text}, headers=auth_headers)
    usage = client.get("/usage", headers=auth_headers).json()
    assert usage["assistant_messages"] == 2
    assert usage["total_tokens"] == usage["prompt_tokens"] + usage["completion_tokens"] > 0
