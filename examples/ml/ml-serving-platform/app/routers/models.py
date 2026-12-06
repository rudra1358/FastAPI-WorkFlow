"""Read-only model endpoints for any authenticated user."""
from typing import Annotated

from fastapi import APIRouter, Path, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import AnyUser
from app.db import DbSession
from app.models import ModelAlias, ModelVersion
from app.registry import resolve
from app.schemas import ModelSummary, VersionOut

router = APIRouter(tags=["models"])
# A version reference is either a number ("2") or the alias "production".
VersionRef = Annotated[str, Path(pattern=r"^(production|[1-9][0-9]*)$", examples=["production", "1"])]


def version_out(db: Session, mv: ModelVersion) -> VersionOut:
    aliases = db.scalars(select(ModelAlias.alias).where(ModelAlias.name == mv.name, ModelAlias.version == mv.version))
    return VersionOut(
        name=mv.name, version=mv.version, task=mv.task, aliases=list(aliases), created_at=mv.created_at, metadata=mv.metadata_json
    )


@router.get("/models")
def list_models(user: AnyUser, db: DbSession) -> list[ModelSummary]:
    versions: dict[str, list[int]] = {}
    for name, version in db.execute(select(ModelVersion.name, ModelVersion.version).order_by(ModelVersion.name, ModelVersion.version)):
        versions.setdefault(name, []).append(version)
    production = dict(db.execute(select(ModelAlias.name, ModelAlias.version).where(ModelAlias.alias == "production")).all())
    return [ModelSummary(name=n, versions=v, production=production.get(n)) for n, v in versions.items()]


@router.get("/models/{name}/versions/{version}")
def get_version(name: str, version: VersionRef, user: AnyUser, db: DbSession) -> VersionOut:
    return version_out(db, resolve(db, name, version))


@router.get("/models/{name}/versions/{version}/schema")
def input_schema(name: str, version: VersionRef, user: AnyUser, db: DbSession, request: Request) -> dict:
    """JSON Schema of ONE instance. Dynamic models don't appear in /docs, so clients read it here."""
    loaded = request.app.state.model_cache.get(resolve(db, name, version))
    return loaded.input_model.model_json_schema()
