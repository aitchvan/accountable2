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

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, NOT_RUNNING)
  }
  if (response.status === 204) return undefined as T
  // The server explains input it refuses and records it can't find. Anything else is a fault.
  if (!response.ok && response.status !== 404 && response.status !== 422)
    throw new ApiError(response.status, NOT_RUNNING)
  const answer = await response.json().catch(() => null)
  if (response.ok) return answer as T
  throw new ApiError(response.status, answer?.message ?? NOT_RUNNING, answer?.errors)
}

export const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404
