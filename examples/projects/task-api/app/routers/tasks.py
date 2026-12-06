"""HTTP layer for tasks: translate requests into CRUD calls and results into responses."""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import crud
from app.database import get_db
from app.models import Task
from app.schemas import TaskCreate, TaskRead, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])

# A reusable alias: "a Session provided by get_db".
DbSession = Annotated[Session, Depends(get_db)]


def get_task_or_404(task_id: int, db: DbSession) -> Task:
    """Dependency used by every /tasks/{task_id} route."""
    task = crud.get_task(db, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found")
    return task


TaskOr404 = Annotated[Task, Depends(get_task_or_404)]


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(data: TaskCreate, db: DbSession):
    return crud.create_task(db, data)


@router.get("", response_model=list[TaskRead])
def list_tasks(
    db: DbSession,
    completed: Annotated[bool | None, Query(description="Filter by completion state")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
):
    return crud.list_tasks(db, completed=completed, skip=skip, limit=limit)


@router.get("/{task_id}", response_model=TaskRead)
def read_task(task: TaskOr404):
    return task


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(data: TaskUpdate, task: TaskOr404, db: DbSession):
    return crud.update_task(db, task, data)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task: TaskOr404, db: DbSession) -> None:
    crud.delete_task(db, task)
