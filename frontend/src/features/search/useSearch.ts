import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { request } from '../../api/client'
import type { SearchResults } from './types'

// Waits this long after the last key press, so the search runs once a pause is made, not on every letter.
export const SEARCH_PAUSE_MS = 200

export function useDebounced(value: string, delay = SEARCH_PAUSE_MS): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/** Finds records by part of their names. An empty search asks the server for nothing (F1). */
export function useSearch(term: string) {
  const query = term.trim()
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => request<SearchResults>('GET', `/search?q=${encodeURIComponent(query)}`),
    enabled: query.length > 0,
    placeholderData: query ? (previous) => previous : undefined,
  })
}
