from fastapi import APIRouter

from backend.routes.common import CurrentUser, Db, PathId
from backend.schemas import DeleteImpact, OrganizationDetail, OrganizationInput, OrganizationOut, OrganizationPatch
from backend.services import records

router = APIRouter(prefix="/api/organizations")


@router.get("")
def list_all(db: Db) -> list[OrganizationOut]:
    with db.read() as conn:
        return [OrganizationOut.model_validate(row) for row in records.list_organizations(conn)]


@router.post("", status_code=201)
def create(db: Db, user: CurrentUser, body: OrganizationInput) -> OrganizationDetail:
    with db.write() as conn:
        return OrganizationDetail.model_validate(
            records.get_organization(conn, records.create_organization(conn, body.values(), user))
        )


@router.get("/{record_id}")
def get(db: Db, record_id: PathId) -> OrganizationDetail:
    with db.read() as conn:
        return OrganizationDetail.model_validate(records.get_organization(conn, record_id))


@router.patch("/{record_id}")
def update(db: Db, user: CurrentUser, record_id: PathId, body: OrganizationPatch) -> OrganizationDetail:
    with db.write() as conn:
        records.update_organization(conn, record_id, body.values(), user)
        return OrganizationDetail.model_validate(records.get_organization(conn, record_id))


@router.delete("/{record_id}", status_code=204)
def delete(db: Db, record_id: PathId) -> None:
    with db.write() as conn:
        records.delete_record(conn, "organization", record_id)


@router.get("/{record_id}/delete-impact")
def delete_impact(db: Db, record_id: PathId) -> DeleteImpact:
    with db.read() as conn:
        return DeleteImpact.model_validate(records.delete_impact(conn, "organization", record_id))
