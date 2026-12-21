# Spec: Accountable

This describes the whole product as it stands today: what it's for, what it does and how it's designed. It's the authority on both. `docs/TECH_STACK.md` has the stack, and `docs/STATUS.md` says how to run it.

Codes such as D3 name one requirement each. Code and tests refer to them, so a code keeps its meaning: give a new requirement a new code, and don't reuse an old one.

## Purpose

### The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies they deal with, who their contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### The product

Accountable is a business management system. Today it's a complete sales CRM for one person, running on their own computer. It's meant to grow into a full Business OS, including ERP.

It serves two kinds of people:

- **Someone seeing a demo**, often for the first time. The app opens on realistic sample data, and should look like a polished commercial product.
- **One salesperson**, who starts it empty and runs their real pipeline in it every day. They should be able to add a contact, a deal and a follow-up without instructions.

It should feel sharp, modern and professional. The dashboard and the pipeline matter most.

### Not included

Sign-in, user accounts or several users; following the computer's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data. No other systems are connected.

## Requirements

### General

- **G1.** The app has five sections, always reachable from a sidebar: Dashboard, Organizations, Contacts, Deals and Pipeline. It opens on the Dashboard.
- **G2.** Every record page has its own address, so refresh, back and forward work. An unknown address or deleted record shows a "not found" page with a way back. A deleted record's address never opens another record.
- **G3.** Every change is saved in the database before the app reports it as saved. If saving fails, the app says so and keeps what the user typed.
- **G4.** Every screen has loading, empty and error states. An error state offers a retry. An empty section explains itself and has a button to add the first record; a search or filter with no matches offers to clear it.
- **G5.** Everything can be done with a keyboard, focus is always visible, and text and controls meet WCAG AA contrast. Color is never the only sign of a status. Motion is cut out for people who ask their computer for less of it.
- **G6.** The app supports current Google Chrome at 1280 pixels wide and up, in light mode and dark mode.
- **G7.** With 500 of each kind of record, every screen is usable within 1 second, and searching, sorting and dragging show no visible delay on an ordinary laptop. Handling more than that isn't a goal.
- **G8.** After the first start, the app loads nothing from the internet. Fonts and icons come with it.
- **G9.** A toggle on every page switches the whole app between light mode and dark mode, including charts, dialogs and messages. The app starts in light mode, whatever the computer's own setting. It remembers the choice in the browser, so a refresh, a restart or a seed command doesn't change it, and a page opens in the chosen mode without showing the other first.

### Records

Names are required and can't be blank. Everything else is optional unless stated.

| Record | Fields |
| --- | --- |
| Organization: a company the business deals with | Name, website, industry, notes |
| Contact: a person it deals with | Name, email, phone, job title, organization, status (Lead, Qualified or Customer; starts as Lead) |
| Deal: a potential sale | Name, organization, main contact, stage (starts as New), value in US dollars (starts as $0), probability, close date |
| Activity: something that happened with a contact or deal | Type (Note, Call or Email), one contact or one deal, description, when it happened (starts as now), follow-up date, done |

A lead is a contact with the Lead status, so there's no separate list of leads.

- **R1.** An email must look like an email address. A website may be typed without `https://`, and only `http` and `https` links can be opened.
- **R2.** A deal's value is from zero to $1,000,000,000, with up to two decimals. Probability is a whole number from 0 to 100.
- **R3.** An activity's type and time are required, and its time can't be in the future. "Done" only applies when there's a follow-up date.
- **R4.** Names don't have to be unique.
- **R5.** Choosing a main contact on a deal with no organization fills in the contact's organization. The two are allowed to differ.
- **R6.** Names, industries, phone numbers and job titles can have up to 200 characters, emails 320, websites 500, and notes and descriptions 20,000. Spaces at the start and end are removed.

### Tables: Organizations, Contacts and Deals

