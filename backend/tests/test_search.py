"""Search (F1 to F4): part of a name, in any case, across organizations, contacts and deals."""

import pytest


@pytest.fixture
def records(make):
    halden = make.organization("Halden Freight")
    make.organization("Corbel Health")
    ana = make.contact("Ana Halden", organization_id=halden["id"])
    make.contact("Priya Nandan")
    make.deal("Halden depot upgrade", organization_id=halden["id"], contact_id=ana["id"])
    make.deal("Route planning")
    return {"halden": halden, "ana": ana}


def _search(api, term):
    response = api.get("/api/search", params={"q": term})
    assert response.status_code == 200, response.text
    return response.json()


def test_part_of_a_name_finds_each_kind_of_record(api, records):
    found = _search(api, "halden")
    assert [item["name"] for item in found["organizations"]["items"]] == ["Halden Freight"]
    assert [item["name"] for item in found["contacts"]["items"]] == ["Ana Halden"]
    assert [item["name"] for item in found["deals"]["items"]] == ["Halden depot upgrade"]


@pytest.mark.parametrize("term", ["HALD", "halden freight", "  Freight  ", "ight"])
def test_matching_ignores_case_and_surrounding_spaces(api, records, term):
    assert _search(api, term)["organizations"]["total"] == 1


def test_results_are_grouped_with_their_totals(api, make, records):
    for index in range(30):
        make.deal(f"Pilot {index:02d}")
    found = _search(api, "pilot")
    assert found["deals"]["total"] == 30
    assert len(found["deals"]["items"]) == 25  # only the first few are sent, and the total says how many there are
    assert found["organizations"] == {"total": 0, "items": []}


def test_each_contact_and_deal_names_its_organization(api, records):
    found = _search(api, "halden")
    assert found["contacts"]["items"][0]["organization_name"] == "Halden Freight"
    assert found["deals"]["items"][0]["organization_name"] == "Halden Freight"


def test_a_record_without_an_organization_says_so(api, records):
    found = _search(api, "priya")
    assert found["contacts"]["items"][0]["organization_name"] is None


def test_an_empty_search_finds_nothing(api, records):
    for term in ["", "   "]:
        found = _search(api, term)
        assert all(group == {"total": 0, "items": []} for group in found.values())


def test_percent_and_underscore_match_only_themselves(api, make):
    make.organization("100% Fresh")
    make.organization("Snake_Case Co")
    make.organization("Plain Name")
    assert [item["name"] for item in _search(api, "%")["organizations"]["items"]] == ["100% Fresh"]
    assert [item["name"] for item in _search(api, "_")["organizations"]["items"]] == ["Snake_Case Co"]


def test_only_names_are_searched(api, make):
    make.contact("Priya Nandan", email="priya@example.com")
    assert _search(api, "example")["contacts"]["total"] == 0


def test_accented_letters_are_a_known_gap(api, make):
    """Known gap (docs/specs/search.md): SQLite's lower() folds only ASCII, so 'É' isn't folded to 'é' here, and
    'élan' doesn't find 'Élan'. Postgres folds accents, so the same search finds it there. ASCII is the same on both."""
    make.organization("Élan Partners")
    assert _search(api, "élan")["organizations"]["total"] == 0
    assert _search(api, "partners")["organizations"]["total"] == 1


def test_search_needs_a_session(signed_out):
    assert signed_out.get("/api/search", params={"q": "x"}).status_code == 401


def test_a_very_long_search_is_refused(api):
    assert api.get("/api/search", params={"q": "x" * 201}).status_code == 422
