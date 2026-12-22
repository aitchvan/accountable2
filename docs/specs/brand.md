# Brand and design

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Brand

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

- The three fonts come from their Fontsource packages, not from Google's servers, so they come with the app (G8).
- Main sizes: 14 pixels for body and tables, 12 at the smallest, 16 for panel headings, 24 for page titles and 32 for headline figures. Figures on the board and the open pipeline are between 15 and 22.
- A number inside a sentence stays in Instrument Sans.

**Surfaces**

- The page background is `#F0F4F5`, or `#04232E` in dark mode. Panels are white, or black in dark mode, with 12-pixel rounded corners, a very soft shadow and no outline. Pipeline cards are the same, with 10-pixel corners.
- No panel or card has a border on one edge, including to show a card's stage or lateness, and there's no line across the top of the page.
- Buttons and inputs have 8-pixel corners. Inputs do have an outline, `#6B8791`, so they can be seen on white and on black.
- Spacing is mostly in steps of 4 pixels: 24 between panels and 20 inside them, with 12 inside pipeline cards.
- The sidebar is the same color as panels, and the current section has ink text on a Sea Green tint.
- The top bar sits on the page background, with no border or line under it. Its search box is an input like any other. The user menu's initials are on a Sea Green tint, with the darker shade for the text in light mode, and the tint and lighter shade in dark mode.
- The sign-in screen is one white panel in the middle of the page, black in dark mode, with the same corners and shadow as any panel.

**Logo**

The brand has no logo, so the name "Accountable" is set in Instrument Sans, semibold. Don't invent a symbol for it.

**Wording**

- Use plain business English with short labels, no jargon and no exclamation marks: "Add deal", "Deal saved", "No deals yet".
- Say what happened and what to do next: "Couldn't save the deal. Check that Accountable is still running, then try again."
- Money always shows its currency, including in charts and short forms: `$12,500`, `$1.2M`.
- Sign-in and search use the same voice: "Sign in", "Sign out", "Couldn't sign in. Check the email and password, then try again.", "Your session has ended. Sign in again to save this.", "No matches for "Northwind". Try part of the name."

**Design tokens**

Colors, fonts, sizes, corners and shadows are defined once as CSS variables in the Tailwind theme, `frontend/src/styles/theme.css`, and named for their job (`surface`, `ink`, `alert`). Screens use those names for every color. Dark mode gives the same names other values, in that file only, so no screen has colors of its own for it.
