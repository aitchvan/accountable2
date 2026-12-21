# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Tests

Run `npm test` from the repo root before calling any piece of work finished. It runs all the unit tests (pytest, Vitest), a type check, and all the end-to-end and speed tests (Playwright), and exits with an error if any fail. It takes about 2 minutes, needs nothing else running, and never touches `data/accountable.db`.

If something fails, fix the cause. Don't skip, delete or loosen a test to make it pass.

Update `docs/STATUS.md` when you finish a piece of work
