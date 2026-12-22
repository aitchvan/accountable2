# General

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## General

- **G1.** The app has five sections, always reachable from a sidebar: Dashboard, Organizations, Contacts, Deals and Pipeline. It opens on the Dashboard.
- **G2.** Every record page has its own address, so refresh, back and forward work. An unknown address or deleted record shows a "not found" page with a way back. A deleted record's address never opens another record.
- **G3.** Every change is saved in the database before the app reports it as saved. If saving fails, the app says so and keeps what the user typed.
- **G4.** Every screen has loading, empty and error states. An error state offers a retry. An empty section explains itself and has a button to add the first record; a search or filter with no matches offers to clear it.
- **G5.** Everything can be done with a keyboard, focus is always visible, and text and controls meet WCAG AA contrast. Color is never the only sign of a status. Motion is cut out for people who ask their computer for less of it.
- **G6.** The app supports current Google Chrome at 1280 pixels wide and up, in light mode and dark mode.
- **G7.** With 500 of each kind of record, every screen is usable within 1 second, and searching, sorting and dragging show no visible delay on an ordinary laptop. Handling more than that isn't a goal.
- **G8.** The app loads nothing from the internet except Supabase, which it uses for sign-in and for its data. Fonts and icons come with it.
- **G9.** A menu under the person's initials, on every page, holds the theme: Light, Dark or System. The chosen theme switches the whole app, including charts, dialogs and messages. Light is the start, whatever the computer's own setting. System follows the device's setting and changes with it while the app is open. The choice is remembered in the browser, so a refresh, a restart or a seed command doesn't change it, and a page opens in the chosen theme without showing the other first.

## Screens

| Address | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Table, record page |
| `/contacts`, `/contacts/:id` | Table, record page |
| `/deals`, `/deals/:id` | Table, record page |
| `/pipeline` | Board |

A table's address also holds its `search`, `sort`, `order` and `status`. Signed out, every address shows the sign-in screen (U1).

- **Frame:** a top bar across the page, which stays in view, holds the name "Accountable", the search box (F1) and, at its right end, the user menu under the person's initials (U13). Below it is a fixed sidebar with the five sections, and beside it a header with the page title and its main action. On the Dashboard and the Pipeline, that's adding a deal. The top bar has no line under it. A "Skip to content" link appears for keyboard users.

- **Forms:** adding and editing use a panel that slides in from the right, so the user keeps their place. Closing it with unsaved changes asks first. Organization and contact pickers can be searched, and people at the deal's organization come first. A date that's only partly typed is caught.
- **Messages:** a short message confirms each save or delete, then goes after a few seconds. Errors stay until dismissed. The board shows a card's move without a message.
- **Formats:** money as `$12,500`, with cents only when there are any, and shortened in charts, such as `$96K`. Dates as `21 Dec 2026`; in the dashboard's lists and on follow-ups, this year's leave out the year. Times use the 24-hour clock.
