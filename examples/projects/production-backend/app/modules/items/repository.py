from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.items.models import Item


class ItemRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get(self, item_id: int) -> Item | None:
        return await self.session.get(Item, item_id)

    async def get_by_name(self, name: str) -> Item | None:
        return await self.session.scalar(select(Item).where(Item.name == name))

    async def list(self, limit: int, offset: int) -> tuple[list[Item], int]:
        total = await self.session.scalar(select(func.count()).select_from(Item)) or 0
        rows = await self.session.scalars(select(Item).order_by(Item.id).limit(limit).offset(offset))
        return list(rows), total

    async def add(self, item: Item) -> Item:
        self.session.add(item)
        await self.session.flush()
        return item

    async def delete(self, item: Item) -> None:
        await self.session.delete(item)
