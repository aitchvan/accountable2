from fastapi import APIRouter

from backend.routes.common import Db
from backend.schemas import DashboardOut
from backend.services import dashboard

router = APIRouter(prefix="/api/dashboard")


@router.get("")
def get(db: Db) -> DashboardOut:
    with db.read() as conn:
        return DashboardOut.model_validate(dashboard.get_dashboard(conn))