- **T1.** Each table has a search box, headings that sort on click (ascending, then descending), an add button, and edit and delete on each row. It says how many records are shown.
- **T2.** Search ignores case and matches any part of any text shown in the row.
- **T3.** Stages sort in pipeline order and statuses from Lead to Customer. Blank values always come last.
- **T4.** Contacts can be filtered by status, with a count beside each one of the contacts that match the search. Search, sort and filter work together and survive a refresh.
- **T5.** Clicking a record's name opens its page. Linked organizations and contacts open theirs, and a website opens in a new tab.

| Table | Columns | First sorted by |
| --- | --- | --- |
| Organizations | Name, industry, website, contacts, open deals, open value | Name |
| Contacts | Name, organization, job title, email, phone, status | Name |
| Deals | Name, organization, main contact, stage, value, probability, close date | Close date |

### Record pages

- **P1. Organization:** its details, the value of its open deals, its contacts and its deals, with buttons to add a contact or deal already linked to it.
- **P2. Contact:** their details, a link to their organization, an email link, their deals and their timeline. A deal added here is already linked to them and their organization.
- **P3. Deal:** its details and expected revenue, links to its organization and main contact, and its timeline. The stage can be changed here too, and is saved straight away.
- **P4.** Every record page has edit and delete. After deleting, the user returns to that table.

### Deals and stages

The stages are New, Qualified, Proposal, Negotiation, Won and Lost. The first four are open, and Won and Lost are closed. Each has a usual probability of close:

| New | Qualified | Proposal | Negotiation | Won | Lost |
| --- | --- | --- | --- | --- | --- |
| 10% | 25% | 50% | 75% | 100% | 0% |

These rules apply wherever a stage changes: by dragging, on the deal's page or in its form.

- **D1.** A deal takes its new stage's usual probability. In the form, the user can then change it before saving. A probability set by hand is kept until the next stage change.
- **D2.** Won is always 100% and Lost always 0%, and neither can be edited.
- **D3.** A deal moving to Won or Lost gets today as its close date, unless the user typed another in the form. The date can be edited later, but a closed deal must have one, and it can't be in the future.
- **D4.** A deal moving to Won makes its main contact a customer. Reopening the deal doesn't undo this.
- **D5.** Reopening a deal keeps its close date, unless the user typed another in the form, and gives it the new stage's probability. A deal reopened a day or more after it closed therefore shows as late until it gets a new date.
- **D6.** Each stage change adds a timeline entry such as "Moved from Proposal to Negotiation". These entries can't be edited or deleted, and creating a deal or moving it within a column doesn't add one.
- **D7.** A deal created as Won or Lost follows D2 to D4.
- **D8.** A deal is late when it's open and its close date is before today. Late deals carry a "Late" label with the number of days, in the tables and lists of deals, on the card and on the deal's page.
- **D9.** Expected revenue is value times probability, added up exactly and rounded only for display.

### Pipeline

- **L1.** Six columns, one per stage, in order. Won and Lost show every deal, and each column scrolls by itself. Each card shows the deal's name, organization, value, probability and close date. Clicking a card opens the deal.
- **L2.** A card can be dropped anywhere in any column, and stays there after a refresh.
- **L3.** The board shows total value and expected revenue for open deals only. Each column shows its count, total value and expected revenue.
- **L4.** The card and figures update as soon as the card is dropped. If saving fails, they go back and a message says why.
- **L5.** Each column has an add button that opens the deal form with that stage chosen. New deals go to the top of their column.
- **L6.** A deal whose stage is changed elsewhere goes to the top of its new column.
- **L7.** Cards can be moved with the keyboard, and each move is announced to screen readers. Each card has a grip button: Space or Enter picks the card up and drops it, the arrow keys move it, and Escape cancels.

### Activities and follow-ups

- **A1.** An activity can be logged from any contact or deal page, and edited or deleted from its timeline.
- **A2.** Timelines run newest first by when things happened, and mix activities with stage changes.
- **A3.** A contact's timeline includes entries from the deals where they're currently the main contact, each labeled with its deal.
- **A4.** A follow-up is overdue when its date is before today, and otherwise upcoming, with "Today" labeled. It can be marked done, or not done again, from the timeline. On the dashboard it can be marked done, which takes it off the list.
- **A5.** The time on the form for a new activity follows the clock until the user types one. A typed time is kept.
- **A6.** A follow-up has no text of its own. It shows its activity's description, or the type if there isn't one.

