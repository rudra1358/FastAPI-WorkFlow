"""Background work that runs AFTER the response has been sent.

FastAPI's BackgroundTasks run in the same process, right after the response. Perfect for
small, quick, "nice to have" work (audit logs, counters, sending one email). For heavy or
must-not-be-lost work use a real queue (Celery, ARQ, Dramatiq) with separate workers.
"""

import logging

from redis.asyncio import Redis
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)
STATS_KEY = "stats:items_created"


async def on_item_created(redis: Redis, item_id: int, name: str) -> None:
    try:
        await redis.incr(STATS_KEY)
    except RedisError:
        logger.warning("could not update stats", extra={"item_id": item_id})
    # The request id is still in the log context here: this runs inside the same request.
    logger.info("item created event processed", extra={"item_id": item_id, "item_name": name})
