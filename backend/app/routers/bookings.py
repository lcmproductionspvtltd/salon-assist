import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Booking, BookingItem, Freelancer, User, Vendor
from ..schemas import BookingIn
from ..security import current_user
from ..serializers import booking as booking_json
from ..services.availability import compute_slots, eligible_staff, pick_least_busy
from ..services.hours import now_local, parse_clock
from ..services.payments import charge

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def new_code(db: Session, prefix: str = "BK") -> str:
    digits = 4
    for attempt in range(50):
        if attempt and attempt % 10 == 0:
            digits += 1  # space getting crowded, widen it
        code = f"{prefix}-{secrets.randbelow(9 * 10 ** (digits - 1)) + 10 ** (digits - 1)}"
        if not db.scalar(select(Booking.id).where(Booking.code == code)):
            return code
    return f"{prefix}-{secrets.token_hex(4).upper()}"


@router.post("", status_code=201)
def create_booking(body: BookingIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if bool(body.vendor_id) == bool(body.freelancer_id):
        raise HTTPException(400, "Book either a salon or a freelance master.")
    try:
        start = parse_clock(body.time)
    except ValueError:
        raise HTTPException(400, "Time should look like '10:00 AM'.")

    wanted = set(body.service_ids)
    if body.vendor_id:
        # Row lock serialises concurrent bookings for the same salon (no double booking).
        provider = db.get(Vendor, body.vendor_id, with_for_update=True)
        if not provider:
            raise HTTPException(404, "Salon not found.")
        services = [s for s in provider.services if s.id in wanted and s.is_active]
        team_ids = {s.id for s in provider.team}
        if any(sid not in team_ids for sid in body.staff_ids):
            raise HTTPException(400, "One of the selected staff members does not work here.")
        pool = [s.id for s in eligible_staff(provider.team, {s.category for s in services})]
        hours = provider.working_hours
    else:
        provider = db.get(Freelancer, body.freelancer_id, with_for_update=True)
        if not provider:
            raise HTTPException(404, "Master not found.")
        services = [s for s in provider.services if s.id in wanted]
        pool, hours = [], provider.working_hours

    if len(services) != len(wanted):
        raise HTTPException(400, "Some selected services are no longer available.")

    duration = sum(s.duration_minutes for s in services)
    slots = compute_slots(
        db, working_hours=hours, day=body.date, duration=duration,
        vendor_id=body.vendor_id, freelancer_id=body.freelancer_id, pool=pool, required=body.staff_ids,
    )
    slot = next((s for s in slots if s.start == start), None)
    if not slot:
        raise HTTPException(409, "The salon is not open at that time for the selected services.")
    if not slot.available:
        raise HTTPException(409, "Sorry, that slot was just taken. Please pick another time.")

    staff_ids = list(body.staff_ids)
    if body.vendor_id and not staff_ids:
        staff_ids = [pick_least_busy(db, slot.free_staff, provider.id, body.date)]

    payment = charge(body.payment.method, body.payment.card_number, body.payment.expiry, body.payment.cvv)
    record = Booking(
        code=new_code(db, "BK" if body.vendor_id else "BK-FREELANCE"),
        user_id=user.id,
        vendor_id=body.vendor_id,
        freelancer_id=body.freelancer_id,
        provider_name=provider.name if body.vendor_id else f"Freelancer: {provider.name}",
        date=body.date,
        start_time=slot.start,
        end_time=slot.end,
        staff_ids=staff_ids,
        total_price=sum(float(s.price) for s in services),
        status="Confirmed",
        payment_method=payment.method,
        payment_status=payment.status,
        card_last4=payment.last4,
        items=[
            BookingItem(service_name=s.name, category=getattr(s, "category", None), duration_minutes=s.duration_minutes, price=s.price)
            for s in services
        ],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return booking_json(record, db)


@router.get("")
def my_bookings(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Booking).where(Booking.user_id == user.id).order_by(Booking.created_at.desc()))
    return [booking_json(b, db) for b in rows]


def _own_booking(db: Session, code: str, user: User) -> Booking:
    b = db.scalar(select(Booking).where(Booking.code == code))
    if not b or b.user_id != user.id:
        raise HTTPException(404, "Booking not found.")
    return b


@router.get("/{code}")
def get_booking(code: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return booking_json(_own_booking(db, code, user), db)


@router.post("/{code}/cancel")
def cancel_booking(code: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    b = _own_booking(db, code, user)
    if b.status != "Confirmed":
        raise HTTPException(400, f"This booking is already {b.status.lower()}.")
    starts = datetime.combine(b.date, b.start_time, tzinfo=now_local().tzinfo)
    if starts <= now_local():
        raise HTTPException(400, "Past appointments cannot be cancelled.")
    b.status = "Cancelled"
    if b.payment_status == "Paid":
        b.payment_status = "Refunded"
    db.commit()
    return booking_json(b, db)
