import shutil
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from backend import clock
from backend.db.connection import Database
from backend.main import create_app
from backend.seed import reset

NOW = datetime(2026, 12, 21, 14, 0)


@pytest.fixture(autouse=True)
def fixed_time():
    clock.set_now(NOW)
    yield
    clock.set_now(None)


@pytest.fixture(scope="session")
def empty_database(tmp_path_factory):
    """Creating the tables is slow, so it's done once and copied for each test."""
    path = tmp_path_factory.mktemp("template") / "empty.db"
    database = Database(path)
    reset(database, empty=True)
    database.close()
    return path


@pytest.fixture
def database_path(tmp_path, empty_database):
    return shutil.copy(empty_database, tmp_path / "test.db")


@pytest.fixture
def db(database_path):
    database = Database(database_path)
    yield database
    database.close()


@pytest.fixture
def api(database_path):
    app = create_app(database_path)
    with TestClient(app, base_url="http://127.0.0.1") as client:
        yield client
    app.state.db.close()


class Make:
    """Adds records through the API, as the app does."""

    def __init__(self, api: TestClient):
        self.api = api

    def _add(self, path: str, values: dict) -> dict:
        response = self.api.post(f"/api/{path}", json=values)
        assert response.status_code == 201, response.text
        return response.json()

    def organization(self, name="Halden Freight", **values):
        return self._add("organizations", {"name": name} | values)

    def contact(self, name="Priya Nandan", **values):
        return self._add("contacts", {"name": name} | values)

    def deal(self, name="Route planning", **values):
        return self._add("deals", {"name": name} | values)

    def activity(self, **values):
        return self._add("activities", {"type": "Note", "occurred_at": "2026-12-21T09:00:00"} | values)


@pytest.fixture
def make(api):
    return Make(api)
