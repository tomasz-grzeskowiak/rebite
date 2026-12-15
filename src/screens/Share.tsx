import { Navigate, useSearchParams } from 'react-router-dom'
import { looseName, parseShared } from '../lib/share'
import { useMeals } from '../state/contexts'

/**
 * Android share target: Wolt, Uber Eats or a browser shares a restaurant page to ReBite,
 * and this turns it into a new entry with the restaurant, app and order link filled in.
 */
export function Share() {
  const [params] = useSearchParams()
  const { restaurants, loading } = useMeals()
  if (loading) return <p className="p-8 text-center text-muted">Loading…</p>

  const shared = parseShared({ title: params.get('title'), text: params.get('text'), url: params.get('url') })
  // Reuse the spelling already in the diary, so "Homemade By Piotrek" from a link joins "Homemade by Piotrek".
  const known = shared.restaurant && restaurants.find((r) => looseName(r) === looseName(shared.restaurant!))
  const next = new URLSearchParams()
  const restaurant = known || shared.restaurant
  if (restaurant) next.set('restaurant', restaurant)
  if (shared.platform) next.set('platform', shared.platform)
  if (shared.orderUrl) next.set('orderUrl', shared.orderUrl)
  return <Navigate to={`/add?${next}`} replace />
}
