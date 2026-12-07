"""Public browsing endpoints: salons, freelance masters, products, brands."""
from collections import Counter
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Booking, BookingItem, Brand, Freelancer, Product, Review, Service, User, Vendor
from ..schemas import ReviewIn
from ..security import current_user, current_user_optional
from ..serializers import brand, freelancer, product, vendor_card, vendor_detail
from ..services import ranking
from ..services.availability import compute_slots, eligible_staff
from ..services.hours import now_local, open_during

router = APIRouter(prefix="/api", tags=["catalog"])

# Salon & beauty is the core business: these categories get a small ranking boost.
PRIORITY_CATEGORIES = {"Hair Styling", "Nails & Beauty", "Skincare", "Spa & Massage"}
PRIORITY_BOOST = 0.25


def _all_vendors(db: Session) -> list[Vendor]:
    return list(db.scalars(select(Vendor).options(selectinload(Vendor.services), selectinload(Vendor.team))))


def _parse_ids(raw: str | None) -> list[int]:
    return [int(x) for x in (raw or "").split(",") if x.strip().isdigit()]


# ---------------------------------------------------------------- salons

@router.get("/vendors")
def list_vendors(
    q: str = "",
    location: str = "",
    on: date | None = Query(None, alias="date"),
    time_window: str = "",
    sort: str = "",
    max_price: float | None = None,
    badge: str = "",
    db: Session = Depends(get_db),
):
    vendors = _all_vendors(db)
    mean = ranking.global_mean(vendors)
    window = time_window.split(" ")[0].lower() if time_window and not time_window.lower().startswith("any") else None

    scored = []
    for v in vendors:
        card = vendor_card(v)
        relevance = ranking.text_relevance(q, v)
        if q and relevance == 0:
            continue
        if badge and v.badge != badge:
            continue
        if max_price is not None and card["price_from"] > max_price:
            continue
        if (on or window) and not open_during(v.working_hours, on or now_local().date(), window):
            continue
        quality = ranking.bayesian_rating(v.rating, v.reviews_count, mean)
        score = quality + ranking.location_boost(location, v) + (relevance * 0.25 if q else 0)
        if PRIORITY_CATEGORIES & set(card["categories"]):
            score += PRIORITY_BOOST
        scored.append((score, card))

    sorters = {
        "high-review": lambda x: (-x[1]["rating"], -x[1]["reviews_count"]),
        "low-review": lambda x: -x[1]["reviews_count"],  # "Most Reviewed"
        "low-price": lambda x: x[1]["price_from"],
        "high-price": lambda x: -x[1]["price_from"],
    }
    scored.sort(key=sorters.get(sort, lambda x: -x[0]))
    return [card for _, card in scored]


@router.get("/vendors/recommended")
def recommended_vendors(user: User | None = Depends(current_user_optional), db: Session = Depends(get_db)):
    interests: Counter = Counter()
    if user:
        for pref in user.preferred_services or []:
            interests[pref] += 2
        rows = db.execute(
            select(BookingItem.category).join(Booking).where(Booking.user_id == user.id, BookingItem.category.is_not(None))
        ).scalars()
        interests.update(rows)
    return [vendor_card(v) for v in ranking.recommend(_all_vendors(db), interests)]


def _vendor_or_404(db: Session, vendor_id: int) -> Vendor:
    v = db.get(Vendor, vendor_id)
    if not v:
        raise HTTPException(404, "Salon not found.")
    return v


@router.get("/vendors/{vendor_id}")
def get_vendor(vendor_id: int, db: Session = Depends(get_db)):
    return vendor_detail(_vendor_or_404(db, vendor_id))


@router.get("/vendors/{vendor_id}/availability")
def vendor_availability(
    vendor_id: int,
    on: date = Query(..., alias="date"),
    service_ids: str = "",
    staff_ids: str = "",
    db: Session = Depends(get_db),
):
    v = _vendor_or_404(db, vendor_id)
    wanted = set(_parse_ids(service_ids))
    services = [s for s in v.services if s.id in wanted and s.is_active]
    if not services:
        raise HTTPException(400, "Select at least one service.")
    duration = sum(s.duration_minutes for s in services)
    pool = [s.id for s in eligible_staff(v.team, {s.category for s in services})]
    slots = compute_slots(
        db, working_hours=v.working_hours, day=on, duration=duration, vendor_id=v.id, pool=pool, required=_parse_ids(staff_ids)
    )
    return {"date": on.isoformat(), "duration_minutes": duration, "slots": [s.as_dict() for s in slots]}


