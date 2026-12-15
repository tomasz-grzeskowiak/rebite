import { norm } from './format'
import type { Meal, Verdict } from './types'

/** Newest order first; same-day orders by when they were logged. */
export const sortMeals = (meals: Meal[]) =>
  [...meals].sort((a, b) => b.orderedOn.localeCompare(a.orderedOn) || b.createdAt.localeCompare(a.createdAt))

const dishKey = (m: Pick<Meal, 'restaurant' | 'name'>) => `${norm(m.restaurant)}|${norm(m.name)}`

/** Latest order of each dish (restaurant + meal name). Input must be newest first. */
export function latestPerDish(meals: Meal[]): Meal[] {
  const seen = new Set<string>()
  return meals.filter((m) => {
    const key = dishKey(m)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export interface Dish {
  name: string
  latest: Meal
  verdict: Verdict
  orders: Meal[]
  /** Most recent non-empty note across all orders of this dish. */
  note: string
}

/** Every dish ordered at one restaurant, newest first. */
export function dishesAt(meals: Meal[], restaurant: string): Dish[] {
  const groups = new Map<string, Meal[]>()
  for (const m of meals) {
    if (norm(m.restaurant) !== norm(restaurant)) continue
    const key = norm(m.name)
    groups.set(key, [...(groups.get(key) ?? []), m])
  }
  return [...groups.values()].map((orders) => ({
    name: orders[0].name,
    latest: orders[0],
    verdict: orders[0].verdict,
    orders,
    note: orders.find((o) => o.notes)?.notes ?? '',
  }))
}

/** The most recent earlier order of the same dish, to remind the user what they thought. */
export function previousOrder(meals: Meal[], restaurant: string, name: string, excludeId?: string): Meal | undefined {
  if (!restaurant.trim() || !name.trim()) return undefined
  const key = dishKey({ restaurant, name })
  return meals.find((m) => m.id !== excludeId && dishKey(m) === key)
}
