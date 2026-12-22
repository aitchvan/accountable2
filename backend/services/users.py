"""The people behind each request (U9, U10). Each request records who is signed in, and writes only when a name or email changed."""

from dataclasses import dataclass

from sqlalchemy import Connection

from backend.db import users as users_db
from backend.db.connection import Database


@dataclass(frozen=True)
class Person:
    id: str
    email: str
    display_name: str | None

    @property
    def name(self) -> str:
        """U10: the display name, or the email address when there's no name."""
        return self.display_name or self.email


def record(db: Database, person: Person) -> None:
    with db.read() as conn:
        known = users_db.get_user(conn, person.id)
    if known and known["email"] == person.email and known["display_name"] == person.display_name:
        return
    with db.write() as conn:
        users_db.save_user(conn, person.id, person.email, person.display_name)


def name_of(conn: Connection, user_id: str | None) -> str | None:
    """The name to show for a person, or None for no person (sample data, U12)."""
    if user_id is None:
        return None
    row = users_db.get_user(conn, user_id)
    if row is None:
        return None
    return row["display_name"] or row["email"]
