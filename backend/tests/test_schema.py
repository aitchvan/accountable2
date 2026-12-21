import pytest
from sqlalchemy import func, insert, select
from sqlalchemy.exc import IntegrityError

from backend import clock
from backend.db.schema import activities, contacts, deals, stage_changes


def deal(**changes):
    row = {
        "name": "Route planning",
        "stage": "New",
        "value_cents": 100,
        "probability": 10,
        "position": 0,
        "created_at": clock.now(),
    }
    return insert(deals).values(**(row | changes))


def contact(**changes):
    return insert(contacts).values(**({"name": "Ana", "status": "Lead", "created_at": clock.now()} | changes))


def activity(**changes):
    row = {"type": "Note", "occurred_at": clock.now(), "created_at": clock.now()}
    return insert(activities).values(**(row | changes))


def test_foreign_keys_are_on(db):
    with pytest.raises(IntegrityError, match="FOREIGN KEY"), db.write() as conn:
        conn.execute(deal(organization_id=999))


def test_deleting_a_deal_deletes_its_activities_and_stage_changes(db):
    with db.write() as conn:
        deal_id = conn.execute(deal()).inserted_primary_key[0]
        conn.execute(activity(deal_id=deal_id))
        conn.execute(
            insert(stage_changes).values(
                deal_id=deal_id, from_stage="New", to_stage="Won", changed_at=clock.now(), created_at=clock.now()
            )
        )
        conn.execute(deals.delete())
        assert conn.scalar(select(func.count()).select_from(activities)) == 0
        assert conn.scalar(select(func.count()).select_from(stage_changes)) == 0


@pytest.mark.parametrize(
    "changes",
    [{"stage": "Maybe"}, {"probability": 101}, {"probability": -1}, {"value_cents": -1}, {"name": None}],
)
def test_the_database_refuses_a_bad_deal(db, changes):
    with pytest.raises(IntegrityError), db.write() as conn:
        conn.execute(deal(**changes))


def test_the_database_refuses_an_unknown_status(db):
    with pytest.raises(IntegrityError), db.write() as conn:
        conn.execute(contact(status="Friend"))


def test_an_activity_has_exactly_one_contact_or_deal(db):
    with db.write() as conn:
        contact_id = conn.execute(contact()).inserted_primary_key[0]
        deal_id = conn.execute(deal()).inserted_primary_key[0]
        conn.execute(activity(contact_id=contact_id))
        conn.execute(activity(deal_id=deal_id))
    for links in ({}, {"contact_id": contact_id, "deal_id": deal_id}):
        with pytest.raises(IntegrityError), db.write() as conn:
            conn.execute(activity(**links))


def test_an_activity_has_a_known_type(db):
    with db.write() as conn:
        contact_id = conn.execute(contact()).inserted_primary_key[0]
    with pytest.raises(IntegrityError), db.write() as conn:
        conn.execute(activity(contact_id=contact_id, type="Fax"))


def test_times_come_back_in_utc(db):
    with db.write() as conn:
        conn.execute(contact())
        assert conn.scalar(select(contacts.c.created_at)) == clock.now()


def test_requests_from_other_sites_are_refused(api):
    assert api.get("/api/health").status_code == 200
    assert api.get("/api/health", headers={"host": "example.com"}).status_code == 400
