"""Activities, follow-ups and timelines."""

from sqlalchemy import Connection, select

from backend import clock
from backend.db import queries
from backend.db.schema import activities, contacts, deals, stage_changes
from backend.errors import Invalid, NotFound
from backend.services.users import Person


def create_activity(conn: Connection, values: dict, person: Person) -> dict:
    contact_id, deal_id = values.get("contact_id"), values.get("deal_id")
    if (contact_id is None) == (deal_id is None):
        raise Invalid("form", "Choose one contact or one deal for this activity.")
    if contact_id and not queries.exists(conn, contacts, contact_id):
        raise Invalid("form", "This contact no longer exists.")
    if deal_id and not queries.exists(conn, deals, deal_id):
        raise Invalid("form", "This deal no longer exists.")
    return _get_entry(conn, queries.add_record(conn, activities, _checked({"done": False} | values), person.id))


def update_activity(conn: Connection, activity_id: int, values: dict, person: Person) -> dict:
    old = queries.get(conn, activities, activity_id)
    if old is None:
        raise NotFound("activity")
    done = _checked(old | values)["done"]
    queries.change(conn, activities, activity_id, values | {"done": done}, person.id)
    return _get_entry(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    if not queries.exists(conn, activities, activity_id):
        raise NotFound("activity")
    queries.remove(conn, activities, activity_id)


def _checked(activity: dict) -> dict:
    if activity["occurred_at"] > clock.now():
        raise Invalid("occurred_at", "This can't be in the future. Use a follow-up date for what comes next.")
    # R3: only a follow-up can be done.
    return activity | {"done": activity["done"] and activity.get("follow_up_date") is not None}


def _get_entry(conn: Connection, activity_id: int) -> dict:
    return activity_entry(queries.activity_rows(conn, activities.c.id == activity_id)[0])


# Timelines


def activity_entry(row: dict) -> dict:
    days_overdue = 0
    if row["follow_up_date"] and not row["done"]:
        days_overdue = max(0, (clock.today() - row["follow_up_date"]).days)
    return {
        "kind": "activity",
        "id": row["id"],
        "at": row["occurred_at"],
        "contact": _link(row["contact_id"], row["contact_name"]),
        "deal": _link(row["deal_id"], row["deal_name"]),
        "type": row["type"],
        "description": row["description"],
        "follow_up_date": row["follow_up_date"],
        "done": row["done"],
        "days_overdue": days_overdue,
        "added_by": row["added_by"],
        "changed_by": row["changed_by"],
        "created_at": row["created_at"],
    }


def stage_change_entry(row: dict) -> dict:
    return {
        "kind": "stage_change",
        "id": row["id"],
        "at": row["changed_at"],
        "deal": _link(row["deal_id"], row["deal_name"]),
        "from_stage": row["from_stage"],
        "to_stage": row["to_stage"],
        "created_at": row["created_at"],
    }


def _link(record_id: int | None, name: str | None) -> dict | None:
    return {"id": record_id, "name": name} if record_id is not None else None


def newest_first(entries: list[dict]) -> list[dict]:
    return sorted(entries, key=lambda entry: (entry["at"], entry["created_at"], entry["id"]), reverse=True)


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    if not queries.exists(conn, deals, deal_id):
        raise NotFound("deal")
    return _timeline(conn, activities.c.deal_id == deal_id, stage_changes.c.deal_id == deal_id)


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """A3: includes the deals where they're the main contact now."""
    if not queries.exists(conn, contacts, contact_id):
        raise NotFound("contact")
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return _timeline(
        conn,
        (activities.c.contact_id == contact_id) | activities.c.deal_id.in_(their_deals),
        stage_changes.c.deal_id.in_(their_deals),
    )


def _timeline(conn: Connection, which_activities, which_changes) -> list[dict]:
    return newest_first(
        [activity_entry(row) for row in queries.activity_rows(conn, which_activities)]
        + [stage_change_entry(row) for row in queries.stage_change_rows(conn, which_changes)]
    )
