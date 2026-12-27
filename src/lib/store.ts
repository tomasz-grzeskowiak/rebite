import type { SupabaseClient } from '@supabase/supabase-js'
import { blobToDataUrl } from './image'
import { sortMeals } from './meals'
import type { Meal, MealInput, MealStore, Verdict } from './types'

const BUCKET = 'meal-photos'
const SIGNED_URL_SECONDS = 60 * 60 * 6

interface MealRow {
  id: string
  name: string
  restaurant: string
  platform: string | null
  ordered_on: string
  /** 1-10. The table's older `rating` column (1-5) is kept in step by the database. */
  score: number
  verdict: Verdict
  notes: string
  price: number | string | null
  order_url: string | null
  photo_path: string | null
  created_at: string
}

function fromRow(row: MealRow, photoUrl: string | null): Meal {
  return {
    id: row.id,
    name: row.name,
    restaurant: row.restaurant,
    platform: row.platform,
    orderedOn: row.ordered_on,
    rating: row.score,
    verdict: row.verdict,
    notes: row.notes ?? '',
    price: row.price === null ? null : Number(row.price),
    orderUrl: row.order_url ?? null,
    photoPath: row.photo_path,
    photoUrl,
    createdAt: row.created_at,
  }
}

function toRow(input: MealInput) {
  return {
    name: input.name.trim(),
    restaurant: input.restaurant.trim(),
    platform: input.platform?.trim() || null,
    ordered_on: input.orderedOn,
    score: input.rating,
    verdict: input.verdict,
    notes: input.notes.trim(),
    price: input.price,
    order_url: input.orderUrl?.trim() || null,
  }
}

/** Meals stored in Supabase, scoped to the signed-in user by Row Level Security. */
export class SupabaseStore implements MealStore {
  readonly mode = 'cloud' as const
  readonly cacheKey: string
  private db: SupabaseClient
  private userId: string

  constructor(db: SupabaseClient, userId: string) {
    this.db = db
    this.userId = userId
    this.cacheKey = `cloud.${userId}`
  }

  private async signed(paths: string[]): Promise<Map<string, string>> {
    const urls = new Map<string, string>()
    if (paths.length === 0) return urls
    const { data, error } = await this.db.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS)
    if (error) throw error
    for (const item of data) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
    return urls
  }

  private async withPhoto(row: MealRow): Promise<Meal> {
    const urls = row.photo_path ? await this.signed([row.photo_path]) : new Map<string, string>()
    return fromRow(row, row.photo_path ? (urls.get(row.photo_path) ?? null) : null)
  }

  private async savePhoto(id: string, input: MealInput, current: string | null): Promise<string | null> {
    if (input.photo) {
      const path = `${this.userId}/${id}.jpg`
      const { error } = await this.db.storage.from(BUCKET).upload(path, input.photo, {
        upsert: true,
        contentType: input.photo.type || 'image/jpeg',
      })
      if (error) throw error
      return path
    }
    if (input.removePhoto && current) {
      await this.db.storage.from(BUCKET).remove([current])
      return null
    }
    return current
  }

  async list(): Promise<Meal[]> {
    const { data, error } = await this.db
      .from('meals')
      .select('*')
      .order('ordered_on', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) throw error
    const rows = (data ?? []) as MealRow[]
    const urls = await this.signed(rows.flatMap((r) => (r.photo_path ? [r.photo_path] : [])))
    return rows.map((r) => fromRow(r, r.photo_path ? (urls.get(r.photo_path) ?? null) : null))
  }

  async create(input: MealInput): Promise<Meal> {
    const { data, error } = await this.db.from('meals').insert(toRow(input)).select().single()
    if (error) throw error
    let row = data as MealRow
    if (input.photo) {
      const photo_path = await this.savePhoto(row.id, input, null)
      const res = await this.db.from('meals').update({ photo_path }).eq('id', row.id).select().single()
      if (res.error) throw res.error
      row = res.data as MealRow
    }
    return this.withPhoto(row)
  }

  async update(id: string, input: MealInput): Promise<Meal> {
    const current = await this.db.from('meals').select('photo_path').eq('id', id).single()
    if (current.error) throw current.error
    const photo_path = await this.savePhoto(id, input, (current.data as { photo_path: string | null }).photo_path)
    const { data, error } = await this.db
      .from('meals')
      .update({ ...toRow(input), photo_path })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return this.withPhoto(data as MealRow)
  }

  async remove(id: string): Promise<void> {
    const { data, error } = await this.db.from('meals').delete().eq('id', id).select('photo_path').single()
    if (error) throw error
    const path = (data as { photo_path: string | null }).photo_path
    if (path) await this.db.storage.from(BUCKET).remove([path])
  }
}

const DEMO_KEY = 'rebite.demo.meals.v2'

/** Demo mode: meals live in this browser's localStorage only. */
export class LocalStore implements MealStore {
  readonly mode = 'demo' as const
  readonly cacheKey = null

  private read(): Meal[] {
    try {
      const raw = localStorage.getItem(DEMO_KEY)
      return raw ? (JSON.parse(raw) as Meal[]) : []
    } catch {
      return []
    }
  }

  private write(meals: Meal[]) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(meals))
    } catch {
      throw new Error('This browser is out of space for demo data. Try a smaller photo, or connect Supabase.')
    }
  }

  /** Replace everything, e.g. with the demo's sample meals. */
  reset(meals: Meal[]) {
    this.write(meals)
  }

  clear() {
    localStorage.removeItem(DEMO_KEY)
  }

  async list(): Promise<Meal[]> {
    return sortMeals(this.read())
  }

  private async build(id: string, createdAt: string, input: MealInput, previous?: Meal): Promise<Meal> {
    let photoUrl = previous?.photoUrl ?? null
    if (input.photo) photoUrl = await blobToDataUrl(input.photo)
    else if (input.removePhoto) photoUrl = null
    return {
      id,
      createdAt,
      name: input.name.trim(),
      restaurant: input.restaurant.trim(),
      platform: input.platform?.trim() || null,
      orderedOn: input.orderedOn,
      rating: input.rating,
      verdict: input.verdict,
      notes: input.notes.trim(),
      price: input.price,
      orderUrl: input.orderUrl?.trim() || null,
      photoPath: photoUrl ? 'local' : null,
      photoUrl,
    }
  }

  async create(input: MealInput): Promise<Meal> {
    const meal = await this.build(crypto.randomUUID(), new Date().toISOString(), input)
    this.write([meal, ...this.read()])
    return meal
  }

  async update(id: string, input: MealInput): Promise<Meal> {
    const meals = this.read()
    const previous = meals.find((m) => m.id === id)
    if (!previous) throw new Error('That meal no longer exists.')
    const meal = await this.build(id, previous.createdAt, input, previous)
    this.write(meals.map((m) => (m.id === id ? meal : m)))
    return meal
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((m) => m.id !== id))
  }
}