### Dashboard

- **B1. Headline figures:** open pipeline, with the number of open and late deals; expected revenue; revenue won this month compared with last month; and deals won this month, with last month's number.
- **B2. Line chart:** revenue won for each of the last 12 months, including this one.
- **B3. Bar chart:** number of deals won for the same 12 months. Both use the close date of Won deals, and months with no wins show as zero.
- **B4. Sales funnel:** for each stage from New to Won, the value and number of deals that reached it, whatever their date. A deal counts in its current stage and every stage before it. A lost deal counts up to the stage it was lost from, or New only if it was added as Lost.
- **B5. Open pipeline:** the value, expected revenue and number of deals in each open stage. This links to the Pipeline.
- **B6. Follow-ups:** all that aren't done, with overdue first and then by date. Each shows its description and its contact or deal, links to it, and can be marked done.
- **B7. Recent activity:** the 10 latest activities and stage changes, each linking to its contact or deal.
- **B8.** Every figure comes from the saved data and is up to date whenever the dashboard is opened, including after a change on another screen.
- **B9.** Charts show exact figures on hover, and the same figures are available as text for screen readers.
- **B10.** With no organizations, contacts or deals, a welcome takes the place of the figures, with buttons to add the first of each.

### Deleting

Deleting always asks first, in a dialog that names the record, or the activity's type, and gives the real counts. For example: "Delete Northwind? Its 3 contacts and 2 deals will be kept, with no organization. This can't be undone." There's no undo.

| Deleting | What's kept | What's deleted with it |
| --- | --- | --- |
| Organization | Its contacts and deals, with no organization | Nothing |
| Contact | Its deals, with no main contact, and those deals' activities | Activities logged on the contact |
| Deal | Its organization and contact | Its activities and stage changes |
| Activity | Its contact or deal | Its follow-up |

### Data and commands

- **C1.** `npm run dev` starts everything from a fresh copy of the repo and prints the address to open. If Node.js, uv or a free port is missing, it says so in plain words.
- **C2.** A new database is filled with sample data once. Restarting never adds to it or changes it.
- **C3.** `npm run seed` replaces all data with sample data. `npm run seed:empty` replaces it with nothing, and it stays empty after a restart. Both erase without asking. Both work whether or not the app is running, and an open page shows the result after a refresh.
- **C4.** Sample data has about 25 organizations in at least 6 industries, 60 contacts, 50 deals and 120 activities. It has wins in each of the last 12 months, deals in every stage, 3 to 5 late deals, and follow-ups that are overdue, due today and upcoming. It's dated relative to the day it's loaded. It obeys every rule above, uses invented companies and people, and uses `example.com` addresses.

## Design

### Architecture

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

### Libraries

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

### Data model

All tables have an integer `id` and a `created_at`. Times are stored in UTC and dates as plain dates. "Today" is the date on the user's computer.

| Table | Columns |
| --- | --- |
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `status`, `organization_id` |
| `deals` | `name`, `stage`, `value_cents`, `probability`, `close_date`, `position`, `organization_id`, `contact_id` |
| `activities` | `type`, `description`, `occurred_at`, `follow_up_date`, `done`, `contact_id`, `deal_id` |
| `stage_changes` | `deal_id`, `from_stage`, `to_stage`, `changed_at` |
| `app_meta` | `key`, `value`: records that the database has been set up |

