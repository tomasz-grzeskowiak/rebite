import type { Meal } from './types'

// A copy of the signed-in user's meal list on this device, so the app opens
// instantly (and works offline for reading) while the fresh list loads.

const prefix = 'rebite.cache.meals.v2.'
// Copies from before scores went from 1-5 to 1-10.
const oldPrefix = 'rebite.cache.meals.'

export function readMealCache(key: string | null): Meal[] | null {
  if (!key) return null
  try {
    localStorage.removeItem(oldPrefix + key)
    const raw = localStorage.getItem(prefix + key)
    return raw ? (JSON.parse(raw) as Meal[]) : null
  } catch {
    return null
  }
}

export function writeMealCache(key: string | null, meals: Meal[]) {
  if (!key) return
  try {
    localStorage.setItem(prefix + key, JSON.stringify(meals))
  } catch {
    // Out of space: the cache is only a speed-up, so skip it.
  }
}

export function clearMealCache(key: string | null) {
  if (key) localStorage.removeItem(prefix + key)
}
