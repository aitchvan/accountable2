# Review: the MVP

Fixed before the merge, in `baa6807`. Taken from "Fixed after review" in `docs/STATUS.md`.

| Finding | Kind |
| --- | --- |
| Changing a deal's stage replaced a close date the user had typed | A user's input silently replaced |
| A deleted record's id could be given to a new record, so its old address opened the wrong one | Saved data wrong |
| Logging an activity saved a different time from the one shown | A user's input silently replaced |
| Dropping a card on a full board redrew every card | Speed |
