# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the whole product as it stands today, and it's the authority on what Accountable does.

- `docs/spec.md`: what the product does and how it's designed
- `docs/changes/<branch name>/`: one folder for each change, named after its branch, with its `intent.md` (what and why) and `plan.md` (how)
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code should be written. Read it before writing or changing any code
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: how changes are reviewed

Only read the folder in `docs/changes/` for the change you're working on. The others are history, and may no longer match the product. The exception is `docs/IMPROVE.md`, which reads every change's `review.md`.

## Checks and tests

Run `npm run check` from the repo root before calling any piece of work finished. It checks formatting, lint, complexity, types and leaked secrets, then runs `npm test`, and exits with an error if anything fails. It takes about 3 minutes. It needs gitleaks, and says how to install it if it's missing.

- `npm run check:quick` leaves out the end-to-end and speed tests, for use while you work. It takes about a minute.
- `npm run format` fixes the formatting.

CI (`.github/workflows/ci.yml`) runs gitleaks, then `npm run check:quick` on every push to any branch. So `npm run check` on your computer is the only run of the end-to-end and speed tests, and run it before each merge.

A pre-commit hook (`lefthook.yml`) formats the staged files, then runs lint, types and gitleaks. Don't skip it with `--no-verify`. In Claude Code, two more hooks (`.claude/hooks/`) run `npm run check:quick` at the end of each turn and block edits to `.env`.

`npm test` runs all the unit tests (pytest, Vitest), a type check, and all the end-to-end and speed tests (Playwright), and exits with an error if any fail. It also fails if unit test coverage is under 80%, on either the frontend or the backend. It needs nothing else running, and never touches `data/accountable.db`.

If something fails, fix the cause. Don't skip, delete or loosen a test to make it pass, and don't turn off or weaken a rule. If a rule doesn't suit the project, ask first.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

Update `docs/STATUS.md` when you finish a piece of work
