"""Fill an empty database with demo data:  python -m app.seed"""
from decimal import Decimal

from sqlalchemy import select

from app import models  # noqa: F401
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import Category, Product, User
from app.repositories.catalog import TagRepository

PRODUCTS = [
    ("books", "Fluent Python", "29.99", 12, ["python", "bestseller"]),
    ("books", "Designing Data-Intensive Applications", "39.50", 5, ["databases", "bestseller"]),
    ("electronics", "Mechanical Keyboard", "89.00", 8, ["keyboard"]),
    ("electronics", "USB-C Hub", "24.99", 0, ["accessories"]),
    ("electronics", "Noise-cancelling Headphones", "149.00", 3, ["audio", "bestseller"]),
]


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.scalar(select(Product).limit(1)):
            print("Database already seeded")
            return
        db.add(User(email="admin@shop.dev", full_name="Shop Admin",
                    hashed_password=hash_password("admin-pass-123"), is_admin=True))
        cats = {slug: Category(name=slug.title(), slug=slug) for slug in ("books", "electronics")}
        db.add_all(cats.values())
        tags = TagRepository(db)
        for slug, name, price, stock, tag_names in PRODUCTS:
            db.add(Product(name=name, price=Decimal(price), stock=stock, category=cats[slug],
                           tags=tags.get_or_create_many(tag_names)))
        db.commit()
        print(f"Seeded {len(PRODUCTS)} products and admin@shop.dev / admin-pass-123")


if __name__ == "__main__":
    main()
