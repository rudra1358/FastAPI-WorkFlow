"""CRUD functions: the only place that talks to the database.

Keeping SQL here (not in the routes) makes the routes short and the queries reusable.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Task
from app.schemas import TaskCreate, TaskUpdate


def create_task(db: Session, data: TaskCreate) -> Task:
    task = Task(**data.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)  # reload generated values (id, created_at) from the database
    return task


def list_tasks(db: Session, completed: bool | None = None, skip: int = 0, limit: int = 100) -> list[Task]:
    stmt = select(Task).order_by(Task.id)
    if completed is not None:  # only filter when the client asked for it
        stmt = stmt.where(Task.completed == completed)
    return list(db.scalars(stmt.offset(skip).limit(limit)))


def get_task(db: Session, task_id: int) -> Task | None:
    return db.get(Task, task_id)


def update_task(db: Session, task: Task, data: TaskUpdate) -> Task:
    # exclude_unset=True -> only the fields the client actually sent
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task: Task) -> None:
    db.delete(task)
    db.commit()