@router.post("/vendors/{vendor_id}/reviews", status_code=201)
def add_review(vendor_id: int, body: ReviewIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    v = _vendor_or_404(db, vendor_id)
    visited = db.scalar(select(Booking.id).where(Booking.user_id == user.id, Booking.vendor_id == v.id, Booking.status != "Cancelled"))
    if not visited:
        raise HTTPException(403, "You can review a salon after booking with them.")
    # Running average: no need to rescan every review.
    v.rating = round((v.rating * v.reviews_count + body.rating) / (v.reviews_count + 1), 2)
    v.reviews_count += 1
    db.add(Review(vendor_id=v.id, user_id=user.id, author=f"{user.name.split()[0]} {user.name.split()[-1][0]}.", rating=body.rating, comment=body.comment))
    db.commit()
    return vendor_detail(v)


# ---------------------------------------------------------------- freelance masters

@router.get("/freelancers")
def list_freelancers(
    q: str = "", category: str = "", place: str = "", gender: str = "", max_price: float | None = None, sort: str = "",
    db: Session = Depends(get_db),
):
    items = [freelancer(f) for f in db.scalars(select(Freelancer).options(selectinload(Freelancer.services)))]
    if category:
        items = [f for f in items if (f["category"] or "").lower() == category.lower()]
    ql = q.strip().lower()
    if ql:
        items = [
            f for f in items
            if ql in f["name"].lower() or ql in f["role"].lower() or ql in (f["category"] or "").lower()
            or any(ql in s["name"].lower() for s in f["services"])
        ]
    if place:
        items = [f for f in items if f["service_place"].lower() == place.lower()]
    if gender:
        items = [f for f in items if f["gender"].lower() == gender.lower()]
    if max_price is not None:
        items = [f for f in items if f["price"] <= max_price]
    order = {
        "high-review": lambda f: -f["rating"],
        "low-price": lambda f: f["price"],
        "high-price": lambda f: -f["price"],
        "low-review": lambda f: -len(f["services"]),
    }
    if sort in order:
        items.sort(key=order[sort])
    return items


def _freelancer_or_404(db: Session, fid: int) -> Freelancer:
    f = db.get(Freelancer, fid)
    if not f:
        raise HTTPException(404, "Master not found.")
    return f


@router.get("/freelancers/{fid}")
def get_freelancer(fid: int, db: Session = Depends(get_db)):
    return freelancer(_freelancer_or_404(db, fid))


@router.get("/freelancers/{fid}/availability")
def freelancer_availability(fid: int, on: date = Query(..., alias="date"), service_ids: str = "", db: Session = Depends(get_db)):
    f = _freelancer_or_404(db, fid)
    wanted = set(_parse_ids(service_ids))
    duration = sum(s.duration_minutes for s in f.services if s.id in wanted) or 60
    slots = compute_slots(db, working_hours=f.working_hours, day=on, duration=duration, freelancer_id=f.id)
    return {"date": on.isoformat(), "duration_minutes": duration, "slots": [s.as_dict() for s in slots]}


# ---------------------------------------------------------------- products & brands

@router.get("/products")
def list_products(q: str = "", category: str = "all", sort: str = "featured", db: Session = Depends(get_db)):
    items = list(db.scalars(select(Product).order_by(Product.id)))
    ql = q.strip().lower()
    items = [
        p for p in items
        if (category in ("", "all") or p.category == category) and (not ql or ql in p.name.lower() or ql in p.description.lower())
    ]
    if sort == "price-low":
        items.sort(key=lambda p: p.price)
    elif sort == "price-high":
        items.sort(key=lambda p: -p.price)
    elif sort == "rating":
        items.sort(key=lambda p: (-p.rating, -p.reviews_count))
    else:  # featured: in-stock first, then popularity
        items.sort(key=lambda p: (p.stock <= 0, -(p.rating * p.reviews_count)))
    return [product(p) for p in items]


@router.get("/products/{pid}")
def get_product(pid: int, db: Session = Depends(get_db)):
    p = db.get(Product, pid)
    if not p:
        raise HTTPException(404, "Product not found.")
    similar = db.scalars(select(Product).where(Product.category == p.category, Product.id != p.id)).all()
    return {"product": product(p), "similar": [product(s) for s in similar]}


@router.get("/brands")
def list_brands(db: Session = Depends(get_db)):
    return [brand(b) for b in db.scalars(select(Brand).order_by(Brand.id))]


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    """Category names that actually have bookable services, with counts."""
    rows = db.execute(select(Service.category, Service.vendor_id).where(Service.is_active.is_(True))).all()
    counts = Counter(cat for cat, _ in set(rows))
    return [{"name": name, "vendors": n} for name, n in counts.most_common()]