- Links to organizations and main contacts are cleared when the record is deleted (`ON DELETE SET NULL`). Activities and stage changes are deleted with their record (`ON DELETE CASCADE`).
- SQLite ignores these rules unless told otherwise. They're turned on for each connection with `sqlite3`'s `setconfig`, which needs no raw SQL.
- The ids of deleted organizations, contacts, deals and activities are never given to new ones (`AUTOINCREMENT` in SQLite).
- Checks in the database enforce the allowed stages, statuses and types, a value of zero or more, the range of probability, and that an activity has exactly one of `contact_id` and `deal_id`.
- Money is stored as whole cents to avoid rounding errors.
- `position` orders cards within a stage. A move renumbers the column the card lands in.
- A stage change, its timeline entry, the new positions and the contact's status are saved in one transaction, so they all happen or none do.
- Changes are saved one at a time, so one that reads before it writes can't act on old card positions.
- The sample data and the `app_meta` marker are also saved in one transaction. Startup loads sample data only if the marker is missing, which is how an empty database stays empty.
- The seed commands clear and refill the tables instead of deleting the file, because Windows won't delete a file that's in use.

### API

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
| `GET` `/health` | Says the backend is up, for `npm run dev` and the tests |
| `GET` `/docs`, `/openapi.json` | FastAPI's own reference for developers. The app doesn't use it, and the page itself needs the internet. |

- Invalid input returns 422 with a message for each field, which the form shows beside it. Fields the API doesn't know are refused. A missing record returns 404.
- An edit changes only the fields that are sent.
- A deal's response includes `expected_cents`, `is_late` and `days_late`, so every screen agrees.
- The client sends card moves one at a time, in order, so quick drags can't be saved out of order.
- After any change, the client marks everything it has fetched as out of date and refetches what's on screen, because one change can show anywhere.

### Screens

| Address | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Table, record page |
| `/contacts`, `/contacts/:id` | Table, record page |
| `/deals`, `/deals/:id` | Table, record page |
| `/pipeline` | Board |

A table's address also holds its `search`, `sort`, `order` and `status`.

- **Frame:** a fixed sidebar with the five sections and, at the bottom, the dark mode toggle, which has an icon and a label naming the mode it switches to, and is always in view. Beside it is a header with the page title and its main action. On the Dashboard and the Pipeline, that's adding a deal. A "Skip to content" link appears for keyboard users.
- **Dashboard:** headline figures across the top, then the open pipeline as a band of color with one block per open stage, as wide as its share of the value, then the line chart beside the bar chart, then the funnel across the full width, then follow-ups beside recent activity. Headline figures and the revenue chart are visible at 1280 by 800 without scrolling.
- **Pipeline:** board totals above six equal columns with solid headings, which fit at 1280 pixels without sideways scrolling. Column headings stay visible while cards scroll. A gap shows where a dragged card will land.
- **Tables:** search and filter sit above the table and the add button is in the page's header. The headings stay visible. Money and numbers are right-aligned.
- **Record pages:** details on the left, with a contact's deals below them. The timeline, or an organization's contacts and deals, is on the right. The activity form is at the top of the timeline.
- **Forms:** adding and editing use a panel that slides in from the right, so the user keeps their place. Closing it with unsaved changes asks first. Organization and contact pickers can be searched, and people at the deal's organization come first. A date that's only partly typed is caught.
- **Messages:** a short message confirms each save or delete, then goes after a few seconds. Errors stay until dismissed. The board shows a card's move without a message.
- **Formats:** money as `$12,500`, with cents only when there are any, and shortened in charts, such as `$96K`. Dates as `21 Dec 2026`; in the dashboard's lists and on follow-ups, this year's leave out the year. Times use the 24-hour clock.

### Brand

From the `brand` skill, which wins if the two ever differ. The darker shades, tints and grays below aren't in the skill. They were chosen for this product, and each text color has at least 4.5 contrast on the backgrounds given. These sections describe light mode, and "Dark mode" below says what changes.

**Colors**

