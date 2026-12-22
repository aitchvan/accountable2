# Spec: Accountable

This is the summary of the whole product: what it's for, and an index to the detail. The detail is one file per product area in `docs/specs/`. Together they're the authority on what the product does and how it's designed. `docs/TECH_STACK.md` has the stack, and `docs/STATUS.md` says how to run it.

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

## Index

Read the area files a change touches, as `AGENTS.md` says.

| Area | File | Covers |
| --- | --- | --- |
| General | `docs/specs/general.md` | Requirements G1 to G9, screen addresses, the frame, forms, messages and formats |
| Records | `docs/specs/records.md` | Fields and rules R1 to R6, tables T1 to T5, the record page rule P4, deleting |
| Organizations | `docs/specs/organizations.md` | Organization page, P1 |
| Contacts | `docs/specs/contacts.md` | Contact page, P2 |
| Deals | `docs/specs/deals.md` | Stages and their rules D1 to D9, deal page P3 |
| Pipeline | `docs/specs/pipeline.md` | The board, L1 to L7 |
| Activities | `docs/specs/activities.md` | Activities, timelines and follow-ups, A1 to A6 |
| Dashboard | `docs/specs/dashboard.md` | Dashboard figures and layout, B1 to B10 |
| Data and API | `docs/specs/data-and-api.md` | Data and commands C1 to C4, data model, API |
| Architecture | `docs/specs/architecture.md` | Structure, folders and libraries |
| Brand and design | `docs/specs/brand.md` | Colors, dark mode, charts, fonts, surfaces and wording |
| Testing | `docs/specs/testing.md` | What each kind of test covers |

## Known limits

- **Resetting can destroy real data.** The seed commands erase everything without asking and don't keep a backup.
- **Sample data gets old.** A few weeks after it's loaded, most follow-ups are overdue. Run `npm run seed` shortly before a demo.
- **There are no database migrations.** Changing the tables once someone has entered real data needs one. Add a migration tool, such as Alembic, with the first such change.
- **The first start needs the internet** to download the packages, and needs Node.js, uv and Google Chrome to be installed.
