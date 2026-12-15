/** Helpers for "Order again" links and for pages shared into ReBite from delivery apps. */

const PLATFORMS: [RegExp, string][] = [
  [/(^|\.)wolt\.com$/, 'Wolt'],
  [/(^|\.)ubereats\.com$/, 'Uber Eats'],
  [/(^|\.)(pyszne\.pl|just-eat\.[a-z.]+|justeat\.[a-z.]+|lieferando\.[a-z]+|thuisbezorgd\.nl|takeaway\.com)$/, 'Just Eat'],
  [/(^|\.)glovoapp\.com$/, 'Glovo'],
  [/(^|\.)foodora\.[a-z.]+$/, 'Foodora'],
  [/(^|\.)bolt\.eu$/, 'Bolt Food'],
]

const APP_NAMES = 'wolt|uber ?eats|glovo|pyszne(?:\\.pl)?|just ?eat|foodora|bolt(?: food)?'

/** The URL as a normalised http(s) link, or null if it isn't one. */
export function httpUrl(value: string | null | undefined): string | null {
  const s = value?.trim()
  if (!s) return null
  try {
    const url = new URL(s)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

/** The first http(s) link inside a piece of text, e.g. a message shared from Wolt. */
export function findUrl(text: string | null | undefined): string | null {
  const match = text?.match(/https?:\/\/[^\s<>"']+/i)
  return match ? httpUrl(match[0].replace(/[.,!?)\]]+$/, '')) : null
}

/** What the user typed or pasted into the "Order link" field, as a link (or null). */
export function orderLinkFrom(value: string): string | null {
  return findUrl(value) ?? httpUrl(value.includes('://') ? value : `https://${value}`)
}

function host(url: string): string {
  return new URL(url).hostname.toLowerCase().replace(/^www\./, '')
}

/** "Wolt" for a wolt.com link, "Uber Eats" for ubereats.com and so on; null if unknown. */
export function platformFromUrl(url: string): string | null {
  const h = host(url)
  return PLATFORMS.find(([re]) => re.test(h))?.[1] ?? null
}

/** Short label for a link: the platform's name, or the bare host name. */
export function linkLabel(url: string): string {
  return platformFromUrl(url) ?? host(url)
}

const titleCase = (slug: string) =>
  slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

/** Guess the restaurant from a delivery app link, e.g. ".../restaurant/burger-house" → "Burger House". */
export function restaurantFromUrl(url: string): string | null {
  const parts = new URL(url).pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const i = parts.findIndex((p) => /^(restaurant|restaurants|venue|store|menu|stores)$/i.test(p))
  const slug = i >= 0 ? parts[i + 1] : undefined
  if (!slug || /^[0-9a-f-]{16,}$/i.test(slug)) return null
  return titleCase(slug.replace(/-[0-9a-f]{8,}$/i, '')) || null
}

/** Guess the restaurant from a page title or share message, e.g. "Burger House | Wolt | Delivery". */
export function restaurantFromText(text: string | null | undefined): string | null {
  if (!text) return null
  let s = text.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim()
  s = s.split(/\s[|–—·]\s|\s-\s/)[0]
  s = s.replace(/^(check out|order from|order|look at|try|zobacz|sprawdź|zamów z|zamów)\s+/i, '')
  s = s.replace(new RegExp(`\\s+(on|via|at|from|na|w|z|przez)\\s+(${APP_NAMES})\\b.*$`, 'i'), '')
  s = s.replace(new RegExp(`^(${APP_NAMES})$`, 'i'), '')
  s = s.replace(/[\s!.:,;]+$/, '').trim()
  return s && s.length <= 60 ? s : null
}

export interface SharedOrder {
  restaurant: string | null
  platform: string | null
  orderUrl: string | null
}

/** Turn what Android's share sheet sends (title, text, url) into a draft order. */
export function parseShared({ title, text, url }: { title?: string | null; text?: string | null; url?: string | null }): SharedOrder {
  const link = httpUrl(url) ?? findUrl(text) ?? findUrl(title)
  const fromTitle = restaurantFromText(title)
  const fromLink = link ? restaurantFromUrl(link) : null
  const fromText = restaurantFromText(text)
  return {
    restaurant: fromTitle ?? fromLink ?? fromText,
    platform: link ? platformFromUrl(link) : null,
    orderUrl: link,
  }
}

/** Loose comparison for restaurant names: ignores case, accents and punctuation. */
export const looseName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')
