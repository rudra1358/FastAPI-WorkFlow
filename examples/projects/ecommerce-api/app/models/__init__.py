"""Import every model so Base.metadata knows all tables (needed by create_all)."""
from app.models.cart import CartItem
from app.models.catalog import Category, Product, Tag, product_tags
from app.models.order import Order, OrderItem, OrderStatus
from app.models.user import User

__all__ = ["CartItem", "Category", "Order", "OrderItem", "OrderStatus", "Product", "Tag", "User", "product_tags"]
