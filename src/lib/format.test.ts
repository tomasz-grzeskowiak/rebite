import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { daysAgo, formatPrice, friendlyDate, recentDistinct, relativeDate, todayIso } from './format'
import { meal } from './test-helpers'

describe('dates', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0)) // Tue 15 Dec 2026, local time
  })
  afterEach(() => vi.useRealTimers())

  it('uses the local calendar day for today', () => {
    expect(todayIso()).toBe('2026-12-15')
    expect(daysAgo('2026-12-10')).toBe(5)
  })

  it('says Today, Yesterday, a weekday, then a date', () => {
    expect(friendlyDate('2026-12-15')).toBe('Today')
    expect(friendlyDate('2026-12-14')).toBe('Yesterday')
    expect(friendlyDate('2026-12-12')).toBe('Sat')
    expect(friendlyDate('2026-12-03')).toBe('3 Dec')
    expect(friendlyDate('2025-12-03')).toBe('3 Dec 2025')
  })

  it('reads naturally mid-sentence', () => {
    expect(relativeDate('2026-12-15')).toBe('today')
    expect(relativeDate('2026-12-12')).toBe('on Sat')
    expect(relativeDate('2026-10-02')).toBe('on 2 Oct')
  })
})

describe('formatPrice', () => {
  it('writes Danish kroner the Danish way and drops needless decimals', () => {
    expect(formatPrice(129, 'DKK')).toMatch(/^129\s?kr\.?$/)
    expect(formatPrice(89.5, 'DKK')).toMatch(/^89,50\s?kr\.?$/)
  })

  it('returns null for no price', () => {
    expect(formatPrice(null, 'DKK')).toBeNull()
  })
})

describe('recentDistinct', () => {
  it('keeps the most recent spelling of each value, ignoring case and spaces', () => {
    const meals = [meal({ restaurant: 'Burger House ' }), meal({ restaurant: 'Pizzeria Luca' }), meal({ restaurant: 'burger house' })]
    expect(recentDistinct(meals, (m) => m.restaurant)).toEqual(['Burger House', 'Pizzeria Luca'])
  })

  it('skips empty values', () => {
    expect(recentDistinct([meal({ platform: null }), meal({ platform: 'Wolt' })], (m) => m.platform)).toEqual(['Wolt'])
  })
})
