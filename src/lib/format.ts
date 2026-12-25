/** Format whole naira with deterministic grouping (safe for server and browser). */
export function formatNaira(amount: number): string {
  return `₦${groupDigits(Math.round(amount))}`
}

export function formatCount(value: number): string {
  return groupDigits(Math.max(0, Math.round(value)))
}

function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** Keep only digits from a price input and add thousands separators. */
export function formatPriceInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 8)
  if (!digits) return ''
  return groupDigits(Number(digits))
}

export function parsePriceInput(raw: string): number | null {
  const cleaned = raw.replace(/[^\d]/g, '')
  if (!cleaned) return null
  const value = Number(cleaned)
  return Number.isSafeInteger(value) ? value : null
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Label a YYYY-MM-DD calendar day without depending on the server timezone. */
export function weekdayLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return ''
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? ''
}

export function shortDateLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  return `${MONTHS[month - 1] ?? ''} ${day}`
}

/** Today in Lagos as YYYY-MM-DD. Lagos is UTC+1 all year, with no daylight saving. */
export function lagosDateString(date = new Date()): string {
  const lagos = new Date(date.getTime() + 60 * 60 * 1000)
  return lagos.toISOString().slice(0, 10)
}

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const d = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Initials for a shop or product fallback. Uses the first letter of the first
 * two words, so "Ada's Accessories" becomes "AA" and "Beads" becomes "B".
 */
export function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'U'
  if (words.length === 1) return (words[0] ?? 'U').slice(0, 2).toUpperCase()
  return `${(words[0] ?? '').charAt(0)}${(words[1] ?? '').charAt(0)}`.toUpperCase()
}
