"""The sample data: invented companies and people, dated relative to today.

The lists below are written as if today were 21 December 2026, then shifted to the real date.
"""

from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection

from backend import clock
from backend.db import queries
from backend.db.schema import STAGES, activities, contacts, deals, organizations, stage_changes
from backend.services.stages import USUAL_PROBABILITY, is_closed

WRITTEN_ON = date(2026, 12, 21)

# Organization | industry | notes | its people, each with a job title
ORGANIZATIONS = """
Halden Freight | Logistics | Runs four depots. Prefers visits early in the week. | Marcus Hale, Operations Director; Ines Fairley, Fleet Manager; Joel Tranter, Finance Manager; Dana Whitlock, Depot Supervisor
Marlow Dental Group | Healthcare | Nine practices, each with its own manager. | Helen Marlow, Managing Partner; Owen Pryce, Practice Manager; Tessa Lund, Receptionist
Penhale & Co | Retail | Family business with twelve stores. | Rory Penhale, Owner; Amara Osei, Head of Stores; Colin Bright, Buyer; Freya Nash, Store Manager
Orrin College | Education | Budgets are agreed each spring. | Lydia Marsh, Bursar; Stefan Novak, Head of Estates; Grace Adeyemi, Librarian
Castell Property | Property | Manages about 600 homes. | Bronwen Rees, Lettings Director; Harvey Stone, Property Manager; Mina Castell, Partner
Brightmoor Foods | Food and drink | Two factories. Quality checks matter most to them. | Sofia Brandt, Supply Chain Director; Ethan Cole, Plant Manager; Nadia Rahman, Quality Lead; Victor Lyle, Buyer
Corbel Health | Healthcare | Works to a formal purchasing process. | Daniel Okoro, Chief Operating Officer; Priya Nandan, Ward Services Manager; Ruth Ellery, Procurement Lead
Tarn Valley Farms | Agriculture | Hard to reach during harvest. | Isla Tarn, Farm Director; Peter Hollis, Field Manager; Megan Frost, Office Manager
Rowan Construction | Construction | Works on six sites at a time. | Gareth Rowan, Managing Director; Leila Haddad, Site Safety Manager; Tom Ashby, Plant Manager; Carys Dunn, Buyer
Lindqvist Insurance | Insurance | The IT team joins every technical call. | Astrid Lindqvist, Chief Executive; Noah Bergman, Claims Director; Elise Carver, Risk Manager
Aldous Energy | Energy | Reports to its regulator each quarter. | Simon Aldous, Technical Director; Tomas Wren, Reporting Manager; Yasmin Quill, Grid Engineer; Kieran Voss, Analyst
Fenwick & Shaw | Legal | Asked us to call back in the new year. | Imogen Shaw, Partner
Larkspur Hotels | Hospitality | Three hotels on the coast. | Clara Winslow, General Manager; Dev Malhotra, Events Manager
Bluebell Nurseries | Education | | Hannah Pike, Director
Copperline Electrical | Construction | Met at the spring trade show. | Liam Doyle, Owner
Thornbury Press | Media | | Miles Thornbury, Publisher
Quayside Marine | Logistics | Seasonal business, busiest from April. | Nora Finch, Harbor Manager; Samir Aziz, Finance Lead
Maple Street Bakery | Food and drink | | Josie Clarke, Owner
Elmwood Veterinary | Healthcare | Two clinics, with a third opening. | Adam Reyes, Lead Vet; Kirsten Boyd, Practice Manager
Pinnacle Sports | Retail | | Marta Silva, Head of Online
Greyfriars Museum | Arts | Grant funded, so timing depends on awards. | Edmund Cray, Curator; Olive Banner, Visitor Manager
Solway Textiles | Manufacturing | | Ivan Petrov, Production Manager
Ridgeway Motors | Automotive | Replacing an old booking system. | Craig Muir, Service Manager
Harbor Lane Dental | Healthcare | | Jun Watanabe, Dentist
Whitcombe Paper | Manufacturing | | Louise Whitcombe, Director
"""

