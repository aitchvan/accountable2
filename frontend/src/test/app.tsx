import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '../api/queries'
import type { Contact, Deal, Organization } from '../api/types'
import { Messages, clearMessages } from '../components/Messages'
import { RecordFormsProvider } from '../components/RecordForms'

type Answer = { status?: number; body?: unknown }
/** What was sent, or undefined for a request without a body. A test names the fields it expects. */
type Handler = unknown | ((body: never) => Answer | Promise<Answer>)
export type Call = { method: string; path: string; body: Record<string, string | number | boolean | null> }

/** Stands in for the backend. A plain value is the body of a 200 answer; a function decides for itself. */
export function fakeApi(handlers: Record<string, Handler>) {
  const calls: Call[] = []
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    const path = url.replace('/api', '')
    const body = options.body ? JSON.parse(String(options.body)) : undefined
    calls.push({ method: options.method!, path, body })
    const handler = handlers[`${options.method} ${path}`]
    if (handler === undefined) return new Response('Not found', { status: 500 })
    const { status = 200, body: answer } =
      typeof handler === 'function' ? await handler(body) : { status: 200, body: handler }
    return new Response(status === 204 ? null : JSON.stringify(answer ?? null), { status })
  })
  return { calls, sent: (method: string) => calls.filter((call) => call.method === method) }
}

const Address = () => {
  const { pathname, search } = useLocation()
  return <p data-testid="address">{pathname + search}</p>
}

export function renderApp(ui: ReactNode, address = '/') {
  clearMessages()
  return {
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={[address]}>
          <RecordFormsProvider>{ui}</RecordFormsProvider>
          <Address />
        </MemoryRouter>
        <Messages />
      </QueryClientProvider>,
    ),
  }
}

let nextId = 100

export const organization = (values: Partial<Organization> = {}): Organization => ({
  id: nextId++,
  name: 'Halden Freight',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: null,
  added_by: null,
  changed_by: null,
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
  open_value_cents: 0,
  ...values,
})

export const contact = (values: Partial<Contact> = {}): Contact => ({
  id: nextId++,
  name: 'Priya Nandan',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: null,
  added_by: null,
  changed_by: null,
  email: null,
  phone: null,
  job_title: null,
  status: 'Lead',
  organization_id: null,
  organization_name: null,
  ...values,
})

export const deal = (values: Partial<Deal> = {}): Deal => ({
  id: nextId++,
  name: 'Route planning',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: null,
  added_by: null,
  changed_by: null,
  stage: 'New',
  value_cents: 0,
  probability: 10,
  expected_cents: 0,
  close_date: null,
  position: 0,
  is_late: false,
  days_late: 0,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  ...values,
})
