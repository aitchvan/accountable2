"""The tables, using only features that SQLite and Postgres share. Migrations in backend/migrations make the database match."""

from datetime import UTC, datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    TypeDecorator,
    false,
)

STAGES = ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost")
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = STAGES[4:]
STATUSES = ("Lead", "Qualified", "Customer")
ACTIVITY_TYPES = ("Note", "Call", "Email")


class UtcDateTime(TypeDecorator):
    """A moment in UTC. SQLite drops the time zone, so it's put back on the way out."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        return value.astimezone(UTC) if value else None

    def process_result_value(self, value: datetime | None, dialect):
        if value is None:
            return None
        return value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)


metadata = MetaData()

# SQLite would give a deleted record's id to the next one added, so its old address would open the wrong
# record. Postgres never does, and ignores this.
NEVER_REUSE_IDS = True


def _id() -> Column:
    return Column("id", Integer, primary_key=True)


def _created_at() -> Column:
    return Column("created_at", UtcDateTime, nullable=False)


def _link(name: str, target: str, ondelete: str, nullable: bool = True) -> Column:
    return Column(name, ForeignKey(target, ondelete=ondelete), nullable=nullable, index=True)


def _attribution() -> list[Column]:
    """Who added the record, and who last changed it. Empty for sample data (U12)."""
    return [
        _link("created_by", "users.id", "SET NULL"),
        _link("updated_by", "users.id", "SET NULL"),
        Column("updated_at", UtcDateTime),
    ]


# The person behind each request, copied from their Supabase session (U10). Its id is the Supabase user id.
users = Table(
    "users",
    metadata,
    Column("id", String(64), primary_key=True),
    Column("email", String(320), nullable=False),
    Column("display_name", String(200)),
)


organizations = Table(
    "organizations",
    metadata,
    _id(),
    _created_at(),
    Column("name", String(200), nullable=False),
    Column("website", String(500)),
    Column("industry", String(200)),
    Column("notes", Text),
    *_attribution(),
    sqlite_autoincrement=NEVER_REUSE_IDS,
)

contacts = Table(
    "contacts",
    metadata,
    _id(),
    _created_at(),
    Column("name", String(200), nullable=False),
    Column("email", String(320)),
    Column("phone", String(100)),
    Column("job_title", String(200)),
    Column("status", String(20), nullable=False),
    _link("organization_id", "organizations.id", "SET NULL"),
    *_attribution(),
    sqlite_autoincrement=NEVER_REUSE_IDS,
)
contacts.append_constraint(CheckConstraint(contacts.c.status.in_(STATUSES), name="contact_status"))

deals = Table(
    "deals",
    metadata,
    _id(),
    _created_at(),
    Column("name", String(200), nullable=False),
    Column("stage", String(20), nullable=False),
    Column("value_cents", BigInteger, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    _link("organization_id", "organizations.id", "SET NULL"),
    _link("contact_id", "contacts.id", "SET NULL"),
    *_attribution(),
    sqlite_autoincrement=NEVER_REUSE_IDS,
)
deals.append_constraint(CheckConstraint(deals.c.stage.in_(STAGES), name="deal_stage"))
deals.append_constraint(CheckConstraint(deals.c.value_cents >= 0, name="deal_value"))
deals.append_constraint(CheckConstraint(deals.c.probability.between(0, 100), name="deal_probability"))

activities = Table(
    "activities",
    metadata,
    _id(),
    _created_at(),
    Column("type", String(20), nullable=False),
    Column("description", Text),
    Column("occurred_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, server_default=false()),
    _link("contact_id", "contacts.id", "CASCADE"),
    _link("deal_id", "deals.id", "CASCADE"),
    *_attribution(),
    sqlite_autoincrement=NEVER_REUSE_IDS,
)
activities.append_constraint(CheckConstraint(activities.c.type.in_(ACTIVITY_TYPES), name="activity_type"))
activities.append_constraint(
    CheckConstraint(
        (activities.c.contact_id.is_(None) & activities.c.deal_id.is_not(None))
        | (activities.c.contact_id.is_not(None) & activities.c.deal_id.is_(None)),
        name="activity_has_one_parent",
    )
)

stage_changes = Table(
    "stage_changes",
    metadata,
    _id(),
    _created_at(),
    _link("deal_id", "deals.id", "CASCADE", nullable=False),
    Column("from_stage", String(20), nullable=False),
    Column("to_stage", String(20), nullable=False),
    Column("changed_at", UtcDateTime, nullable=False),
)
for _column in (stage_changes.c.from_stage, stage_changes.c.to_stage):
    stage_changes.append_constraint(CheckConstraint(_column.in_(STAGES), name=f"stage_change_{_column.name}"))

app_meta = Table(
    "app_meta",
    metadata,
    _id(),
    _created_at(),
    Column("key", String(100), nullable=False, unique=True),
    Column("value", Text, nullable=False),
)
