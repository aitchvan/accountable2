from datetime import datetime

import pytest

from backend import clock
from backend.db import queries
from backend.db import users as users_db
from backend.services import stages
from backend.services.users import Person

TODAY = "2026-12-21"
PERSON = Person("test-person", "test.person@example.com", "Test Person")
USUAL = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


@pytest.fixture(params=["form", "board"])
def change_stage(request, api):
    """Changes a deal's stage both ways: with its form, and by dragging its card."""

    def change(deal, stage):
        if request.param == "form":
            response = api.patch(f"/api/deals/{deal['id']}", json={"stage": stage})
        else:
            response = api.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "before_id": None})
        assert response.status_code == 200, response.text
        return response.json()

    return change


def entries(api, deal):
    timeline = api.get(f"/api/deals/{deal['id']}/timeline").json()
    return [(entry["from_stage"], entry["to_stage"]) for entry in timeline if entry["kind"] == "stage_change"]


def contact_status(api, contact):
    return api.get(f"/api/contacts/{contact['id']}").json()["status"]


# D1: probability


@pytest.mark.parametrize("stage", USUAL)
def test_a_new_deal_gets_its_stages_usual_probability(make, stage):
    assert make.deal(stage=stage)["probability"] == USUAL[stage]


@pytest.mark.parametrize("stage", list(USUAL)[1:])
def test_a_stage_change_brings_the_usual_probability(make, change_stage, stage):
    assert change_stage(make.deal(probability=42), stage)["probability"] == USUAL[stage]


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(api, make, change_stage):
    deal = make.deal(probability=42)
    assert api.patch(f"/api/deals/{deal['id']}", json={"name": "Renamed"}).json()["probability"] == 42
    assert api.post(f"/api/deals/{deal['id']}/move", json={"stage": "New"}).json()["probability"] == 42
    assert change_stage(deal, "Qualified")["probability"] == 25


def test_a_probability_typed_with_a_stage_change_wins(api, make):
    deal = make.deal()
    changed = api.patch(f"/api/deals/{deal['id']}", json={"stage": "Proposal", "probability": 60}).json()
    assert changed["probability"] == 60


# D2: Won is 100% and Lost is 0%


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deals_probability_is_fixed(api, make, stage):
    deal = make.deal(stage=stage, probability=40)
    assert deal["probability"] == USUAL[stage]
    assert api.patch(f"/api/deals/{deal['id']}", json={"probability": 40}).json()["probability"] == USUAL[stage]
    other = make.deal()
    changed = api.patch(f"/api/deals/{other['id']}", json={"stage": stage, "probability": 40}).json()
    assert changed["probability"] == USUAL[stage]


# D3: close dates


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_a_deal_dates_it_today(make, change_stage, stage):
    assert change_stage(make.deal(close_date="2027-03-01"), stage)["close_date"] == TODAY


def test_going_from_won_to_lost_dates_it_again(make, change_stage):
    assert change_stage(make.deal(stage="Won", close_date="2026-05-01"), "Lost")["close_date"] == TODAY


def test_a_close_date_typed_with_the_stage_wins(api, make):
    deal = make.deal()
    changed = api.patch(f"/api/deals/{deal['id']}", json={"stage": "Won", "close_date": "2026-12-01"}).json()
    assert changed["close_date"] == "2026-12-01"


def test_a_closed_deals_date_can_be_edited_but_not_cleared_or_in_the_future(api, make):
    deal = make.deal(stage="Won")
    address = f"/api/deals/{deal['id']}"
    assert api.patch(address, json={"close_date": "2026-11-30"}).json()["close_date"] == "2026-11-30"
    for bad in (None, "2026-12-22"):
        response = api.patch(address, json={"close_date": bad})
        assert response.status_code == 422
        assert "close_date" in response.json()["errors"]
    open_deal = make.deal()
    response = api.patch(f"/api/deals/{open_deal['id']}", json={"stage": "Won", "close_date": "2026-12-22"})
    assert "close_date" in response.json()["errors"]
    assert api.get(f"/api/deals/{open_deal['id']}").json()["stage"] == "New"


# D4: a win makes a customer


@pytest.mark.parametrize("status", ["Lead", "Qualified", "Customer"])
def test_winning_makes_the_main_contact_a_customer(api, make, change_stage, status):
    contact = make.contact(status=status)
    deal = make.deal(contact_id=contact["id"])
    change_stage(deal, "Won")
    assert contact_status(api, contact) == "Customer"
    change_stage(deal, "Negotiation")
    assert contact_status(api, contact) == "Customer"


