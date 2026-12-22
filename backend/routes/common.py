from typing import Annotated

from fastapi import Depends, Path, Request

from backend.auth.session import CurrentUser
from backend.db.connection import Database


def _database(request: Request) -> Database:
    return request.app.state.db


Db = Annotated[Database, Depends(_database)]
# The largest number SQLite can hold.
PathId = Annotated[int, Path(ge=1, le=2**63 - 1)]

__all__ = ["CurrentUser", "Db", "PathId"]
