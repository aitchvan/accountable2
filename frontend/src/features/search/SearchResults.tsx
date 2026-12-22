import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import type { Group, SearchResults as Results } from './types'

type Props = {
  term: string
  results: Results | undefined
  failed: boolean
  onPick: () => void
  onClear: () => void
}

/** The results under the search box: grouped, each with its count. Choosing one opens its record (F2). */
export function SearchResults({ term, results, failed, onPick, onClear }: Props) {
  if (failed)
    return (
      <Panel>
        <p className="text-alert-dark font-medium">Couldn't search right now. Try again in a moment.</p>
      </Panel>
    )
  if (!results)
    return (
      <Panel>
        <p className="text-ink-soft" role="status">
          Searching…
        </p>
      </Panel>
    )

  const total = results.organizations.total + results.contacts.total + results.deals.total
  if (total === 0) {
    return (
      <Panel>
        <p>No matches for “{term.trim()}”. Try part of the name.</p>
        <Button look="plain" className="mt-3" onClick={onClear}>
          Clear search
        </Button>
      </Panel>
    )
  }
  return (
    <Panel>
      <Section title="Organizations" group={results.organizations} onPick={onPick}>
        {(hit) => ({ to: `/organizations/${hit.id}`, name: hit.name, detail: null })}
      </Section>
      <Section title="Contacts" group={results.contacts} onPick={onPick}>
        {(hit) => ({ to: `/contacts/${hit.id}`, name: hit.name, detail: hit.organization_name })}
      </Section>
      <Section title="Deals" group={results.deals} onPick={onPick}>
        {(hit) => ({ to: `/deals/${hit.id}`, name: hit.name, detail: hit.organization_name })}
      </Section>
    </Panel>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label="Search results"
      className="bg-surface shadow-raised rounded-panel absolute top-full right-0 left-0 z-40 mt-2 max-h-[70vh] overflow-y-auto p-4"
    >
      {children}
    </div>
  )
}

type Target = { to: string; name: string; detail: string | null }

function Section<Hit extends { id: number }>({
  title,
  group,
  onPick,
  children,
}: {
  title: string
  group: Group<Hit>
  onPick: () => void
  children: (hit: Hit) => Target
}) {
  if (group.total === 0) return null
  return (
    <section className="mb-3 last:mb-0" aria-label={`${title} matching`}>
      <h2 className="text-small text-ink-soft mb-1 font-semibold">{`${title} (${group.total})`}</h2>
      <ul className="grid gap-0.5">
        {group.items.map((hit) => {
          const target = children(hit)
          return (
            <li key={target.to}>
              <Link
                to={target.to}
                onClick={onPick}
                className="rounded-control hover:bg-page flex items-baseline gap-2 px-2 py-1.5"
              >
                <span className="font-medium">{target.name}</span>
                {target.detail && <span className="text-small text-ink-soft truncate">{target.detail}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
      {group.items.length < group.total && (
        <p className="text-small text-ink-soft mt-1 px-2">{`Showing ${group.items.length} of ${group.total}`}</p>
      )}
    </section>
  )
}
