# Review: sign-in, search and a user menu

Reviewed against `docs/REVIEW.md` on 22 Dec 2026 by the reviewer subagent, reading the code only. The Important findings were fixed before the merge, in `7f67901`.

## Important

| Finding | Kind | Outcome |
| --- | --- | --- |
| The app kept sending the first access token after Supabase renewed it, so a working session "ended" after about an hour | A test's stand-in hid it: the fake sign-in never renewed a token | Fixed |
| A new record could show "Last changed by", because the clock was read twice | Saved data wrong. A test's stand-in hid it: the clock was fixed | Fixed |
| Row-level security was off, so anyone with the publishable key could read and change every table through Supabase's Data API. The reviewer couldn't confirm it; a read-only look at the project did | An outside service's default left open. A test's stand-in hid it: SQLite has no Data API | Fixed in code by migration `0003`. Not yet run on the live database, which was still open at the last look |
| Nothing stopped strangers creating an account in Supabase | An outside service's default left open | Fixed in code: the app won't start while sign-up is open (U14). The project's own setting hasn't been checked |
| A sign-out that failed looked as if it had worked, and the session stayed in the browser | A user's choice silently lost | Fixed |
| The initials didn't follow U13, and the unit test expected the wrong ones | A test agreed with the code, not the spec | Fixed |

## Nits

| Finding | Kind | Outcome |
| --- | --- | --- |
| `name_of` in `backend/services/users.py` and `NO_RESULTS` in `frontend/src/features/search/types.ts` are never used | Unused code | Open |
| Search sends at most 25 results of each kind, and no spec says so | Not in the spec | Open |
| System doesn't follow the device on the sign-in screen, and can stay wrong after signing in | A theme change missed | Open |
| `backend/migrations/env.py` loads `.env` whenever a database is opened, including in tests | A developer's settings can reach the tests | Open |
| `AuthGate` shows a blank page, with no message, when the Supabase settings are missing or the first session check fails | A failure not shown | Open |

## Documents

| Finding | Kind | Outcome |
| --- | --- | --- |
| `docs/REVIEW.md` still said there was no sign-in | Documents disagree | Fixed |
| `docs/specs/data-and-api.md` said Postgres uses identity columns, and the migrations make sequences | Documents disagree | Fixed |
| The plan says the frontend's unit tests have a one-second limit too. Only the backend's do | Documents disagree | Open, noted in `docs/STATUS.md` |

## Caught by the checks, or corrected by the person

| What happened | Kind | Outcome |
| --- | --- | --- |
| Nine backend tests went over the one-second limit when the laptop was slow, though no code had got slower. The limit was timed while coverage was being measured | A check that fails by chance | Fixed: the person chose to time the limit in a run of its own, without coverage |
| A new test for the clock read a field that activity responses don't have | A mistake in a new test | Fixed before the check passed |

## Found when deploying

| What happened | Kind | Outcome |
| --- | --- | --- |
| Render's build failed: `render.yaml` used the Node runtime, which installs Python the first time `python3` runs. The installer's messages mixed with the answer uv was reading, so uv stopped. Nothing had run the build on Render or on Linux before | An outside service assumed, not tried | Fixed in `render.yaml`. Not yet confirmed by a deploy |

## Undecided

- Deleting an organization or contact clears links on other records without changing their "last changed". U11 says every saved change counts, so it's for the person to say whether this one does.
- If `DATABASE_URL` uses Supabase's transaction pooler (port 6543), queries may fail after a few requests. Not confirmed, and `.env.example` doesn't say which address to use.