def test_losing_leaves_the_contact_alone(api, make, change_stage):
    contact = make.contact()
    change_stage(make.deal(contact_id=contact["id"]), "Lost")
    assert contact_status(api, contact) == "Lead"


def test_a_contact_chosen_while_winning_becomes_the_customer(api, make):
    old, new = make.contact("Old"), make.contact("New")
    deal = make.deal(contact_id=old["id"])
    api.patch(f"/api/deals/{deal['id']}", json={"stage": "Won", "contact_id": new["id"]})
    assert (contact_status(api, old), contact_status(api, new)) == ("Lead", "Customer")


# D5: reopening


def test_reopening_keeps_the_close_date(make, change_stage):
    reopened = change_stage(make.deal(stage="Won", close_date="2026-12-10"), "Negotiation")
    assert (reopened["close_date"], reopened["probability"]) == ("2026-12-10", 75)
    assert (reopened["is_late"], reopened["days_late"]) == (True, 11)


# D6: timeline entries


def test_each_stage_change_adds_an_entry(api, make, change_stage):
    deal = make.deal()
    change_stage(deal, "Proposal")
    change_stage(deal, "Won")
    assert entries(api, deal) == [("Proposal", "Won"), ("New", "Proposal")]


def test_creating_editing_and_moving_within_a_column_add_no_entry(api, make):
    deal = make.deal(stage="Won")
    api.patch(f"/api/deals/{deal['id']}", json={"name": "Renamed", "stage": "Won"})
    api.post(f"/api/deals/{deal['id']}/move", json={"stage": "Won"})
    assert entries(api, deal) == []


# D7: created closed


def test_a_deal_created_as_won(api, make):
    contact = make.contact()
    assert make.deal(stage="Won", contact_id=contact["id"])["close_date"] == TODAY
    assert contact_status(api, contact) == "Customer"
    assert make.deal(stage="Lost", close_date="2026-10-01")["close_date"] == "2026-10-01"
    response = api.post("/api/deals", json={"name": "A", "stage": "Won", "close_date": "2027-01-01"})
    assert "close_date" in response.json()["errors"]


# D8: late


@pytest.mark.parametrize(
    ("close_date", "days"), [(None, 0), ("2026-12-22", 0), (TODAY, 0), ("2026-12-20", 1), ("2025-12-21", 365)]
)
def test_an_open_deal_is_late_after_its_close_date(make, close_date, days):
    deal = make.deal(close_date=close_date)
    assert (deal["is_late"], deal["days_late"]) == (days > 0, days)


def test_a_closed_deal_is_never_late(make):
    assert make.deal(stage="Won", close_date="2026-01-01")["is_late"] is False


def test_lateness_uses_the_local_date(api, make):
    deal = make.deal(close_date=TODAY)
    clock.set_now(datetime(2026, 12, 21, 23, 59))
    assert api.get(f"/api/deals/{deal['id']}").json()["days_late"] == 0
    clock.set_now(datetime(2026, 12, 22, 0, 1))
    assert api.get(f"/api/deals/{deal['id']}").json()["days_late"] == 1


# D9: expected revenue


def test_expected_revenue_is_exact(make):
    assert make.deal(value_cents=12_345, probability=35)["expected_cents"] == 4320.75
    assert make.deal(value_cents=100, stage="Lost")["expected_cents"] == 0


# All or nothing


@pytest.mark.parametrize("broken", ["add", "set_column_order"])
def test_nothing_is_saved_if_one_step_fails(db, monkeypatch, broken):
    with db.write() as conn:
        # The app records the person on each request before any service runs.
        users_db.save_user(conn, PERSON.id, PERSON.email, PERSON.display_name)
        contact_id = queries.add(conn, queries.contacts, {"name": "Ana", "status": "Lead"})
        deal_id = stages.create_deal(conn, {"name": "Deal", "contact_id": contact_id}, PERSON)

    def fail(*_args, **_kwargs):
        raise RuntimeError("disk full")

    monkeypatch.setattr(queries, broken, fail)
    for attempt in (
        lambda conn: stages.update_deal(conn, deal_id, {"stage": "Won"}, PERSON),
        lambda conn: stages.move_deal(conn, deal_id, "Won", None, PERSON),
    ):
        with pytest.raises(RuntimeError), db.write() as conn:
            attempt(conn)
    with db.read() as conn:
        deal = queries.get(conn, queries.deals, deal_id)
        contact = queries.get(conn, queries.contacts, contact_id)
        assert deal is not None
        assert (deal["stage"], deal["probability"], deal["close_date"]) == ("New", 10, None)
        assert contact is not None
        assert contact["status"] == "Lead"
        assert queries.count(conn, queries.stage_changes) == 0
