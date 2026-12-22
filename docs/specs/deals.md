# Deals

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Deals and stages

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

## Record page

- **P3. Deal:** its details and expected revenue, links to its organization and main contact, and its timeline. The stage can be changed here too, and is saved straight away.
