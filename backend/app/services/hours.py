"""Working-hours helpers.

Hours are stored the way people write them on a shop door:
    {"Monday": "09:00 AM - 09:00 PM", "Sunday": "Closed"}
These helpers turn that into real `time` objects we can do math with.
"""
from datetime import date, datetime, time

from ..config import settings

WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

# The "Time Slot" dropdown on the home page search bar.
TIME_WINDOWS = {
    "morning": (time(9, 0), time(12, 0)),
    "afternoon": (time(12, 0), time(16, 0)),
    "evening": (time(16, 0), time(21, 0)),
}


def parse_clock(value: str) -> time:
    return datetime.strptime(value.strip().upper(), "%I:%M %p").time()


def format_clock(value: time) -> str:
    return value.strftime("%I:%M %p")


def hours_for(working_hours: dict, day: date) -> tuple[time, time] | None:
    """Opening and closing time for a calendar date, or None when closed."""
    raw = (working_hours or {}).get(WEEKDAYS[day.weekday()], "Closed")
    if not raw or raw.strip().lower() == "closed" or "-" not in raw:
        return None
    opens, closes = raw.split("-", 1)
    return parse_clock(opens), parse_clock(closes)


def now_local() -> datetime:
    return datetime.now(settings.TIMEZONE)


def is_open_now(working_hours: dict) -> bool:
    now = now_local()
    window = hours_for(working_hours, now.date())
    return bool(window) and window[0] <= now.time() < window[1]


def open_during(working_hours: dict, day: date, window_key: str | None) -> bool:
    """True when the business is open on `day` for at least part of the window."""
    window = hours_for(working_hours, day)
    if not window:
        return False
    if not window_key or window_key not in TIME_WINDOWS:
        return True
    start, end = TIME_WINDOWS[window_key]
    return window[0] < end and start < window[1]


def summarize(working_hours: dict) -> str:
    """Collapse a week into a short line such as 'Mon - Sat: 08:00 AM - 06:00 PM'."""
    groups: list[list] = []
    for day in WEEKDAYS:
        value = working_hours.get(day, "Closed")
        if groups and groups[-1][2] == value:
            groups[-1][1] = day
        else:
            groups.append([day, day, value])
    parts = []
    for first, last, value in groups:
        if value.lower() == "closed":
            continue
        label = first[:3] if first == last else f"{first[:3]} - {last[:3]}"
        parts.append(f"{label}: {value}")
    return ", ".join(parts) or "By appointment"
