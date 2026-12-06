"""Model registry: versions on disk + rows in the database + aliases (production)."""
import json
import logging
import shutil
from pathlib import Path

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import AliasHistory, ModelAlias, ModelVersion
from app.schemas import ModelMetadata

log = logging.getLogger("ml_platform.registry")
PRODUCTION = "production"


def next_version(db: Session, name: str) -> int:
    return (db.scalar(select(func.max(ModelVersion.version)).where(ModelVersion.name == name)) or 0) + 1


def add_version(db: Session, meta: ModelMetadata, version: int, artifact_path: Path, by: str) -> ModelVersion:
    is_first = db.scalar(select(func.count()).where(ModelVersion.name == meta.name)) == 0
    mv = ModelVersion(
        name=meta.name,
        version=version,
        task=meta.task,
        artifact_path=str(artifact_path),
        metadata_json=meta.model_dump(),
    )
    db.add(mv)
    db.flush()
    if is_first:  # the very first version of a model goes straight to production
        set_alias(db, meta.name, PRODUCTION, version, by)
    return mv


def register_upload(
    db: Session, meta: ModelMetadata, artifact: bytes, models_dir: Path, by: str
) -> ModelVersion:
    """Store an uploaded artifact as models/<name>/<version>/model.joblib (+ metadata.json)."""
    version = next_version(db, meta.name)
    folder = models_dir / meta.name / str(version)
    folder.mkdir(parents=True, exist_ok=False)
    (folder / "model.joblib").write_bytes(artifact)
    (folder / "metadata.json").write_text(json.dumps(meta.model_dump() | {"version": version}, indent=2))
    try:
        mv = add_version(db, meta, version, folder / "model.joblib", by)
        db.commit()
    except Exception:
        db.rollback()
        shutil.rmtree(folder, ignore_errors=True)
        raise
    return mv


def sync_models_dir(db: Session, models_dir: Path, by: str = "startup-sync") -> list[str]:
    """Register every models/<name>/<int>/ folder that the database doesn't know yet."""
    registered = []
    folders = [p.parent for p in models_dir.glob("*/*/metadata.json") if p.parent.name.isdigit()]
    for folder in sorted(folders, key=lambda f: (f.parent.name, int(f.name))):  # v1 before v2
        meta_file = folder / "metadata.json"
        if not (folder / "model.joblib").exists():
            continue
        meta = ModelMetadata.model_validate_json(meta_file.read_text())
        version = int(folder.name)
        exists = db.scalar(select(ModelVersion).where(ModelVersion.name == meta.name, ModelVersion.version == version))
        if exists is None:
            add_version(db, meta, version, folder / "model.joblib", by)
            registered.append(f"{meta.name}:{version}")
    db.commit()
    if registered:
        log.info("registered from %s: %s", models_dir, registered)
    return registered


def get_alias(db: Session, name: str, alias: str) -> ModelAlias | None:
    return db.scalar(select(ModelAlias).where(ModelAlias.name == name, ModelAlias.alias == alias))


def resolve(db: Session, name: str, ref: str) -> ModelVersion:
    """Turn 'production' or '3' into a concrete ModelVersion row (or 404)."""
    if ref == PRODUCTION:
        alias = get_alias(db, name, PRODUCTION)
        if alias is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Model {name!r} has no production version.")
        version = alias.version
    else:
        version = int(ref)
    mv = db.scalar(select(ModelVersion).where(ModelVersion.name == name, ModelVersion.version == version))
    if mv is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Model {name!r} version {ref} not found.")
    return mv


def set_alias(db: Session, name: str, alias: str, version: int, by: str) -> int | None:
    """Point `alias` at `version`; returns the previous version. Caller commits."""
    current = get_alias(db, name, alias)
    previous = current.version if current else None
    if current is None:
        db.add(ModelAlias(name=name, alias=alias, version=version))
    else:
        current.version = version
    db.add(AliasHistory(name=name, alias=alias, version=version, changed_by=by))
    return previous


def rollback(db: Session, name: str, by: str) -> tuple[int, int]:
    """Move production back to the version it pointed to before the current one."""
    current = get_alias(db, name, PRODUCTION)
    if current is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Model {name!r} has no production version.")
    history = db.scalars(
        select(AliasHistory.version)
        .where(AliasHistory.name == name, AliasHistory.alias == PRODUCTION)
        .order_by(AliasHistory.id.desc())
    ).all()
    previous = next((v for v in history if v != current.version), None)
    if previous is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Nothing to roll back to.")
    old = current.version
    set_alias(db, name, PRODUCTION, previous, by)
    return old, previous
