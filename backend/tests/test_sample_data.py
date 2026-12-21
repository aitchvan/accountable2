from collections import Counter
from datetime import datetime

import pytest

from backend import clock, sample_data
from backend.db import queries
from backend.services.dashboard import get_dashboard
from backend.services.records import list_deals
from backend.services.stages import USUAL_PROBABILITY, is_closed

MOMENTS = [
    datetime(2026, 12, 21, 14, 0),
    datetime(2026, 12, 21, 0, 0, 30),
    datetime(2027, 1, 1, 0, 5),
    datetime(2027, 3, 1, 9, 0),
    datetime(2028, 2, 29, 12, 0),
    datetime(2026, 12, 31, 23, 59),
    datetime(2027, 5, 31, 8, 0),
]


@pytest.fixture(params=MOMENTS, ids=str)
def sample(request, db):
    clock.set_now(request.param)
    with db.write() as conn:
        sample_data.load(conn)
    with db.read() as conn:
        yield conn


def rows(conn, table):
    return [dict(row) for row in conn.execute(table.select()).mappings()]


def test_amounts(sample):
    organizations = rows(sample, queries.organizations)
    contacts = rows(sample, queries.contacts)
    assert (len(organizations), len(contacts)) == (25, 60)
    assert (len(rows(sample, queries.deals)), len(rows(sample, queries.activities))) == (50, 120)
    assert len({organization["industry"] for organization in organizations}) >= 6
    assert min(Counter(contact["status"] for contact in contacts).values()) >= 10
    assert len({contact["name"] for contact in contacts}) == 60


def test_the_dashboard_looks_alive(sample):
    dashboard = get_dashboard(sample)
    assert all(month["won_count"] >= 1 for month in dashboard["months"])
    assert all(stage["count"] >= 3 for stage in dashboard["open_stages"])
    assert 3 <= dashboard["headline"]["late_count"] <= 5
    today = clock.today().isoformat()
    due = Counter(
        "overdue" if entry["days_overdue"] else "today" if str(entry["follow_up_date"]) == today else "upcoming"
        for entry in dashboard["follow_ups"]
    )
    assert due == {"overdue": 3, "today": 2, "upcoming": 4}
    assert {entry["kind"] for entry in dashboard["recent"]} == {"activity", "stage_change"}


def test_every_rule_is_obeyed(sample):
    now, today = clock.now(), clock.today()
    contacts = {contact["id"]: contact for contact in rows(sample, queries.contacts)}
    history = {}
    for change in sorted(rows(sample, queries.stage_changes), key=lambda change: change["changed_at"]):
        history.setdefault(change["deal_id"], []).append(change)

    for deal in list_deals(sample):
        changes = history.get(deal["id"], [])
        # Each change starts where the last one ended, and the last one led here.
        path = ["New"] + [change["to_stage"] for change in changes]
        assert [change["from_stage"] for change in changes] == path[:-1]
        assert path[-1] == deal["stage"]
        assert all(deal["created_at"] < change["changed_at"] <= now for change in changes)
        assert deal["created_at"] <= now
        if is_closed(deal["stage"]):
            assert deal["probability"] == USUAL_PROBABILITY[deal["stage"]]
            assert deal["close_date"] <= today
            assert changes[-1]["changed_at"].astimezone().date() == deal["close_date"]
        if deal["stage"] == "Won":
            assert contacts[deal["contact_id"]]["status"] == "Customer"
        assert contacts[deal["contact_id"]]["organization_id"] == deal["organization_id"]

    for activity in rows(sample, queries.activities):
        assert activity["occurred_at"] <= now
        assert (activity["contact_id"] is None) != (activity["deal_id"] is None)
        assert not activity["done"] or activity["follow_up_date"]


def test_positions_are_in_order_within_each_stage(sample):
    places = {}
    for deal in rows(sample, queries.deals):
        places.setdefault(deal["stage"], []).append(deal["position"])
    assert all(sorted(found) == list(range(len(found))) for found in places.values())


def test_addresses_are_example_com(sample):
    assert all(contact["email"].endswith("@example.com") for contact in rows(sample, queries.contacts))
    assert all(row["website"].endswith(".example.com") for row in rows(sample, queries.organizations))
