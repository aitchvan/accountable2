// Checks on what people type. The backend checks everything again.

export const isEmail = (text: string) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(text)

/** The address to open for a website, or null if it isn't an ordinary web address. */
export function websiteLink(text: string): string | null {
  const address = /^https?:\/\//i.test(text) ? text : `https://${text}`
  if (/\s/.test(text) || (address !== text && /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text))) return null
  try {
    const url = new URL(address)
    return /^[^.]+(\.[^.]+)+$/.test(url.hostname) ? url.href : null
  } catch {
    return null
  }
}

const MAX_DOLLARS = 1_000_000_000

/** Turns `$12,500.50` into cents, or says what's wrong with it. Nothing typed counts as $0. */
export function parseDollars(text: string): { cents: number } | { error: string } {
  const plain = text.replace(/[$,\s]/g, '')
  if (plain === '') return { cents: 0 }
  if (/^-/.test(plain)) return { error: 'Enter a value of $0 or more.' }
  if (/^\d*\.\d{3,}$/.test(plain)) return { error: 'Use no more than two decimals.' }
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(plain)) return { error: 'Enter an amount such as 12,500.' }
  const [dollars = '', cents = ''] = plain.split('.')
  if (Number(plain) > MAX_DOLLARS) return { error: 'Enter a value up to $1,000,000,000.' }
  return { cents: Number(dollars || 0) * 100 + Number(cents.padEnd(2, '0')) }
}

/** The text for a value field: 12,500 or 12,500.50. */
export function dollarsText(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0 })
}

/** 0 to 100, or null for anything else. */
export function parseProbability(text: string): number | null {
  return /^\d{1,3}$/.test(text.trim()) && Number(text) <= 100 ? Number(text) : null
}

export const blankToNull = (text: string) => text.trim() || null
