import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readMealCache, writeMealCache } from '../lib/cache'
import { recentDistinct } from '../lib/format'
import { sortMeals } from '../lib/meals'
import type { Meal, MealStore } from '../lib/types'
import { MealsContext, type MealsValue } from './contexts'

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export function MealsProvider({ store, children }: { store: MealStore; children: ReactNode }) {
  const [cached] = useState(() => readMealCache(store.cacheKey))
  const [meals, setMealsState] = useState<Meal[]>(cached ?? [])
  const [loading, setLoading] = useState(cached === null)
  const [error, setError] = useState<string | null>(null)

  const setMeals = useCallback(
    (next: (prev: Meal[]) => Meal[]) =>
      setMealsState((prev) => {
        const value = next(prev)
        writeMealCache(store.cacheKey, value)
        return value
      }),
    [store],
  )

  const reload = useCallback(async () => {
    try {
      const fresh = await store.list()
      setMeals(() => fresh)
      setError(null)
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [store, setMeals])

  // First load for this store. State only changes once the list arrives, never synchronously.
  useEffect(() => {
    let live = true
    store
      .list()
      .then((fresh) => {
        if (!live) return
        setMeals(() => fresh)
        setError(null)
      })
      .catch((e: unknown) => live && setError(message(e)))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [store, setMeals])

  const value = useMemo<MealsValue>(
    () => ({
      mode: store.mode,
      meals,
      loading,
      error,
      restaurants: recentDistinct(meals, (m) => m.restaurant),
      platforms: recentDistinct(meals, (m) => m.platform),
      reload,
      create: async (input) => {
        const meal = await store.create(input)
        setMeals((ms) => sortMeals([meal, ...ms]))
        return meal
      },
      update: async (id, input) => {
        const meal = await store.update(id, input)
        setMeals((ms) => sortMeals(ms.map((m) => (m.id === id ? meal : m))))
        return meal
      },
      remove: async (id) => {
        await store.remove(id)
        setMeals((ms) => ms.filter((m) => m.id !== id))
      },
    }),
    [store, meals, loading, error, reload, setMeals],
  )

  return <MealsContext.Provider value={value}>{children}</MealsContext.Provider>
}
