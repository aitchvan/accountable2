import {
  QueryClient,
  notifyManager,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { applyMove, type Move } from '../lib/board'
import { isMissing, request } from './client'
import type {
  ActivityType,
  Dashboard,
  Deal,
  DeleteImpact,
  DetailOf,
  RecordKind,
  RecordOf,
  TimelineEntry,
} from './types'

// By default changes are announced a moment later, which could draw a dropped card in its old place first.
notifyManager.setScheduler(queueMicrotask)

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // "always", because the server is on this computer and works without the internet.
      queries: {
        networkMode: 'always',
        retry: (failures, error) => !isMissing(error) && failures < 1,
        retryDelay: 300,
      },
      mutations: { networkMode: 'always' },
    },
  })

// Keys: ['deals'] is the list, ['deals', 7] one record and ['deals', 7, 'timeline'] its timeline.
export const listKey = (kind: RecordKind) => [`${kind}s`] as const
const recordKey = (kind: RecordKind, id: number) => [`${kind}s`, id] as const

export function useList<K extends RecordKind>(kind: K, enabled = true) {
  return useQuery({
    queryKey: listKey(kind),
    queryFn: () => request<RecordOf[K][]>('GET', `/${kind}s`),
    enabled,
  })
}

export function useRecord<K extends RecordKind>(kind: K, id: number) {
  return useQuery({
    queryKey: recordKey(kind, id),
    queryFn: () => request<DetailOf[K]>('GET', `/${kind}s/${id}`),
  })
}

export function useTimeline(kind: 'contact' | 'deal', id: number) {
  return useQuery({
    queryKey: [...recordKey(kind, id), 'timeline'],
    queryFn: () => request<TimelineEntry[]>('GET', `/${kind}s/${id}/timeline`),
  })
}

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => request<Dashboard>('GET', '/dashboard') })

const DELETE_IMPACT = 'delete-impact'

export function useDeleteImpact(kind: RecordKind, id: number) {
  return useQuery({
    // Counted afresh each time the dialog opens, and never again after the record is deleted.
    queryKey: [DELETE_IMPACT, kind, id],
    queryFn: () => request<DeleteImpact>('GET', `/${kind}s/${id}/delete-impact`),
    gcTime: 0,
    staleTime: Infinity,
  })
}

/**
 * Records link to each other, so one change can show anywhere: a won deal changes a contact, its
 * organization's totals and the dashboard. Everything is marked out of date, and what's on screen is
 * fetched again. A deleted record is left out, because asking for it would fail.
 */
export function useRefreshAll() {
  const client = useQueryClient()
  return (deleted?: { kind: RecordKind; id: number }) =>
    client.invalidateQueries({
      predicate: ({ queryKey }) =>
        queryKey[0] !== DELETE_IMPACT && !(deleted && queryKey[0] === `${deleted.kind}s` && queryKey[1] === deleted.id),
    })
}

export type Values = Record<string, unknown>

/** Adds a record, or edits the one with this id. */
export function useSaveRecord<K extends RecordKind>(kind: K) {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Values }) =>
      id === undefined
        ? request<DetailOf[K]>('POST', `/${kind}s`, values)
        : request<DetailOf[K]>('PATCH', `/${kind}s/${id}`, values),
    onSuccess: () => refresh(),
  })
}

export const useDeleteRecord = (kind: RecordKind) =>
  useMutation({ mutationFn: (id: number) => request<void>('DELETE', `/${kind}s/${id}`) })

const MOVES = ['move-deal']

/**
 * Saves card moves one at a time, in the order they were made. The board draws the moves that aren't
 * saved yet on top of the saved deals (see usePendingMoves), so a move that fails simply disappears.
 */
export function useMoveDeal(onFail: (error: Error) => void) {
  const client = useQueryClient()
  const refresh = useRefreshAll()
  const refreshAfterLast = () => {
    if (client.isMutating({ mutationKey: MOVES }) <= 1) void refresh()
  }
  return useMutation({
    mutationKey: MOVES,
    scope: { id: 'move-deal' },
    mutationFn: ({ id, ...place }: Move) => request<Deal>('POST', `/deals/${id}/move`, place),
    onSuccess: async (saved, move) => {
      // A list asked for before this move would put the card back.
      await client.cancelQueries({ queryKey: listKey('deal'), exact: true })
      client.setQueryData<Deal[]>(
        listKey('deal'),
        (deals) => deals && applyMove(deals, move).map((deal) => (deal.id === saved.id ? saved : deal)),
      )
      refreshAfterLast()
    },
    onError: (error) => {
      onFail(error)
      refreshAfterLast()
    },
  })
}

export const usePendingMoves = () =>
  useMutationState({
    filters: { mutationKey: MOVES, status: 'pending' },
    select: (mutation) => mutation.state.variables as Move,
  })

export type ActivityValues = {
  type?: ActivityType
  description?: string | null
  occurred_at?: string
  follow_up_date?: string | null
  done?: boolean
  contact_id?: number
  deal_id?: number
}

export function useSaveActivity() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: ActivityValues }) =>
      id === undefined ? request('POST', '/activities', values) : request('PATCH', `/activities/${id}`, values),
    onSuccess: () => refresh(),
  })
}

export function useDeleteActivity() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: (id: number) => request<void>('DELETE', `/activities/${id}`),
    onSuccess: () => refresh(),
  })
}
