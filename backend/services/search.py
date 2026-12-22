"""Searches the names of organizations, contacts and deals (F1 to F4)."""

from sqlalchemy import Connection

from backend.db import search
from backend.db.schema import contacts, deals, organizations
from backend.search_schemas import SearchOut


def find(conn: Connection, term: str) -> SearchOut:
    """An empty search finds nothing, and the box shows no results (F1)."""
    term = term.strip()
    if not term:
        return SearchOut.model_validate(
            {kind: {"total": 0, "items": []} for kind in ("organizations", "contacts", "deals")}
        )
    return SearchOut.model_validate(
        {
            "organizations": {
                "total": search.total(conn, organizations, term),
                "items": search.organizations_named(conn, term),
            },
            "contacts": {"total": search.total(conn, contacts, term), "items": search.contacts_named(conn, term)},
            "deals": {"total": search.total(conn, deals, term), "items": search.deals_named(conn, term)},
        }
    )
