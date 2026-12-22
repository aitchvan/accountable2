// The shape of GET /api/search, as backend/search_schemas.py gives it.

export type OrganizationHit = { id: number; name: string }
export type ContactHit = { id: number; name: string; organization_name: string | null }
export type DealHit = { id: number; name: string; organization_name: string | null }

/** How many match, and the first few of them (the rest are counted, not sent). */
export type Group<Hit> = { total: number; items: Hit[] }

export type SearchResults = {
  organizations: Group<OrganizationHit>
  contacts: Group<ContactHit>
  deals: Group<DealHit>
}

export const NO_RESULTS: SearchResults = {
  organizations: { total: 0, items: [] },
  contacts: { total: 0, items: [] },
  deals: { total: 0, items: [] },
}
