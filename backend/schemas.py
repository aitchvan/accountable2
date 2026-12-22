"""The shape of each request and response, and checks on input."""

import re
from datetime import UTC, date, datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, PlainSerializer

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["Lead", "Qualified", "Customer"]
ActivityType = Literal["Note", "Call", "Email"]

# One billion dollars. It keeps every total exact in the browser.
MAX_VALUE_CENTS = 100_000_000_000


# Input


def _blank_to_none(value):
    if isinstance(value, str):
        return value.strip() or None
    return value


def _required(message: str):
    def check(value):
        value = _blank_to_none(value)
        if value is None:
            raise ValueError(message)
        return value

    return BeforeValidator(check)


def _email(value: str | None) -> str | None:
    if value is not None and not re.fullmatch(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+", value):
        raise ValueError("Enter an email address such as ana@example.com.")
    return value


def _website(value: str | None) -> str | None:
    if value is None:
        return None
    has_http = re.match(r"https?://", value, re.IGNORECASE)
    # Another scheme, such as javascript:, and not a port, such as example.com:8080.
    if not has_http and re.match(r"[a-z][a-z0-9+.-]*:(?!\d)", value, re.IGNORECASE):
        raise ValueError("Enter a web address that starts with http or https.")
    try:
        host = urlsplit(value if has_http else f"https://{value}").hostname or ""
    except ValueError:
        host = ""
    if re.search(r"\s", value) or not re.fullmatch(r"[^.]+(\.[^.]+)+", host):
        raise ValueError("Enter a web address such as example.com.")
    return value


def _value(value):
    if value is None:
        return 0
    if isinstance(value, int) and value < 0:
        raise ValueError("Enter a value of $0 or more.")
    if isinstance(value, int) and value > MAX_VALUE_CENTS:
        raise ValueError("Enter a value up to $1,000,000,000.")
    return value


def _probability(value):
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 100:
        raise ValueError("Enter a whole number from 0 to 100.")
    return value


def _moment(value: datetime) -> datetime:
    """A time without a time zone is taken as this computer's."""
    try:
        return value.astimezone(UTC)
    except (OverflowError, OSError):
        raise ValueError("Enter a valid date.") from None


def _text(length: int):
    return Annotated[str | None, Field(max_length=length), BeforeValidator(_blank_to_none)]


Name = Annotated[str, Field(max_length=200), _required("Enter a name.")]
RecordId = Annotated[int, Field(ge=1, le=2**53)]
Email = Annotated[str | None, Field(max_length=320), AfterValidator(_email), BeforeValidator(_blank_to_none)]
Website = Annotated[str | None, Field(max_length=500), AfterValidator(_website), BeforeValidator(_blank_to_none)]
ShortText = _text(200)
LongText = _text(20_000)
ValueCents = Annotated[int, Field(strict=True), BeforeValidator(_value)]
Probability = Annotated[int, BeforeValidator(_probability)]
OptionalDate = Annotated[date | None, BeforeValidator(_blank_to_none)]
OccurredAt = Annotated[datetime, AfterValidator(_moment), _required("Enter when it happened.")]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")

    def values(self) -> dict:
        """Only the fields that were sent, so an edit leaves the others alone."""
        return self.model_dump(exclude_unset=True)


# In the Patch classes every field can be left out, so their defaults are never used.
UNUSED_MOMENT = datetime.min.replace(tzinfo=UTC)


class OrganizationInput(Input):
    name: Name
    website: Website = None
    industry: ShortText = None
    notes: LongText = None


class OrganizationPatch(OrganizationInput):
    name: Name = ""


class ContactInput(Input):
    name: Name
    email: Email = None
    phone: ShortText = None
    job_title: ShortText = None
    status: Status = "Lead"
    organization_id: RecordId | None = None


class ContactPatch(ContactInput):
    name: Name = ""


class DealInput(Input):
    name: Name
    stage: Stage = "New"
    value_cents: ValueCents = 0
    probability: Probability = 0
    close_date: OptionalDate = None
    organization_id: RecordId | None = None
    contact_id: RecordId | None = None


class DealPatch(DealInput):
    name: Name = ""


class MoveInput(Input):
    stage: Stage
    before_id: RecordId | None = None


class ActivityPatch(Input):
    type: ActivityType = "Note"
    description: LongText = None
    occurred_at: OccurredAt = UNUSED_MOMENT
    follow_up_date: OptionalDate = None
    done: bool = False


class ActivityInput(ActivityPatch):
    type: ActivityType
    occurred_at: OccurredAt
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None


# Output

UtcMoment = Annotated[
    datetime, PlainSerializer(lambda moment: moment.astimezone(UTC).isoformat().replace("+00:00", "Z"), str)
]


class OrganizationOut(BaseModel):
    id: int
    created_at: UtcMoment
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value_cents: int
    added_by: str | None = None
    changed_by: str | None = None
    updated_at: UtcMoment | None = None


class ContactOut(BaseModel):
    id: int
    created_at: UtcMoment
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: Status
    organization_id: int | None
    organization_name: str | None
    added_by: str | None = None
    changed_by: str | None = None
    updated_at: UtcMoment | None = None


class DealOut(BaseModel):
    id: int
    created_at: UtcMoment
    name: str
    stage: Stage
    value_cents: int
    probability: int
    # Can hold part of a cent, because expected revenue is only rounded for display.
    expected_cents: float
    close_date: date | None
    position: int
    is_late: bool
    days_late: int
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    added_by: str | None = None
    changed_by: str | None = None
    updated_at: UtcMoment | None = None


class OrganizationDetail(OrganizationOut):
    contacts: list[ContactOut]
    deals: list[DealOut]


class ContactDetail(ContactOut):
    deals: list[DealOut]


class DeleteImpact(BaseModel):
    """What the delete dialog says will be kept without this record, or deleted with it."""

    contacts: int = 0
    deals: int = 0
    activities: int = 0
    stage_changes: int = 0


class RecordLink(BaseModel):
    id: int
    name: str


class TimelineEntry(BaseModel):
    kind: Literal["activity", "stage_change"]
    id: int
    at: UtcMoment
    contact: RecordLink | None = None
    deal: RecordLink | None = None
    # Activities
    type: ActivityType | None = None
    description: str | None = None
    follow_up_date: date | None = None
    done: bool = False
    # 0 for a follow-up that's due today, still to come or done.
    days_overdue: int = 0
    # Activities: who logged them (U9), and who last changed them.
    added_by: str | None = None
    changed_by: str | None = None
    # Stage changes
    from_stage: Stage | None = None
    to_stage: Stage | None = None


class Headline(BaseModel):
    open_cents: int
    open_count: int
    late_count: int
    expected_cents: float
    won_this_month_cents: int
    won_this_month_count: int
    won_last_month_cents: int
    won_last_month_count: int


class MonthFigures(BaseModel):
    month: str
    won_cents: int
    won_count: int


class FunnelStage(BaseModel):
    stage: Stage
    value_cents: int
    count: int


class StageFigures(FunnelStage):
    expected_cents: float


class DashboardOut(BaseModel):
    today: date
    has_records: bool
    headline: Headline
    months: list[MonthFigures]
    open_stages: list[StageFigures]
    funnel: list[FunnelStage]
    follow_ups: list[TimelineEntry]
    recent: list[TimelineEntry]
