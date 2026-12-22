from fastapi import APIRouter

from backend.routes.common import CurrentUser, Db, PathId
from backend.schemas import DealInput, DealOut, DealPatch, DeleteImpact, MoveInput, TimelineEntry
from backend.services import activities, records, stages

router = APIRouter(prefix="/api/deals")


@router.get("")
def list_all(db: Db) -> list[DealOut]:
    with db.read() as conn:
        return [DealOut.model_validate(row) for row in records.list_deals(conn)]


@router.post("", status_code=201)
def create(db: Db, user: CurrentUser, body: DealInput) -> DealOut:
    with db.write() as conn:
        return DealOut.model_validate(records.get_deal(conn, stages.create_deal(conn, body.values(), user)))


@router.get("/{record_id}")
def get(db: Db, record_id: PathId) -> DealOut:
    with db.read() as conn:
        return DealOut.model_validate(records.get_deal(conn, record_id))


@router.patch("/{record_id}")
def update(db: Db, user: CurrentUser, record_id: PathId, body: DealPatch) -> DealOut:
    with db.write() as conn:
        stages.update_deal(conn, record_id, body.values(), user)
        return DealOut.model_validate(records.get_deal(conn, record_id))


@router.delete("/{record_id}", status_code=204)
def delete(db: Db, record_id: PathId) -> None:
    with db.write() as conn:
        records.delete_record(conn, "deal", record_id)


@router.get("/{record_id}/delete-impact")
def delete_impact(db: Db, record_id: PathId) -> DeleteImpact:
    with db.read() as conn:
        return DeleteImpact.model_validate(records.delete_impact(conn, "deal", record_id))


@router.post("/{record_id}/move")
def move(db: Db, user: CurrentUser, record_id: PathId, body: MoveInput) -> DealOut:
    with db.write() as conn:
        stages.move_deal(conn, record_id, body.stage, body.before_id, user)
        return DealOut.model_validate(records.get_deal(conn, record_id))


@router.get("/{record_id}/timeline")
def timeline(db: Db, record_id: PathId) -> list[TimelineEntry]:
    with db.read() as conn:
        return [TimelineEntry.model_validate(row) for row in activities.deal_timeline(conn, record_id)]
