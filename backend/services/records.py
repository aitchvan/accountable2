"""Organizations, contacts and deals: reading, saving and deleting."""

from sqlalchemy import Connection

from backend import clock
from backend.db import queries
from backend.db.schema import activities, contacts, deals, organizations, stage_changes
from backend.errors import Invalid, NotFound
from backend.services.stages import is_closed
from backend.services.users import Person

# Organizations


def list_organizations(conn: Connection) -> list[dict]:
    return queries.organization_rows(conn)


def get_organization(conn: Connection, organization_id: int) -> dict:
    rows = queries.organization_rows(conn, organizations.c.id == organization_id)
    if not rows:
        raise NotFound("organization")
    return rows[0] | {
        "contacts": queries.contact_rows(conn, contacts.c.organization_id == organization_id),
        "deals": list_deals(conn, deals.c.organization_id == organization_id),
    }


def create_organization(conn: Connection, values: dict, person: Person) -> int:
    return queries.add_record(conn, organizations, values, person.id)


def update_organization(conn: Connection, organization_id: int, values: dict, person: Person) -> None:
    _must_exist(conn, "organization", organization_id)
    queries.change(conn, organizations, organization_id, values, person.id)


# Contacts


def list_contacts(conn: Connection) -> list[dict]:
    return queries.contact_rows(conn)


def get_contact(conn: Connection, contact_id: int) -> dict:
    rows = queries.contact_rows(conn, contacts.c.id == contact_id)
    if not rows:
        raise NotFound("contact")
    return rows[0] | {"deals": list_deals(conn, deals.c.contact_id == contact_id)}


def create_contact(conn: Connection, values: dict, person: Person) -> int:
    _check_organization(conn, values)
    return queries.add_record(conn, contacts, {"status": "Lead"} | values, person.id)


def update_contact(conn: Connection, contact_id: int, values: dict, person: Person) -> None:
    _must_exist(conn, "contact", contact_id)
    _check_organization(conn, values)
    queries.change(conn, contacts, contact_id, values, person.id)


def _check_organization(conn: Connection, values: dict) -> None:
    if values.get("organization_id") and not queries.exists(conn, organizations, values["organization_id"]):
        raise Invalid("organization_id", "This organization no longer exists. Choose another.")


# Deals. Adding and changing them is in stages.py, because the stage rules apply.


def list_deals(conn: Connection, *conditions) -> list[dict]:
    return [_describe(row) for row in queries.deal_rows(conn, *conditions)]


def get_deal(conn: Connection, deal_id: int) -> dict:
    rows = list_deals(conn, deals.c.id == deal_id)
    if not rows:
        raise NotFound("deal")
    return rows[0]


def _describe(deal: dict) -> dict:
    """D8: a deal is late when it's open and its close date is before today."""
    days_late = 0
    if deal["close_date"] and not is_closed(deal["stage"]):
        days_late = max(0, (clock.today() - deal["close_date"]).days)
    return deal | {
        "expected_cents": deal["value_cents"] * deal["probability"] / 100,
        "is_late": days_late > 0,
        "days_late": days_late,
    }


# Deleting. The database clears links to the record, and deletes what belongs only to it.

_TABLES = {"organization": organizations, "contact": contacts, "deal": deals}
_LINKED = {
    "organization": {"contacts": contacts.c.organization_id, "deals": deals.c.organization_id},
    "contact": {"deals": deals.c.contact_id, "activities": activities.c.contact_id},
    "deal": {"activities": activities.c.deal_id, "stage_changes": stage_changes.c.deal_id},
}


def delete_record(conn: Connection, kind: str, record_id: int) -> None:
    _must_exist(conn, kind, record_id)
    queries.remove(conn, _TABLES[kind], record_id)


def delete_impact(conn: Connection, kind: str, record_id: int) -> dict[str, int]:
    _must_exist(conn, kind, record_id)
    return {name: queries.count(conn, link.table, link == record_id) for name, link in _LINKED[kind].items()}


def _must_exist(conn: Connection, kind: str, record_id: int) -> None:
    if not queries.exists(conn, _TABLES[kind], record_id):
        raise NotFound(kind)
