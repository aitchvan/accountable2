"""Every dashboard figure, worked out from the saved data. Codes such as B4 are in docs/spec.md."""

from datetime import date

from sqlalchemy import Connection

from backend import clock
from backend.db import queries
from backend.db.schema import OPEN_STAGES, STAGES, activities, contacts, organizations
from backend.services.activities import activity_entry, newest_first, stage_change_entry
from backend.services.records import list_deals

FUNNEL_STAGES = STAGES[:5]
RECENT = 10


def get_dashboard(conn: Connection) -> dict:
    today = clock.today()
    deals = list_deals(conn)
    open_deals = [deal for deal in deals if deal["stage"] in OPEN_STAGES]
    months = _months(deals, today)
    this_month, last_month = months[-1], months[-2]
    return {
        "today": today,
        "has_records": bool(deals or queries.count(conn, organizations) or queries.count(conn, contacts)),
        "headline": {
            "open_cents": _value(open_deals),
            "open_count": len(open_deals),
            "late_count": sum(deal["is_late"] for deal in open_deals),
            "expected_cents": _expected(open_deals),
            "won_this_month_cents": this_month["won_cents"],
            "won_this_month_count": this_month["won_count"],
            "won_last_month_cents": last_month["won_cents"],
            "won_last_month_count": last_month["won_count"],
        },
        "months": months,
        "open_stages": [_stage_figures(stage, open_deals) for stage in OPEN_STAGES],
        "funnel": _funnel(deals, queries.stages_lost_from(conn)),
        "follow_ups": _follow_ups(conn),
        "recent": _recent(conn),
    }


def _value(deals: list[dict]) -> int:
    return sum(deal["value_cents"] for deal in deals)


def _expected(deals: list[dict]) -> float:
    """D9: added up exactly, as whole numbers, before dividing."""
    return sum(deal["value_cents"] * deal["probability"] for deal in deals) / 100


def _stage_figures(stage: str, deals: list[dict]) -> dict:
    column = [deal for deal in deals if deal["stage"] == stage]
    return {
        "stage": stage,
        "value_cents": _value(column),
        "expected_cents": _expected(column),
        "count": len(column),
    }


def _months(deals: list[dict], today: date) -> list[dict]:
    """B2 and B3: deals won in each of the last 12 months, by close date, with quiet months as zero."""
    this_month = today.year * 12 + today.month - 1
    months = {month: [] for month in range(this_month - 11, this_month + 1)}
    for deal in deals:
        if deal["stage"] == "Won":
            month = deal["close_date"].year * 12 + deal["close_date"].month - 1
            if month in months:
                months[month].append(deal)
    return [
        {"month": f"{month // 12}-{month % 12 + 1:02}", "won_cents": _value(won), "won_count": len(won)}
        for month, won in months.items()
    ]


def _funnel(deals: list[dict], lost_from: dict[int, str]) -> list[dict]:
    """B4: a deal counts in its stage and every one before it. A lost deal counts up to where it was lost."""

    def furthest(deal: dict) -> int:
        # A deal added as Lost has no history, so it counts as reaching New only.
        stage = lost_from.get(deal["id"], "New") if deal["stage"] == "Lost" else deal["stage"]
        return FUNNEL_STAGES.index(stage)

    funnel = []
    for index, stage in enumerate(FUNNEL_STAGES):
        reached = [deal for deal in deals if furthest(deal) >= index]
        funnel.append({"stage": stage, "value_cents": _value(reached), "count": len(reached)})
    return funnel


def _follow_ups(conn: Connection) -> list[dict]:
    """B6: everything still to do, by date, which puts overdue ones first."""
    rows = queries.activity_rows(conn, activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
    return sorted(map(activity_entry, rows), key=lambda entry: (entry["follow_up_date"], entry["id"]))


def _recent(conn: Connection) -> list[dict]:
    """B7"""
    latest = [activity_entry(row) for row in queries.activity_rows(conn, limit=RECENT)]
    latest += [stage_change_entry(row) for row in queries.stage_change_rows(conn, limit=RECENT)]
    return newest_first(latest)[:RECENT]
