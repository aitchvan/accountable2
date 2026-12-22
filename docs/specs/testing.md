# Testing

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

`npm test` runs everything and needs nothing else running. It uses temporary databases and its own ports, never `data/accountable.db`. It never touches Supabase, and it runs with or without the Supabase settings in `.env`. It needs no internet connection. CI runs the same tests without any secrets. Every unit test runs in under a second on this computer.

- **Backend (pytest):** every rule in "Deals and stages" and "Deleting"; the dashboard figures against a small set of records worked out by hand; month ends and year ends; that sample data obeys the rules; and that a restart neither refills an empty database nor changes a used one. Tests set "today" themselves. Also: every route except `/api/health` refuses without a valid session; a request can't name who is acting; who added and who last changed each record (U9 to U12); and search (F1 to F4).
- **Frontend (Vitest):** search, sort and filter; form checks; totals after a move; going back after a failed save; the theme menu, including System following the device; the sign-in screen and its message; the initials in the menu; search results and their empty message; and formats. A type check runs alongside.
- **End to end (Playwright, in Chrome):** signed out, every page shows the sign-in screen; signing in and out; adding, finding, sorting, editing and deleting records; activities and follow-ups; dragging within and between columns and then refreshing; the dashboard's figures; search finding an organization, a contact and a deal; the theme choice in the menu, and that it survives a refresh; a restart and both seed commands. Automatic accessibility checks cover every kind of screen in both modes. Any unexpected browser console error or request to another address fails the test.
- **Signing in during tests:** the end-to-end tests and ui-check sign in through a test sign-in that never reaches Supabase and that the deployed app doesn't offer. No real password is used.
- **Speed (Playwright, by itself at the end):** G7, with 500 of each kind of record.
- **By hand:** a person uses the whole app in a real browser and checks every screen by eye at 1280 and 1920 pixels in both modes, because passing tests is necessary but isn't enough.
