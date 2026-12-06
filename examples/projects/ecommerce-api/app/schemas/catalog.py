from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator

# A reusable "money" type: positive, at most 10 digits, exactly 2 decimal places allowed.
Money = Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2)]


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = ""
    price: Money
    stock: int = Field(default=0, ge=0)
    category_id: int | None = None
    tags: list[str] = Field(default_factory=list, max_length=10)


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    price: Money | None = None
    stock: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    category_id: int | None = None
    tags: list[str] | None = None


class ProductRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    price: Decimal
    stock: int
    is_active: bool
    category: CategoryRead | None
    tags: list[str]
    created_at: datetime

    @field_validator("tags", mode="before")
    @classmethod
    def tag_names(cls, value):
        # The ORM gives us Tag objects; the API shows just their names.
        return [t if isinstance(t, str) else t.name for t in value]