| Color | Base | Text on it | Darker shade | Tint | Used for |
| --- | --- | --- | --- | --- | --- |
| Sea Green (primary) | `#06D6A0` | Midnight | `#067A5D` | `#DAF9F1` | Main buttons, selected items |
| Marigold (secondary) | `#FFC145` | Midnight | `#8A5A00` | `#FFF6E3` | Second color in a set, follow-ups due today |
| Coral (tertiary) | `#F78C6B` | Midnight | `#B0431F` | `#FEEEE9` | Third color in a set |
| Cerulean (information) | `#118AB2` | White, large only | `#0D6E8F` | `#DBEDF3` | Links, information, focus ring |
| Raspberry (alert) | `#EF476F` | White, large only | `#C42350` | `#FDE3E9` | Late, overdue, errors, delete |

- **Darker shades** are for colored text on white, the page background or the color's own tint, and for buttons, headings and labels with small white text. White on the base Cerulean and Raspberry has a contrast of only 4.0 and 3.6. "Large" means at least 24 pixels, or 19 pixels bold.
- **Ink** is Midnight `#073B4C` on light backgrounds and Sea Mist `#CDD8DB` on dark ones. Text on Midnight labels, headings and messages is white. Secondary text is `#4A6B78`.
- **Labels** for stages, statuses and lateness use the darker shade on the tint, and always include the word. Won and Lost are the exceptions below.

| Item | Color |
| --- | --- |
| New, Qualified, Proposal, Negotiation | Sea Green, Marigold, Coral, Cerulean, in that order |
| Won | Midnight with white text, and `#E1E9EB` as its tint on the board |
| Lost | Gray: `#4A6B78` on `#F0F4F5` as a label, and `#D3DDE0` with Midnight text over `#E6ECEE` on the board |
| Lead, Qualified, Customer | Cerulean, Marigold, Sea Green |
| Late, overdue | Raspberry |

The brand has five colors for six stages. Raspberry isn't used for one, because it's also the alert color and would make a win look like a problem.

**Dark mode**

The base colors stay the same. Text on base Sea Green, Marigold and Coral is still Midnight. The rest changes as follows:

| Item | Light mode | Dark mode |
| --- | --- | --- |
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards, sidebar, dialogs and inputs | White | Black `#000000` |
| Ink | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#4A6B78` | `#8FA6AF` |
| Input outline | `#6B8791` | `#6B8791` |
| Won | Midnight with white text, over `#E1E9EB` | Sea Mist with Midnight text, over `#1E3A45` |
| Lost as a label | `#4A6B78` on `#F0F4F5` | `#8FA6AF` on `#04232E` |
| Lost on the board | `#D3DDE0` with Midnight text, over `#E6ECEE` | `#46585F` with Sea Mist text, over `#12282F` |
| Messages | Midnight with white text | Sea Mist with Midnight text |
| Gridlines and hovered buttons | `#E3EAEC` | `#12333F` |
| Layer behind dialogs and side panels | Midnight at 35% | `#04232E` at 75% |
| Where a dragged card will land | Cerulean at 16% | `#62C0DF` at 30% |
| Scrollbars | `#B9C7CC` | `#46585F` |

A lighter shade takes the place of each darker shade, and each tint is dark:

| Color | Lighter shade | Tint |
| --- | --- | --- |
| Sea Green | `#5CE8C3` | `#063A2E` |
| Marigold | `#FFD27A` | `#3D2E0A` |
| Coral | `#FAAB92` | `#432117` |
| Cerulean | `#62C0DF` | `#0A3444` |
| Raspberry | `#F98BA5` | `#471524` |

- **Lighter shades** are for colored text on black, the page background or the color's own tint. As the background of a button, heading, label or message, a lighter shade has Midnight text.
- Won keeps the strongest contrast of the six stages, and Lost is a muted gray that can't be mistaken for it.
- Text and controls meet the same contrast rules as in light mode (G5).
- Menus, dialogs, side panels and a card being dragged have a faint Sea Mist glow, because a dark shadow can't be seen on black. Panels and cards have no shadow.
- A link inside a sentence is underlined, because its color is too close to the text around it.

**Charts**

