import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Feature switches and a banner (spec T-042c5).

let t: TestDb
let owner: string
let asha: string

const set = (key: string, on: boolean) => t.as(owner, (db) => db.query('select admin_set_switch($1, $2, $3)', [key, on, 'Testing']), true)

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  asha = await t.signUp('asha@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner')`, [owner])
}, 30_000)

describe('feature switches (T-042c5)', () => {
  it('1. with new sign-ups off, no account can be made; the sign-in screen can read it', async () => {
    await set('new sign-ups', false)
    await expect(t.signUp('new@example.com')).rejects.toThrow(/new sign-ups are paused/)
    const read = await t.as(null, (db) => db.query<{ key: string }>('select key from app_settings order by key'))
    expect(read.rows.map((r) => r.key)).toEqual(['banner', 'new sign-ups'])
    await set('new sign-ups', true)
    expect(await t.signUp('new@example.com')).toBeTruthy()
  })

  it('2. with food sharing off, a food can’t be shared, but an ask can be taken back', async () => {
    const add = () => t.as(asha, (db) => db.query<{ id: string }>(`insert into custom_foods (name, state, kcal, protein_g, carb_g, fat_g) values ('Poha', 'cooked', 150, 4, 25, 4) returning id`)).then((r) => r.rows[0].id)
    const waiting = await add()
    await t.as(asha, (db) => db.query(`update custom_foods set share = 'waiting' where id = $1`, [waiting]))
    await set('food sharing', false)
    const other = await add()
    await expect(t.as(asha, (db) => db.query(`update custom_foods set share = 'waiting' where id = $1`, [other]))).rejects.toThrow(/food sharing is paused/)
    await t.as(asha, (db) => db.query(`update custom_foods set share = 'private' where id = $1`, [waiting]))
    await set('food sharing', true)
  })

  it('3. owners set a banner everyone reads, with a reason in the log; only owners can', async () => {
    await expect(t.as(asha, (db) => db.query(`select admin_set_banner('Hi', 'x')`), true)).rejects.toThrow(/not allowed/)
    await expect(t.as(owner, (db) => db.query(`select admin_set_banner($1, 'x')`, ['x'.repeat(161)]), true)).rejects.toThrow(/too long/)
    await t.as(owner, (db) => db.query(`select admin_set_banner(' Logging is slow today. We are fixing it. ', 'Server issue')`), true)
    const banner = await t.as(null, (db) => db.query<{ value: string }>(`select value from app_settings where key = 'banner'`))
    expect(banner.rows[0].value).toBe('Logging is slow today. We are fixing it.')
    const log = await t.as(owner, (db) => db.query<{ action: string; reason: string }>(`select action, reason from admin_log order by id`), true)
    expect(log.rows.map((r) => r.action)).toEqual(['set switch', 'set switch', 'set switch', 'set switch', 'set banner'])
    await expect(set('maintenance' as string, true)).rejects.toThrow(/switch not valid/)
  })
})
