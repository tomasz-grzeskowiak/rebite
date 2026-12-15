import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearMealCache } from '../lib/cache'
import { LocalStore, SupabaseStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { SessionContext, type SessionValue } from './contexts'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const resolved = session !== undefined
  const email = session?.user.email ?? null
  // Keyed on the user, not the session object, so token refreshes don't rebuild the store.
  const value = useMemo<SessionValue>(() => {
    if (!supabase) return { status: 'ready', store: new LocalStore(), email: null, signOut: null }
    if (!resolved) return { status: 'loading' }
    if (!userId) return { status: 'signedOut' }
    const db = supabase
    const store = new SupabaseStore(db, userId)
    return {
      status: 'ready',
      store,
      email,
      signOut: async () => {
        clearMealCache(store.cacheKey)
        await db.auth.signOut()
      },
    }
  }, [resolved, userId, email])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
