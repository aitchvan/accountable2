"""Every rule about stages. The deal form, the deal's page and the board all come through here.

Codes such as D3 are requirements in docs/spec.md.
"""

from sqlalchemy import Connection

from backend import clock
from backend.db import queries
from backend.db.schema import CLOSED_STAGES, contacts, deals, organizations, stage_changes
from backend.errors import Invalid, NotFound

USUAL_PROBABILITY = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


def is_closed(stage: str) -> bool:
    return stage in CLOSED_STAGES


def create_deal(conn: Connection, typed: dict) -> int:
    _check_links(conn, typed)
    stage = typed.get("stage", "New")
    deal = {"value_cents": 0, "close_date": None} | typed | _enter_stage(stage, typed)
    _check_close_date(deal)
    column = queries.column_order(conn, stage)
    deal_id = queries.add(conn, deals, deal | {"position": 0})
    queries.set_column_order(conn, [deal_id, *column])
    if stage == "Won":
        _win(conn, deal.get("contact_id"))
    return deal_id


def update_deal(conn: Connection, deal_id: int, typed: dict) -> None:
    old = _get_deal(conn, deal_id)
    _check_links(conn, typed)
    stage = typed.get("stage", old["stage"])
    if stage != old["stage"]:
        # L6: a deal whose stage changes away from the board goes to the top of its new column.
        top = next(iter(queries.column_order(conn, stage)), None)
        _change_stage(conn, old, stage, typed, before_id=top)
        return
    changes = dict(typed)
    if is_closed(stage):
        changes["probability"] = USUAL_PROBABILITY[stage]
    _check_close_date(old | changes)
    queries.change(conn, deals, deal_id, changes)


def move_deal(conn: Connection, deal_id: int, stage: str, before_id: int | None) -> None:
    """Puts a card above `before_id` in a column, or at the bottom."""
    old = _get_deal(conn, deal_id)
    if stage != old["stage"]:
        _change_stage(conn, old, stage, {}, before_id)
    else:
        _place(conn, deal_id, stage, before_id)


def _get_deal(conn: Connection, deal_id: int) -> dict:
    deal = queries.get(conn, deals, deal_id)
    if deal is None:
        raise NotFound("deal")
    return deal


def _check_links(conn: Connection, values: dict) -> None:
    if values.get("organization_id") and not queries.exists(conn, organizations, values["organization_id"]):
        raise Invalid("organization_id", "This organization no longer exists. Choose another.")
    if values.get("contact_id") and not queries.exists(conn, contacts, values["contact_id"]):
        raise Invalid("contact_id", "This contact no longer exists. Choose another.")


def _check_close_date(deal: dict) -> None:
    """D3: a closed deal has a close date, and it isn't in the future."""
    if not is_closed(deal["stage"]):
        return
    if deal["close_date"] is None:
        raise Invalid("close_date", "A closed deal needs a close date.")
    if deal["close_date"] > clock.today():
        raise Invalid("close_date", "A closed deal's date can't be in the future.")


def _enter_stage(stage: str, typed: dict) -> dict:
    """What a deal gets on reaching a stage. What the user typed wins, within D2 and D3."""
    values = {"stage": stage, "probability": USUAL_PROBABILITY[stage]}
    if not is_closed(stage):
        values["probability"] = typed.get("probability", values["probability"])
    elif typed.get("close_date") is None:
        values["close_date"] = clock.today()
    return values


def _change_stage(conn: Connection, old: dict, stage: str, typed: dict, before_id: int | None) -> None:
    changes = typed | _enter_stage(stage, typed)
    deal = old | changes
    _check_close_date(deal)
    queries.change(conn, deals, old["id"], changes)
    _place(conn, old["id"], stage, before_id)
    queries.add(
        conn,
        stage_changes,
        {"deal_id": old["id"], "from_stage": old["stage"], "to_stage": stage, "changed_at": clock.now()},
    )
    if stage == "Won":
        _win(conn, deal["contact_id"])


def _place(conn: Connection, deal_id: int, stage: str, before_id: int | None) -> None:
    column = [other for other in queries.column_order(conn, stage) if other != deal_id]
    if before_id is None:
        column.append(deal_id)
    elif before_id in column:
        column.insert(column.index(before_id), deal_id)
    else:
        raise Invalid("before_id", "The board has changed. Refresh the page, then try again.")
    queries.set_column_order(conn, column)


def _win(conn: Connection, contact_id: int | None) -> None:
    """D4: winning a deal makes its main contact a customer."""
    if contact_id is not None:
        queries.change(conn, contacts, contact_id, {"status": "Customer"})
