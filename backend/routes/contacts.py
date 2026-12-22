from fastapi import APIRouter

from backend.routes.common import CurrentUser, Db, PathId
from backend.schemas import ContactDetail, ContactInput, ContactOut, ContactPatch, DeleteImpact, TimelineEntry
from backend.services import activities, records

router = APIRouter(prefix="/api/contacts")


@router.get("")
def list_all(db: Db) -> list[ContactOut]:
    with db.read() as conn:
        return [ContactOut.model_validate(row) for row in records.list_contacts(conn)]


@router.post("", status_code=201)
def create(db: Db, user: CurrentUser, body: ContactInput) -> ContactDetail:
    with db.write() as conn:
        return ContactDetail.model_validate(
            records.get_contact(conn, records.create_contact(conn, body.values(), user))
        )


@router.get("/{record_id}")
def get(db: Db, record_id: PathId) -> ContactDetail:
    with db.read() as conn:
        return ContactDetail.model_validate(records.get_contact(conn, record_id))


@router.patch("/{record_id}")
def update(db: Db, user: CurrentUser, record_id: PathId, body: ContactPatch) -> ContactDetail:
    with db.write() as conn:
        records.update_contact(conn, record_id, body.values(), user)
        return ContactDetail.model_validate(records.get_contact(conn, record_id))


@router.delete("/{record_id}", status_code=204)
def delete(db: Db, record_id: PathId) -> None:
    with db.write() as conn:
        records.delete_record(conn, "contact", record_id)


@router.get("/{record_id}/delete-impact")
def delete_impact(db: Db, record_id: PathId) -> DeleteImpact:
    with db.read() as conn:
        return DeleteImpact.model_validate(records.delete_impact(conn, "contact", record_id))


@router.get("/{record_id}/timeline")
def timeline(db: Db, record_id: PathId) -> list[TimelineEntry]:
    with db.read() as conn:
        return [TimelineEntry.model_validate(row) for row in activities.contact_timeline(conn, record_id)]
