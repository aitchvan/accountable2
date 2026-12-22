"""Filling the database: once when it's new, or again with the two seed commands.

`npm run seed` replaces everything with the sample data.
`npm run seed:empty` replaces everything with nothing.
"""

import argparse

from sqlalchemy import Connection

from backend import clock, config, sample_data
from backend.db import queries
from backend.db.connection import Database
from backend.db.schema import app_meta

# Its presence says the database has been set up, which is how an empty one stays empty.
SET_UP = "set_up"


def set_up_if_new(db: Database) -> None:
    with db.write() as conn:
        if queries.get_meta(conn, SET_UP) is None:
            fill(conn, empty=False)


def reset(db: Database, empty: bool) -> None:
    """Clears the tables instead of deleting the file, which Windows won't do while the app has it open."""
    with db.write() as conn:
        queries.clear(conn)
        fill(conn, empty)


def fill(conn: Connection, empty: bool) -> None:
    if not empty:
        sample_data.load(conn)
    queries.add(conn, app_meta, {"key": SET_UP, "value": clock.now().isoformat()})


def main() -> None:
    parser = argparse.ArgumentParser(description="Erase everything in Accountable, then start again.")
    parser.add_argument("--empty", action="store_true", help="start with no records instead of the sample data")
    empty = parser.parse_args().empty
    config.load_env_file()
    try:
        url = config.database_url()
    except config.SettingsError as error:
        raise SystemExit(str(error)) from None
    # Shared data is changed only through the app, so the seed commands never reach a live database.
    if not config.is_sqlite(url):
        raise SystemExit(
            "The seed commands only change a local SQLite file, and DATABASE_URL points at another database. "
            "Nothing was changed. Change shared data in Accountable itself. To seed a local file, run the "
            "command with DATABASE_URL=sqlite:///data/accountable.db set."
        )
    db = Database(url)
    reset(db, empty)
    db.close()
    print(f"Accountable now has {'no records' if empty else 'the sample data'}. Refresh the page if it's open.")


if __name__ == "__main__":
    main()
