from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Todo API")


class TodoIn(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    done: bool = False


class Todo(TodoIn):
    id: int


todos: dict[int, Todo] = {}
next_id = 1


@app.post("/todos", status_code=201)
def create_todo(data: TodoIn) -> Todo:
    global next_id
    todo = Todo(id=next_id, **data.model_dump())
    todos[next_id] = todo
    next_id += 1
    return todo


@app.get("/todos")
def list_todos(done: bool | None = None) -> list[Todo]:
    items = list(todos.values())
    if done is not None:
        items = [t for t in items if t.done == done]
    return items


@app.patch("/todos/{todo_id}")
def mark_done(todo_id: int) -> Todo:
    if todo_id not in todos:
        raise HTTPException(status_code=404, detail="Todo not found")
    todos[todo_id].done = True
    return todos[todo_id]


@app.delete("/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int):
    if todos.pop(todo_id, None) is None:
        raise HTTPException(status_code=404, detail="Todo not found")
