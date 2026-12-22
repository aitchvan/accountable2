// The session the API calls use. It lives here, not in React, so the API client can reach it without a component.

type TokenSource = () => Promise<string | null>

let source: TokenSource | null = null
let onSessionEnded: (() => void) | null = null

/** Where to get the token while someone is signed in, or null once they aren't. */
export const setTokenSource = (value: TokenSource | null) => {
  source = value
}

/** The token as it is now. It's asked for on every request and never kept, because Supabase replaces it about hourly. */
export const sessionToken = async (): Promise<string | null> => (source ? source() : null)

export const listenForSessionEnd = (listener: (() => void) | null) => {
  onSessionEnded = listener
}

/** Called when the API refuses the session (U7). The signed-in screen takes over; nothing typed is lost. */
export function reportSessionEnded() {
  source = null
  onSessionEnded?.()
}
