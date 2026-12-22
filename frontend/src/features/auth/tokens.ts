// The session the API calls use. It lives here, not in React, so the API client can reach it without a component.

let token: string | null = null
let onSessionEnded: (() => void) | null = null

export const setSessionToken = (value: string | null) => {
  token = value
}

export const sessionToken = () => token

export const listenForSessionEnd = (listener: (() => void) | null) => {
  onSessionEnded = listener
}

/** Called when the API refuses the session (U7). The signed-in screen takes over; nothing typed is lost. */
export function reportSessionEnded() {
  token = null
  onSessionEnded?.()
}
