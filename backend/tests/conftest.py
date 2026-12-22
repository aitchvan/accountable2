import shutil
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event

from backend import clock
from backend.auth.fake_sign_in import TEST_TOKEN
from backend.db.connection import Database, sqlite_url
from backend.main import create_app
from backend.seed import reset, set_up_if_new

NOW = datetime(2026, 12, 21, 14, 0)


@event.listens_for(Engine, "connect")
def _skip_waiting_for_the_disk(connection, _record):
    """The tests' databases are thrown away, so they needn't survive a power cut. Nothing else about them changes."""
    connection.execute("pragma synchronous = off")
    connection.execute("pragma journal_mode = memory")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """A unit test must take under a second (docs/specs/testing.md). Only the test itself is timed, not the setup
    that's shared, so the first test to need the database template isn't blamed for building it. Measuring coverage slows every test several times over, so that run isn't timed:
    scripts/test.mjs runs the tests again without it, and every test is timed then."""
    outcome = yield
    report = outcome.get_result()
    measuring_coverage = item.config.pluginmanager.hasplugin("_cov")
    if not measuring_coverage and report.when == "call" and report.passed and report.duration >= 1:
        report.outcome = "failed"
        report.longrepr = f"Took {report.duration:.2f} seconds. Unit tests must each take under one second."


@pytest.fixture(autouse=True)
def fixed_time():
    clock.set_now(NOW)
    yield
    clock.set_now(None)


@pytest.fixture(autouse=True)
def test_sign_in(monkeypatch):
    """Tests use the test account, so no test calls Supabase. The app refuses this switch with a live database."""
    monkeypatch.setenv("ACCOUNTABLE_TEST_AUTH", "1")


@pytest.fixture(scope="session", autouse=True)
def empty_database(tmp_path_factory):
    """Creating the tables is slow, so it's done once and copied for each test. It's made in setup, before any test is
    timed, so the first migration in each test process isn't charged to a test."""
    path = tmp_path_factory.mktemp("template") / "empty.db"
    database = Database(sqlite_url(path))
    reset(database, empty=True)
    database.close()
    return path


@pytest.fixture(scope="session")
def filled_database(tmp_path_factory):
    """A database filled with the sample data as a first start fills it, made once and copied."""
    path = tmp_path_factory.mktemp("template") / "filled.db"
    clock.set_now(NOW)
    database = Database(sqlite_url(path))
    set_up_if_new(database)
    database.close()
    clock.set_now(None)
    return path


@pytest.fixture
def database_path(tmp_path, empty_database):
    return shutil.copy(empty_database, tmp_path / "test.db")


@pytest.fixture
def filled_path(tmp_path, filled_database):
    return shutil.copy(filled_database, tmp_path / "filled.db")


@pytest.fixture
def db(database_path):
    database = Database(sqlite_url(database_path))
    yield database
    database.close()


@pytest.fixture
def api(database_path):
    """Signed in as the test account."""
    app = create_app(database_path)
    with TestClient(app, base_url="http://127.0.0.1", headers={"Authorization": f"Bearer {TEST_TOKEN}"}) as client:
        yield client
    app.state.db.close()


@pytest.fixture
def signed_out(database_path):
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
