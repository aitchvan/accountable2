# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It summarizes the whole product as it stands today, and has an index to the detail. Then read only the area files in `docs/specs/` that the change touches. Together they're the authority on what Accountable does.

- `docs/spec.md`: the summary of the product, and the index to the area files
- `docs/specs/<area>.md`: one file per product area, such as `docs/specs/deals.md`: what the product does and how it's designed in that area
- `docs/changes/<branch name>/`: one folder for each change, named after its branch, with its `intent.md` (what and why) and `plan.md` (how)
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code should be written. Read it before writing or changing any code
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: how changes are reviewed

Only read the folder in `docs/changes/` for the change you're working on. The others are history, and may no longer match the product. The exception is `docs/IMPROVE.md`, which reads every change's `review.md`.

Keep the specs up to date in the same change. If a change alters what the product does or how it's designed, update each area file it touches. If it adds, renames or removes an area, add, rename or remove its file in `docs/specs/` and update the index in `docs/spec.md`. Don't change the requirement codes of existing rules; give new requirements new codes.

When a change makes a statement untrue, search `AGENTS.md`, `docs/` (except other changes' folders) and `.claude/` for every place that says it, and correct them all. Documents have disagreed with each other in two changes.

## Checks and tests

Run `npm run check` from the repo root before calling any piece of work finished. It checks formatting, lint, complexity, types and leaked secrets, then runs `npm test`, and exits with an error if anything fails. It takes about 5 minutes. It needs gitleaks, and says how to install it if it's missing.

- `npm run check:quick` leaves out the end-to-end and speed tests, for use while you work. It takes about 2 minutes.
- `npm run format` fixes the formatting.

CI (`.github/workflows/ci.yml`) runs gitleaks, then `npm run check:quick` on every push to any branch. So `npm run check` on your computer is the only run of the end-to-end and speed tests, and run it before each merge.

A pre-commit hook (`lefthook.yml`) formats the staged files, then runs lint, types and gitleaks. Don't skip it with `--no-verify`. In Claude Code, two more hooks (`.claude/hooks/`) run `npm run check:quick` at the end of each turn and block edits to `.env`.

`npm test` runs all the unit tests (pytest, Vitest), a type check, and all the end-to-end and speed tests (Playwright), and exits with an error if any fail. It also fails if unit test coverage is under 80%, on either the frontend or the backend, or if a backend unit test takes a second or more. The backend tests run twice, because coverage slows them too much to time. It needs nothing else running, and never touches `data/accountable.db`.

If something fails, fix the cause. Don't skip, delete or loosen a test to make it pass, and don't turn off or weaken a rule. If a rule doesn't suit the project, ask first.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

Update `docs/STATUS.md` when you finish a piece of work
