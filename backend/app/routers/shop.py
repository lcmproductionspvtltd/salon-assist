"""Cart, checkout, orders and favourites."""
import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import CartItem, Freelancer, FreelancerService, Order, OrderItem, Product, User, Vendor, WishlistItem
from ..schemas import CartAddIn, CartQtyIn, CheckoutIn, WishlistIn
from ..security import current_user
from ..serializers import cart_item, freelancer, money, order, product, vendor_card
from ..services.payments import charge

router = APIRouter(prefix="/api", tags=["shop"])

VAT_RATE = 0.05  # UAE VAT


def _cart_rows(db: Session, user: User) -> list[CartItem]:
    return list(db.scalars(select(CartItem).where(CartItem.user_id == user.id).order_by(CartItem.created_at)))


def _cart_summary(rows: list[CartItem]) -> dict:
    subtotal = round(sum(money(r.unit_price) * r.quantity for r in rows), 2)
    vat = round(subtotal * VAT_RATE, 2)
    return {
        "items": [cart_item(r) for r in rows],
        "count": sum(r.quantity for r in rows),
        "subtotal": subtotal,
        "vat": vat,
        "total": round(subtotal + vat, 2),
    }


@router.get("/cart")
def get_cart(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _cart_summary(_cart_rows(db, user))


@router.post("/cart", status_code=201)
def add_to_cart(body: CartAddIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.product_id:
        p = db.get(Product, body.product_id)
        if not p:
            raise HTTPException(404, "Product not found.")
        existing = db.scalar(select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == p.id))
        wanted = body.quantity + (existing.quantity if existing else 0)
        if p.stock < wanted:
            raise HTTPException(409, f"Sorry, only {p.stock} left in stock." if p.stock else f'"{p.name}" is out of stock.')
        if existing:
            existing.quantity = wanted
        else:
            db.add(CartItem(user_id=user.id, product_id=p.id, title=p.name, image=p.images[0], unit_price=p.price, quantity=body.quantity))
    elif body.freelancer_service_id:
        s = db.get(FreelancerService, body.freelancer_service_id)
        if not s:
            raise HTTPException(404, "Service not found.")
        already = db.scalar(select(CartItem).where(CartItem.user_id == user.id, CartItem.freelancer_service_id == s.id))
        if not already:
            db.add(CartItem(user_id=user.id, freelancer_service_id=s.id, title=f"{s.freelancer.name} - {s.name}", image=s.freelancer.image, unit_price=s.price))
    else:
        raise HTTPException(400, "Nothing to add.")
    db.commit()
    return _cart_summary(_cart_rows(db, user))


@router.patch("/cart/{item_id}")
def update_cart_item(item_id: int, body: CartQtyIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(CartItem, item_id)
    if not row or row.user_id != user.id:
        raise HTTPException(404, "Cart item not found.")
    if row.product_id:
        stock = db.get(Product, row.product_id).stock
        if body.quantity > stock:
            raise HTTPException(409, f"Only {stock} available.")
    row.quantity = body.quantity if row.product_id else 1
    db.commit()
    return _cart_summary(_cart_rows(db, user))


@router.delete("/cart/{item_id}")
def remove_cart_item(item_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(CartItem, item_id)
    if not row or row.user_id != user.id:
        raise HTTPException(404, "Cart item not found.")
    db.delete(row)
    db.commit()
    return _cart_summary(_cart_rows(db, user))


@router.post("/cart/checkout", status_code=201)
def checkout(body: CheckoutIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = _cart_rows(db, user)
    if not rows:
        raise HTTPException(400, "Your cart is empty.")
    # Lock product rows and re-check stock before taking payment.
    for r in rows:
        if r.product_id:
            p = db.get(Product, r.product_id, with_for_update=True)
            if p.stock < r.quantity:
                raise HTTPException(409, f'Only {p.stock} of "{p.name}" left. Please update your cart.')
    summary = _cart_summary(rows)
    payment = charge(body.payment.method, body.payment.card_number, body.payment.expiry, body.payment.cvv)

    for r in rows:
        if r.product_id:
            db.get(Product, r.product_id).stock -= r.quantity
    record = Order(
        code=f"ORD-{secrets.randbelow(900000) + 100000}",
        user_id=user.id,
        subtotal=summary["subtotal"],
        vat=summary["vat"],
        total=summary["total"],
        payment_method=payment.method,
        status="Order Placed",
        items=[OrderItem(title=r.title, image=r.image, unit_price=r.unit_price, quantity=r.quantity) for r in rows],
    )
    db.add(record)
    for r in rows:
        db.delete(r)
    db.commit()
    db.refresh(record)
    return order(record)


@router.get("/orders")
def my_orders(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [order(o) for o in db.scalars(select(Order).where(Order.user_id == user.id).order_by(Order.created_at.desc()))]


# ---------------------------------------------------------------- favourites

TYPES = {"vendor": Vendor, "product": Product, "freelancer": Freelancer}


@router.get("/wishlist")
def get_wishlist(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = list(db.scalars(select(WishlistItem).where(WishlistItem.user_id == user.id).order_by(WishlistItem.created_at.desc())))
    out = {"keys": [f"{r.item_type}:{r.item_id}" for r in rows], "vendors": [], "products": [], "freelancers": []}
    for r in rows:
        obj = db.get(TYPES[r.item_type], r.item_id)
        if not obj:
            continue
        if r.item_type == "vendor":
            out["vendors"].append(vendor_card(obj))
        elif r.item_type == "product":
            out["products"].append(product(obj))
        else:
            out["freelancers"].append(freelancer(obj))
    return out


@router.post("/wishlist/toggle")
def toggle_wishlist(body: WishlistIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.item_type not in TYPES or not db.get(TYPES[body.item_type], body.item_id):
        raise HTTPException(404, "Item not found.")
    row = db.scalar(
        select(WishlistItem).where(WishlistItem.user_id == user.id, WishlistItem.item_type == body.item_type, WishlistItem.item_id == body.item_id)
    )
    if row:
        db.delete(row)
        saved = False
    else:
        db.add(WishlistItem(user_id=user.id, item_type=body.item_type, item_id=body.item_id))
        saved = True
    db.commit()
    return {"saved": saved}
