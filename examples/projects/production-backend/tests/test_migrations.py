"""Migrations are code too: prove they run and that they match the models."""

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, inspect

from app.models import Base


def alembic_config(url: str) -> Config:
    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", url)
    cfg.attributes["configure_logger"] = False
    return cfg


def test_upgrade_head_creates_schema_and_matches_models(tmp_path):
    db = tmp_path / "migrations.db"
    command.upgrade(alembic_config(f"sqlite+aiosqlite:///{db}"), "head")

    engine = create_engine(f"sqlite:///{db}")
    with engine.connect() as conn:
        assert {"items", "alembic_version"} <= set(inspect(conn).get_table_names())
        # Empty diff = no model change is missing a migration.
        assert compare_metadata(MigrationContext.configure(conn), Base.metadata) == []
    engine.dispose()


def test_downgrade_base(tmp_path):
    cfg = alembic_config(f"sqlite+aiosqlite:///{tmp_path / 'm.db'}")
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")
