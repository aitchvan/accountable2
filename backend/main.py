"""The API. Run it with `python -m backend.main`, or with `npm run dev` for the whole app."""

from pathlib import Path

import uvicorn
from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse

from backend import config
from backend.auth.session import current_user, verifier
from backend.auth.sign_up import check_sign_up_is_closed
from backend.db.connection import Database, sqlite_url
from backend.errors import add_error_handlers
from backend.routes import activities, contacts, dashboard, deals, organizations, search
from backend.seed import set_up_if_new

FRONTEND = config.ROOT / "frontend" / "dist"


def create_app(database: str | Path | None = None, frontend: Path | None = FRONTEND) -> FastAPI:
    """`database` is a SQLAlchemy address, or a path to a SQLite file. Without it, DATABASE_URL is used.
    `frontend` is the built app to serve, if it has been built."""
    # The API doesn't publish its reference: a browser can't send a session with it (U1, C-API).
    app = FastAPI(title="Accountable", docs_url=None, openapi_url=None)
    if database is None:
        url = config.check_for_app()
    else:
        url = sqlite_url(database) if isinstance(database, Path) else database
    check_sign_up_is_closed()
    app.state.db = Database(url)
    app.state.verify = verifier()
    set_up_if_new(app.state.db)
    add_error_handlers(app)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    # Every route but health needs a signed-in session (U1), including routes added later.
    for routes in (organizations, contacts, deals, activities, dashboard, search):
        app.include_router(routes.router, dependencies=[Depends(current_user)])
    if frontend and (frontend / "index.html").is_file():
        serve_frontend(app, frontend)
    return app


def serve_frontend(app: FastAPI, dist: Path) -> None:
    """Serves the built app, so an address such as /deals/3 opens the app (H1). Any address that isn't a file in
    the build gets the app's page, and the app shows what it should. Addresses under /api never get the page."""
    root = dist.resolve()
    index = root / "index.html"

    @app.get("/{path:path}", include_in_schema=False)
    def page(path: str):
        if path == "api" or path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        file = (root / path).resolve()
        if file.is_file() and file.is_relative_to(root):
            return FileResponse(file)
        return FileResponse(index)


if __name__ == "__main__":
    config.load_env_file()
    host, port = config.serve_address()
    uvicorn.run(create_app(), host=host, port=port, log_level="warning")
