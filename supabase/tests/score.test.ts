// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

// The move from 1-5 stars to a 1-10 score, including an old copy of the app that still sends stars.

const USER = '11111111-1111-1111-1111-111111111111'
const here = new URL('.', import.meta.url)
const migrations = new URL('../migrations/', here)
const db = new PGlite()

const add = (name: string, column: 'rating' | 'score', value: number) =>
  db.query(
    `insert into public.meals (user_id, name, restaurant, verdict, ${column}) values ($1, $2, 'Burger Lab', 'maybe', $3)`,
    [USER, name, value],
  )
const read = async (name: string) =>
  (await db.query('select rating, score from public.meals where name = $1', [name])).rows[0]

beforeAll(async () => {
  await db.exec(readFileSync(new URL('supabase-stub.sql', here), 'utf8'))
  await db.query('insert into auth.users values ($1)', [USER])
  for (const file of readdirSync(migrations).sort()) {
    if (file.includes('score_out_of_ten')) await add('before the change', 'rating', 4)
    await db.exec(readFileSync(new URL(file, migrations), 'utf8'))
  }
}, 60_000)

describe('scores out of ten', () => {
  it('doubles the stars of meals already in the diary', async () => {
    expect(await read('before the change')).toEqual({ rating: 4, score: 8 })
  })

  it('keeps the exact score and gives old copies the nearest stars', async () => {
    await add('new app', 'score', 7)
    expect(await read('new app')).toEqual({ rating: 4, score: 7 })
    await db.exec("update public.meals set score = 10 where name = 'new app'")
    expect(await read('new app')).toEqual({ rating: 5, score: 10 })
  })

  it('understands stars from an old copy, without losing a score it did not change', async () => {
    await add('old app', 'rating', 3)
    expect(await read('old app')).toEqual({ rating: 3, score: 6 })
    await add('edited in both', 'score', 7)
    await db.exec("update public.meals set rating = 4, notes = 'x' where name = 'edited in both'")
    expect(await read('edited in both')).toEqual({ rating: 4, score: 7 })
    await db.exec("update public.meals set rating = 1 where name = 'edited in both'")
    expect(await read('edited in both')).toEqual({ rating: 1, score: 2 })
  })

  it('refuses scores off the scale', async () => {
    await expect(add('zero', 'score', 0)).rejects.toThrow(/check constraint/)
    await expect(add('eleven', 'score', 11)).rejects.toThrow(/check constraint/)
  })
})
