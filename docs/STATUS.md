# Status

## Running Accountable

You need [Node.js](https://nodejs.org) 24 or later, [uv](https://docs.astral.sh/uv) and Google Chrome. `npm run dev` also needs the Supabase settings in a `.env` file: copy `.env.example` and fill in `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Nothing is read from the repository itself.

In Supabase's dashboard, under Authentication, turn off "Allow new users to sign up" and "Allow anonymous sign-ins", or Accountable won't start (U14). Add people there instead.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Accountable and prints the address to open, http://127.0.0.1:5173. The first start downloads packages, so it needs the internet. Press Ctrl+C to stop. |
| `npm test` | Runs every test. It uses databases of its own, so your data is safe. |
| `npm run check` | Checks formatting, lint, types and leaked secrets, then runs every test. It needs [gitleaks](https://github.com/gitleaks/gitleaks). |
| `npm run check:quick` | The same, without the end-to-end and speed tests |
| `npm run format` | Fixes the formatting |
| `npm run seed` | **Erases everything**, then loads the sample data |
| `npm run seed:empty` | **Erases everything**, and leaves Accountable empty |

Both seed commands erase without asking, and there's no undo. They only change a local SQLite file, so they refuse a live database with a plain message and change nothing. To seed a local file, set `DATABASE_URL=sqlite:///data/accountable.db` for that one command. They work whether or not Accountable is running; refresh the page afterwards. Copy the file first to keep a backup.

The sample data is dated relative to the day it's loaded. Run `npm run seed` shortly before a demo.

Restart `npm run dev` after changing the backend. Frontend changes show up by themselves.

## Progress

The first change, the MVP, is built. The design is mockup B, Current (`docs/mockups/b-current.html`). Phases refer to `docs/changes/mvp/plan.md`.

- **Phase 1, foundations:** done. Both servers, the database tables, the page frame and all three kinds of test.
- **Phase 2, records and rules:** done. The API for organizations, contacts, deals, activities and timelines.
- **Phase 3, sample data and figures:** done. The sample data, both seed commands and the dashboard's figures.
- **Phase 4, tables and forms:** done. Organizations, Contacts and Deals can be searched, sorted, added, edited and deleted.
- **Phase 5, record pages and activities:** done. Linked records, timelines and follow-ups.
- **Phase 6, pipeline:** done. Cards move by mouse or keyboard, and go back if saving fails.
- **Phase 7, dashboard:** done. Headline figures, charts, funnel, follow-ups and recent activity.
- **Phase 8, finish and check:** done, apart from the checks below. `npm test` passes and takes about 2 minutes.
- **Docs reorganized for future changes:** done. `docs/spec.md` describes the whole product, and each change has a folder in `docs/changes/`.
- **Coding standards:** done. `docs/STANDARDS.md` says how code should be written, and reviews check changes against it.
- **Checks:** done. `npm run check` runs them all, and `npm test` now needs at least 80% unit test coverage.
- **Hooks:** done. A pre-commit hook formats and checks what's staged. In Claude Code, one hook runs `npm run check:quick` at the end of each turn, and another blocks edits to `.env`.
- **CI:** done. `.github/workflows/ci.yml` runs gitleaks and then `npm run check:quick` on every push to any branch. It leaves out the end-to-end and speed tests, which `npm run check` runs on your computer.
- **Dark mode:** done. The account menu chooses Light, Dark or System, and the browser remembers the choice. The accessibility checks run in both modes. See `docs/changes/dark-mode/`.
- **Improving the harness:** done. `docs/IMPROVE.md` says what to go over before each merge. Each change's review findings are kept in its folder as `review.md`, so that a mistake made twice can be spotted.
- **Project subagents:** done. `reviewer` reviews a branch against `docs/REVIEW.md` and changes nothing. `ui-check` checks the running app in the browser against the brand skill and `docs/spec.md`, and saves screenshots to `.playwright-mcp/`. Both are in `.claude/agents/` and run on Sonnet.

The dashboard and pipeline have been compared with mockup B pixel by pixel at 1280 and 1920 wide, with the sample data loaded on 21 Dec 2026, and under 1% differs.

- **Multi-user change:** built, pending the checks below. Sign-in through Supabase on every page, who added and who last changed each record, search in the top bar, the account menu with the theme and sign-out, and the Render setup (`render.yaml`, and `npm run serve` to run the built app the way Render does). The database now uses Alembic migrations, which run at every start. See `docs/changes/multi-user/`. Its checks pass on SQLite: the unit tests, the end-to-end tests and the accessibility checks in both modes.

## Fixed after review

- The deal form keeps a close date the user typed when the stage changes. Closing a deal still swaps a blank or future date for today.
- A deleted record's id is never given to a new one, so its old address says "not found". This applies to databases created from now on. An older `data/accountable.db` needs replacing: stop Accountable, move that file somewhere safe, then run `npm run dev`.
- Logging an activity saves the time shown. The time follows the clock until the user types one, and a typed time is always kept.
- Dropping a card on a full board is quicker. Cards that only changed place number are no longer drawn again.
- Multi-user, from the review of the branch: a session goes on working after its token is renewed; signing out works without a connection; a new record no longer says it was changed; initials follow U13; the app won't start while strangers can sign up (U14); and a migration closes Supabase's Data API to every table (C5).

## Still to check

- Multi-user: Supabase's tables were still open to anyone with the publishable key on 22 Dec 2026, because migration `0003` hadn't run on the live database. Turn off both kinds of sign-up in the dashboard, restart the app, and look at the security advisor.
- Multi-user: the review's nits and undecided points, and dark mode's findings, are still open. They're in each change's `review.md`.
- Multi-user, needs your Supabase account: start the app once so the newest migration runs, then check that Supabase's security advisor no longer lists tables without row-level security. Also run the migrations against Supabase, sign in with a real user from the Supabase dashboard, walk every page, search, the menu and sign out, and check that `npm run seed` refuses with its message. Then deploy from `render.yaml` and measure the first request after a sleep against the one-second budget (G7). The first deploy to Render failed, because the Node runtime installs Python only when it's first used, and its installer's messages broke uv's check of it. `render.yaml` now uses the Python runtime (H7), which hasn't been run on Render yet.
- Multi-user: the one-second limit on each unit test is checked on the backend only. The backend's is timed in a run of its own, without coverage, which had pushed tests over the limit on a slow day.
- Start a fresh copy, disconnect from the internet and use it. So far this has only been tried with downloads blocked.
- Run it on a Mac, and start it on Linux with `npm run dev`. The unit tests pass on Linux in CI, and everything else so far was on Windows.
- Ask someone new for a first impression, and watch a new user add a contact, a deal and a follow-up without help.
- Look at every screen in dark mode at 1920 wide. The dashboard, pipeline, deals, forms and dialogs have been checked at 1280.
- Use it for a week of real work.

## Ideas for later

- Make the UI easy to use on tablets and mobile phones. At the moment it only works well on a desktop.
- Make every screen responsive, so the layout fits every device size from small phones to wide desktop screens.
