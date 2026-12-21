"""The API. Run it with `python -m backend.main`, or with `npm run dev` for the whole app."""

from pathlib import Path

import uvicorn
from fastapi import FastAPI
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend import config
from backend.db.connection import Database
from backend.errors import add_error_handlers
from backend.routes import activities, contacts, dashboard, deals, organizations
from backend.seed import set_up_if_new


def create_app(database_path: Path | None = None) -> FastAPI:
    app = FastAPI(title="Accountable", docs_url="/api/docs", openapi_url="/api/openapi.json")
    app.state.db = Database(database_path or config.database_path())
    set_up_if_new(app.state.db)
    # There's no sign-in, so only pages on this computer may use the API.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    add_error_handlers(app)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    for routes in (organizations, contacts, deals, activities, dashboard):
        app.include_router(routes.router)
    return app


if __name__ == "__main__":
    uvicorn.run(create_app(), host="127.0.0.1", port=config.api_port(), log_level="warning")
