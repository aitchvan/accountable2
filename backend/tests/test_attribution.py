"""Who added and who last changed each record (U9 to U12), as the API shows it and the database keeps it."""

from datetime import UTC, datetime, timedelta
from itertools import count

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import clock
from backend.auth.fake_sign_in import TEST_PERSON, TEST_TOKEN
from backend.db.schema import activities, contacts, deals, organizations
from backend.main import create_app
from backend.services.users import Person

ANA = Person("user-ana", "ana@example.com", "Ana Lee")
NOW = datetime(2026, 12, 21, 14, 0, tzinfo=UTC)
BEN = Person("user-ben", "ben@example.com", None)


@pytest.fixture
def as_person(api):
    """Signs in as someone else: the next request is theirs."""

    def switch(person: Person):
        api.app.state.verify = lambda token: person

    return switch


def _stored(db, table, record_id):
    with db.read() as conn:
        return dict(conn.execute(select(table).where(table.c.id == record_id)).mappings().one())


def test_adding_a_record_names_the_person_for_both_fields(api, db, make):
    org = make.organization()
    assert org["added_by"] == TEST_PERSON.name
    assert org["changed_by"] == TEST_PERSON.name
    assert org["updated_at"] == org["created_at"]
    stored = _stored(db, organizations, org["id"])
    assert (stored["created_by"], stored["updated_by"]) == (TEST_PERSON.id, TEST_PERSON.id)


def test_a_new_record_is_unchanged_even_as_the_clock_runs(db, make, monkeypatch):
    # The other tests fix the clock, which hides two readings of it. This one moves on at every reading.
    ticks = count()
    monkeypatch.setattr(clock, "now", lambda: NOW + timedelta(microseconds=next(ticks)))
    contact = make.contact()
    added = {
        organizations: make.organization(),
        contacts: contact,
        deals: make.deal(),
        activities: make.activity(contact_id=contact["id"]),
    }
    for table, record in added.items():
        stored = _stored(db, table, record["id"])
        assert stored["updated_at"] == stored["created_at"], table.name


def test_an_edit_changes_only_the_last_changer(api, db, make, as_person):
    org = make.organization()
    as_person(ANA)
    clock.set_now(clock.now() + timedelta(days=1))
    edited = api.patch(f"/api/organizations/{org['id']}", json={"industry": "Logistics"}).json()
    assert edited["added_by"] == TEST_PERSON.name
    assert edited["changed_by"] == "Ana Lee"
    assert edited["updated_at"] != edited["created_at"]
    stored = _stored(db, organizations, org["id"])
    assert stored["created_by"] == TEST_PERSON.id
    assert stored["updated_by"] == ANA.id


def test_a_person_with_no_name_is_shown_by_email(api, make, as_person):
    as_person(BEN)
    org = make.organization()
    assert org["added_by"] == "ben@example.com"


def test_a_renamed_person_shows_their_new_name_on_old_records(api, make, as_person):
    org = make.organization()
    as_person(Person(TEST_PERSON.id, TEST_PERSON.email, "Renamed Person"))
    assert api.get(f"/api/organizations/{org['id']}").json()["added_by"] == "Renamed Person"


def test_moving_a_card_marks_only_that_card(api, db, make, as_person):
    first = make.deal(name="First", stage="New")
    second = make.deal(name="Second", stage="New")
    as_person(ANA)
    clock.set_now(clock.now() + timedelta(hours=1))
    # The new card is on top. Dropping the first card above it moves the second down; only the moved card counts.
    api.post(f"/api/deals/{first['id']}/move", json={"stage": "New", "before_id": second["id"]})
    assert _stored(db, deals, first["id"])["updated_by"] == ANA.id
    assert _stored(db, deals, second["id"])["updated_by"] == TEST_PERSON.id


def test_a_card_dropped_where_it_was_is_not_marked(api, db, make, as_person):
    deal = make.deal(stage="New")
    as_person(ANA)
    clock.set_now(clock.now() + timedelta(hours=1))
    api.post(f"/api/deals/{deal['id']}/move", json={"stage": "New", "before_id": None})
    assert _stored(db, deals, deal["id"])["updated_by"] == TEST_PERSON.id


def test_winning_a_deal_marks_its_contact_too(api, db, make, as_person):
    contact = make.contact()
    deal = make.deal(stage="Negotiation", contact_id=contact["id"], close_date="2026-12-20")
    as_person(ANA)
    clock.set_now(clock.now() + timedelta(hours=1))
    api.post(f"/api/deals/{deal['id']}/move", json={"stage": "Won", "before_id": None})
    stored_contact = _stored(db, contacts, contact["id"])
    assert stored_contact["status"] == "Customer"
    assert stored_contact["updated_by"] == ANA.id


def test_winning_a_deal_for_a_customer_is_not_a_change_to_them(api, db, make, as_person):
    contact = make.contact(status="Customer")
    deal = make.deal(stage="Negotiation", contact_id=contact["id"], close_date="2026-12-20")
    as_person(ANA)
    clock.set_now(clock.now() + timedelta(hours=1))
    api.post(f"/api/deals/{deal['id']}/move", json={"stage": "Won", "before_id": None})
    assert _stored(db, contacts, contact["id"])["updated_by"] == TEST_PERSON.id


def test_logging_and_finishing_an_activity_names_the_person(api, make, as_person):
    contact = make.contact()
    as_person(ANA)
    logged = make.activity(contact_id=contact["id"], type="Call", follow_up_date="2026-12-22")
    assert logged["added_by"] == "Ana Lee"
    assert logged["changed_by"] == "Ana Lee"
    as_person(BEN)
    finished = api.patch(f"/api/activities/{logged['id']}", json={"done": True, "type": "Call"}).json()
    assert finished["done"] is True
    assert finished["added_by"] == "Ana Lee"
    assert finished["changed_by"] == "ben@example.com"


def test_the_timeline_says_who_logged_each_activity(api, make, as_person):
    contact = make.contact()
    as_person(ANA)
    make.activity(contact_id=contact["id"], description="Intro call")
    entries = api.get(f"/api/contacts/{contact['id']}/timeline").json()
    assert [entry["added_by"] for entry in entries if entry["kind"] == "activity"] == ["Ana Lee"]


def test_sample_data_has_no_person(db):
    from backend.seed import reset

    reset(db, empty=False)
    with db.read() as conn:
        rows = conn.execute(select(organizations.c.created_by, organizations.c.updated_by)).all()
    assert rows and all(tuple(row) == (None, None) for row in rows)


@pytest.fixture
def sample_api(filled_path):
    app = create_app(filled_path)
    with TestClient(app, base_url="http://127.0.0.1", headers={"Authorization": f"Bearer {TEST_TOKEN}"}) as client:
        yield client
    app.state.db.close()


def test_sample_data_responses_show_no_names(sample_api):
    deal = sample_api.get("/api/deals").json()[0]
    assert deal["added_by"] is None
    assert deal["changed_by"] is None
    assert deal["updated_at"] is None


@pytest.mark.parametrize("field", ["created_by", "updated_by"])
def test_a_request_cannot_name_who_is_acting(api, field):
    response = api.post("/api/organizations", json={"name": "Mine", field: "someone-else"})
    assert response.status_code == 422
    assert response.json()["errors"] == {field: "This can't be set."}


def test_an_activity_is_recorded_with_its_person_in_the_database(api, db, make):
    contact = make.contact()
    activity = make.activity(contact_id=contact["id"])
    stored = _stored(db, activities, activity["id"])
    assert stored["created_by"] == TEST_PERSON.id
