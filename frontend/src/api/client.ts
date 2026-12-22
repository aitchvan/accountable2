import { reportSessionEnded, sessionToken } from '../features/auth/tokens'

/** A request that didn't work, with a message for each field when the input was refused. */
export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const NOT_RUNNING = 'Check that Accountable is still running, then try again.'
const SIGN_IN_AGAIN = 'Sign in to continue.'
// Answers that come with a message the person can act on: refused input, a missing record, a session, or sign-in being unavailable.
const EXPLAINED = [401, 404, 422, 503]

async function headersFor(hasBody: boolean): Promise<Record<string, string>> {
  const headers: Record<string, string> = {}
  if (hasBody) headers['content-type'] = 'application/json'
  const token = await sessionToken()
  if (token) headers.authorization = `Bearer ${token}`
  return headers
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: await headersFor(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, NOT_RUNNING)
  }
  if (response.status === 204) return undefined as T
  const answer = await response.json().catch(() => null)
  if (response.ok) return answer as T
  if (response.status === 401) {
    // The session has ended, so the sign-in screen takes over. The save that failed keeps what was typed (U7).
    reportSessionEnded()
    throw new ApiError(401, answer?.message ?? SIGN_IN_AGAIN)
  }
  if (!EXPLAINED.includes(response.status)) throw new ApiError(response.status, NOT_RUNNING)
  throw new ApiError(response.status, answer?.message ?? NOT_RUNNING, answer?.errors)
}

export const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404
