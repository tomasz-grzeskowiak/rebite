import type { Meal } from './types'

/** Today's date in the user's time zone, as YYYY-MM-DD. */
export function todayIso(): string {
  return toIso(new Date())
}

export function toIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function daysAgo(iso: string): number {
  const ms = parseIso(todayIso()).getTime() - parseIso(iso).getTime()
  return Math.round(ms / 86_400_000)
}

/** "Today", "Yesterday", "Fri", "3 Dec", "3 Dec 2025". */
export function friendlyDate(iso: string): string {
  const days = daysAgo(iso)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  const date = parseIso(iso)
  if (days > 1 && days < 7) return date.toLocaleDateString('en-GB', { weekday: 'short' })
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
}

/** For use mid-sentence: "today", "yesterday", "on Thu", "on 3 Dec". */
export function relativeDate(iso: string): string {
  const d = friendlyDate(iso)
  return d === 'Today' || d === 'Yesterday' ? d.toLowerCase() : `on ${d}`
}

export function monthLabel(iso: string): string {
  return parseIso(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

const CURRENCY_LOCALE: Record<string, string | undefined> = {
  DKK: 'da-DK',
  SEK: 'sv-SE',
  NOK: 'nb-NO',
  PLN: 'pl-PL',
  GBP: 'en-GB',
  USD: 'en-US',
}

export function formatPrice(price: number | null, currency: string): string | null {
  if (price === null || Number.isNaN(price)) return null
  // Format each currency the way its home country writes it ("129 kr.", "129 zł").
  const locale = CURRENCY_LOCALE[currency]
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
    }).format(price)
  } catch {
    return `${price} ${currency}`
  }
}

export function greeting(now = new Date()): string {
  const h = now.getHours()
  if (h < 5) return 'Late night snack?'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export const norm = (s: string) => s.trim().toLocaleLowerCase()

/** Distinct values ordered by how recently they were used. */
export function recentDistinct(meals: Meal[], pick: (m: Meal) => string | null): string[] {
  const seen = new Map<string, string>()
  for (const m of meals) {
    const v = pick(m)?.trim()
    if (v && !seen.has(norm(v))) seen.set(norm(v), v)
  }
  return [...seen.values()]
}
