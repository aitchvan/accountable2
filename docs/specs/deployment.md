# Deployment

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

- **H1.** The app runs as one web service on Render's free plan. FastAPI serves the built frontend and the API, and the app answers at its `onrender.com` address.
- **H2.** Migrations run when the app starts, before it answers requests.
- **H3.** The Supabase settings are entered in Render, never in the repository. `render.yaml` describes the service without them.
- **H4.** Render checks that the app is up with `GET /api/health`, which needs no session (U1).
- **H5.** Render's free plan stops idle services. The first request after a pause waits while the app starts, so it can take longer than the one second in G7.
- **H6.** The built app can run on this computer the way Render runs it, signed in against Supabase.
- **H7.** The service uses Render's Python runtime, with Python 3.12, which the app is tested with. That runtime also has uv, and the Node that builds the frontend.
- **H8.** The service runs in the team's time zone, India (`Asia/Kolkata`), so "today" changes at the team's midnight. Late deals, follow-ups and the dashboard depend on it.