# Contacts who don't belong to an organization.
INDEPENDENT = (
    "Felix Marlowe, Consultant; Rosa Bianchi, Architect; Theo Lang, Photographer; Anya Sokolova, Event Planner"
)

# Name | organization | dollars | stage | close date | probability set by hand, or the stage a lost deal came from
DEALS = """
Route planning rollout | Halden Freight | 42000 | New | 2027-03-12
Clinic booking system | Marlow Dental Group | 18500 | New | 2027-02-26
Store analytics pilot | Penhale & Co | 9800 | New | 2026-12-16
Campus energy audit | Orrin College | 27000 | New | 2027-04-09
Tenant portal | Castell Property | 31000 | New | 2027-03-30
Warehouse scanners | Brightmoor Foods | 36400 | Qualified | 2027-02-12
Fleet maintenance plan | Halden Freight | 58000 | Qualified | 2027-03-05 | 35
Patient reminders | Corbel Health | 22500 | Qualified | 2027-01-29
Loyalty program | Penhale & Co | 16800 | Qualified | 2027-02-19
Yield monitoring | Tarn Valley Farms | 44000 | Qualified | 2027-03-19
Cold chain tracking | Brightmoor Foods | 74000 | Proposal | 2027-01-22
Site safety training | Rowan Construction | 19500 | Proposal | 2026-12-09
Claims workflow | Lindqvist Insurance | 62000 | Proposal | 2027-02-05 | 60
Solar monitoring | Aldous Energy | 48500 | Proposal | 2027-01-15
Ward scheduling | Corbel Health | 86000 | Negotiation | 2027-01-08
Annual support renewal | Rowan Construction | 28000 | Negotiation | 2026-12-18 | 90
Grid reporting suite | Aldous Energy | 95000 | Negotiation | 2027-01-20
Packing line sensors | Brightmoor Foods | 46400 | Won | 2026-12-18
Policy document archive | Lindqvist Insurance | 31000 | Won | 2026-12-10
Lettings website | Castell Property | 19000 | Won | 2026-12-03
Depot network upgrade | Halden Freight | 61000 | Won | 2026-11-26
Lab equipment tracking | Orrin College | 28500 | Won | 2026-11-17
Practice phone system | Marlow Dental Group | 22500 | Won | 2026-11-05
Battery storage study | Aldous Energy | 52000 | Won | 2026-10-22
Site access control | Rowan Construction | 32000 | Won | 2026-10-08
Triage forms | Corbel Health | 39000 | Won | 2026-09-29
Irrigation controls | Tarn Valley Farms | 34500 | Won | 2026-09-16
Till replacement | Penhale & Co | 23500 | Won | 2026-09-04
Driver app | Halden Freight | 47000 | Won | 2026-08-20
Agent dashboard | Lindqvist Insurance | 29000 | Won | 2026-08-06
Allergen labeling | Brightmoor Foods | 33500 | Won | 2026-07-23
Rent collection setup | Castell Property | 25500 | Won | 2026-07-09
Meter data feed | Aldous Energy | 41000 | Won | 2026-06-25
Student housing survey | Orrin College | 18000 | Won | 2026-06-16
Equipment hire portal | Rowan Construction | 29000 | Won | 2026-06-03
Records migration | Corbel Health | 44000 | Won | 2026-05-21
Harvest planner | Tarn Valley Farms | 20000 | Won | 2026-05-07
Dock scheduling | Halden Freight | 36000 | Won | 2026-04-28
Broker training | Lindqvist Insurance | 14500 | Won | 2026-04-15
Shop fit-out tracking | Penhale & Co | 20500 | Won | 2026-04-02
Recipe costing | Brightmoor Foods | 47000 | Won | 2026-03-18
Outage alerts | Aldous Energy | 33000 | Won | 2026-02-24
Timetable import | Orrin College | 19000 | Won | 2026-02-11
Hygienist rota | Marlow Dental Group | 16500 | Won | 2026-01-27
Viewing calendar | Castell Property | 22000 | Won | 2026-01-14
Export paperwork | Tarn Valley Farms | 24000 | Lost | 2026-12-11 | Proposal
Crane booking | Rowan Construction | 38000 | Lost | 2026-11-13 | Negotiation
Library kiosks | Orrin College | 15500 | Lost | 2026-10-15 | Qualified
Fraud checks | Lindqvist Insurance | 57000 | Lost | 2026-08-27 | Proposal
Window displays | Penhale & Co | 8200 | Lost | 2026-06-11 | New
"""

