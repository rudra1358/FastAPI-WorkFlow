"""Import every module's models here so Alembic autogenerate and create_all see all tables."""

from app.core.database import Base
from app.modules.items.models import Item

__all__ = ["Base", "Item"]
