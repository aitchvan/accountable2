"""Users, and who added and who last changed each organization, contact, deal and activity.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-22
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

from backend.db.schema import UtcDateTime

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

RECORD_TABLES = ("organizations", "contacts", "deals", "activities")
SQLITE_TABLE_OPTIONS = {"sqlite_autoincrement": True}


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("display_name", sa.String(200)),
    )
    # Batch mode lets SQLite add the foreign keys, which it can't do in place. It rebuilds each table, so the
    # table settings are passed again: without them SQLite would give deleted ids to new records. Postgres ignores both.
    for table in RECORD_TABLES:
        with op.batch_alter_table(table, table_kwargs=SQLITE_TABLE_OPTIONS) as batch:
            batch.add_column(sa.Column("created_by", sa.String(64)))
            batch.add_column(sa.Column("updated_by", sa.String(64)))
            batch.add_column(sa.Column("updated_at", UtcDateTime))
            batch.create_foreign_key(f"fk_{table}_created_by", "users", ["created_by"], ["id"], ondelete="SET NULL")
            batch.create_foreign_key(f"fk_{table}_updated_by", "users", ["updated_by"], ["id"], ondelete="SET NULL")
            batch.create_index(f"ix_{table}_created_by", ["created_by"])
            batch.create_index(f"ix_{table}_updated_by", ["updated_by"])


def downgrade() -> None:
    for table in RECORD_TABLES:
        with op.batch_alter_table(table, table_kwargs=SQLITE_TABLE_OPTIONS) as batch:
            batch.drop_index(f"ix_{table}_updated_by")
            batch.drop_index(f"ix_{table}_created_by")
            batch.drop_constraint(f"fk_{table}_updated_by", type_="foreignkey")
            batch.drop_constraint(f"fk_{table}_created_by", type_="foreignkey")
            batch.drop_column("updated_at")
            batch.drop_column("updated_by")
            batch.drop_column("created_by")
    op.drop_table("users")
