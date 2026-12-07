"""Turn ORM rows into the JSON shapes the React app expects."""
from sqlalchemy.orm import Session

from .models import Booking, Brand, CartItem, Freelancer, Order, Product, Staff, Vendor
from .services.hours import format_clock, is_open_now, summarize


def money(value) -> float:
    return round(float(value or 0), 2)


def vendor_card(v: Vendor) -> dict:
    active = [s for s in v.services if s.is_active]
    return {
        "id": v.id,
        "name": v.name,
        "type": v.type,
        "rating": round(v.rating, 1),
        "reviews_count": v.reviews_count,
        "address": v.address,
        "city": v.city,
        "image": v.image,
        "badge": v.badge,
        "is_open": is_open_now(v.working_hours),
        "price_from": min((money(s.price) for s in active), default=0),
        "categories": sorted({s.category for s in active}),
    }


def vendor_detail(v: Vendor) -> dict:
    data = vendor_card(v)
    data.update(
        images=v.images or [v.image],
        working_hours=v.working_hours,
        socials=v.socials,
        team=[staff(s) for s in v.team],
        reviews=[
            {"id": r.id, "author": r.author, "rating": r.rating, "comment": r.comment, "created_at": r.created_at.isoformat()}
            for r in v.reviews
        ],
        services=[service(s) for s in v.services if s.is_active],
    )
    return data


def staff(s: Staff) -> dict:
    return {"id": s.id, "name": s.name, "role": s.role, "image": s.image, "gender": s.gender, "categories": s.categories}


def service(s) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "category": getattr(s, "category", None),
        "duration_minutes": s.duration_minutes,
        "duration": f"{s.duration_minutes} mins",
        "price": money(s.price),
        "is_active": getattr(s, "is_active", True),
    }


def freelancer(f: Freelancer) -> dict:
    return {
        "id": f.id,
        "name": f.name,
        "role": f.role,
        "category": f.category,
        "gender": f.gender,
        "rating": f.rating,
        "price": min((money(s.price) for s in f.services), default=0),
        "service_place": f.service_place,
        "image": f.image,
        "hours": summarize(f.working_hours),
        "payment_options": f.payment_options,
        "bio": f.bio,
        "services": [service(s) for s in f.services],
    }


def product(p: Product) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "category": p.category,
        "price": money(p.price),
        "rating": p.rating,
        "reviews_count": p.reviews_count,
        "in_stock": p.stock > 0,
        "stock": p.stock,
        "images": p.images,
        "description": p.description,
        "benefits": p.benefits,
    }


def brand(b: Brand) -> dict:
    return {"id": b.id, "name": b.name, "logo": b.logo}


def booking(b: Booking, db: Session | None = None) -> dict:
    services = ", ".join(i.service_name for i in b.items)
    staff_names = []
    if db is not None and b.staff_ids:
        staff_names = [s.name for s in db.query(Staff).filter(Staff.id.in_(b.staff_ids)).all()]
    return {
        "id": b.code,
        "vendor_id": b.vendor_id,
        "freelancer_id": b.freelancer_id,
        "vendor_name": b.provider_name,
        "service_name": services + (f" (Staff: {', '.join(staff_names)})" if staff_names else ""),
        "staff": staff_names,
        "date": b.date.isoformat(),
        "time": format_clock(b.start_time),
        "end_time": format_clock(b.end_time),
        "price": money(b.total_price),
        "status": b.status,
        "payment_method": b.payment_method,
        "payment_status": b.payment_status,
        "card_last4": b.card_last4,
        "items": [{"name": i.service_name, "price": money(i.price), "duration_minutes": i.duration_minutes} for i in b.items],
    }


def cart_item(c: CartItem) -> dict:
    return {
        "id": c.id,
        "title": c.title,
        "image": c.image,
        "unit_price": money(c.unit_price),
        "quantity": c.quantity,
        "line_total": money(c.unit_price) * c.quantity,
        "kind": "service" if c.freelancer_service_id else "product",
        "product_id": c.product_id,
    }


def order(o: Order) -> dict:
    return {
        "id": o.code,
        "subtotal": money(o.subtotal),
        "vat": money(o.vat),
        "total": money(o.total),
        "payment_method": o.payment_method,
        "status": o.status,
        "created_at": o.created_at.isoformat(),
        "items": [{"title": i.title, "image": i.image, "unit_price": money(i.unit_price), "quantity": i.quantity} for i in o.items],
    }
