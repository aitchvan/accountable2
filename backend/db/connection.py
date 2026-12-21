"""Connections to the database, with foreign keys turned on for every one."""

import sqlite3
import threading
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import Connection, Engine, create_engine, event

from backend.db.schema import metadata

# How long to wait for another program, such as a seed command, to finish writing.
WAIT_SECONDS = 15


def _turn_on_foreign_keys(connection: sqlite3.Connection, _record) -> None:
    connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)


class Database:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.engine: Engine = create_engine(
            f"sqlite:///{path.as_posix()}", connect_args={"timeout": WAIT_SECONDS}
        )
        event.listen(self.engine, "connect", _turn_on_foreign_keys)
        metadata.create_all(self.engine)
        self._write_lock = threading.Lock()

    @contextmanager
    def read(self) -> Iterator[Connection]:
        with self.engine.connect() as connection:
            yield connection

    @contextmanager
    def write(self) -> Iterator[Connection]:
        """One transaction, saved when the block ends or undone if it fails.

        Writes take turns, so one that reads before it writes can't act on old card positions.
        """
        with self._write_lock, self.engine.begin() as connection:
            yield connection

    def close(self) -> None:
        self.engine.dispose()
