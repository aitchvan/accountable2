"""Brings a database up to the newest migration. Runs each time the app opens a database, so a restart changes nothing."""

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect

from backend.config import ROOT

FIRST_REVISION = "0001"


def _config(connection=None) -> Config:
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "backend" / "migrations"))
    if connection is not None:
        config.attributes["connection"] = connection
    return config


def upgrade(engine: Engine) -> None:
    with engine.begin() as connection:
        names = inspect(connection).get_table_names()
        # A database made before migrations existed has the first revision's tables but no record of them.
        if "organizations" in names and "alembic_version" not in names:
            command.stamp(_config(connection), FIRST_REVISION)
        command.upgrade(_config(connection), "head")
