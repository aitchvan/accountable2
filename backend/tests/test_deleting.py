import pytest
from sqlalchemy import func, select

from backend.db.schema import activities, stage_changes


@pytest.fixture
def linked(api, make):
    """An organization, a contact and a deal that are all linked, with entries on the contact and the deal."""
    organization = make.organization()
    contact = make.contact(organization_id=organization["id"])
    deal = make.deal(organization_id=organization["id"], contact_id=contact["id"])
    for _ in range(2):
        make.activity(contact_id=contact["id"], follow_up_date="2026-12-24")
    for _ in range(3):
        make.activity(deal_id=deal["id"])
    api.patch(f"/api/deals/{deal['id']}", json={"stage": "Proposal"})
    # Records that must never be touched.
    make.activity(deal_id=make.deal("Bystander")["id"])
    return {"organizations": organization["id"], "contacts": contact["id"], "deals": deal["id"]}


def open_record(api, linked, kind):
    return api.get(f"/api/{kind}/{linked[kind]}")


def rows(api, table):
    with api.app.state.db.read() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def impact(api, linked, kind):
    return api.get(f"/api/{kind}/{linked[kind]}/delete-impact").json()


def test_deleting_an_organization_keeps_its_contacts_and_deals(api, linked):
    assert impact(api, linked, "organizations") == {"contacts": 1, "deals": 1, "activities": 0, "stage_changes": 0}
    api.delete(f"/api/organizations/{linked['organizations']}")
    assert open_record(api, linked, "contacts").json()["organization_id"] is None
    assert open_record(api, linked, "deals").json()["organization_id"] is None
    assert (rows(api, activities), rows(api, stage_changes)) == (6, 1)


def test_deleting_a_contact_keeps_its_deals_and_their_activities(api, linked):
    assert impact(api, linked, "contacts") == {"contacts": 0, "deals": 1, "activities": 2, "stage_changes": 0}
    api.delete(f"/api/contacts/{linked['contacts']}")
    deal = open_record(api, linked, "deals").json()
    assert (deal["contact_id"], deal["organization_id"]) == (None, linked["organizations"])
    assert (rows(api, activities), rows(api, stage_changes)) == (4, 1)


def test_deleting_a_deal_deletes_its_timeline(api, linked):
    assert impact(api, linked, "deals") == {"contacts": 0, "deals": 0, "activities": 3, "stage_changes": 1}
    api.delete(f"/api/deals/{linked['deals']}")
    assert open_record(api, linked, "contacts").status_code == 200
    assert open_record(api, linked, "organizations").status_code == 200
    assert (rows(api, activities), rows(api, stage_changes)) == (3, 0)


def test_deleting_an_activity_keeps_its_record(api, linked):
    entry = api.get(f"/api/contacts/{linked['contacts']}/timeline").json()[-1]
    api.delete(f"/api/activities/{entry['id']}")
    assert open_record(api, linked, "contacts").status_code == 200
    assert rows(api, activities) == 5


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_a_deleted_records_address_never_opens_another(api, kind):
    old = api.post(f"/api/{kind}", json={"name": "Old"}).json()["id"]
    api.delete(f"/api/{kind}/{old}")
    assert api.post(f"/api/{kind}", json={"name": "New"}).json()["id"] != old
    assert api.get(f"/api/{kind}/{old}").status_code == 404


def test_a_deleted_activitys_id_is_never_used_again(api, make):
    deal = make.deal()
    old = make.activity(deal_id=deal["id"])["id"]
    api.delete(f"/api/activities/{old}")
    assert make.activity(deal_id=deal["id"])["id"] != old
