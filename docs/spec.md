# Spec: Accountable

This is the summary of the whole product: what it's for, and an index to the detail. The detail is one file per product area in `docs/specs/`. Together they're the authority on what the product does and how it's designed. `docs/TECH_STACK.md` has the stack, and `docs/STATUS.md` says how to run it.

Codes such as D3 name one requirement each. Code and tests refer to them, so a code keeps its meaning: give a new requirement a new code, and don't reuse an old one.

## Purpose

### The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies they deal with, who their contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### The product

Accountable is a business management system. Today it's a complete sales CRM that a small team shares on the web, with one set of organizations, contacts and deals. Everyone signs in, and each record shows who added it. It's meant to grow into a full Business OS, including ERP.

It serves three kinds of people:

- **Someone seeing a demo**, often for the first time. The app opens on realistic sample data, and should look like a polished commercial product.
- **A sales team**, who sign in and run their real pipeline in it every day. They should be able to add a contact, a deal and a follow-up without instructions.
- **Someone who has been added to the team**, who signs in with the email and password they were given.

It should feel sharp, modern and professional. The dashboard and the pipeline matter most.

### Not included

Roles and permissions; sign-up, sign-in with Google, magic links and password resets; moving the local SQLite data into Supabase; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data. Apart from Supabase, no other systems are connected.

## Index

Read the area files a change touches, as `AGENTS.md` says.

| Area | File | Covers |
| --- | --- | --- |
| General | `docs/specs/general.md` | Requirements G1 to G9, screen addresses, the frame and top bar, the theme menu, forms, messages and formats |
| Sign-in and users | `docs/specs/sign-in-and-users.md` | Sign-in and sign-out, who added and changed each record, the user menu, U1 to U15 |
| Search | `docs/specs/search.md` | The search box in the top bar, F1 to F4 |
| Records | `docs/specs/records.md` | Fields and rules R1 to R6, tables T1 to T5, the record page rule P4, deleting |
| Organizations | `docs/specs/organizations.md` | Organization page, P1 |
| Contacts | `docs/specs/contacts.md` | Contact page, P2 |
| Deals | `docs/specs/deals.md` | Stages and their rules D1 to D9, deal page P3 |
| Pipeline | `docs/specs/pipeline.md` | The board, L1 to L7 |
| Activities | `docs/specs/activities.md` | Activities, timelines and follow-ups, A1 to A7 |
| Dashboard | `docs/specs/dashboard.md` | Dashboard figures and layout, B1 to B10 |
| Data and API | `docs/specs/data-and-api.md` | Data and commands C1 to C5, data model, API |
| Architecture | `docs/specs/architecture.md` | Structure, settings, folders and libraries |
| Deployment | `docs/specs/deployment.md` | Hosting on Render, H1 to H6 |
| Brand and design | `docs/specs/brand.md` | Colors, dark mode, charts, fonts, surfaces and wording |
| Testing | `docs/specs/testing.md` | What each kind of test covers, and how tests sign in |

## Known limits

- **Resetting can destroy real data.** The seed commands erase the local database without asking and don't keep a backup. They refuse to run against Supabase, so shared data is changed only through the app or in Supabase's dashboard.
- **Sample data gets old.** A few weeks after it's loaded, most follow-ups are overdue. The seed commands can refresh a local database only, so the shared data stays as it was loaded.
- **The app needs the internet** to sign in and to reach its data in Supabase. The first start also needs it to download the packages, and needs Node.js, uv and Google Chrome to be installed.
- **Hosting sleeps when idle.** On Render's free plan, the first request after a pause is slow. See `docs/specs/deployment.md`.
