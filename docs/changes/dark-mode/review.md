# Review: dark mode

Reviewed against `docs/REVIEW.md` on 22 Dec 2026 by reading the code. Nothing was Important. Outcome is still open for each finding.

| Finding | Kind | Outcome |
| --- | --- | --- |
| If the browser blocks `localStorage`, the script in `index.html` and `changeMode` in `src/lib/mode.ts` throw. The choice isn't remembered and the user isn't told. | A user's choice silently lost | Open |
| `docs/intent.md` was added. It isn't in the plan, it's an older copy of `docs/changes/mvp/intent.md`, and it still says dark mode is out of scope. | Not in the plan | Open |
| `spec.md` says panels have a soft shadow (Surfaces) and no shadow in dark mode (Dark mode). `plan.md` gives `shadow-soft` a glow, which the code doesn't. | Documents disagree | Open |
| `hover:bg-surface/15` in `Messages.tsx` and `hover:bg-surface/25` in `pipeline/Column.tsx` darken in dark mode instead of lightening. | A color with two jobs missed (nit) | Open |
