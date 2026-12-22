import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportSessionEnded, setTokenSource } from '../features/auth/tokens'
import { ApiError, request } from './client'

const answer = (status: number, body: unknown = null) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })

function fetchStub(response: Response) {
  const seen: { headers: Record<string, string> }[] = []
  vi.stubGlobal('fetch', async (_url: string, options: RequestInit) => {
    seen.push({ headers: { ...(options.headers as Record<string, string>) } })
    return response
  })
  return seen
}

afterEach(() => {
  vi.unstubAllGlobals()
  setTokenSource(null)
  reportSessionEnded()
})

describe('the API client', () => {
  it('sends the session token with each request', async () => {
    setTokenSource(async () => 'token-1')
    const seen = fetchStub(answer(200, []))
    await request('GET', '/deals')
    expect(seen[0]?.headers.authorization).toBe('Bearer token-1')
  })

  it('sends the new token once Supabase has replaced it', async () => {
    let token = 'token-1'
    setTokenSource(async () => token)
    const seen = fetchStub(answer(204))
    await request('DELETE', '/deals/1')
    token = 'token-2'
    await request('DELETE', '/deals/2')
    expect(seen.map((call) => call.headers.authorization)).toEqual(['Bearer token-1', 'Bearer token-2'])
  })

  it('sends no token when nobody is signed in', async () => {
    const seen = fetchStub(answer(200, []))
    await request('GET', '/deals')
    expect(seen[0]?.headers.authorization).toBeUndefined()
  })

  it('ends the session on a 401, and shows the sign-in message', async () => {
    setTokenSource(async () => 'token-1')
    fetchStub(answer(401, { message: 'Sign in to continue.' }))
    const listener = vi.fn()
    const { listenForSessionEnd } = await import('../features/auth/tokens')
    listenForSessionEnd(listener)
    const failure = await request('PATCH', '/deals/1', { name: 'x' }).catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 401, message: 'Sign in to continue.' })
    expect(listener).toHaveBeenCalledTimes(1)
    listenForSessionEnd(null)
  })

  it('shows the message the server gives when it can only say it is unavailable', async () => {
    fetchStub(answer(503, { message: "Accountable can't check your sign-in right now." }))
    await expect(request('GET', '/deals')).rejects.toMatchObject({
      status: 503,
      message: "Accountable can't check your sign-in right now.",
    })
  })

  it('reports an unexplained fault as not running', async () => {
    fetchStub(answer(500, { detail: 'boom' }))
    await expect(request('GET', '/deals')).rejects.toMatchObject({
      status: 500,
      message: expect.stringContaining('still running'),
    })
  })
})
