import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Home'],
  [/^\/history/, 'History'],
  [/^\/favourites/, 'Favourites'],
  [/^\/settings/, 'Profile'],
  [/^\/add/, 'New bite'],
  [/^\/meal\//, 'Edit bite'],
]

/** Per-route side effects: start each new screen at the top, and name the tab. */
export function RouteEffects() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const restaurant = pathname.match(/^\/restaurant\/(.+)/)?.[1]
    const title = restaurant ? decodeURIComponent(restaurant) : TITLES.find(([re]) => re.test(pathname))?.[1]
    document.title = title ? `${title} · ReBite` : 'ReBite'
  }, [pathname])

  return null
}
