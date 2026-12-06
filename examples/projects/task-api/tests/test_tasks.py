def create(client, **data):
    payload = {"title": "Write tests", **data}
    response = client.post("/tasks", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_create_task(client):
    task = create(client, description="pytest + TestClient")
    assert task["id"] == 1
    assert task["title"] == "Write tests"
    assert task["completed"] is False
    assert "created_at" in task


def test_create_task_validation_error(client):
    response = client.post("/tasks", json={"title": ""})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "title"]


def test_list_and_filter_tasks(client):
    create(client, title="A")
    create(client, title="B", completed=True)
    create(client, title="C")

    assert len(client.get("/tasks").json()) == 3
    done = client.get("/tasks", params={"completed": True}).json()
    assert [t["title"] for t in done] == ["B"]
    todo = client.get("/tasks", params={"completed": False}).json()
    assert [t["title"] for t in todo] == ["A", "C"]


def test_pagination(client):
    for i in range(5):
        create(client, title=f"Task {i}")
    page = client.get("/tasks", params={"skip": 2, "limit": 2}).json()
    assert [t["title"] for t in page] == ["Task 2", "Task 3"]


def test_read_task(client):
    task = create(client)
    response = client.get(f"/tasks/{task['id']}")
    assert response.status_code == 200
    assert response.json() == task


def test_read_missing_task_returns_404(client):
    response = client.get("/tasks/999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Task 999 not found"}


def test_partial_update(client):
    task = create(client, description="keep me")
    response = client.patch(f"/tasks/{task['id']}", json={"completed": True})
    assert response.status_code == 200
    body = response.json()
    assert body["completed"] is True
    assert body["description"] == "keep me"  # untouched field kept its value


def test_delete_task(client):
    task = create(client)
    assert client.delete(f"/tasks/{task['id']}").status_code == 204
    assert client.get(f"/tasks/{task['id']}").status_code == 404
