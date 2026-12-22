"""Connections to the database. SQLite (tests and the local seed file) or Postgres (Supabase), with the same rules."""

import sqlite3
import threading
from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import Connection, Engine, create_engine, event

from backend.config import is_sqlite
from backend.db.migrate import upgrade

# How long to wait for another program, such as a seed command, to finish writing.
WAIT_SECONDS = 15


def sqlite_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


def _driver_url(url: str) -> str:
    """Supabase gives plain postgresql:// addresses; the psycopg driver is named in the address."""
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url.removeprefix("postgres://")
    return url


def _turn_on_foreign_keys(connection: sqlite3.Connection, _record) -> None:
    # SQLite checks foreign keys only when told to, for each connection. Postgres always checks them.
    connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)


class Database:
    def __init__(self, url: str):
        self.url = url
        if is_sqlite(url):
            Path(url.removeprefix("sqlite:///")).parent.mkdir(parents=True, exist_ok=True)
            self.engine: Engine = create_engine(url, connect_args={"timeout": WAIT_SECONDS})
            event.listen(self.engine, "connect", _turn_on_foreign_keys)
        else:
            self.engine = create_engine(_driver_url(url), pool_pre_ping=True)
        upgrade(self.engine)
        self._write_lock = threading.Lock()

    @contextmanager
    def read(self) -> Generator[Connection]:
        with self.engine.connect() as connection:
            yield connection

    @contextmanager
    def write(self) -> Generator[Connection]:
        """One transaction, saved when the block ends or undone if it fails.

        Writes take turns, so one that reads before it writes can't act on old card positions.
        """
        with self._write_lock, self.engine.begin() as connection:
            yield connection

    def close(self) -> None:
        self.engine.dispose()