# Follow-ups still to do: type | description | deal | days since it was logged | days until it's due
FOLLOW_UPS = """
Call | Call about the revised training dates | Site safety training | 14 | -6
Email | Send the renewal contract for signature | Annual support renewal | 15 | -4
Call | Check whether the pilot budget was approved | Store analytics pilot | 16 | -2
Call | Confirm the ward list with Priya Nandan | Ward scheduling | 14 | 0
Email | Send case studies from other insurers | Claims workflow | 17 | 0
Call | Agree the installation window | Solar monitoring | 15 | 2
Email | Share the sensor test results | Cold chain tracking | 18 | 8
Call | Walk through reporting terms with Tomas Wren | Grid reporting suite | 16 | 15
Note | Ask for the spring term calendar | Campus energy audit | 19 | 21
"""

# The latest activities: type | description | deal | days ago | time
RECENT = """
Call | Talked through ward rota rules with Priya Nandan | Ward scheduling | 0 | 10:40
Email | Sent the updated proposal and price list | Cold chain tracking | 0 | 09:15
Note | Finance wants reports split by region | Grid reporting suite | 3 | 09:20
Call | Left a message about the renewal | Annual support renewal | 5 | 16:05
Email | Shared the claims workflow outline | Claims workflow | 6 | 10:30
Note | Prefers to meet at the Leeds store | Loyalty program | 12 | 14:45
"""

# How deals usually start and go on.
FIRST_STEPS = [
    ("Call", "First call with {name} to hear what they need"),
    ("Email", "Sent {name} an overview and some dates to meet"),
    ("Note", "Referred by an existing customer. {name} is leading this."),
    ("Call", "Talked through timings and who needs to agree"),
    ("Note", "They have a budget set aside and want to compare options"),
]
NEXT_STEPS = [
    ("Email", "Sent {name} the notes from our meeting"),
    ("Call", "{name} asked for a clearer breakdown of the costs"),
    ("Note", "Wants training for the whole team included"),
    ("Call", "Went through questions from their finance team"),
    ("Email", "Sent references from two similar customers"),
    ("Note", "{name} would like a short trial before deciding"),
    ("Call", "Agreed what the first month would cover"),
]
WITH_LEADS = [
    ("Call", "Introduced ourselves. {name} asked to hear more by email."),
    ("Email", "Sent {name} our brochure and price guide"),
    ("Note", "Met {name} at a trade show. Interested but in no hurry."),
    ("Call", "{name} is happy with their current supplier until the summer"),
    ("Email", "Shared a short case study with {name}"),
]
LEAD_ACTIVITIES = 20


def _table(text: str) -> list[list[str]]:
    return [[cell.strip() for cell in line.split("|")] for line in text.strip().splitlines()]


