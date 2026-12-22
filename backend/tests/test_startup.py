import shutil
import sys

import pytest
from fastapi.testclient import TestClient

from backend import config, seed
from backend.auth.fake_sign_in import TEST_TOKEN
from backend.db.connection import sqlite_url
from backend.main import create_app


@pytest.fixture
def path(tmp_path):
    # Not there yet, as on a first start.
    return tmp_path / "data" / "new.db"


def start(path):
    """Starts the app on a database, as `npm run dev` does, and signs in as the test account."""
    headers = {"Authorization": f"Bearer {TEST_TOKEN}"}
    return TestClient(create_app(path), base_url="http://127.0.0.1", headers=headers)


def stop(client):
    client.app.state.db.close()


def counts(client):
    return tuple(len(client.get(f"/api/{kind}").json()) for kind in ("organizations", "contacts", "deals"))


@pytest.fixture(autouse=True)
def _no_env_file(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "ENV_FILE", tmp_path / "no-such-file")


def seed_command(monkeypatch, capsys, path, *options) -> str:
    """Runs the seed command on the database, in-process, as `npm run seed` would, and returns what it printed."""
    monkeypatch.setenv("DATABASE_URL", sqlite_url(path))
    monkeypatch.setattr(sys, "argv", ["backend.seed", *options])
    seed.main()
    return capsys.readouterr().out


def test_a_new_database_is_filled_once(path):
    app = start(path)
    assert counts(app) == (25, 60, 50)
    stop(app)


@pytest.fixture(scope="session")
def filled_template(tmp_path_factory):
    """A database the app has already filled, made once and copied, so a restart test starts from a used file."""
    path = tmp_path_factory.mktemp("filled") / "filled.db"
    app = start(path)
    stop(app)
    return path


def test_a_restart_keeps_the_records_and_fills_nothing(tmp_path, filled_template):
    path = shutil.copy(filled_template, tmp_path / "restart.db")
    first = start(path)
    first.post("/api/organizations", json={"name": "Mine"})
    deal = first.get("/api/deals").json()[0]
    first.delete(f"/api/deals/{deal['id']}")
    before = [first.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals", "dashboard")]
    stop(first)

    again = start(path)
    assert counts(again) == (26, 60, 49)
    assert [again.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals", "dashboard")] == before
    stop(again)


def test_the_empty_seed_works_while_the_app_is_running(path, monkeypatch, capsys):
    app = start(path)
    app.post("/api/organizations", json={"name": "Mine"})

    assert "no records" in seed_command(monkeypatch, capsys, path, "--empty")
    assert counts(app) == (0, 0, 0)
    assert app.get("/api/dashboard").json()["has_records"] is False
    stop(app)


def test_the_sample_seed_works_while_the_app_is_running(path, monkeypatch, capsys):
    seed_command(monkeypatch, capsys, path, "--empty")
    app = start(path)
    app.post("/api/organizations", json={"name": "First"})
    assert counts(app) == (1, 0, 0)

    assert "sample data" in seed_command(monkeypatch, capsys, path)
    assert counts(app) == (25, 60, 50)
    stop(app)


def test_an_empty_database_stays_empty_after_a_restart(path, monkeypatch, capsys):
    seed_command(monkeypatch, capsys, path, "--empty")
    app = start(path)
    assert counts(app) == (0, 0, 0)
    stop(app)
