import { describe, expect, it } from 'vitest'
import { dishesAt, latestPerDish, previousOrder, sortMeals } from './meals'
import { meal } from './test-helpers'

describe('sortMeals', () => {
  it('puts the newest order first, and same-day orders by when they were logged', () => {
    const a = meal({ orderedOn: '2026-12-01', createdAt: '2026-12-01T10:00:00Z' })
    const b = meal({ orderedOn: '2026-12-10', createdAt: '2026-12-10T10:00:00Z' })
    const c = meal({ orderedOn: '2026-12-10', createdAt: '2026-12-10T19:00:00Z' })
    expect(sortMeals([a, b, c]).map((m) => m.id)).toEqual([c.id, b.id, a.id])
  })
})

describe('latestPerDish', () => {
  it('keeps one entry per restaurant + dish, case-insensitively', () => {
    const newest = meal({ name: 'Classic Cheeseburger' })
    const older = meal({ name: 'classic cheeseburger', orderedOn: '2026-11-01' })
    const otherPlace = meal({ restaurant: 'Bun Brothers' })
    expect(latestPerDish([newest, older, otherPlace])).toEqual([newest, otherPlace])
  })
})

describe('dishesAt', () => {
  const meals = [
    meal({ name: 'Classic Cheeseburger', rating: 5, verdict: 'another', notes: '' }),
    meal({ name: 'Chicken Nuggets', verdict: 'never', notes: 'Soggy.' }),
    meal({ name: 'classic cheeseburger', rating: 4, notes: 'No onions.', orderedOn: '2026-10-02' }),
    meal({ name: 'Pad Kra Pao', restaurant: 'Bangkok Street Kitchen' }),
  ]

  it('groups orders of the same dish at one restaurant', () => {
    const dishes = dishesAt(meals, 'burger house')
    expect(dishes.map((d) => d.name)).toEqual(['Classic Cheeseburger', 'Chicken Nuggets'])
    expect(dishes[0].orders).toHaveLength(2)
  })

  it('takes the verdict from the latest order and the most recent note that exists', () => {
    const [burger, nuggets] = dishesAt(meals, 'Burger House')
    expect(burger.verdict).toBe('another')
    expect(burger.note).toBe('No onions.')
    expect(nuggets.verdict).toBe('never')
  })
})

describe('previousOrder', () => {
  const first = meal({ id: 'first', name: 'Pad Kra Pao', restaurant: 'Bangkok Street Kitchen', notes: 'Too sweet.' })

  it('finds an earlier order of the same dish', () => {
    expect(previousOrder([first], ' bangkok street kitchen', 'PAD KRA PAO')?.id).toBe('first')
  })

  it('ignores the meal being edited, and needs both fields', () => {
    expect(previousOrder([first], 'Bangkok Street Kitchen', 'Pad Kra Pao', 'first')).toBeUndefined()
    expect(previousOrder([first], '', 'Pad Kra Pao')).toBeUndefined()
  })
})
