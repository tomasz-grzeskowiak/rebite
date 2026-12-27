export type Verdict = 'another' | 'maybe' | 'never'

export const MAX_RATING = 10

export interface Meal {
  id: string
  name: string
  restaurant: string
  platform: string | null
  /** Local calendar date, YYYY-MM-DD. */
  orderedOn: string
  /** 1 to MAX_RATING. */
  rating: number
  verdict: Verdict
  notes: string
  price: number | null
  /** Link to the restaurant on Wolt, Uber Eats etc., for "Order again". */
  orderUrl: string | null
  photoPath: string | null
  /** Ready-to-show URL for the photo (signed URL or data URL), if any. */
  photoUrl: string | null
  createdAt: string
}

export interface MealInput {
  name: string
  restaurant: string
  platform: string | null
  orderedOn: string
  rating: number
  verdict: Verdict
  notes: string
  price: number | null
  orderUrl: string | null
  /** A new photo to store, already downscaled. */
  photo?: Blob | null
  /** Drop the stored photo. */
  removePhoto?: boolean
}

export interface MealStore {
  readonly mode: 'cloud' | 'demo'
  /** Key for the on-device copy of the list; null when the store is already on-device. */
  readonly cacheKey: string | null
  list(): Promise<Meal[]>
  create(input: MealInput): Promise<Meal>
  update(id: string, input: MealInput): Promise<Meal>
  remove(id: string): Promise<void>
}

export const VERDICTS: { value: Verdict; label: string }[] = [
  { value: 'another', label: 'ANOTHER!' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'never', label: 'Never again' },
]
