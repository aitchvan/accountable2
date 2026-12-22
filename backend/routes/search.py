from typing import Annotated

from fastapi import APIRouter, Query

from backend.routes.common import Db
from backend.search_schemas import SearchOut
from backend.services import search

router = APIRouter(prefix="/api/search")

# Longer than any name the app accepts, so a longer search can't match anything anyway.
MAX_SEARCH = 200


@router.get("")
def find(db: Db, q: Annotated[str, Query(max_length=MAX_SEARCH)] = "") -> SearchOut:
    with db.read() as conn:
        return search.find(conn, q)
