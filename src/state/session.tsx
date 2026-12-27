import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearMealCache } from '../lib/cache'
import { isDemoActive, sampleMeals, setDemoActive, takeDemoLink } from '../lib/demo'
import { LocalStore, SupabaseStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { SessionContext, type SessionValue } from './contexts'

/** Start the demo over with fresh samples. */
function openDemo() {
  new LocalStore().reset(sampleMeals())
  setDemoActive(true)
}

function closeDemo() {
  new LocalStore().clear()
  setDemoActive(false)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [demo, setDemo] = useState(() => {
    if (!supabase) return false
    if (takeDemoLink() && !isDemoActive()) openDemo()
    return isDemoActive()
  })

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const resolved = session !== undefined
  const email = session?.user.email ?? null
  const hasPassword = session?.user.user_metadata?.password_set === true
  // Keyed on the user, not the session object, so token refreshes don't rebuild the store.
  const cloudStore = useMemo(() => (supabase && userId ? new SupabaseStore(supabase, userId) : null), [userId])
  const value = useMemo<SessionValue>(() => {
    if (!supabase) return { status: 'ready', store: new LocalStore(), email: null, hasPassword: null, signOut: null, exitDemo: null }
    if (!resolved) return { status: 'loading' }
    // A real account always wins over the demo.
    if (cloudStore) {
      const db = supabase
      const store = cloudStore
      return {
        status: 'ready',
        store,
        email,
        hasPassword,
        signOut: async () => {
          clearMealCache(store.cacheKey)
          closeDemo()
          setDemo(false)
          await db.auth.signOut()
        },
        exitDemo: null,
      }
    }
    if (demo)
      return {
        status: 'ready',
        store: new LocalStore(),
        email: null,
        hasPassword: null,
        signOut: null,
        exitDemo: () => {
          closeDemo()
          setDemo(false)
        },
      }
    return {
      status: 'signedOut',
      startDemo: () => {
        openDemo()
        setDemo(true)
      },
    }
  }, [resolved, cloudStore, email, hasPassword, demo])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
