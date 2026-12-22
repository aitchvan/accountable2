# Pipeline

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Pipeline

- **L1.** Six columns, one per stage, in order. Won and Lost show every deal, and each column scrolls by itself. Each card shows the deal's name, organization, value, probability and close date. Clicking a card opens the deal.
- **L2.** A card can be dropped anywhere in any column, and stays there after a refresh.
- **L3.** The board shows total value and expected revenue for open deals only. Each column shows its count, total value and expected revenue.
- **L4.** The card and figures update as soon as the card is dropped. If saving fails, they go back and a message says why.
- **L5.** Each column has an add button that opens the deal form with that stage chosen. New deals go to the top of their column.
- **L6.** A deal whose stage is changed elsewhere goes to the top of its new column.
- **L7.** Cards can be moved with the keyboard, and each move is announced to screen readers. Each card has a grip button: Space or Enter picks the card up and drops it, the arrow keys move it, and Escape cancels.

## Screen layout

- **Pipeline:** board totals above six equal columns with solid headings, which fit at 1280 pixels without sideways scrolling. Column headings stay visible while cards scroll. A gap shows where a dragged card will land.
