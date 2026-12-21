# Plan: dark mode

How to build the dark mode that `docs/spec.md` describes (G5, G6, G9, Frame and "Dark mode" under Brand). SC numbers are success criteria in `docs/changes/dark-mode/intent.md`.

## Approach

- The mode is an attribute, `data-mode="dark"`, on the page's root element. Without it, the app is in light mode.
- `theme.css` gives the same color names other values under that attribute. No component checks the mode to choose a color, and Tailwind's `dark:` prefix isn't used.
- The choice is kept in the browser's `localStorage`. A short script in the head of `index.html` sets the attribute before anything is drawn, so the page never shows light mode first.
- The stylesheet is linked from `index.html` instead of imported by `main.tsx`. In `npm run dev`, an imported stylesheet arrives only after the scripts, which would show a white page first.
- No new dependencies, and no backend changes.

## Colors that need a name of their own

Most colors only need a dark value. These are places where one name does two jobs in light mode, and the jobs differ in dark mode. Their light values are what they are today.

| Name | Used for | Light | Dark |
| --- | --- | --- | --- |
| `ink-on-bright` | Text on base Sea Green, Marigold and Coral | Midnight | Midnight |
| `veil` | The layer behind dialogs and side panels, which would turn pale if it followed ink | Midnight at 35% | The page color at 75%, so a black dialog stands out from black panels |
| `link-line` | The underline of a link inside a sentence, on the timeline. In dark mode its color alone is too close to the text around it. | None | Lighter Cerulean |
| `gap` | Where a dragged card will land | Cerulean at 16% | Lighter Cerulean at 30% |
| `scrollbar` | Scrollbars | `#B9C7CC` | `#46585F` |
| `shadow-near`, `shadow-far`, `shadow-soft` | The colors inside the two shadows | Midnight | A faint Sea Mist glow for menus and dialogs, because a dark shadow can't be seen on black |

The spec doesn't give a dark value for `line` (gridlines and hovered buttons). It becomes `#12333F`, on which secondary text has 5.2 contrast.

## Files that change

| File | Change |
| --- | --- |
| `frontend/src/styles/theme.css` | The new names, the dark values, and `color-scheme` so that date pickers and checkboxes follow |
| `frontend/index.html` | The script that sets the mode, and the stylesheet link |
| `frontend/src/main.tsx` | No longer imports the stylesheet |
| `frontend/src/lib/mode.ts` | New: reads the mode, and changes and remembers it |
| `frontend/src/components/ModeToggle.tsx` | New: the button |
| `frontend/src/components/Frame.tsx` | The toggle at the bottom of the sidebar, always in view |
| `Button.tsx`, `Labels.tsx`, `FollowUp.tsx`, `SidePanelForm.tsx`, `Column.tsx`, `Timeline.tsx` | Use the new names |
| `docs/spec.md` | The dark values above that it doesn't have yet |
| `docs/STATUS.md` | Progress |

## Order of work

1. Name the colors and add the dark values. Light mode must not change.
2. Add the script, the toggle and its unit test.
3. Add the end-to-end tests, and run the accessibility checks in both modes.
4. Look at every kind of screen in dark mode, and compare light mode with the screenshots taken before.
5. Save the dark screenshots, update the documents and run `npm run check`.

## Risks

| Risk | What we'll do |
| --- | --- |
| Light mode changes by accident | Compare the dashboard and pipeline pixel by pixel with the light screenshots taken before the change. Only the toggle may differ. |
| A color is missed and can't be read | Automatic contrast checks on every kind of screen in both modes, then a look by eye |
| The page flashes light before turning dark | A test holds back the app's own script and checks that the page is already dark |
| The storage key is written in both `index.html` and `mode.ts`, because the first runs before the app loads | A comment in each, and the reload test fails if they differ |

## Proof

- **Unit (`ModeToggle.test.tsx`):** the button switches the mode, says what it will switch to and stores the choice.
- **End to end (`e2e/dark-mode.spec.ts`):** the app starts light even when the computer prefers dark; the toggle works on every section; the choice survives a reload (SC2); a page opens dark without showing light first.
- **Accessibility (`e2e/accessibility.spec.ts`):** the existing checks, in both modes.
- **Screenshots:** the dashboard and pipeline in both modes, in this folder (SC3).
- **`npm run check`** passes (SC1).
