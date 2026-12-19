// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

// Runs the real migrations in Postgres (PGlite) and checks that one user can't reach another's diary.

const ANNA = '11111111-1111-1111-1111-111111111111'
const BEN = '22222222-2222-2222-2222-222222222222'
const here = new URL('.', import.meta.url)
const migrations = new URL('../migrations/', here)

const db = new PGlite()

/** Run one statement the way Supabase does for a request: as a role, with the user's id in the token. */
async function as(user: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ''])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    return tx.query<Record<string, unknown>>(sql)
  })
}

const addMeal = (name: string, owner?: string) =>
  `insert into public.meals (name, restaurant, rating, verdict${owner ? ', user_id' : ''})
   values ('${name}', 'Burger Lab', 5, 'another'${owner ? `, '${owner}'` : ''}) returning user_id`
const addPhoto = (owner: string) =>
  `insert into storage.objects (bucket_id, name) values ('meal-photos', '${owner}/photo.jpg')`

beforeAll(async () => {
  await db.exec(readFileSync(new URL('supabase-stub.sql', here), 'utf8'))
  for (const file of readdirSync(migrations).sort()) await db.exec(readFileSync(new URL(file, migrations), 'utf8'))
  await db.query('insert into auth.users values ($1), ($2)', [ANNA, BEN])
}, 60_000)

beforeEach(async () => {
  await db.exec('delete from public.meals; delete from storage.objects')
  await as(ANNA, addMeal('Burger by Anna'))
  await as(ANNA, addPhoto(ANNA))
})

describe('meals', () => {
  it('belong to whoever adds them, and the owner can read, change and delete them', async () => {
    expect((await as(ANNA, 'select user_id, name from public.meals')).rows).toEqual([{ user_id: ANNA, name: 'Burger by Anna' }])
    expect((await as(ANNA, 'update public.meals set rating = 4')).affectedRows).toBe(1)
    expect((await as(ANNA, 'delete from public.meals')).affectedRows).toBe(1)
  })

  it('are invisible to another signed-in user', async () => {
    await as(BEN, addMeal('Soup by Ben'))
    expect((await as(BEN, 'select name from public.meals')).rows).toEqual([{ name: 'Soup by Ben' }])
  })

  it("can't be changed or deleted by another user", async () => {
    expect((await as(BEN, 'update public.meals set rating = 1')).affectedRows).toBe(0)
    expect((await as(BEN, 'delete from public.meals')).affectedRows).toBe(0)
    expect((await as(ANNA, 'select rating from public.meals')).rows).toEqual([{ rating: 5 }])
  })

  it("can't be added to, or moved into, someone else's diary", async () => {
    await expect(as(BEN, addMeal('Planted', ANNA))).rejects.toThrow(/row-level security/)
    await expect(as(ANNA, `update public.meals set user_id = '${BEN}'`)).rejects.toThrow(/row-level security/)
  })

  it('are closed to anyone who is not signed in', async () => {
    await expect(as(null, 'select * from public.meals')).rejects.toThrow(/permission denied/)
    await expect(as(null, addMeal('Planted', ANNA))).rejects.toThrow(/permission denied/)
  })
})

describe('photos', () => {
  it('are in a private bucket', async () => {
    expect((await db.query("select public from storage.buckets where id = 'meal-photos'")).rows).toEqual([{ public: false }])
  })

  it('are visible to their owner only', async () => {
    const list = 'select name from storage.objects'
    expect((await as(ANNA, list)).rows).toEqual([{ name: `${ANNA}/photo.jpg` }])
    expect((await as(BEN, list)).rows).toEqual([])
    expect((await as(null, list)).rows).toEqual([])
  })

  it("can't be added to, replaced in or deleted from someone else's folder", async () => {
    await expect(as(BEN, addPhoto(ANNA))).rejects.toThrow(/row-level security/)
    await expect(as(null, addPhoto(ANNA))).rejects.toThrow(/row-level security/)
    expect((await as(BEN, "update storage.objects set name = 'x'")).affectedRows).toBe(0)
    expect((await as(BEN, 'delete from storage.objects')).affectedRows).toBe(0)
  })
})