- The revenue line is dark Sea Green, because the base color is too faint for a line on white. In dark mode it's the lighter shade. The deals won bars are Sea Green, and the funnel and open pipeline use the stage colors.
- Bars, funnel stages and the open pipeline's blocks are labeled with their figures, so nobody has to rely on a pale color. The revenue line labels its best and latest months. Axis text is secondary ink and gridlines are faint.
- Fills are flat, or a tint under the line. No gradients.

**Fonts**

| Font | Used for |
| --- | --- |
| Instrument Sans | Headings and body |
| JetBrains Mono | Figures: headline numbers, money, percentages, dates in tables, chart axes |
| Instrument Serif | A tagline or quote only, such as the welcome line on the empty dashboard |

- The three fonts come from their Fontsource packages, not from Google's servers, so they work offline (G8).
- Main sizes: 14 pixels for body and tables, 12 at the smallest, 16 for panel headings, 24 for page titles and 32 for headline figures. Figures on the board and the open pipeline are between 15 and 22.
- A number inside a sentence stays in Instrument Sans.

**Surfaces**

- The page background is `#F0F4F5`, or `#04232E` in dark mode. Panels are white, or black in dark mode, with 12-pixel rounded corners, a very soft shadow and no outline. Pipeline cards are the same, with 10-pixel corners.
- No panel or card has a border on one edge, including to show a card's stage or lateness, and there's no line across the top of the page.
- Buttons and inputs have 8-pixel corners. Inputs do have an outline, `#6B8791`, so they can be seen on white and on black.
- Spacing is mostly in steps of 4 pixels: 24 between panels and 20 inside them, with 12 inside pipeline cards.
- The sidebar is the same color as panels, and the current section has ink text on a Sea Green tint.

**Logo**

The brand has no logo, so the name "Accountable" is set in Instrument Sans, semibold. Don't invent a symbol for it.

**Wording**

- Use plain business English with short labels, no jargon and no exclamation marks: "Add deal", "Deal saved", "No deals yet".
- Say what happened and what to do next: "Couldn't save the deal. Check that Accountable is still running, then try again."
- Money always shows its currency, including in charts and short forms: `$12,500`, `$1.2M`.

**Design tokens**

Colors, fonts, sizes, corners and shadows are defined once as CSS variables in the Tailwind theme, `frontend/src/styles/theme.css`, and named for their job (`surface`, `ink`, `alert`). Screens use those names for every color. Dark mode gives the same names other values, in that file only, so no screen has colors of its own for it.

## Known limits

- **Resetting can destroy real data.** The seed commands erase everything without asking and don't keep a backup.
- **Sample data gets old.** A few weeks after it's loaded, most follow-ups are overdue. Run `npm run seed` shortly before a demo.
- **There are no database migrations.** Changing the tables once someone has entered real data needs one. Add a migration tool, such as Alembic, with the first such change.
- **The first start needs the internet** to download the packages, and needs Node.js, uv and Google Chrome to be installed.

## Testing

`npm test` runs everything and needs nothing else running. It uses temporary databases and its own ports, never `data/accountable.db`.

- **Backend (pytest):** every rule in "Deals and stages" and "Deleting"; the dashboard figures against a small set of records worked out by hand; month ends and year ends; that sample data obeys the rules; and that a restart neither refills an empty database nor changes a used one. Tests set "today" themselves.
- **Frontend (Vitest):** search, sort and filter; form checks; totals after a move; going back after a failed save; the dark mode toggle; and formats. A type check runs alongside.
- **End to end (Playwright, in Chrome):** adding, finding, sorting, editing and deleting records; activities and follow-ups; dragging within and between columns and then refreshing; the dashboard's figures; the dark mode toggle, and that the choice survives a refresh; a restart and both seed commands. Automatic accessibility checks cover every kind of screen in both modes. Any unexpected browser console error or request to another address fails the test.
- **Speed (Playwright, by itself at the end):** G7, with 500 of each kind of record.
- **By hand:** a person uses the whole app in a real browser and checks every screen by eye at 1280 and 1920 pixels in both modes, because passing tests is necessary but isn't enough.
