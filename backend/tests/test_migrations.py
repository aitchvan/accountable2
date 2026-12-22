"""Migrations: a new database, a restart, a database made before migrations existed, and the models agreeing."""

from io import StringIO

from alembic.autogenerate import compare_metadata
from alembic.command import downgrade as run_downgrade
from alembic.command import upgrade as run_upgrade
from alembic.migration import MigrationContext
from sqlalchemy import inspect, text

from backend import config
from backend.db import migrate
from backend.db.connection import Database, sqlite_url
from backend.db.schema import metadata

NEWEST = "0003"


def _revision(database: Database) -> str:
    with database.engine.connect() as conn:
        return conn.execute(text("select version_num from alembic_version")).scalar_one()


def _schema(database: Database) -> list[tuple]:
    with database.engine.connect() as conn:
        return sorted(conn.execute(text("select type, name, sql from sqlite_master")).all())


def _go_back_to(database: Database, revision: str) -> None:
    with database.engine.begin() as conn:
        run_downgrade(migrate._config(conn), revision)


def _go_forward(database: Database) -> None:
    with database.engine.begin() as conn:
        run_upgrade(migrate._config(conn), NEWEST)


def test_an_empty_file_migrates_to_the_newest_revision(tmp_path):
    database = Database(sqlite_url(tmp_path / "new.db"))
    assert _revision(database) == NEWEST
    assert {"organizations", "contacts", "deals", "activities", "stage_changes", "app_meta", "users"} <= set(
        inspect(database.engine).get_table_names()
    )
    database.close()


def test_a_restart_runs_no_migration_and_changes_nothing(tmp_path, monkeypatch):
    url = sqlite_url(tmp_path / "new.db")
    first = Database(url)
    before = _schema(first)
    first.close()
    stamped = []
    monkeypatch.setattr(migrate.command, "stamp", lambda *args: stamped.append(args))
    database = Database(url)
    assert stamped == []
    assert _schema(database) == before
    assert _revision(database) == NEWEST
    database.close()


def test_the_models_match_the_migrations(tmp_path):
    database = Database(sqlite_url(tmp_path / "new.db"))
    with database.engine.connect() as conn:
        differences = compare_metadata(MigrationContext.configure(conn), metadata)
    assert differences == []
    database.close()


def test_every_table_on_postgres_is_closed_to_the_data_api(tmp_path, monkeypatch):
    """C5. Reads the SQL the migrations would run on Postgres, so nothing is connected to."""
    monkeypatch.setattr(config, "ENV_FILE", tmp_path / "no-such-file")
    monkeypatch.setenv("DATABASE_URL", "postgresql://nobody@localhost/none")
    settings = migrate._config()
    settings.output_buffer = StringIO()
    run_upgrade(settings, "head", sql=True)
    sql = settings.output_buffer.getvalue()
    still_open = [
        table
        for table in [*metadata.tables, "alembic_version"]
        if f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY" not in sql
    ]
    assert still_open == []


def test_going_back_and_forward_keeps_existing_rows(database_path):
    database = Database(sqlite_url(database_path))
    with database.engine.begin() as conn:
        conn.execute(text("insert into organizations (created_at, name) values ('2026-12-01 09:00:00', 'Halden')"))
    _go_back_to(database, "0001")
    with database.engine.connect() as conn:
        assert "created_by" not in [column["name"] for column in inspect(conn).get_columns("organizations")]
    _go_forward(database)
    with database.engine.connect() as conn:
        row = conn.execute(text("select name, created_by, updated_at from organizations")).one()
    assert (row.name, row.created_by, row.updated_at) == ("Halden", None, None)
    database.close()


def test_a_database_made_before_migrations_existed_is_kept(database_path):
    url = sqlite_url(database_path)
    database = Database(url)
    _go_back_to(database, "0001")
    with database.engine.begin() as conn:
        conn.execute(text("insert into organizations (created_at, name) values ('2026-12-01 09:00:00', 'Halden')"))
        # Tables from the first revision, and no record of any revision: what a file from before migrations looks like.
        conn.execute(text("drop table alembic_version"))
    database.close()

    database = Database(url)
    assert _revision(database) == NEWEST
    with database.engine.connect() as conn:
        assert conn.scalar(text("select name from organizations")) == "Halden"
    database.close()
