from fastapi import HTTPException, status
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_delete, cache_get, cache_set
from app.modules.items.models import Item
from app.modules.items.repository import ItemRepository
from app.modules.items.schemas import ItemCreate, ItemRead


def item_cache_key(item_id: int) -> str:
    return f"items:{item_id}"


class ItemService:
    def __init__(self, session: AsyncSession, redis: Redis, cache_ttl: int):
        self.session = session
        self.repo = ItemRepository(session)
        self.redis = redis
        self.cache_ttl = cache_ttl

    async def create(self, data: ItemCreate) -> ItemRead:
        if await self.repo.get_by_name(data.name):
            raise HTTPException(status.HTTP_409_CONFLICT, f"Item '{data.name}' already exists")
        item = await self.repo.add(Item(**data.model_dump()))
        await self.session.commit()
        return ItemRead.model_validate(item)

    async def get(self, item_id: int) -> tuple[ItemRead, bool]:
        """Cache-aside read. Returns (item, served_from_cache)."""
        cached = await cache_get(self.redis, item_cache_key(item_id))
        if cached is not None:
            return ItemRead.model_validate(cached), True
        item = await self.repo.get(item_id)
        if item is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Item {item_id} not found")
        result = ItemRead.model_validate(item)
        await cache_set(self.redis, item_cache_key(item_id), result.model_dump(mode="json"), self.cache_ttl)
        return result, False

    async def list(self, limit: int, offset: int) -> tuple[list[ItemRead], int]:
        items, total = await self.repo.list(limit, offset)
        return [ItemRead.model_validate(i) for i in items], total

    async def delete(self, item_id: int) -> None:
        item = await self.repo.get(item_id)
        if item is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Item {item_id} not found")
        await self.repo.delete(item)
        await self.session.commit()
        # Invalidate AFTER the commit, otherwise a concurrent read could re-cache stale data.
        await cache_delete(self.redis, item_cache_key(item_id))
