# Records, tables and deleting

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Records

Names are required and can't be blank. Everything else is optional unless stated.

| Record | Fields |
| --- | --- |
| Organization: a company the business deals with | Name, website, industry, notes |
| Contact: a person it deals with | Name, email, phone, job title, organization, status (Lead, Qualified or Customer; starts as Lead) |
| Deal: a potential sale | Name, organization, main contact, stage (starts as New), value in US dollars (starts as $0), probability, close date |
| Activity: something that happened with a contact or deal | Type (Note, Call or Email), one contact or one deal, description, when it happened (starts as now), follow-up date, done |

A lead is a contact with the Lead status, so there's no separate list of leads.

Every organization, contact, deal and activity also shows who added it and who last changed it (U9 to U12).

- **R1.** An email must look like an email address. A website may be typed without `https://`, and only `http` and `https` links can be opened.
- **R2.** A deal's value is from zero to $1,000,000,000, with up to two decimals. Probability is a whole number from 0 to 100.
- **R3.** An activity's type and time are required, and its time can't be in the future. "Done" only applies when there's a follow-up date.
- **R4.** Names don't have to be unique.
- **R5.** Choosing a main contact on a deal with no organization fills in the contact's organization. The two are allowed to differ.
- **R6.** Names, industries, phone numbers and job titles can have up to 200 characters, emails 320, websites 500, and notes and descriptions 20,000. Spaces at the start and end are removed.

## Tables: Organizations, Contacts and Deals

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

## Record pages

- **P4.** Every record page has edit and delete. After deleting, the user returns to that table.

## Deleting

Deleting always asks first, in a dialog that names the record, or the activity's type, and gives the real counts. For example: "Delete Northwind? Its 3 contacts and 2 deals will be kept, with no organization. This can't be undone." There's no undo.

| Deleting | What's kept | What's deleted with it |
| --- | --- | --- |
| Organization | Its contacts and deals, with no organization | Nothing |
| Contact | Its deals, with no main contact, and those deals' activities | Activities logged on the contact |
| Deal | Its organization and contact | Its activities and stage changes |
| Activity | Its contact or deal | Its follow-up |

## Screens

- **Tables:** search and filter sit above the table and the add button is in the page's header. The headings stay visible. Money and numbers are right-aligned.
- **Record pages:** details on the left, with a contact's deals below them. The timeline, or an organization's contacts and deals, is on the right. The activity form is at the top of the timeline.
