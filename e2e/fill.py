"""Replaces a test database with 500 of each kind of record, for speed.spec.ts."""

from datetime import timedelta

from sqlalchemy import insert

from backend import clock, config
from backend.db import queries
from backend.db.connection import Database
from backend.db.schema import STAGES, activities, contacts, deals, organizations
from backend.seed import fill
from backend.services.stages import USUAL_PROBABILITY

COUNT = 500


def main() -> None:
    db = Database(config.database_path())
    now, today = clock.now(), clock.today()
    numbers = range(1, COUNT + 1)
    with db.write() as conn:
        queries.clear(conn)
        fill(conn, empty=True)
        rows = {
            organizations: lambda n: {"name": f"Organization {n}", "industry": f"Industry {n % 9}"},
            contacts: lambda n: {
                "name": f"Contact {n}",
                "email": f"contact{n}@example.com",
                "status": ("Lead", "Qualified", "Customer")[n % 3],
                "organization_id": n,
            },
            deals: lambda n: {
                "name": f"Deal number {n}",
                "stage": STAGES[n % 6],
                "value_cents": n * 12_345,
                "probability": USUAL_PROBABILITY[STAGES[n % 6]],
                "close_date": today - timedelta(days=n % 300),
                "position": n,
                "organization_id": n,
                "contact_id": n,
            },
            activities: lambda n: {
                "type": "Call",
                "description": f"Activity {n}",
                "occurred_at": now - timedelta(hours=n),
                "deal_id": n,
                "follow_up_date": today + timedelta(days=n % 40 - 20),
                "done": False,
            },
        }
        for table, row in rows.items():
            conn.execute(insert(table), [{"id": n, "created_at": now} | row(n) for n in numbers])
    db.close()


if __name__ == "__main__":
    main()
