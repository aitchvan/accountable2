"""Name searches for the top bar (F1 to F3). Both sides are lowered with lower(), and what the user types is escaped,
so % and _ match only themselves. lower() folds ASCII letters on SQLite but also accented ones on Postgres: see the known gap in docs/specs/search.md."""

from sqlalchemy import Column, Connection, Select, func, select

from backend.db.schema import contacts, deals, organizations

# The most results shown for each kind. The total is still counted, so the page can say how many there are.
SHOWN = 25


def _contains(column: Column, term: str):
    return func.lower(column).contains(term.lower(), autoescape=True)


def total(conn: Connection, table, term: str) -> int:
    return conn.scalar(select(func.count()).select_from(table).where(_contains(table.c.name, term))) or 0


def _shown(conn: Connection, query: Select, table, term: str) -> list[dict]:
    query = query.where(_contains(table.c.name, term)).order_by(table.c.name, table.c.id).limit(SHOWN)
    return [dict(row) for row in conn.execute(query).mappings()]


def organizations_named(conn: Connection, term: str) -> list[dict]:
    query = select(organizations.c.id, organizations.c.name)
    return _shown(conn, query, organizations, term)


def contacts_named(conn: Connection, term: str) -> list[dict]:
    query = select(
        contacts.c.id,
        contacts.c.name,
        organizations.c.name.label("organization_name"),
    ).outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
    return _shown(conn, query, contacts, term)


def deals_named(conn: Connection, term: str) -> list[dict]:
    query = select(
        deals.c.id,
        deals.c.name,
        organizations.c.name.label("organization_name"),
    ).outerjoin(organizations, organizations.c.id == deals.c.organization_id)
    return _shown(conn, query, deals, term)
