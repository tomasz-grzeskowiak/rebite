// React contexts and their hooks live here, apart from the provider components,
// so editing a provider during development doesn't recreate a context that
// already-mounted screens are reading (which broke hot reload before).
import { createContext, useContext } from 'react'
import type { Settings } from '../lib/settings'
import type { Meal, MealInput, MealStore } from '../lib/types'

export interface SettingsValue {
  settings: Settings
  update: (patch: Partial<Settings>) => void
}

export type SessionValue =
  | { status: 'loading' }
  | { status: 'signedOut'; startDemo: () => void }
  | {
      status: 'ready'
      store: MealStore
      email: string | null
      /** False until the user sets a password; null when there is no account (demo). */
      hasPassword: boolean | null
      signOut: (() => Promise<void>) | null
      /** Set only while trying the sample diary without an account. */
      exitDemo: (() => void) | null
    }

export interface MealsValue {
  mode: MealStore['mode']
  meals: Meal[]
  /** True until the first list arrives (from the network or the on-device copy). */
  loading: boolean
  error: string | null
  restaurants: string[]
  platforms: string[]
  reload: () => Promise<void>
  create: (input: MealInput) => Promise<Meal>
  update: (id: string, input: MealInput) => Promise<Meal>
  remove: (id: string) => Promise<void>
}

export type ReactionKind = 'another' | 'good' | 'maybe' | 'never' | 'saved'
export type ShowReaction = (kind: ReactionKind, detail?: string) => void

export const SettingsContext = createContext<SettingsValue | null>(null)
export const SessionContext = createContext<SessionValue>({ status: 'loading' })
export const MealsContext = createContext<MealsValue | null>(null)
export const ReactionContext = createContext<ShowReaction>(() => {})

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider')
  return ctx
}

export const useSession = () => useContext(SessionContext)

export function useMeals() {
  const ctx = useContext(MealsContext)
  if (!ctx) throw new Error('useMeals must be used inside MealsProvider')
  return ctx
}

export const useReaction = () => useContext(ReactionContext)
