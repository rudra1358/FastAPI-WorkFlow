from pydantic import BaseModel


class Page[T](BaseModel):
    """A generic paginated response: Page[ProductRead], Page[OrderRead], ..."""

    items: list[T]
    total: int   # how many rows match the filters in total (not just this page)
    limit: int
    offset: int
