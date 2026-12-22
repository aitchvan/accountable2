# Testing

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

`npm test` runs everything and needs nothing else running. It uses temporary databases and its own ports, never `data/accountable.db`.

- **Backend (pytest):** every rule in "Deals and stages" and "Deleting"; the dashboard figures against a small set of records worked out by hand; month ends and year ends; that sample data obeys the rules; and that a restart neither refills an empty database nor changes a used one. Tests set "today" themselves.
- **Frontend (Vitest):** search, sort and filter; form checks; totals after a move; going back after a failed save; the dark mode toggle; and formats. A type check runs alongside.
- **End to end (Playwright, in Chrome):** adding, finding, sorting, editing and deleting records; activities and follow-ups; dragging within and between columns and then refreshing; the dashboard's figures; the dark mode toggle, and that the choice survives a refresh; a restart and both seed commands. Automatic accessibility checks cover every kind of screen in both modes. Any unexpected browser console error or request to another address fails the test.
- **Speed (Playwright, by itself at the end):** G7, with 500 of each kind of record.
- **By hand:** a person uses the whole app in a real browser and checks every screen by eye at 1280 and 1920 pixels in both modes, because passing tests is necessary but isn't enough.
