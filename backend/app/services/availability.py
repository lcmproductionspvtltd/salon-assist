"""Live slot scheduling.

A slot is bookable when:
  * the business is open for the whole duration of the selected services,
  * it is not in the past (with a 15 minute grace period for today),
  * there is someone free to do it: the chosen staff members, or at least one
    eligible staff member when the customer said "anyone is fine".
Freelancers are a team of one.
"""
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Booking, Staff
from .hours import format_clock, hours_for, now_local

LEAD_TIME = timedelta(minutes=15)


@dataclass
class Slot:
    start: time
    end: time
    available: bool
    free_staff: list[int]

    def as_dict(self) -> dict:
        return {"time": format_clock(self.start), "end": format_clock(self.end), "available": self.available, "free_staff": len(self.free_staff)}


def _add(t: time, minutes: int) -> time:
    return (datetime.combine(date.min, t) + timedelta(minutes=minutes)).time()


def eligible_staff(team: list[Staff], categories: set[str]) -> list[Staff]:
    """Staff who can perform at least one of the requested categories.
    Falls back to the whole team so a booking is never blocked by missing tags."""
    matches = [s for s in team if categories & set(s.categories or [])]
    return matches or list(team)


def _day_bookings(db: Session, day: date, vendor_id: int | None, freelancer_id: int | None) -> list[Booking]:
    q = select(Booking).where(Booking.date == day, Booking.status == "Confirmed")
    q = q.where(Booking.vendor_id == vendor_id) if vendor_id else q.where(Booking.freelancer_id == freelancer_id)
    return list(db.scalars(q))


def compute_slots(
    db: Session,
    *,
    working_hours: dict,
    day: date,
    duration: int,
    vendor_id: int | None = None,
    freelancer_id: int | None = None,
    pool: list[int] | None = None,
    required: list[int] | None = None,
) -> list[Slot]:
    window = hours_for(working_hours, day)
    if not window or duration <= 0:
        return []
    opens, closes = window
    bookings = _day_bookings(db, day, vendor_id, freelancer_id)
    now = now_local()
    cutoff = (now + LEAD_TIME).time() if day == now.date() else None
    if day < now.date():
        return []

    slots: list[Slot] = []
    start = opens
    while _add(start, duration) <= closes and _add(start, duration) > start:
        end = _add(start, duration)
        overlapping = [b for b in bookings if b.start_time < end and start < b.end_time]
        if freelancer_id:
            free = [freelancer_id] if not overlapping else []
        else:
            busy = {sid for b in overlapping for sid in (b.staff_ids or [])}
            if required:
                free = list(required) if not (set(required) & busy) else []
            else:
                free = [sid for sid in (pool or []) if sid not in busy]
        in_past = cutoff is not None and start < cutoff
        slots.append(Slot(start, end, bool(free) and not in_past, free))
        start = _add(start, settings.SLOT_STEP_MINUTES)
    return slots


def pick_least_busy(db: Session, free_staff: list[int], vendor_id: int, day: date) -> int:
    """Auto-assign: give the job to whoever has the fewest bookings that day."""
    load = {sid: 0 for sid in free_staff}
    for b in _day_bookings(db, day, vendor_id, None):
        for sid in b.staff_ids or []:
            if sid in load:
                load[sid] += 1
    return min(free_staff, key=lambda sid: (load[sid], sid))
