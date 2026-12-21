# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- The toggle sits at the bottom of the sidebar, with an icon and a label.
- Dark backgrounds are deep shades of Midnight: the page is darker than `#073B4C`, and panels are a step lighter than the page. Text is Sea Mist, as spec.md says for dark backgrounds.
- In dark mode, Won is inverted to a Sea Mist fill with Midnight text, so it stays the strongest-contrast stage. Lost becomes a muted dark gray, distinct from Won.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
