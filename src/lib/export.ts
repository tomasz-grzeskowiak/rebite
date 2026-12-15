import { todayIso } from './format'
import type { Meal } from './types'

/** Downloads the whole diary as JSON. Photos stay in storage; their paths are included. */
export function downloadDiary(meals: Meal[]) {
  const rows = meals.map(({ photoUrl: _url, ...meal }) => meal)
  const blob = new Blob([JSON.stringify({ app: 'ReBite', exportedAt: new Date().toISOString(), meals: rows }, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `rebite-diary-${todayIso()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
