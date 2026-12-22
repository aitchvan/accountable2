"""The seed commands: they refuse a live database with a plain message, and still work on a local SQLite file.
Run in-process (the command-line entry is run by `npm run seed` in the end-to-end tests), so each test stays under a second."""

import sys

import pytest

from backend import config, seed
from backend.db.connection import sqlite_url

# A fake host: the refusal happens before any connection, so none is made.
SUPABASE = "postgresql://postgres.abc:secret@aws-0-eu.pooler.supabase.com:5432/postgres"


@pytest.fixture
def run_seed(monkeypatch, tmp_path):
    """Runs the seed command against a database address, as if typed on the command line."""

    def run(url: str, *options: str) -> None:
        monkeypatch.setenv("DATABASE_URL", url)
        monkeypatch.setattr(config, "ENV_FILE", tmp_path / "no-such-file")
        monkeypatch.setattr(sys, "argv", ["backend.seed", *options])
        seed.main()

    return run


@pytest.mark.parametrize("options", [(), ("--empty",)])
def test_the_seed_refuses_a_live_database_and_says_so(run_seed, options):
    with pytest.raises(SystemExit) as refused:
        run_seed(SUPABASE, *options)
    message = str(refused.value)
    assert "only change a local SQLite file" in message
    assert "Nothing was changed" in message


def test_the_seed_says_what_is_missing_without_a_database_address(tmp_path, monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setattr(config, "ENV_FILE", tmp_path / "no-such-file")
    monkeypatch.setattr(sys, "argv", ["backend.seed"])
    with pytest.raises(SystemExit, match="DATABASE_URL is missing"):
        seed.main()


def test_the_seed_still_fills_a_local_file(run_seed, database_path, capsys):
    run_seed(sqlite_url(database_path))
    assert "sample data" in capsys.readouterr().out
