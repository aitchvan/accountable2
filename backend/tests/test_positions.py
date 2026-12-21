import pytest


@pytest.fixture
def board(api, make):
    """Three cards in New and two in Proposal, given from the top."""
    ids = {}
    for name, stage in [("c", "New"), ("b", "New"), ("a", "New"), ("y", "Proposal"), ("x", "Proposal")]:
        ids[name] = make.deal(name, stage=stage)["id"]
    return ids


def column(api, stage):
    return "".join(deal["name"] for deal in api.get("/api/deals").json() if deal["stage"] == stage)


def move(api, board, name, stage, before=None):
    body = {"stage": stage, "before_id": board[before] if before else None}
    return api.post(f"/api/deals/{board[name]}/move", json=body)


def test_new_deals_go_to_the_top(api, board):
    assert column(api, "New") == "abc"


@pytest.mark.parametrize(
    ("name", "before", "expected"),
    [("c", "a", "cab"), ("c", "b", "acb"), ("a", None, "bca"), ("a", "c", "bac"), ("b", "c", "abc")],
)
def test_moving_within_a_column(api, board, name, before, expected):
    assert move(api, board, name, "New", before).status_code == 200
    assert column(api, "New") == expected


@pytest.mark.parametrize(("before", "expected"), [("x", "bxy"), ("y", "xby"), (None, "xyb")])
def test_moving_to_another_column(api, board, before, expected):
    assert move(api, board, "b", "Proposal", before).status_code == 200
    assert (column(api, "New"), column(api, "Proposal")) == ("ac", expected)


def test_moving_to_an_empty_column(api, board):
    move(api, board, "b", "Won")
    assert column(api, "Won") == "b"


def test_a_stage_changed_in_the_form_puts_the_deal_on_top(api, board):
    api.patch(f"/api/deals/{board['c']}", json={"stage": "Proposal"})
    assert (column(api, "New"), column(api, "Proposal")) == ("ab", "cxy")


def test_editing_without_a_stage_change_keeps_the_place(api, board):
    api.patch(f"/api/deals/{board['b']}", json={"value_cents": 5, "stage": "New"})
    assert column(api, "New") == "abc"


@pytest.mark.parametrize("before", ["a", "x"])
def test_a_place_that_no_longer_exists_is_refused(api, board, before):
    """The card below has moved to another column, or is the card itself."""
    stage = "Proposal" if before == "a" else "New"
    response = move(api, board, "a", stage, before)
    assert response.status_code == 422
    assert "Refresh" in response.json()["message"]
    assert (column(api, "New"), column(api, "Proposal")) == ("abc", "xy")
