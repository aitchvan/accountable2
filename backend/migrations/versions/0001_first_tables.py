"""The first tables: organizations, contacts, deals, activities, stage changes and app_meta.

Revision ID: 0001
Revises:
Create Date: 2026-12-22
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

from backend.db.schema import UtcDateTime

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Written out here, not read from the models, so this revision never changes once it has shipped.
STAGES = ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost")


def _id() -> sa.Column:
    return sa.Column("id", sa.Integer, primary_key=True)


def upgrade() -> None:
    op.create_table(
        "organizations",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("website", sa.String(500)),
        sa.Column("industry", sa.String(200)),
        sa.Column("notes", sa.Text),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "contacts",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("email", sa.String(320)),
        sa.Column("phone", sa.String(100)),
        sa.Column("job_title", sa.String(200)),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
        sa.CheckConstraint("status IN ('Lead', 'Qualified', 'Customer')", name="contact_status"),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "deals",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("stage", sa.String(20), nullable=False),
        sa.Column("value_cents", sa.BigInteger, nullable=False),
        sa.Column("probability", sa.Integer, nullable=False),
        sa.Column("close_date", sa.Date),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
        sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
        sa.CheckConstraint(f"stage IN {STAGES}", name="deal_stage"),
        sa.CheckConstraint("value_cents >= 0", name="deal_value"),
        sa.CheckConstraint("probability BETWEEN 0 AND 100", name="deal_probability"),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "activities",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("type", sa.String(20), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("occurred_at", UtcDateTime, nullable=False),
        sa.Column("follow_up_date", sa.Date),
        sa.Column("done", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
        sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id", ondelete="CASCADE"), index=True),
        sa.CheckConstraint("type IN ('Note', 'Call', 'Email')", name="activity_type"),
        sa.CheckConstraint(
            "(contact_id IS NULL AND deal_id IS NOT NULL) OR (contact_id IS NOT NULL AND deal_id IS NULL)",
            name="activity_has_one_parent",
        ),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "stage_changes",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("from_stage", sa.String(20), nullable=False),
        sa.Column("to_stage", sa.String(20), nullable=False),
        sa.Column("changed_at", UtcDateTime, nullable=False),
        sa.CheckConstraint(f"from_stage IN {STAGES}", name="stage_change_from_stage"),
        sa.CheckConstraint(f"to_stage IN {STAGES}", name="stage_change_to_stage"),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "app_meta",
        _id(),
        sa.Column("created_at", UtcDateTime, nullable=False),
        sa.Column("key", sa.String(100), nullable=False, unique=True),
        sa.Column("value", sa.Text, nullable=False),
        sqlite_autoincrement=True,
    )


def downgrade() -> None:
    for table in ("app_meta", "stage_changes", "activities", "deals", "contacts", "organizations"):
        op.drop_table(table)
