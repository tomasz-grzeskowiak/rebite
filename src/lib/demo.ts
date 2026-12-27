import { toIso } from './format'
import type { Meal, Verdict } from './types'

// The demo on the sign-in screen: the whole app with sample meals, no account.
// Meals go through LocalStore, so nothing is sent to Supabase.

const ACTIVE_KEY = 'rebite.demo.active.v2'
const WOLT = 'https://wolt.com/en/dnk/copenhagen'

type Sample = [name: string, restaurant: string, platform: string, daysAgo: number, rating: number, verdict: Verdict, price: number, notes: string]

const SAMPLES: Sample[] = [
  ['Smash burger', 'Burger Lab', 'Wolt', 0, 10, 'another', 129, 'Add jalapeños next time. Fries come cold if you order after 20:00.'],
  ['Pad thai with prawns', 'Bangkok Kitchen', 'Just Eat', 1, 8, 'another', 119, 'Ask for medium spicy, "hot" is really hot.'],
  ['Truffle fries', 'Burger Lab', 'Wolt', 1, 6, 'maybe', 45, 'Tasty but soggy by the time it arrives.'],
  ['Margherita', 'Pizza Napoli', 'Direct', 3, 9, 'another', 99, 'Order straight from them, it is cheaper and comes faster.'],
  ['Spicy tuna roll', 'Sushi Kushi', 'Uber Eats', 5, 3, 'never', 139, 'Rice was dry.'],
  ['Pho bo', 'Pho Corner', 'Wolt', 7, 10, 'another', 115, 'Big portion, two meals for one person.'],
  ['Chicken tikka masala', 'Spice Route', 'Just Eat', 10, 8, 'another', 125, 'Extra naan!'],
  ['Classic cheeseburger', 'Burger Lab', 'Wolt', 13, 8, 'another', 109, ''],
  ['Quattro formaggi', 'Pizza Napoli', 'Direct', 16, 6, 'maybe', 109, 'Too salty for me.'],
  ['Fish tacos', 'Taco Loco', 'Wolt', 21, 4, 'never', 95, 'Soggy tortillas.'],
  ['Smash burger', 'Burger Lab', 'Wolt', 24, 8, 'another', 129, 'No onions.'],
  ['Green curry', 'Bangkok Kitchen', 'Just Eat', 26, 9, 'another', 119, 'Best thing on the menu.'],
  ['Salmon poke bowl', 'Poke Corner', 'Uber Eats', 33, 7, 'maybe', 129, 'Good, but small for the price.'],
  ['Carbonara', "Nonna's Pasta", 'Wolt', 40, 10, 'another', 135, 'Proper carbonara, no cream.'],
]

/** Invented meals at invented restaurants, dated back from `now` so the diary always looks current. */
export function sampleMeals(now = new Date()): Meal[] {
  return SAMPLES.map(([name, restaurant, platform, daysAgo, rating, verdict, price, notes], i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 12, 0, 60 - i)
    return {
      id: `sample-${i + 1}`,
      name,
      restaurant,
      platform,
      orderedOn: toIso(day),
      rating,
      verdict,
      notes,
      price,
      // The restaurants don't exist, so the link goes to Wolt's city page.
      orderUrl: platform === 'Wolt' ? WOLT : null,
      photoPath: null,
      photoUrl: null,
      createdAt: day.toISOString(),
    }
  })
}

/** Lasts for this tab, so a later visit starts at the sign-in screen again. */
export const isDemoActive = () => sessionStorage.getItem(ACTIVE_KEY) === '1'

export function setDemoActive(active: boolean) {
  if (active) sessionStorage.setItem(ACTIVE_KEY, '1')
  else sessionStorage.removeItem(ACTIVE_KEY)
}

/** True when the page was opened through a demo link (`/?demo`). Removes the parameter from the address. */
export function takeDemoLink(): boolean {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('demo')) return false
  url.searchParams.delete('demo')
  window.history.replaceState(window.history.state, '', url)
  return true
}
