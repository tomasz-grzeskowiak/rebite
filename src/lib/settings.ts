export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  theme: Theme
  /** Sticker reactions and the ANOTHER! animation. */
  reactions: boolean
  /** ISO 4217 code used to show prices. */
  currency: string
}

const KEY = 'rebite.settings.v1'

export const DEFAULT_SETTINGS: Settings = { theme: 'system', reactions: true, currency: 'DKK' }

export const CURRENCIES = ['DKK', 'EUR', 'PLN', 'SEK', 'NOK', 'GBP', 'USD']

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s))
}

export function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
