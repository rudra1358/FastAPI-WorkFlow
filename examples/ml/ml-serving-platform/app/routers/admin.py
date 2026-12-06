"""Admin-only endpoints: API keys, model registration, promotion and rollback."""
import json
import os
import tempfile
from typing import Annotated

import joblib
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import ValidationError
from sqlalchemy import select

from app.auth import AdminUser, generate_key, hash_key
from app.config import Settings, get_settings
from app.db import DbSession
from app.models import AliasHistory, ApiKey
from app.registry import PRODUCTION, register_upload, resolve, rollback, set_alias, sync_models_dir
from app.routers.models import version_out
from app.schemas import AliasOut, AliasUpdate, ApiKeyCreate, ApiKeyCreated, ModelMetadata, VersionOut

router = APIRouter(prefix="/admin", tags=["admin"])
SettingsDep = Annotated[Settings, Depends(get_settings)]


@router.post("/api-keys", status_code=status.HTTP_201_CREATED)
def create_api_key(body: ApiKeyCreate, admin: AdminUser, db: DbSession) -> ApiKeyCreated:
    key = generate_key(body.role)
    db.add(ApiKey(name=body.name, role=body.role, key_hash=hash_key(key)))
    db.commit()
    return ApiKeyCreated(name=body.name, role=body.role, api_key=key)


@router.post("/models", status_code=status.HTTP_201_CREATED)
async def upload_model(
    admin: AdminUser,
    db: DbSession,
    settings: SettingsDep,
    artifact: Annotated[UploadFile, File(description="joblib file produced by your training code")],
    metadata: Annotated[str, Form(description="metadata.json content (feature schema, task, classes...)")],
) -> VersionOut:
    try:
        meta = ModelMetadata.model_validate(json.loads(metadata))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"Invalid metadata: {exc}") from None
    data = await artifact.read()
    # Smoke test BEFORE registering: can we load it, and does it have predict()?
    with tempfile.NamedTemporaryFile(suffix=".joblib", delete=False) as tmp:
        tmp.write(data)
    try:
        estimator = joblib.load(tmp.name)
        if not hasattr(estimator, "predict"):
            raise TypeError("the loaded object has no predict() method")
    except Exception as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Artifact could not be loaded: {exc}") from None
    finally:
        os.unlink(tmp.name)
    mv = register_upload(db, meta, data, settings.models_dir, admin.name)
    return version_out(db, mv)


@router.post("/models/sync")
def sync(admin: AdminUser, db: DbSession, settings: SettingsDep) -> dict[str, list[str]]:
    return {"registered": sync_models_dir(db, settings.models_dir, by=admin.name)}


@router.put("/models/{name}/aliases/production")
def promote(name: str, body: AliasUpdate, admin: AdminUser, db: DbSession) -> AliasOut:
    resolve(db, name, str(body.version))  # 404 if that version doesn't exist
    previous = set_alias(db, name, PRODUCTION, body.version, admin.name)
    db.commit()
    return AliasOut(name=name, alias=PRODUCTION, version=body.version, previous_version=previous)


@router.post("/models/{name}/rollback")
def rollback_production(name: str, admin: AdminUser, db: DbSession) -> AliasOut:
    old, new = rollback(db, name, admin.name)
    db.commit()
    return AliasOut(name=name, alias=PRODUCTION, version=new, previous_version=old)


@router.get("/models/{name}/alias-history")
def alias_history(name: str, admin: AdminUser, db: DbSession) -> list[dict]:
    rows = db.scalars(select(AliasHistory).where(AliasHistory.name == name).order_by(AliasHistory.id))
    return [{"alias": r.alias, "version": r.version, "changed_by": r.changed_by, "changed_at": r.changed_at} for r in rows]
