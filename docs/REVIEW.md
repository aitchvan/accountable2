# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong. Look hardest at failed saves, quick repeated moves on the pipeline, dates at month and year ends, and rules that the frontend and backend both apply. Check that nothing the user typed or chose is replaced or dropped without telling them, including when storing it fails, and that an action that failed never looks as if it worked: this has come up in all three changes so far. Check what each test's stand-in hides, such as a fixed clock, a fake Supabase, or SQLite in place of Postgres, and that the test expects what the spec says, not what the code does.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't. The app is on the web, so check that only people who were added can get in (U1, U3, U14), and that nothing goes around the backend to the data (C5). Check the defaults of any outside service the change relies on, such as Supabase, because they may be open. If a default can't be seen from the code, report it and say how to look.
- **Matches spec and plan:** the change does what the spec and the plan say, with nothing missing and nothing extra. The spec is `docs/spec.md` together with the area files in `docs/specs/` that the change touches, found from the index in `docs/spec.md`. The plan is in the change's folder, `docs/changes/<branch name>/`. If the documents disagree with each other or with the change's `intent.md`, report that instead of choosing one.
- **Described in the spec:** flag any code whose behavior the spec doesn't describe in the area files it touches or in `docs/spec.md`. Either the spec needs updating or the code shouldn't be there. Also flag any area file the change should have updated and didn't, and any area added, renamed or removed without its file or its entry in the index in `docs/spec.md`.
- **Meets STANDARDS.md:** check the change against `docs/STANDARDS.md`, and name the standard that each finding breaks.

## Findings

For each finding, give the file and line, what goes wrong, and the steps or input that cause it. If it couldn't be confirmed from the code or by running it, say so.

Report problems that were there before the change in a separate list. They don't block the merge.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change does any of these:

- breaks behavior that should work, or leaves out something the spec requires
- loses or corrupts saved data, or shows a wrong figure
- leaks data
- breaks a rule in `AGENTS.md`
- adds or changes a business rule without a test that would fail if the rule broke

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
