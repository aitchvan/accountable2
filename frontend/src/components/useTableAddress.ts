import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Keeps a table's search, sort and filter in the page's address, so they survive a refresh.
 * What's typed is also kept here, because the address changes a moment after each key.
 */
export function useTableAddress(columns: string[], firstSort: string, filters: readonly string[] = []) {
  const [params, setParams] = useSearchParams()
  const inAddress = params.get('search') ?? ''
  const [typed, setTyped] = useState(inAddress)
  const lastWritten = useRef(inAddress)

  // The address changed some other way, such as a click on this section in the sidebar.
  useEffect(() => {
    if (inAddress !== lastWritten.current) {
      lastWritten.current = inAddress
      setTyped(inAddress)
    }
  }, [inAddress])

  useEffect(() => {
    if (typed === lastWritten.current) return
    const timer = setTimeout(() => {
      lastWritten.current = typed
      change({ search: typed })
    }, 200)
    return () => clearTimeout(timer)
  })

  function change(values: Record<string, string>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [name, value] of Object.entries(values)) {
          if (value) next.set(name, value)
          else next.delete(name)
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const asked = params.get('sort') ?? ''
  const sort = columns.includes(asked) ? asked : firstSort
  const descending = params.get('order') === 'desc'
  const filter = params.get('status') ?? ''

  return {
    typed,
    search: useDeferredValue(typed),
    sort,
    descending,
    filter: filters.includes(filter) ? filter : '',
    setSearch: setTyped,
    setFilter: (value: string) => change({ status: value }),
    toggleSort: (column: string) => change({ sort: column, order: column === sort && !descending ? 'desc' : '' }),
    clear() {
      setTyped('')
      lastWritten.current = ''
      change({ search: '', status: '' })
    },
  }
}
