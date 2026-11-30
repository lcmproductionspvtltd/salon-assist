"""Salon partner dashboard: stats, service catalog and upcoming appointments."""
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Booking, Service, User
from ..schemas import ServiceIn
from ..security import business_user
from ..serializers import booking as booking_json
from ..serializers import money, service
from ..services.hours import now_local

router = APIRouter(prefix="/api/partner", tags=["partner"])


def _pct_change(current: float, previous: float) -> int | None:
    if not previous:
        return None
    return round((current - previous) / previous * 100)


def _sum_revenue(db: Session, vendor_id: int, start: date, end: date) -> float:
    total = db.scalar(
        select(func.coalesce(func.sum(Booking.total_price), 0)).where(
            Booking.vendor_id == vendor_id, Booking.status != "Cancelled", Booking.date >= start, Booking.date < end
        )
    )
    return money(total)


def _count(db: Session, vendor_id: int, start: date | None = None, end: date | None = None) -> int:
    q = select(func.count(Booking.id)).where(Booking.vendor_id == vendor_id, Booking.status != "Cancelled")
    if start:
        q = q.where(Booking.date >= start, Booking.date < end)
    return db.scalar(q) or 0


@router.get("/dashboard")
def dashboard(user: User = Depends(business_user), db: Session = Depends(get_db)):
    v = user.vendor
    today = now_local().date()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
    next_month_start = (month_start + timedelta(days=32)).replace(day=1)

    this_week = _count(db, v.id, week_start, week_start + timedelta(days=7))
    last_week = _count(db, v.id, week_start - timedelta(days=7), week_start)
    revenue = _sum_revenue(db, v.id, month_start, next_month_start)
    last_revenue = _sum_revenue(db, v.id, prev_month_start, month_start)

    upcoming = db.scalars(
        select(Booking)
        .where(Booking.vendor_id == v.id, Booking.status == "Confirmed", Booking.date >= today)
        .order_by(Booking.date, Booking.start_time)
        .limit(8)
    )
    return {
        "vendor": {"id": v.id, "name": v.name, "type": v.type},
        "stats": {
            "total_bookings": _count(db, v.id),
            "bookings_change_pct": _pct_change(this_week, last_week),
            "monthly_revenue": revenue,
            "revenue_change_pct": _pct_change(revenue, last_revenue),
            "average_rating": round(v.rating, 1),
            "reviews_count": v.reviews_count,
            "active_services": sum(1 for s in v.services if s.is_active),
        },
        "services": [service(s) for s in v.services],
        "upcoming": [booking_json(b, db) for b in upcoming],
    }


@router.post("/services", status_code=201)
def add_service(body: ServiceIn, user: User = Depends(business_user), db: Session = Depends(get_db)):
    s = Service(vendor_id=user.vendor.id, name=body.name.strip(), category=body.category, duration_minutes=body.duration_minutes, price=body.price)
    db.add(s)
    db.commit()
    db.refresh(s)
    return service(s)


def _own_service(db: Session, user: User, service_id: int) -> Service:
    s = db.get(Service, service_id)
    if not s or s.vendor_id != user.vendor.id:
        raise HTTPException(404, "Service not found.")
    return s


@router.patch("/services/{service_id}/toggle")
def toggle_service(service_id: int, user: User = Depends(business_user), db: Session = Depends(get_db)):
    s = _own_service(db, user, service_id)
    s.is_active = not s.is_active
    db.commit()
    return service(s)


@router.delete("/services/{service_id}")
def delete_service(service_id: int, user: User = Depends(business_user), db: Session = Depends(get_db)):
    db.delete(_own_service(db, user, service_id))
    db.commit()
    return {"deleted": True}
