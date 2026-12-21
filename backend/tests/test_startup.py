import subprocess
import sys

import pytest
from fastapi.testclient import TestClient

from backend.config import ROOT
from backend.main import create_app


@pytest.fixture
def path(tmp_path):
    # Not there yet, as on a first start.
    return tmp_path / "data" / "new.db"


def start(path):
    """Starts the app on a database, as `npm run dev` does."""
    return TestClient(create_app(path), base_url="http://127.0.0.1")


def stop(client):
    client.app.state.db.close()


def counts(client):
    return tuple(len(client.get(f"/api/{kind}").json()) for kind in ("organizations", "contacts", "deals"))


def seed(path, *options):
    command = [sys.executable, "-m", "backend.seed", *options]
    result = subprocess.run(command, check=False, cwd=ROOT, env=_environment(path), capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    return result.stdout


def _environment(path):
    import os

    return os.environ | {"ACCOUNTABLE_DB": str(path)}


def test_a_new_database_is_filled_once(path):
    first = start(path)
    assert counts(first) == (25, 60, 50)
    first.post("/api/organizations", json={"name": "Mine"})
    deal = first.get("/api/deals").json()[0]
    first.delete(f"/api/deals/{deal['id']}")
    before = [first.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals", "dashboard")]
    stop(first)

    again = start(path)
    assert counts(again) == (26, 60, 49)
    assert [again.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals", "dashboard")] == before
    stop(again)


def test_both_seed_commands_work_while_the_app_is_running(path):
    app = start(path)
    app.post("/api/organizations", json={"name": "Mine"})

    assert "no records" in seed(path, "--empty")
    assert counts(app) == (0, 0, 0)
    assert app.get("/api/dashboard").json()["has_records"] is False
    app.post("/api/organizations", json={"name": "First"})
    stop(app)

    again = start(path)
    assert counts(again) == (1, 0, 0)
    assert "sample data" in seed(path)
    assert counts(again) == (25, 60, 50)
    stop(again)


def test_an_empty_database_stays_empty_after_a_restart(path):
    seed(path, "--empty")
    app = start(path)
    assert counts(app) == (0, 0, 0)
    stop(app)
