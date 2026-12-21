const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** $12,500, with cents only when there are any. */
export function money(cents: number): string {
  const rounded = Math.round(cents)
  return (rounded % 100 === 0 ? whole : exact).format(rounded / 100)
}

/** $1.5K, $96K or $1.75M, for charts. */
export function shortMoney(cents: number): string {
  const dollars = cents / 100
  // 999,500 and up would round to $1000K.
  if (dollars >= 999_500) return `$${trim((dollars / 1e6).toFixed(2))}M`
  if (dollars >= 9950) return `$${Math.round(dollars / 1000)}K`
  if (dollars >= 1000) return `$${trim((dollars / 1000).toFixed(1))}K`
  return whole.format(dollars)
}

const trim = (figure: string) => figure.replace(/\.?0+$/, '')

function parts(date: string) {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return { year, month, day }
}

/** 21 Dec 2026, from a plain date such as 2026-12-21. */
export function formatDate(date: string): string {
  const { year, month, day } = parts(date)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** 21 Dec, or with the year when it isn't this one. */
export function shortDate(date: string, today = todayDate()): string {
  const { year, month, day } = parts(date)
  return year === parts(today).year ? `${day} ${MONTHS[month - 1]}` : formatDate(date)
}

/** Dec, from a month such as 2026-12. */
export const monthName = (month: string) => MONTHS[parts(month).month - 1] ?? ''
export const longMonthName = (month: string) => LONG_MONTHS[parts(month).month - 1] ?? ''

const pad = (value: number) => String(value).padStart(2, '0')

/** The plain date of a moment on this computer. */
export const localDate = (moment: Date) =>
  `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`

export const todayDate = () => localDate(new Date())

const time = (moment: Date) => `${pad(moment.getHours())}:${pad(moment.getMinutes())}`

/** Today, 10:40, or the date for anything earlier. */
export function formatMoment(iso: string, today = todayDate()): string {
  const moment = new Date(iso)
  const date = localDate(moment)
  return date === today ? `Today, ${time(moment)}` : shortDate(date, today)
}

/** 21 Dec 2026, 10:40 */
export function formatFullMoment(iso: string): string {
  const moment = new Date(iso)
  return `${formatDate(localDate(moment))}, ${time(moment)}`
}

/** The value a date and time field needs, in this computer's time. */
export const momentToInput = (moment: Date) => `${localDate(moment)}T${time(moment)}`

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export const plural = (count: number, word: string) =>
  `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
