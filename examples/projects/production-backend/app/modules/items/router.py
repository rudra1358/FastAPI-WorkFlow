from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, Response, status

from app.core.database import SessionDep
from app.core.redis import RedisDep
from app.modules.items.schemas import ItemCreate, ItemPage, ItemRead, ItemStats
from app.modules.items.service import ItemService
from app.modules.items.tasks import STATS_KEY, on_item_created

router = APIRouter(prefix="/items", tags=["items"])


def get_item_service(request: Request, session: SessionDep, redis: RedisDep) -> ItemService:
    return ItemService(session, redis, cache_ttl=request.app.state.settings.cache_ttl_seconds)


ItemSvc = Annotated[ItemService, Depends(get_item_service)]


@router.post(
    "",
    response_model=ItemRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create an item",
    responses={409: {"description": "An item with this name already exists"}},
)
async def create_item(data: ItemCreate, service: ItemSvc, redis: RedisDep, background: BackgroundTasks):
    """Creates the item, then (after the response is sent) a background task updates statistics."""
    item = await service.create(data)
    background.add_task(on_item_created, redis, item.id, item.name)
    return item


@router.get("", response_model=ItemPage, summary="List items")
async def list_items(
    service: ItemSvc,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    items, total = await service.list(limit, offset)
    return ItemPage(items=items, total=total, limit=limit, offset=offset)


@router.get("/stats", response_model=ItemStats, summary="Statistics maintained by background tasks")
async def item_stats(redis: RedisDep):
    return ItemStats(items_created=int(await redis.get(STATS_KEY) or 0))


@router.get(
    "/{item_id}",
    response_model=ItemRead,
    summary="Get one item (cached in Redis)",
    responses={404: {"description": "Item not found"}},
)
async def get_item(item_id: int, service: ItemSvc, response: Response):
    """The `X-Cache` response header says whether Redis answered (`HIT`) or the database (`MISS`)."""
    item, from_cache = await service.get(item_id)
    response.headers["X-Cache"] = "HIT" if from_cache else "MISS"
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete an item")
async def delete_item(item_id: int, service: ItemSvc) -> None:
    await service.delete(item_id)
