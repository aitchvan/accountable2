from datetime import datetime

import pytest

from backend import clock


@pytest.fixture
def figures(api):
    return lambda: api.get("/api/dashboard").json()


def by_stage(rows, *fields):
    return {row["stage"]: tuple(row[field] for field in fields) for row in rows}


def test_no_records_at_all(figures):
    empty = figures()
    assert empty["has_records"] is False
    assert set(empty["headline"].values()) == {0}
    assert [month["won_count"] for month in empty["months"]] == [0] * 12
    assert (len(empty["open_stages"]), len(empty["funnel"])) == (4, 5)
    assert (empty["follow_ups"], empty["recent"]) == ([], [])


def test_an_organization_alone_counts_as_a_record(figures, make):
    make.organization()
    assert figures()["has_records"] is True


def test_headline_and_open_pipeline(figures, make):
    """Open: 100.01 at 10%, 200 at 25%, 300 at 33% and late. Expected: 10.001 + 50 + 99 = 159.001 dollars."""
    make.deal(value_cents=10_001)
    make.deal(value_cents=20_000, stage="Qualified", close_date="2026-12-21")
    make.deal(value_cents=30_000, stage="Qualified", probability=33, close_date="2026-12-20")
    make.deal(value_cents=5_000, stage="Won", close_date="2026-12-01")
    make.deal(value_cents=6_000, stage="Won")
    make.deal(value_cents=7_000, stage="Won", close_date="2026-11-30")
    make.deal(value_cents=99_000, stage="Lost")
    result = figures()
    assert result["headline"] == {
        "open_cents": 60_001,
        "open_count": 3,
        "late_count": 1,
        "expected_cents": 15_900.1,
        "won_this_month_cents": 11_000,
        "won_this_month_count": 2,
        "won_last_month_cents": 7_000,
        "won_last_month_count": 1,
    }
    assert by_stage(result["open_stages"], "value_cents", "expected_cents", "count") == {
        "New": (10_001, 1_000.1, 1),
        "Qualified": (50_000, 14_900, 2),
        "Proposal": (0, 0, 0),
        "Negotiation": (0, 0, 0),
    }


def test_months_cross_a_year_end_and_show_quiet_ones(figures, make):
    clock.set_now(datetime(2026, 2, 1, 12))
    for close_date in ("2025-02-28", "2025-03-01", "2025-12-31", "2026-01-01", "2026-01-31", "2026-02-01"):
        make.deal(stage="Won", value_cents=100, close_date=close_date)
    result = figures()
    assert [month["month"] for month in result["months"]] == [
        "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08",
        "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02",
    ]  # fmt: skip
    assert [month["won_count"] for month in result["months"]] == [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1]
    assert [month["won_cents"] for month in result["months"]][-3:] == [100, 200, 100]
    assert result["headline"]["won_last_month_cents"] == 200


def test_editing_a_won_deals_date_moves_it_to_that_month(api, figures, make):
    deal = make.deal(stage="Won", value_cents=100)
    api.patch(f"/api/deals/{deal['id']}", json={"close_date": "2026-10-05"})
    counts = {month["month"]: month["won_count"] for month in figures()["months"]}
    assert (counts["2026-10"], counts["2026-12"]) == (1, 0)


def test_the_funnel_counts_lost_deals_up_to_where_they_were_lost(api, figures, make):
    make.deal(value_cents=1)
    make.deal(value_cents=10, stage="Proposal")
    make.deal(value_cents=100, stage="Won")
    from_proposal = make.deal(value_cents=1_000, stage="Proposal")
    api.patch(f"/api/deals/{from_proposal['id']}", json={"stage": "Lost"})
    make.deal(value_cents=10_000, stage="Lost")
    # Lost, reopened, then lost again earlier on: the latest loss counts.
    twice = make.deal(value_cents=100_000, stage="Negotiation")
    for stage in ("Lost", "Qualified", "Lost"):
        api.patch(f"/api/deals/{twice['id']}", json={"stage": stage})
    assert by_stage(figures()["funnel"], "value_cents", "count") == {
        "New": (111_111, 6),
        "Qualified": (101_110, 4),
        "Proposal": (1_110, 3),
        "Negotiation": (100, 1),
        "Won": (100, 1),
    }


def test_follow_ups_are_overdue_first_then_by_date(figures, make):
    deal = make.deal()
    for date, done in [("2026-12-25", False), ("2026-12-21", False), ("2026-12-01", False), ("2026-11-01", True)]:
        make.activity(deal_id=deal["id"], description=date, follow_up_date=date, done=done)
    make.activity(contact_id=make.contact()["id"], description="none")
    follow_ups = figures()["follow_ups"]
    assert [(entry["description"], entry["days_overdue"]) for entry in follow_ups] == [
        ("2026-12-01", 20),
        ("2026-12-21", 0),
        ("2026-12-25", 0),
    ]
    assert follow_ups[0]["deal"] == {"id": deal["id"], "name": "Route planning"}


def test_recent_activity_is_the_latest_ten_of_both_kinds(api, figures, make):
    deal = make.deal()
    for day in range(1, 13):
        make.activity(deal_id=deal["id"], description=str(day), occurred_at=f"2026-12-{day:02}T09:00:00")
    api.patch(f"/api/deals/{deal['id']}", json={"stage": "Won"})
    recent = figures()["recent"]
    assert [entry["description"] or entry["to_stage"] for entry in recent] == [
        "Won", "12", "11", "10", "9", "8", "7", "6", "5", "4",
    ]  # fmt: skip
