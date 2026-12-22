# Improve the harness

Run this at Deploy, after the review fixes and before the merge. If some fixes haven't been made yet, say which, and run it anyway.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Write them in `docs/changes/<branch name>/review.md`, one row each, with a short kind (such as "a user's input silently replaced") and what became of it.
2. Compare those kinds with the `review.md` of every earlier change. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date. Anything the person added themselves is for them to remove: suggest it instead.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