class _Dates:
    """Turns the dates and times above into real ones, none of them in the future."""

    def __init__(self):
        self.now = clock.now()
        self.today = clock.today()

    def shifted(self, written: date) -> date:
        return self.today + (written - WRITTEN_ON)

    def same_month(self, written: date) -> date:
        """Keeps a win in its month, counting back from this one, so every month has some."""
        months = (self.today.year * 12 + self.today.month) - (WRITTEN_ON.year * 12 + WRITTEN_ON.month)
        month = written.year * 12 + written.month - 1 + months
        # Day 28 is the last one that every month has.
        return min(date(month // 12, month % 12 + 1, min(written.day, 28)), self.today)

    def moment(self, day: date, hour: int, minute: int = 0) -> datetime:
        moment = datetime.combine(day, time(hour, minute)).astimezone()
        if moment <= self.now:
            return moment
        # Later today: squeeze it into the part of today that has passed, keeping the order.
        midnight = datetime.combine(self.today, time()).astimezone()
        return midnight + (self.now - midnight) * ((hour * 60 + minute) / 1440)


def load(conn: Connection) -> None:
    dates = _Dates()
    long_ago = dates.moment(dates.today - timedelta(days=500), 9)

    organization_ids: dict[str, int] = {}
    people: dict[str | None, list[dict]] = {}
    for name, industry, notes, who in _table(ORGANIZATIONS):
        address = name.lower().replace(" & ", "-").replace(" ", "-")
        organization_ids[name] = queries.add(
            conn,
            organizations,
            {
                "name": name,
                "industry": industry,
                "notes": notes or None,
                "website": f"https://{address}.example.com",
                "created_at": long_ago,
            },
        )
        people[name] = _people(who)
    people[None] = _people(INDEPENDENT)

    deal_rows = _choose_contacts(people)
    phone = 100
    for organization, group in people.items():
        for person in group:
            phone += 1
            person["id"] = queries.add(
                conn,
                contacts,
                {
                    "name": person["name"],
                    "job_title": person["job_title"],
                    "email": f"{person['name'].lower().replace(' ', '.')}@example.com",
                    "phone": f"(555) 555-0{phone}",
                    "status": person["status"],
                    "organization_id": organization_ids.get(organization),
                    "created_at": long_ago,
                },
            )

    deal_ids: dict[str, int] = {}
    places = dict.fromkeys(STAGES, 0)
    for index, deal in enumerate(deal_rows):
        history = _history(index, deal, dates)
        deal_id = queries.add(
            conn,
            deals,
            {
                "name": deal["name"],
                "stage": deal["stage"],
                "value_cents": deal["dollars"] * 100,
                "probability": deal["probability"],
                "close_date": _close_date(deal, dates),
                "position": places[deal["stage"]],
                "organization_id": organization_ids[deal["organization"]],
                "contact_id": deal["contact"]["id"],
                "created_at": history["created"],
            },
        )
        deal_ids[deal["name"]] = deal_id
        places[deal["stage"]] += 1
        for before, after, moment in history["changes"]:
            queries.add(
                conn,
                stage_changes,
                {
                    "deal_id": deal_id,
                    "from_stage": before,
                    "to_stage": after,
                    "changed_at": moment,
                    "created_at": moment,
                },
            )
        _add_usual_activities(conn, index, deal, deal_id, history["created"])

    for kind, description, deal, ago, due in _table(FOLLOW_UPS):
        moment = dates.moment(dates.today - timedelta(days=int(ago)), 15, 30)
        due_date = dates.today + timedelta(days=int(due))
        _log(conn, kind, description, moment, deal_id=deal_ids[deal], follow_up_date=due_date)
    for kind, description, deal, ago, at in _table(RECENT):
        hour, minute = map(int, at.split(":"))
        moment = dates.moment(dates.today - timedelta(days=int(ago)), hour, minute)
        _log(conn, kind, description, moment, deal_id=deal_ids[deal])

    leads = [person for group in people.values() for person in group if person["status"] == "Lead"]
    for index in range(LEAD_ACTIVITIES):
        kind, description = WITH_LEADS[index % len(WITH_LEADS)]
        person = leads[index % len(leads)]
        moment = dates.moment(dates.today - timedelta(days=15 + index * 4), 9 + index % 8, index * 7 % 60)
        _log(conn, kind, description.format(name=_first(person)), moment, contact_id=person["id"])


def _people(text: str) -> list[dict]:
    people = []
    for item in text.split(";"):
        name, job_title = item.split(",")
        people.append({"name": name.strip(), "job_title": job_title.strip(), "status": "Lead"})
    return people


def _choose_contacts(people: dict) -> list[dict]:
    """Gives each deal a main contact, and each contact the status their deals call for."""
    rows, seen = [], {}
    for name, organization, dollars, stage, close, *extra in _table(DEALS):
        group = people[organization]
        turn = seen.get((organization, is_closed(stage)), 0)
        seen[organization, is_closed(stage)] = turn + 1
        # Wins go to the first two people. Lost deals go to the third, who may still be a lead.
        contact = group[2] if stage == "Lost" else group[turn % 2]
        if stage == "Won":
            contact["status"] = "Customer"
        elif stage not in ("New", "Lost") and contact["status"] == "Lead":
            contact["status"] = "Qualified"
        by_hand = extra[0] if extra else None
        rows.append(
            {
                "name": name,
                "organization": organization,
                "dollars": int(dollars),
                "stage": stage,
                "close": date.fromisoformat(close),
                "probability": int(by_hand) if by_hand and stage != "Lost" else USUAL_PROBABILITY[stage],
                "lost_from": by_hand if stage == "Lost" else None,
                "contact": contact,
            }
        )
    # Some people who have no deals yet are already qualified.
    for index, person in enumerate(person for group in people.values() for person in group):
        if person["status"] == "Lead" and index % 3 == 0:
            person["status"] = "Qualified"
    return rows


def _close_date(deal: dict, dates: _Dates) -> date:
    return dates.same_month(deal["close"]) if deal["stage"] == "Won" else dates.shifted(deal["close"])


def _history(index: int, deal: dict, dates: _Dates) -> dict:
    """Works back from a deal's latest stage change to when it was added."""
    stage = deal["stage"]
    if stage == "Lost":
        path = [*STAGES[: STAGES.index(deal["lost_from"]) + 1], "Lost"]
    else:
        path = list(STAGES[: STAGES.index(stage) + 1])
    if is_closed(stage):
        day = _close_date(deal, dates)
    elif deal["name"] == "Solar monitoring":
        day = dates.today - timedelta(days=4)
    else:
        day = dates.today - timedelta(days=16 + index * 3 % 20)

    changes = []
    for step in range(len(path) - 1, 0, -1):
        changes.append((path[step - 1], path[step], dates.moment(day, 10 + (index + step) % 7, index * 11 % 60)))
        day -= timedelta(days=14 + (index * 5 + step * 3) % 12)
    if not changes:
        day -= timedelta(days=5)
    return {"created": dates.moment(day, 9, index % 60), "changes": changes[::-1]}


def _add_usual_activities(conn: Connection, index: int, deal: dict, deal_id: int, created: datetime) -> None:
    name = _first(deal["contact"])
    kind, description = FIRST_STEPS[index % len(FIRST_STEPS)]
    _log(conn, kind, description.format(name=name), created + timedelta(minutes=30), deal_id=deal_id)
    if index % 10 < 7:
        kind, description = NEXT_STEPS[index % len(NEXT_STEPS)]
        moment = created + timedelta(days=3, hours=index % 6, minutes=20)
        # Some led to a follow-up, which has been done since.
        due = (moment + timedelta(days=2)).date() if index % 3 == 0 else None
        _log(conn, kind, description.format(name=name), moment, deal_id=deal_id, follow_up_date=due, done=bool(due))


def _first(person: dict) -> str:
    return person["name"].split()[0]


def _log(conn: Connection, kind: str, description: str, moment: datetime, **values) -> None:
    row = {"type": kind, "description": description, "occurred_at": moment, "created_at": moment, "done": False}
    queries.add(conn, activities, row | values)
