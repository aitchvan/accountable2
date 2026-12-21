"""All database access. Nothing here knows the rules, which are in backend/services."""

from collections.abc import Iterable

from sqlalchemy import Connection, Table, bindparam, func, insert, select, update

from backend import clock
from backend.db.schema import OPEN_STAGES, activities, app_meta, contacts, deals, organizations, stage_changes


def _rows(conn: Connection, query) -> list[dict]:
    return [dict(row) for row in conn.execute(query).mappings()]


# Any table


def exists(conn: Connection, table: Table, record_id: int) -> bool:
    return conn.scalar(select(table.c.id).where(table.c.id == record_id)) is not None


def get(conn: Connection, table: Table, record_id: int) -> dict | None:
    return next(iter(_rows(conn, select(table).where(table.c.id == record_id))), None)


def add(conn: Connection, table: Table, values: dict) -> int:
    row = {"created_at": clock.now()} | values
    return conn.execute(insert(table).values(**row).returning(table.c.id)).scalar_one()


def change(conn: Connection, table: Table, record_id: int, values: dict) -> None:
    if values:
        conn.execute(update(table).where(table.c.id == record_id).values(**values))


def remove(conn: Connection, table: Table, record_id: int) -> None:
    conn.execute(table.delete().where(table.c.id == record_id))


def count(conn: Connection, table: Table, *conditions) -> int:
    return conn.execute(select(func.count()).select_from(table).where(*conditions)).scalar_one()


def clear(conn: Connection) -> None:
    for table in (stage_changes, activities, deals, contacts, organizations, app_meta):
        conn.execute(table.delete())


# Organizations


def organization_rows(conn: Connection, *conditions) -> list[dict]:
    people = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("open_deal_count"),
            func.sum(deals.c.value_cents).label("open_value_cents"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(people.c.contact_count, 0).label("contact_count"),
            func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.open_value_cents, 0).label("open_value_cents"),
        )
        .outerjoin(people, people.c.organization_id == organizations.c.id)
        .outerjoin(open_deals, open_deals.c.organization_id == organizations.c.id)
        .where(*conditions)
        .order_by(organizations.c.name, organizations.c.id)
    )
    return _rows(conn, query)


# Contacts


def contact_rows(conn: Connection, *conditions) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
        .where(*conditions)
        .order_by(contacts.c.name, contacts.c.id)
    )
    return _rows(conn, query)


# Deals


def deal_rows(conn: Connection, *conditions) -> list[dict]:
    query = (
        select(deals, organizations.c.name.label("organization_name"), contacts.c.name.label("contact_name"))
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.contact_id)
        .where(*conditions)
        .order_by(deals.c.position, deals.c.id)
    )
    return _rows(conn, query)


def column_order(conn: Connection, stage: str) -> list[int]:
    """The deals in a pipeline column, from the top."""
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return list(conn.scalars(query))


def set_column_order(conn: Connection, deal_ids: Iterable[int]) -> None:
    places = [{"deal_id": deal_id, "place": place} for place, deal_id in enumerate(deal_ids)]
    query = update(deals).where(deals.c.id == bindparam("deal_id")).values(position=bindparam("place"))
    if places:
        conn.execute(query, places)


# Activities and stage changes


def activity_rows(conn: Connection, *conditions, limit: int | None = None) -> list[dict]:
    query = (
        select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
        .where(*conditions)
        .order_by(activities.c.occurred_at.desc(), activities.c.created_at.desc(), activities.c.id.desc())
        .limit(limit)
    )
    return _rows(conn, query)


def stage_change_rows(conn: Connection, *conditions, limit: int | None = None) -> list[dict]:
    query = (
        select(stage_changes, deals.c.name.label("deal_name"))
        .join(deals, deals.c.id == stage_changes.c.deal_id)
        .where(*conditions)
        .order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc())
        .limit(limit)
    )
    return _rows(conn, query)


def stages_lost_from(conn: Connection) -> dict[int, str]:
    """For each deal that was moved to Lost, the stage it was in just before."""
    query = (
        select(stage_changes.c.deal_id, stage_changes.c.from_stage)
        .where(stage_changes.c.to_stage == "Lost")
        .order_by(stage_changes.c.changed_at, stage_changes.c.id)
    )
    return {row.deal_id: row.from_stage for row in conn.execute(query)}


# App information


def get_meta(conn: Connection, key: str) -> str | None:
    return conn.scalar(select(app_meta.c.value).where(app_meta.c.key == key))
