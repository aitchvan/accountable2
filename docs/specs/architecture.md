# Architecture

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Architecture

```
Browser: React app, signed in with Supabase -> /api with the session -> FastAPI, which checks the session -> services -> SQLAlchemy Core -> Postgres on Supabase
```

- In development, Vite serves the frontend on port 5173 and passes `/api` to FastAPI on port 8000. Both listen only on this computer (`127.0.0.1`).
- When deployed, one FastAPI server serves the built frontend and the API, on the address Render gives it (H1).
- The rules live in the backend, in the services layer. Routes only check input, check the session and shape output. The frontend repeats a rule only to preview it, such as a form's probability or the totals after a drop, and the backend's answer replaces the preview.
- Database access stays in one layer and uses only features that SQLite and Postgres share. The app runs on Postgres on Supabase and the tests on SQLite, with the same rules.
- `backend/clock.py` is the only source of "today" and "now" in the backend, so tests can set them.
- Settings come from `.env` in development and from Render when deployed, never from the repository: `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. `npm run dev` stops with a plain message that names any of them that's missing. `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT` change the ports. The tests point `DATABASE_URL` at their own SQLite files.

```
frontend/src/   api/  components/  features/{auth,search,dashboard,organizations,contacts,deals,pipeline,activities}/
                lib/  styles/  test/
backend/        main.py  config.py  clock.py  errors.py  schemas.py  seed.py  sample_data.py
                routes/  services/  db/  tests/
e2e/            Playwright tests
scripts/        dev.mjs  test.mjs
data/           accountable.db (ignored by git; the local SQLite file)
render.yaml     the Render service (no secrets)
```

`scripts/dev.mjs` uses only what comes with Node.js, so it can install missing or outdated packages and then start both servers. Stopping it stops both.

## Libraries

| Need | Choice |
| --- | --- |
| Pages and addresses | React Router |
| Fetching and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Forms and checking input | React Hook Form with Zod |
| Drag and drop | dnd-kit |
| Charts | Recharts. The funnel is drawn as SVG, because Recharts has none that runs sideways. |
| Dialogs, menus and messages | Radix UI, styled with Tailwind CSS |
| Pickers that can be searched | cmdk, inside a Radix UI popover |
| Icons | Lucide |
| Sign-in | Supabase Auth, email and password |
| Checking each session on the backend | Supabase, on every request |
