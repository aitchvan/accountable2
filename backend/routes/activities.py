from fastapi import APIRouter

from backend.routes.common import CurrentUser, Db, PathId
from backend.schemas import ActivityInput, ActivityPatch, TimelineEntry
from backend.services import activities

router = APIRouter(prefix="/api/activities")


@router.post("", status_code=201)
def create(db: Db, user: CurrentUser, body: ActivityInput) -> TimelineEntry:
    with db.write() as conn:
        return TimelineEntry.model_validate(activities.create_activity(conn, body.values(), user))


@router.patch("/{record_id}")
def update(db: Db, user: CurrentUser, record_id: PathId, body: ActivityPatch) -> TimelineEntry:
    with db.write() as conn:
        return TimelineEntry.model_validate(activities.update_activity(conn, record_id, body.values(), user))


@router.delete("/{record_id}", status_code=204)
def delete(db: Db, record_id: PathId) -> None:
    with db.write() as conn:
        activities.delete_activity(conn, record_id)
