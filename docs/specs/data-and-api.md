# Data and API

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Data and commands

- **C1.** `npm run dev` starts everything from a fresh copy of the repo and prints the address to open. If Node.js, uv, a free port or a Supabase setting is missing, it says so in plain words.
- **C2.** A new database is filled with sample data once. Restarting never adds to it or changes it.
- **C3.** `npm run seed` replaces all data with sample data. `npm run seed:empty` replaces it with nothing, and it stays empty after a restart. Both work on a local SQLite database, whether or not the app is running, and an open page shows the result after a refresh. Both erase without asking, and both refuse to run against Supabase, with a plain message. Shared data is changed only through the app.
- **C4.** Sample data has about 25 organizations in at least 6 industries, 60 contacts, 50 deals and 120 activities. It has wins in each of the last 12 months, deals in every stage, 3 to 5 late deals, and follow-ups that are overdue, due today and upcoming. It's dated relative to the day it's loaded. It obeys every rule above, uses invented companies and people, and uses `example.com` addresses.
- **C5.** Supabase's own Data API can't read or change any table, because its key is in the browser. Every table in Postgres has row-level security on, with no policies, so only the app's own connection can use it. A migration that adds a table turns it on for that table too.

## Data model

Times are stored in UTC and dates as plain dates. "Today" is the date where the backend runs: on this computer, its own time zone, and on Render, the team's (H8). Every table except `users` has an integer `id` and a `created_at`. People are identified by their Supabase user id.

| Table | Columns |
| --- | --- |
| `users` | `id` (the Supabase user id), `email`, `display_name`: copied from the session on each request (U10) |
| `organizations` | `name`, `website`, `industry`, `notes`, `created_by`, `updated_by`, `updated_at` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `status`, `organization_id`, `created_by`, `updated_by`, `updated_at` |
| `deals` | `name`, `stage`, `value_cents`, `probability`, `close_date`, `position`, `organization_id`, `contact_id`, `created_by`, `updated_by`, `updated_at` |
| `activities` | `type`, `description`, `occurred_at`, `follow_up_date`, `done`, `contact_id`, `deal_id`, `created_by`, `updated_by`, `updated_at` |
| `stage_changes` | `deal_id`, `from_stage`, `to_stage`, `changed_at` |
| `app_meta` | `key`, `value`: records that the database has been set up |

- `created_by` and `updated_by` link to `users`. They're empty for sample data (U12). A new record sets both to the person who added it.
- Links to organizations and main contacts are cleared when the record is deleted (`ON DELETE SET NULL`). Activities and stage changes are deleted with their record (`ON DELETE CASCADE`).
- SQLite ignores these rules unless told otherwise. They're turned on for each connection with `sqlite3`'s `setconfig`, which needs no raw SQL.
- The ids of deleted organizations, contacts, deals and activities are never given to new ones (`AUTOINCREMENT` in SQLite, sequences in Postgres).
- Checks in the database enforce the allowed stages, statuses and types, a value of zero or more, the range of probability, and that an activity has exactly one of `contact_id` and `deal_id`.
- Money is stored as whole cents to avoid rounding errors.
- `position` orders cards within a stage. A move renumbers the column the card lands in.
- A stage change, its timeline entry, the new positions, the contact's status and the `updated_by` and `updated_at` of each record it changes are saved in one transaction, so they all happen or none do.
- Changes are saved one at a time, so one that reads before it writes can't act on old card positions.
- The sample data and the `app_meta` marker are also saved in one transaction. Startup loads sample data only if the marker is missing, which is how an empty database stays empty.
- The seed commands clear and refill the tables instead of deleting the file, because Windows won't delete a file that's in use.
- The schema is set up and changed by migrations, which run when the app starts (H2). The first migrations create the tables, and the sample data loads after them.

## API

JSON under `/api`. Lists return every record, which suits 500 of each; searching and sorting happen in the browser.

| Method and path | Purpose |
| --- | --- |
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List or add |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Open, edit or delete one. An organization comes with its contacts and deals, and a contact with their deals. |
| `GET` `/organizations/{id}/delete-impact`, and the same for contacts and deals | Counts for the delete dialog |
| `POST` `/deals/{id}/move` | Change stage or place: `{stage, before_id}`, where `before_id` is the card below, or null for the bottom |
| `GET` `/contacts/{id}/timeline`, `/deals/{id}/timeline` | Activities and stage changes, newest first |
| `POST` `/activities`; `PATCH`, `DELETE` `/activities/{id}` | Log, edit, mark done or delete |
| `GET` `/dashboard` | Every dashboard figure in one response |
| `GET` `/search?q=` | Organizations, contacts and deals whose names contain `q`, ignoring case (F1 to F3) |
| `GET` `/api/health` | Says the backend is up. It's the only route that needs no signed-in session (U1), and Render and `npm run dev` use it. |

- Every route except `/api/health` needs a signed-in session, and refuses without one (U1, U4).
- Requests never name who is acting. A request that sends `created_by`, `updated_by` or another field the API doesn't know is refused.
- Each organization, contact, deal and activity response includes `added_by` and `changed_by`, the names from U10, or null for sample data (U12).
- `/api/docs` and `/api/openapi.json` aren't served. A browser can't send a session with them, so the API doesn't publish its reference.
- Invalid input returns 422 with a message for each field, which the form shows beside it. Fields the API doesn't know are refused. A missing record returns 404.
- An edit changes only the fields that are sent.
- A deal's response includes `expected_cents`, `is_late` and `days_late`, so every screen agrees.
- The client sends card moves one at a time, in order, so quick drags can't be saved out of order.
- After any change, the client marks everything it has fetched as out of date and refetches what's on screen, because one change can show anywhere.
