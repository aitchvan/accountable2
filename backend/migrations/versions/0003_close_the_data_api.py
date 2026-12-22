"""Close Supabase's public Data API to every table (C5).

Supabase can serve the tables in `public` to anyone holding the publishable key, which is in the browser bundle. Row-level
security with no policies refuses them all. The app owns the tables, so its own connection isn't affected.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-22
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = (
    "organizations",
    "contacts",
    "deals",
    "activities",
    "stage_changes",
    "app_meta",
    "users",
    "alembic_version",
)


def _set_row_level_security(action: str) -> None:
    # SQLite has no such setting, and no Data API.
    if op.get_context().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} {action} ROW LEVEL SECURITY")


def upgrade() -> None:
    _set_row_level_security("ENABLE")


def downgrade() -> None:
    _set_row_level_security("DISABLE")
