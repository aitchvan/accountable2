# Search

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Search

- **F1.** A search box in the top bar finds organizations, contacts and deals by any part of their names, ignoring case. Results appear once at least one letter is typed. An empty box shows nothing.
- **F2.** Results are grouped as Organizations, Contacts and Deals, each with its count. Each result shows its name and, for a contact or a deal, its organization. Choosing a result opens its record page (G2).
- **F3.** Matching ignores case and works the same way on SQLite and Postgres. Only names are searched.
- **F4.** With no matches, the results say so and offer to clear the search (G4).
