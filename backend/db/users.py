"""Queries for the users table. The services decide when to call them."""

from sqlalchemy import Connection, select, update

from backend.db.schema import users


def get_user(conn: Connection, user_id: str) -> dict | None:
    row = conn.execute(select(users).where(users.c.id == user_id)).mappings().first()
    return dict(row) if row else None


def save_user(conn: Connection, user_id: str, email: str, display_name: str | None) -> None:
    """Adds the person, or updates their name and email. Callers check first, so this writes only when needed."""
    values = {"email": email, "display_name": display_name}
    if get_user(conn, user_id) is None:
        conn.execute(users.insert().values(id=user_id, **values))
    else:
        conn.execute(update(users).where(users.c.id == user_id).values(**values))
