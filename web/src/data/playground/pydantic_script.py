from pydantic import BaseModel, Field, ValidationError


class Product(BaseModel):
    name: str = Field(min_length=2)
    price: float = Field(gt=0)
    tags: list[str] = []


# 1) valid data — note "19.99" (a string) is converted to a float
p = Product(name="Pen", price="19.99", tags=["office"])
print(p)
print(p.model_dump())

# 2) invalid data — Pydantic reports every problem at once
try:
    Product(name="X", price=-5)
except ValidationError as e:
    for err in e.errors():
        print(err["loc"], "->", err["msg"])
