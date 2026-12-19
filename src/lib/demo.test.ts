import { beforeEach, describe, expect, it } from 'vitest'
import { isDemoActive, sampleMeals, setDemoActive, takeDemoLink } from './demo'
import { todayIso } from './format'
import { latestPerDish } from './meals'
import { LocalStore } from './store'

describe('the demo', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  it('has current sample meals that fill every section', () => {
    const meals = sampleMeals()
    expect(meals[0].orderedOn).toBe(todayIso())
    expect(new Set(meals.map((m) => m.id)).size).toBe(meals.length)
    expect(new Set(meals.map((m) => m.verdict))).toEqual(new Set(['another', 'maybe', 'never']))
    expect(latestPerDish(meals).length).toBeLessThan(meals.length)
  })

  it('counts days back across a month boundary', () => {
    const meals = sampleMeals(new Date(2027, 0, 1))
    expect(meals[0].orderedOn).toBe('2027-01-01')
    expect(meals[1].orderedOn).toBe('2026-12-31')
  })

  it('starts over with fresh samples and leaves nothing behind', async () => {
    const store = new LocalStore()
    store.reset(sampleMeals())
    await store.remove('sample-1')
    store.reset(sampleMeals())
    expect(await store.list()).toHaveLength(sampleMeals().length)
    store.clear()
    expect(await store.list()).toEqual([])
  })

  it('opens from a ?demo link and keeps the rest of the address', () => {
    window.history.replaceState(null, '', '/history?demo&verdict=another#top')
    expect(takeDemoLink()).toBe(true)
    expect(window.location.pathname + window.location.search + window.location.hash).toBe('/history?verdict=another#top')
    expect(takeDemoLink()).toBe(false)
  })

  it('remembers that it is on', () => {
    expect(isDemoActive()).toBe(false)
    setDemoActive(true)
    expect(isDemoActive()).toBe(true)
    setDemoActive(false)
    expect(isDemoActive()).toBe(false)
  })
})
