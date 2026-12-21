import pytest


def invalid(response, field):
    assert response.status_code == 422, response.text
    assert field in response.json()["errors"]


def timeline(api, kind, record):
    return api.get(f"/api/{kind}/{record['id']}/timeline").json()


def test_log_edit_and_delete(api, make):
    contact = make.contact()
    entry = make.activity(type="Call", contact_id=contact["id"], description="  Said hello  ")
    assert (entry["type"], entry["description"], entry["contact"]["name"]) == ("Call", "Said hello", "Priya Nandan")
    edited = api.patch(f"/api/activities/{entry['id']}", json={"type": "Email"}).json()
    assert (edited["type"], edited["description"]) == ("Email", "Said hello")
    assert len(timeline(api, "contacts", contact)) == 1
    assert api.delete(f"/api/activities/{entry['id']}").status_code == 204
    assert timeline(api, "contacts", contact) == []
    assert api.patch(f"/api/activities/{entry['id']}", json={}).status_code == 404
    assert api.delete(f"/api/activities/{entry['id']}").status_code == 404


def test_an_activity_needs_one_contact_or_one_deal(api, make):
    contact, deal = make.contact(), make.deal()
    base = {"type": "Note", "occurred_at": "2026-12-21T09:00:00"}
    invalid(api.post("/api/activities", json=base), "form")
    invalid(api.post("/api/activities", json=base | {"contact_id": contact["id"], "deal_id": deal["id"]}), "form")
    invalid(api.post("/api/activities", json=base | {"contact_id": 99}), "form")
    invalid(api.post("/api/activities", json=base | {"deal_id": 99}), "form")


def test_type_and_time_are_needed(api, make):
    deal = make.deal()
    invalid(api.post("/api/activities", json={"deal_id": deal["id"], "occurred_at": "2026-12-01T09:00:00"}), "type")
    invalid(api.post("/api/activities", json={"deal_id": deal["id"], "type": "Note"}), "occurred_at")
    entry = make.activity(deal_id=deal["id"])
    invalid(api.patch(f"/api/activities/{entry['id']}", json={"occurred_at": None}), "occurred_at")
    invalid(api.patch(f"/api/activities/{entry['id']}", json={"type": "Fax"}), "type")


def test_an_activity_cannot_be_in_the_future(api, make):
    deal = make.deal()
    body = {"type": "Note", "deal_id": deal["id"]}
    invalid(api.post("/api/activities", json=body | {"occurred_at": "2026-12-21T14:01:00"}), "occurred_at")
    entry = make.activity(deal_id=deal["id"], occurred_at="2026-12-21T14:00:00")
    invalid(api.patch(f"/api/activities/{entry['id']}", json={"occurred_at": "2027-01-01T00:00:00"}), "occurred_at")


def test_times_with_a_zone_are_compared_correctly(api, make):
    entry = make.activity(deal_id=make.deal()["id"], occurred_at="2026-12-20T23:30:00-05:00")
    assert entry["at"] == "2026-12-21T04:30:00Z"


def test_follow_ups_can_be_done_and_not_done_again(api, make):
    deal = make.deal()
    entry = make.activity(deal_id=deal["id"], follow_up_date="2026-12-18")
    address = f"/api/activities/{entry['id']}"
    assert (entry["done"], entry["days_overdue"]) == (False, 3)
    done = api.patch(address, json={"done": True}).json()
    assert (done["done"], done["days_overdue"]) == (True, 0)
    assert api.patch(address, json={"done": False}).json()["days_overdue"] == 3


@pytest.mark.parametrize(("date", "days"), [("2026-12-20", 1), ("2026-12-21", 0), ("2026-12-22", 0)])
def test_a_follow_up_is_overdue_only_after_its_date(make, date, days):
    assert make.activity(deal_id=make.deal()["id"], follow_up_date=date)["days_overdue"] == days


def test_done_needs_a_follow_up_date(api, make):
    deal = make.deal()
    assert make.activity(deal_id=deal["id"], done=True)["done"] is False
    entry = make.activity(deal_id=deal["id"], done=True, follow_up_date="2026-12-21")
    assert entry["done"] is True
    cleared = api.patch(f"/api/activities/{entry['id']}", json={"follow_up_date": None}).json()
    assert (cleared["follow_up_date"], cleared["done"]) == (None, False)


def test_timelines_run_newest_first_and_mix_stage_changes(api, make):
    deal = make.deal()
    make.activity(deal_id=deal["id"], description="older", occurred_at="2026-12-01T09:00:00")
    api.patch(f"/api/deals/{deal['id']}", json={"stage": "Won"})
    make.activity(deal_id=deal["id"], description="old", occurred_at="2026-12-20T09:00:00")
    assert [entry["description"] or entry["to_stage"] for entry in timeline(api, "deals", deal)] == [
        "Won",
        "old",
        "older",
    ]


def test_a_contacts_timeline_includes_their_current_deals(api, make):
    ana, ben = make.contact("Ana"), make.contact("Ben")
    deal, other = make.deal("Ana's deal", contact_id=ana["id"]), make.deal("Unrelated")
    make.activity(contact_id=ana["id"], description="direct", occurred_at="2026-12-01T09:00:00")
    make.activity(deal_id=deal["id"], description="on the deal", occurred_at="2026-12-02T09:00:00")
    make.activity(deal_id=other["id"], description="elsewhere")
    api.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})

    entries = timeline(api, "contacts", ana)
    assert [(entry["kind"], entry["deal"] and entry["deal"]["name"]) for entry in entries] == [
        ("stage_change", "Ana's deal"),
        ("activity", "Ana's deal"),
        ("activity", None),
    ]
    api.patch(f"/api/deals/{deal['id']}", json={"contact_id": ben["id"]})
    assert [entry["description"] for entry in timeline(api, "contacts", ana)] == ["direct"]
    assert len(timeline(api, "contacts", ben)) == 2


def test_a_missing_records_timeline_is_a_404(api):
    assert api.get("/api/contacts/9/timeline").status_code == 404
    assert api.get("/api/deals/9/timeline").status_code == 404
