import { beforeEach, describe, expect, it } from 'vitest'
import { LocalStore } from './store'
import type { MealInput } from './types'

const input = (overrides: Partial<MealInput> = {}): MealInput => ({
  name: '  Classic Cheeseburger ',
  restaurant: 'Burger House',
  platform: ' Wolt ',
  orderedOn: '2026-12-15',
  rating: 5,
  verdict: 'another',
  notes: 'No onions. ',
  price: 129,
  orderUrl: null,
  ...overrides,
})

describe('LocalStore (demo mode)', () => {
  beforeEach(() => localStorage.clear())

  it('saves, lists newest first, and trims text', async () => {
    const store = new LocalStore()
    await store.create(input({ orderedOn: '2026-12-01', name: 'Older' }))
    const created = await store.create(input())
    expect(created).toMatchObject({ name: 'Classic Cheeseburger', platform: 'Wolt', notes: 'No onions.' })
    expect((await store.list()).map((m) => m.name)).toEqual(['Classic Cheeseburger', 'Older'])
  })

  it('survives a reload', async () => {
    await new LocalStore().create(input())
    expect(await new LocalStore().list()).toHaveLength(1)
  })

  it('updates in place and keeps the creation time', async () => {
    const store = new LocalStore()
    const created = await store.create(input())
    const updated = await store.update(created.id, input({ rating: 3, verdict: 'maybe' }))
    expect(updated).toMatchObject({ id: created.id, createdAt: created.createdAt, rating: 3, verdict: 'maybe' })
    expect(await store.list()).toHaveLength(1)
  })

  it('stores a photo as a data URL and can drop it', async () => {
    const store = new LocalStore()
    const created = await store.create(input({ photo: new Blob(['jpeg'], { type: 'image/jpeg' }) }))
    expect(created.photoUrl).toMatch(/^data:image\/jpeg/)
    const kept = await store.update(created.id, input())
    expect(kept.photoUrl).toBe(created.photoUrl)
    const dropped = await store.update(created.id, input({ removePhoto: true }))
    expect(dropped.photoUrl).toBeNull()
  })

  it('deletes', async () => {
    const store = new LocalStore()
    const created = await store.create(input())
    await store.remove(created.id)
    expect(await store.list()).toEqual([])
  })

  it('refuses to update a meal that is gone', async () => {
    await expect(new LocalStore().update('missing', input())).rejects.toThrow(/no longer exists/)
  })
})
