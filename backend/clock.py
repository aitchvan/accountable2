"""The only source of "today" and "now", so tests can set them."""

from datetime import UTC, date, datetime

_fixed: datetime | None = None


def set_now(moment: datetime | None) -> None:
    """Fix the time, for tests. A moment without a time zone is local. None goes back to real time."""
    global _fixed
    _fixed = moment.astimezone(UTC) if moment else None


def now() -> datetime:
    return _fixed or datetime.now(UTC)


def today() -> date:
    """The date on the user's computer."""
    return now().astimezone().date()
