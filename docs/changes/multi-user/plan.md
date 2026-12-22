# Plan: sign-in, search and a user menu

This is how the change in `intent.md` gets built, against the spec in `docs/spec.md` and its area files. It names files and their order; it doesn't write any code.

## Files that change

The work is split into eleven parts. Every file belongs to one part, except a few that a later phase hands on, which are marked "then". Parts in the same phase share no file, so each one can go to a different agent. Within a phase, the order in "Order of work" still applies where a part needs another's output.

### Phase 1: sign-in and the database

**Part 1: database** (`backend/db/`, migrations, dependencies)

- `backend/db/schema.py`: the `users` table; `created_by`, `updated_by` and `updated_at` on organizations, contacts, deals and activities.
- `backend/db/connection.py`: connects through `DATABASE_URL`, to SQLite (tests and the local seed file) or to Postgres (Supabase). Foreign-key pragmas apply to SQLite only. The write lock stays.
- `backend/config.py`: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and the test sign-in switch (`ACCOUNTABLE_TEST_AUTH`, off by default). The app refuses to start when the switch is on and `DATABASE_URL` points at Supabase. Replaces `ACCOUNTABLE_DB`.
- `backend/migrations/` (new): Alembic's `env.py`, and two revisions: `0001` creates the current tables, and `0002` adds `users` and the attribution columns.
- `alembic.ini` (new), `pyproject.toml`, `uv.lock`: Alembic as a dependency. See Risks.
- `backend/tests/test_migrations.py` (new), `backend/tests/test_schema.py`, `backend/tests/test_startup.py`: the new columns and constraints, and that a restart neither reruns nor changes anything.

