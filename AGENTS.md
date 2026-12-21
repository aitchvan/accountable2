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

Only read the folder in `docs/changes/` for the change you're working on. The others are history, and may no longer match the product.

## Tests

Run `npm test` from the repo root before calling any piece of work finished. It runs all the unit tests (pytest, Vitest), a type check, and all the end-to-end and speed tests (Playwright), and exits with an error if any fail. It takes about 2 minutes, needs nothing else running, and never touches `data/accountable.db`.

If something fails, fix the cause. Don't skip, delete or loosen a test to make it pass.

Update `docs/STATUS.md` when you finish a piece of work
