import pytest

KINDS = ["organizations", "contacts", "deals"]


def errors(response):
    assert response.status_code == 422, response.text
    return response.json()["errors"]


@pytest.mark.parametrize("kind", KINDS)
def test_add_open_edit_and_delete(api, kind):
    added = api.post(f"/api/{kind}", json={"name": "  First  "}).json()
    assert added["name"] == "First"
    assert api.get(f"/api/{kind}/{added['id']}").json()["name"] == "First"
    assert api.patch(f"/api/{kind}/{added['id']}", json={"name": "Second"}).json()["name"] == "Second"
    assert [row["name"] for row in api.get(f"/api/{kind}").json()] == ["Second"]
    assert api.delete(f"/api/{kind}/{added['id']}").status_code == 204
    assert api.get(f"/api/{kind}").json() == []
    assert api.get(f"/api/{kind}/{added['id']}").status_code == 404


@pytest.mark.parametrize("kind", KINDS)
def test_a_missing_record_is_a_404(api, kind):
    for record_id in ("999", "abc", "0", "99999999999999999999999"):
        assert api.get(f"/api/{kind}/{record_id}").status_code == 404
        assert api.patch(f"/api/{kind}/{record_id}", json={"name": "X"}).status_code == 404
        assert api.delete(f"/api/{kind}/{record_id}").status_code == 404
        assert api.get(f"/api/{kind}/{record_id}/delete-impact").status_code == 404


@pytest.mark.parametrize("kind", KINDS)
def test_a_name_is_needed(api, kind):
    record = api.post(f"/api/{kind}", json={"name": "A"}).json()
    for body in ({"name": ""}, {"name": "   "}, {"name": None}):
        assert errors(api.post(f"/api/{kind}", json=body)) == {"name": "Enter a name."}
        assert errors(api.patch(f"/api/{kind}/{record['id']}", json=body)) == {"name": "Enter a name."}
    assert "name" in errors(api.post(f"/api/{kind}", json={}))
    assert "name" in errors(api.post(f"/api/{kind}", json={"name": "x" * 201}))


@pytest.mark.parametrize("kind", KINDS)
def test_names_can_repeat(api, kind):
    ids = {api.post(f"/api/{kind}", json={"name": "Same"}).json()["id"] for _ in range(2)}
    assert len(ids) == 2


def test_an_edit_leaves_other_fields_alone(api, make):
    organization = make.organization(website="halden.example.com", industry="Logistics", notes="Two depots")
    edited = api.patch(f"/api/organizations/{organization['id']}", json={"industry": " "}).json()
    assert edited["industry"] is None
    assert (edited["name"], edited["website"], edited["notes"]) == (
        "Halden Freight",
        "halden.example.com",
        "Two depots",
    )


@pytest.mark.parametrize("email", ["ana", "ana@", "@example.com", "ana@example", "a b@example.com", "ana@example..com"])
def test_a_bad_email_is_refused(api, email):
    assert "email address" in errors(api.post("/api/contacts", json={"name": "Ana", "email": email}))["email"]


def test_a_good_email_is_kept(make):
    assert make.contact(email=" ana.b+c@mail.example.co.uk ")["email"] == "ana.b+c@mail.example.co.uk"
    assert make.contact(email="")["email"] is None


@pytest.mark.parametrize(
    "website", ["javascript:alert(1)", "JavaScript:alert(1)", "javascript:1", "data:text/html,x", "ftp://example.com",
                "file:///c:/x", "mailto:a@example.com", "nonsense", "http://", "two words.com"]
)  # fmt: skip
def test_an_unsafe_website_is_refused(api, website):
    assert "website" in errors(api.post("/api/organizations", json={"name": "A", "website": website}))


@pytest.mark.parametrize(
    "website", ["example.com", "https://example.com/a?b=c", "http://example.com", "example.com:8080"]
)
def test_a_website_can_be_typed_without_https(make, website):
    assert make.organization(website=website)["website"] == website


def test_a_value_is_zero_or_more(api, make):
    assert make.deal()["value_cents"] == 0
    assert make.deal(value_cents=None)["value_cents"] == 0
    assert make.deal(value_cents=1_250_050)["value_cents"] == 1_250_050
    for value in (-1, 10.5, "a lot", 100_000_000_001):
        assert "value_cents" in errors(api.post("/api/deals", json={"name": "A", "value_cents": value}))


@pytest.mark.parametrize("probability", [-1, 101, 12.5, "half", None, True])
def test_probability_is_a_whole_number_from_0_to_100(api, probability):
    response = api.post("/api/deals", json={"name": "A", "probability": probability})
    assert errors(response) == {"probability": "Enter a whole number from 0 to 100."}


def test_unknown_choices_and_fields_are_refused(api):
    assert "stage" in errors(api.post("/api/deals", json={"name": "A", "stage": "Maybe"}))
    assert "status" in errors(api.post("/api/contacts", json={"name": "A", "status": "Friend"}))
    assert "position" in errors(api.post("/api/deals", json={"name": "A", "position": 3}))
    assert "close_date" in errors(api.post("/api/deals", json={"name": "A", "close_date": "2026-02-30"}))


def test_a_link_to_a_missing_record_is_refused(api, make):
    assert "organization_id" in errors(api.post("/api/contacts", json={"name": "A", "organization_id": 9}))
    assert "organization_id" in errors(api.post("/api/deals", json={"name": "A", "organization_id": 9}))
    deal = make.deal()
    assert "contact_id" in errors(api.patch(f"/api/deals/{deal['id']}", json={"contact_id": 9}))


def test_records_come_with_their_links(api, make):
    organization = make.organization()
    contact = make.contact(organization_id=organization["id"])
    deal = make.deal(organization_id=organization["id"], contact_id=contact["id"], value_cents=500)
    make.deal(name="Lost one", organization_id=organization["id"], value_cents=900, stage="Lost")

    assert (deal["organization_name"], deal["contact_name"]) == ("Halden Freight", "Priya Nandan")
    opened = api.get(f"/api/organizations/{organization['id']}").json()
    assert [row["name"] for row in opened["contacts"]] == ["Priya Nandan"]
    assert {row["name"] for row in opened["deals"]} == {"Route planning", "Lost one"}
    assert (opened["contact_count"], opened["open_deal_count"], opened["open_value_cents"]) == (1, 1, 500)
    assert [row["name"] for row in api.get(f"/api/contacts/{contact['id']}").json()["deals"]] == ["Route planning"]


def test_a_deal_can_differ_from_its_contacts_organization(make):
    first, second = make.organization("First"), make.organization("Second")
    contact = make.contact(organization_id=first["id"])
    assert make.deal(contact_id=contact["id"], organization_id=second["id"])["organization_name"] == "Second"
