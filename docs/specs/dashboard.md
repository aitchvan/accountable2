# Dashboard

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Dashboard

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

## Screen layout

- **Dashboard:** headline figures across the top, then the open pipeline as a band of color with one block per open stage, as wide as its share of the value, then the line chart beside the bar chart, then the funnel across the full width, then follow-ups beside recent activity. Headline figures and the revenue chart are visible at 1280 by 800 without scrolling.
