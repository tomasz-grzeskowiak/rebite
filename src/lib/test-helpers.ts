import type { Meal } from './types'

let n = 0

/** A meal with sensible defaults; override only what a test cares about. */
export function meal(overrides: Partial<Meal> = {}): Meal {
  n += 1
  return {
    id: `m${n}`,
    name: 'Classic Cheeseburger',
    restaurant: 'Burger House',
    platform: 'Wolt',
    orderedOn: '2026-12-15',
    rating: 5,
    verdict: 'another',
    notes: '',
    price: null,
    orderUrl: null,
    photoPath: null,
    photoUrl: null,
    createdAt: `2026-12-15T12:00:${String(n % 60).padStart(2, '0')}Z`,
    ...overrides,
  }
}
