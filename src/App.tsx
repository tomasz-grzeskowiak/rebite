import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { TabLayout } from './components/Layout'
import { RouteEffects } from './components/RouteEffects'
import { Favourites } from './screens/Favourites'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { MealForm } from './screens/MealForm'
import { Restaurant } from './screens/Restaurant'
import { Settings } from './screens/Settings'
import { Share } from './screens/Share'
import { Welcome } from './screens/Welcome'
import { MealsProvider } from './state/meals'
import { ReactionProvider } from './state/reactions'
import { useSession } from './state/contexts'
import { SessionProvider } from './state/session'
import { SettingsProvider } from './state/settings'

function Gate() {
  const session = useSession()
  if (session.status === 'loading') return <div className="min-h-dvh" aria-busy="true" />
  if (session.status === 'signedOut') return <Welcome onTryDemo={session.startDemo} />
  return (
    <MealsProvider key={session.store.cacheKey ?? 'local'} store={session.store}>
      <RouteEffects />
      <Routes>
        <Route element={<TabLayout />}>
          <Route index element={<Home />} />
          <Route path="history" element={<History />} />
          <Route path="favourites" element={<Favourites />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="add" element={<MealForm />} />
        <Route path="meal/:id" element={<MealForm />} />
        <Route path="restaurant/:name" element={<Restaurant />} />
        <Route path="share" element={<Share />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MealsProvider>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <ReactionProvider>
          <SessionProvider>
            <BrowserRouter>
              <Gate />
            </BrowserRouter>
          </SessionProvider>
        </ReactionProvider>
      </SettingsProvider>
    </ErrorBoundary>
  )
}
