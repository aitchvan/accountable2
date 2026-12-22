# Search

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Search

- **F1.** A search box in the top bar finds organizations, contacts and deals by any part of their names, ignoring case. Results appear once at least one letter is typed. An empty box shows nothing.
- **F2.** Results are grouped as Organizations, Contacts and Deals, each with its count. Each result shows its name and, for a contact or a deal, its organization. Choosing a result opens its record page (G2).
- **F3.** Matching ignores case, and only names are searched. Known gap: on Postgres, letters with accents fold too ("élan" finds "Élan"). On the local SQLite file only the letters A to Z fold, so an accented search there matches only the exact accented case. Ask before changing this (see the multi-user plan, Risk 6).
- **F4.** With no matches, the results say so and offer to clear the search (G4).
