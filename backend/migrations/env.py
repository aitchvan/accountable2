"""Alembic's settings. The app passes its own connection; a command run by hand uses DATABASE_URL."""

from alembic import context
from sqlalchemy import create_engine

from backend import config
from backend.db.connection import _driver_url
from backend.db.schema import metadata

config.load_env_file()
connection = context.config.attributes.get("connection")
target = metadata


def run_offline() -> None:
    context.configure(url=_driver_url(config.database_url()), target_metadata=target, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


def run_online(connection) -> None:
    context.configure(connection=connection, target_metadata=target, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    run_offline()
elif connection is not None:
    run_online(connection)
else:
    engine = create_engine(_driver_url(config.database_url()))
    with engine.connect() as direct:
        run_online(direct)
        direct.commit()