**Part 2: sign-in on the backend** (`backend/auth/`, the API's entry point)

- `backend/auth/__init__.py`, `backend/auth/session.py` (new): checks each session with Supabase, and provides the `current_user` dependency. With the test switch on, it accepts only the test account's token.
- `backend/auth/fake_sign_in.py` (new): the test account. Imported only when the test switch is on.
- `backend/services/users.py` (new): records the signed-in person on each request, and writes only when the name or email has changed.
- `backend/db/users.py` (new): the queries for the `users` table.
- `backend/errors.py`: a 401 error and its handler.
- `backend/main.py`: removes the localhost-only host check; moves the health route to `/api/health`; turns off `/api/docs` and `/api/openapi.json`; applies `current_user` to every API router except health.
- `backend/routes/common.py`: the `CurrentUser` type that routes take.
- `backend/tests/conftest.py`: the app fixture uses the fake sign-in, and the default client is signed in. Adds a signed-out client.
- `backend/tests/test_sign_in.py` (new).

**Part 3: attribution on the backend** (records, activities, the routes that write them)

- `backend/db/queries.py`: writes `created_by`, `updated_by` and `updated_at`, and reads the names back.
- `backend/services/records.py`, `backend/services/activities.py`, `backend/services/stages.py`: take the acting person, set who changed each record, and update the contact in a Won deal (D4).
- `backend/schemas.py`: `added_by` and `changed_by` in the responses. Requests that send `created_by` or `updated_by` are refused by the existing rule for unknown fields.
- `backend/routes/organizations.py`, `contacts.py`, `deals.py`, `activities.py`: take `CurrentUser` and pass it to the services. `dashboard.py` doesn't change.
- `backend/tests/test_attribution.py` (new).

**Part 4: seed, settings and starting** (`backend/seed.py`, `scripts/`)

- `backend/seed.py`: `npm run seed` and `npm run seed:empty` refuse when `DATABASE_URL` points at Supabase, with a plain message, and change nothing.
- `backend/tests/test_seed.py` (new).
- `scripts/dev.mjs`: reads `.env` with Node's built-in loader, and stops with a message naming each missing setting. It doesn't fall back to SQLite.
- `scripts/test.mjs`: removes the Supabase settings and the test switch from the environment before running, so a developer's `.env` can't reach the tests.
- `scripts/settings.test.mjs` (new): tests the settings check. `scripts/test.mjs` runs it.
- `.env.example` (new): the three keys with no values. `.gitignore` already allows it.

**Part 5: sign-in in the browser** (`frontend/src/features/auth/`, the API client)

- `frontend/package.json`, `package-lock.json` (at the root, because `frontend/` is a workspace): Supabase's browser client as a dependency.
- `frontend/src/features/auth/` (new): `SignInScreen.tsx`, `AuthGate.tsx` (shows the sign-in screen when signed out, and opens the requested address after signing in), `session.ts` (the Supabase client and the sign-in and sign-out calls), and `testSession.ts` (the test account, built only when the test switch is set).
- `frontend/src/api/client.ts`: sends the session token with each request. A 401 ends the session and shows the sign-in screen.
- `frontend/src/App.tsx`: wraps the routes in `AuthGate`. Clears the cached data on sign-out.
- `frontend/vite.config.ts`: passes the test switch to the build, and refuses to build with it in production mode.
- `frontend/src/features/auth/*.test.tsx` (new).
- `e2e/sign-in.spec.ts` (new).

**Part 8: attribution in the browser** (record pages and timelines)

- `frontend/src/api/types.ts`: `added_by` and `changed_by` on the record types.
- `frontend/src/components/AddedBy.tsx` (new): "Added by" and "Last changed by" lines, and "Sample data" when there's no person.
- `frontend/src/components/RecordPage.tsx`: shows `AddedBy`. The organization, contact and deal page files change only if they draw their own header.
- `frontend/src/features/activities/Timeline.tsx` and `Timeline.test.tsx`: each entry shows who logged it (A7).
- `frontend/src/components/AddedBy.test.tsx` (new).
- `e2e/attribution.spec.ts` (new).

**Part 9: end-to-end harness and the agents** (`e2e/` shared code, `.claude/agents/`)

- `e2e/fixtures.ts`, `e2e/helpers.ts`, `e2e/build.ts`, `playwright.config.ts`: every test signs in through the test account, and fails if any request goes to Supabase.
- `e2e/persistence.spec.ts`: the restart and seed tests, updated for sign-in.
- `.claude/agents/ui-check.md`: signs in through the test account and reads the area files.
- `.claude/agents/reviewer.md`: reads the area files a change touches.

### Phase 2: search

**Part 6: search on the backend**

- `backend/db/search.py` (new): the name queries, with `lower()` on both sides and `%` and `_` escaped in what the user types.
- `backend/services/search.py` (new): groups the results and adds each contact's and deal's organization.
- `backend/search_schemas.py` (new): the response types for search.
- `backend/routes/search.py` (new): `GET /api/search?q=`.
- `backend/main.py` (then): includes the search router.
- `backend/tests/test_search.py` (new).

**Part 7: search in the browser**

- `frontend/src/features/search/` (new): `SearchBox.tsx`, `SearchResults.tsx`, `useSearch.ts` (over `api/client.ts`), `types.ts`.
- `frontend/src/components/Frame.tsx`: puts the search box in a new top bar (handed on to Part 10).
- `frontend/src/features/search/*.test.tsx` (new).
- `e2e/search.spec.ts` (new).

### Phase 3: user menu

**Part 10: theme and user menu**

- `frontend/src/lib/mode.ts`: adds System. Follows the device's setting and reacts when it changes. The choice is remembered.
- `frontend/src/lib/mode.test.ts` (new).
- `frontend/index.html`: sets the mode before the app loads, including System.
- `frontend/src/components/UserMenu.tsx` (new), with its test: initials, the theme choice, and sign out.
- `frontend/src/components/Frame.tsx` (then): the user menu goes in the top bar, and the sidebar's dark-mode toggle goes.
- `frontend/src/components/ModeToggle.tsx` and `ModeToggle.test.tsx`: deleted.
- `e2e/dark-mode.spec.ts`: replaced by `e2e/theme.spec.ts` (new), which covers the menu and System.
- `e2e/accessibility.spec.ts`: adds the sign-in screen, the menu and the search results, in both modes.

### Phase 4: deployment

**Part 11: deployment**

- `render.yaml` (new): one web service. It names the build and start commands, and that the Supabase settings are entered in Render. It has no values.
- `backend/main.py` (then): serves `frontend/dist`, with addresses such as `/deals/3` returning the app. Unknown `/api` paths return JSON 404, and the API routes aren't shadowed.
- `backend/tests/test_static.py` (new).
- `package.json` (root): an npm script that builds the frontend and runs the built app the way Render runs it.
- `docs/STATUS.md`: what's done.

## Order of work

**Phase 1: sign-in and the database.** The database comes first, because everything else needs its tables.

1. **Part 1** (database). Exit when `npm run check:quick` passes the migration tests and the existing tests on SQLite.
2. **Part 2** (sign-in backend) and **Part 4** (seed, settings and starting) in parallel. Part 2 needs the `users` table from Part 1. Part 4 needs the settings from Part 1. Exit when every route but health refuses a signed-out request, and the seed refusal test passes.
3. **Part 3** (attribution backend). It needs `CurrentUser` and the users service from Part 2.
4. **Part 5** (sign-in in the browser). It can start once Part 2 has the token check and the 401, so it runs alongside Part 3.
5. **Part 8** (attribution in the browser). It needs the response shape from Part 3 and the client from Part 5.
6. **Part 9** (end-to-end harness). It needs the test account from Part 2 and the sign-in screen from Part 5.

Exit of phase 1: `npm run check:quick` passes, and the sign-in and attribution end-to-end tests pass. Then `npm run check` passes with and without `.env`.

**Phase 2: search.** Part 6 and Part 7 can run in parallel: the response shape is in the spec's API table and in `search_schemas.py`. Part 7 needs Part 6's route to run its end-to-end test. Exit: `npm run check` passes, including the search end-to-end test.

**Phase 3: user menu.** Part 10, after search. It takes over `Frame.tsx` from Part 7. Exit: `npm run check` passes, including the theme and accessibility end-to-end tests in both modes.

**Phase 4: deployment.** Part 11. Exit: the built app runs locally the way Render runs it, signed in against Supabase (H6, by hand, see Proof). Then `docs/STATUS.md` is updated, and the reviewer checks the branch against the spec.

Each phase ends with `npm run check:quick` on the branch, so a failure is found before the next part starts.

## Risks

Recommendations are marked. Each item that needs your approval is listed as a decision.

1. **Migrations need a tool, which is a new dependency.** Recommended: Alembic. The spec's old known limit already named it, and it's the usual choice for SQLAlchemy. A hand-written runner would be custom code, which `docs/STANDARDS.md` discourages. **Decision needed: approve Alembic.**
2. **The browser's Supabase client is a new dependency.** Recommended: `@supabase/supabase-js`. It handles session storage and refresh. Calling Supabase's sign-in endpoints directly would mean writing that refresh logic ourselves. **Decision needed: approve the client.**
3. **Each request checks the session with Supabase.** Recommended: call Supabase on every request, with no cache, so a removed user or a signed-out session stops working at once. It adds one network round trip per request, and if Supabase is down, the app is down. The alternative is verifying the token locally, which is a new dependency and must handle key rotation. Measure the round trip against the G7 one-second budget before committing.
4. **The test sign-in must never reach the deployed app.** It sits behind a backend switch and a build switch, both off by default. The backend refuses to start with the switch on and a Supabase `DATABASE_URL`. The build refuses the switch in production mode. Render's `render.yaml` never sets either. Proof tests cover each of these.
5. **Every request writes the user's row when it changes.** The write lock is per process, so a write on each request would slow the app. Mitigation: read first, and write only when the name or email has changed.
6. **Case-insensitive search can differ between SQLite and Postgres.** `lower()` folds only ASCII letters on SQLite, so "É" and "é" may match differently on the two. The alternative, folding case in Python, gives identical results but loads every name, which the standards discourage. Recommended: `lower()` on both sides, with ASCII covered by tests and the accented case stated as a known gap. **Decision needed: accept the gap, or fold case in Python.**
7. **The tests run on SQLite, but production runs on Postgres.** Differences include identity columns, `ON DELETE` behavior, date and money types, and `lower()`. The migrations and the end-to-end tests are proven on Supabase by hand (H6). An automated Postgres run would need a local Postgres, which the tests don't yet have. **Decision needed: add a local Postgres run to `npm run check`, or rely on the hand check.**
8. **The app assumes one server process.** The write lock and the position renumbering only hold inside one process. Render's free plan runs one instance, but scaling out would let two writes race. Recorded here so the spec isn't read as allowing it.
9. **Render's free plan sleeps when idle.** The first request after a sleep can exceed G7's one second. The spec says so (H5). It can't be fixed in code without a paid plan.
10. **The top bar may push the dashboard's headline figures below the fold at 1280 × 800.** The spec requires them visible without scrolling. Check by eye and with the ui-check agent in phase 3.
11. **Local data isn't moved, and the local seed file is now only a seed target.** The app never reads `data/accountable.db`, so the seed commands only change that file. This follows the intent's answer, but it's confusing. Consider removing the local seed target in a later change.
12. **Unit tests must stay under one second each.** Recommended: a check in `backend/tests/conftest.py` that fails any test over one second. It needs no new dependency. The frontend gets the same check through Vitest's reporter.
13. **Secrets.** The publishable key is in the browser bundle by design. The service-role key is never used. `.env` stays out of git, and `.env.example` holds no values. Gitleaks covers the rest.
14. **Developer settings must not leak into tests.** `scripts/test.mjs` clears the Supabase settings and the test switch, and the backend tests set `DATABASE_URL` themselves. A test proves that pytest makes no network call with real-looking settings in `.env`.
15. **Spec wording needs two fixes.** The spec says `GET /health`, but the route is `/api/health`, and it says `/docs` where the route is `/api/docs`. The spec should name the real paths.
16. **The end-to-end tests now depend on the sign-in screen.** A failure in sign-in would fail every test. Mitigation: the sign-in end-to-end tests run first, and the fixture reports a sign-in failure separately.

## Proof

Nothing counts as done until these pass. The unit tests run in `npm run check:quick`, and the end-to-end tests run in `npm run check`.

### Unit tests: backend (pytest)

- **Sign-in** (`test_sign_in.py`): every API route except `/api/health` refuses a signed-out request. The list comes from the app's routes, so a new route is covered without a change to the test. A bad or missing token gets a 401. The person comes from the token. A request that names `created_by` or `updated_by` is refused. `/api/docs` and `/api/openapi.json` return 404.
- **Users** (`test_sign_in.py`): the first request creates the row. A changed name updates it. An unchanged request writes nothing, counted with a write spy.
- **Attribution** (`test_attribution.py`): adding a record sets both fields. Editing changes only `updated_by` and `updated_at`. Moving a deal sets `updated_by` on the deal, and on the contact when a Won deal changes its status (D4). Logging and marking an activity done set its fields. Sample data has no person, and its responses show `null`. Responses carry `added_by` and `changed_by` names.
- **Migrations** (`test_migrations.py`): an empty SQLite file migrates to the head. A second start runs nothing. The models match the migrations, so Alembic's diff is empty. Existing rows survive a migration.
- **Seed** (`test_seed.py`): with a Supabase `DATABASE_URL` (a fake host; no connection is made), the seed commands exit non-zero with the message and change nothing. On SQLite they work as before.
- **Config** (`test_config.py`): a missing `DATABASE_URL` fails clearly. The test switch with a Supabase `DATABASE_URL` refuses to start. A Postgres URL is accepted without a connection.
- **Search** (`test_search.py`): partial names, any case, on organizations, contacts and deals. Results are grouped, and each contact and deal carries its organization. An empty query returns nothing. `%` and `_` typed by the user match literally. Accented letters are covered as a known gap, with a note in the test.
- **Static serving** (`test_static.py`, Phase 4): `/deals/3` returns the app. Unknown `/api` paths return a JSON 404. The API routes aren't shadowed.
- **Existing tests**: all still pass, with the signed-in default client. Coverage stays at or above 80%. Each test runs in under one second, checked by the conftest guard.

### Unit tests: frontend (Vitest) and types

- **Sign-in** (`features/auth/*.test.tsx`): the screen has email and password fields and no sign-up link. A wrong password shows the message and keeps the email. Signed out, the app shows the sign-in screen. After signing in, the requested address opens. A 401 from the API ends the session.
- **Client** (`api/client.ts` tests): the token is sent with each request.
- **Attribution** (`AddedBy.test.tsx`, `Timeline.test.tsx`): "Added by" with the name and date. "Sample data" when there's no person. The "Last changed by" line appears only when there's a change. Each timeline entry shows who logged it.
- **Search** (`features/search/*.test.tsx`): results are grouped with counts. Each result opens its record. An empty search shows nothing. No matches shows the message and offers to clear.
- **Theme and menu** (`mode.test.ts`, `UserMenu.test.tsx`): Light, Dark and System. System follows a change in the device's setting. The choice is remembered. Initials come from the display name, or from the email when there's no name. Sign out is in the menu.
- **Types**: `tsc --noEmit` passes for the frontend.

### End-to-end tests (Playwright, Chrome)

- **Sign-in** (`sign-in.spec.ts`): signed out, every address shows the sign-in screen, including an unknown address and a record address. Signing in opens the requested address. A wrong password shows the message. Signing out returns to the sign-in screen. When the session ends during a form, the next save fails with the message, and the typed text stays. No request goes to Supabase.
- **Search** (`search.spec.ts`): finds an organization, a contact and a deal by part of a name, in any case. Choosing a result opens its record page. With no match, the message appears and the clear button works.
- **Attribution** (`attribution.spec.ts`): adding a deal shows "Added by" the test person. Editing it shows "Last changed by". A logged activity shows who logged it. Sample data shows "Sample data".
- **Theme** (`theme.spec.ts`): the menu switches between Light, Dark and System. System follows an emulated change in the device's setting. The choice survives a refresh and a seed command. No flash of the other mode.
- **Accessibility** (`accessibility.spec.ts`): automatic checks on the sign-in screen, the search results and the open menu, in both modes. The menu and search are reachable from the keyboard, and focus is visible.
- **Existing specs** (records, rules, pipeline, dashboard, activities, contacts, navigation, persistence): pass unchanged apart from the sign-in fixture. A console error or a request to another address still fails the test.
- **Speed** (`speed.spec.ts`): G7 still holds with 500 of each record, and a search over that data returns within the same budget.

### By hand (needs your Supabase account)

- **H6, the built app on this computer:** run the migrations against Supabase and check that the sample data loads once. Sign in with a real user from the Supabase dashboard. Walk every page, search, the menu, and sign out. Run `npm run seed` and confirm it refuses with the message.
- **Spec check**: `npm run check` passes with `.env` present and absent, with Supabase blocked at the network. This shows the criterion that the check never touches Supabase.
- **Dashboard fit**: check the headline figures at 1280 × 800 by eye, and run the ui-check agent against the built app.
- **Render**: deploy from `render.yaml`, then measure the first request after a sleep against G7.
- **Review**: the reviewer agent checks the branch against `docs/REVIEW.md`, with the area files the change touches.
