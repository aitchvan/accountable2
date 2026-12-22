# Architecture

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Architecture

```
Browser: React app -> /api -> FastAPI -> services -> SQLAlchemy Core -> SQLite file
```

- Vite serves the frontend on port 5173 and passes `/api` to FastAPI on port 8000. Both listen only on this computer (`127.0.0.1`), because there's no sign-in. For the same reason, the API refuses requests addressed to any host but `127.0.0.1` or `localhost`.
- The rules live in the backend, in the services layer. Routes only check input and shape output. The frontend repeats a rule only to preview it, such as a form's probability or the totals after a drop, and the backend's answer replaces the preview.
- Database access stays in one layer and uses only features that SQLite and Postgres share, so a move to Supabase would change the connection and not the rules.
- `backend/clock.py` is the only source of "today" and "now" in the backend, so tests can set them.
- `ACCOUNTABLE_DB`, `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT` change the database file and the ports. The tests use them.

```
frontend/src/   api/  components/  features/{dashboard,organizations,contacts,deals,pipeline,activities}/
                lib/  styles/  test/
backend/        main.py  config.py  clock.py  errors.py  schemas.py  seed.py  sample_data.py
                routes/  services/  db/  tests/
e2e/            Playwright tests
scripts/        dev.mjs  test.mjs
data/           accountable.db (ignored by git)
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
