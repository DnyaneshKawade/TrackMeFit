import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Gyms (T-263): a coach runs a gym; members join with its code; the owner
// sees app use only, never health data.

let t: TestDb
let owner: string
let other: string
let asha: string
let ravi: string
let code: string
const q = <T>(id: string, sql: string, args: unknown[] = []) => t.as(id, (db) => db.query<T>(sql, args)).then((r) => r.rows)

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('owner@example.com', { role: 'coach', full_name: 'Kiran Rao' })
  other = await t.signUp('other@example.com', { role: 'coach', full_name: 'Coach M' })
  asha = await t.signUp('asha@example.com', { full_name: 'Asha Patil' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  code = (await q<{ c: string }>(owner, `select save_my_gym('Iron Gym, Pune') as c`))[0].c
}, 30_000)

describe('gyms (T-263)', () => {
  it('1. only a coach makes a gym; renaming keeps the code', async () => {
    await expect(q(asha, `select save_my_gym('My Gym')`)).rejects.toThrow(/only coaches/)
    await expect(q(owner, `select save_my_gym('x')`)).rejects.toThrow(/not valid/)
    expect((await q<{ c: string }>(owner, `select save_my_gym('Iron Gym') as c`))[0].c).toBe(code)
    expect(await q(owner, 'select name, code, members from my_gym()')).toEqual([{ name: 'Iron Gym', code, members: 0 }])
  })

  it('2. members join with the code, may move or leave; nobody reads the tables directly', async () => {
    expect((await q<{ n: string }>(asha, 'select join_gym($1) as n', [code.toLowerCase().slice(0, 4) + '-' + code.slice(4)]))[0].n).toBe('Iron Gym')
    await q(ravi, 'select join_gym($1)', [code])
    await expect(q(owner, 'select join_gym($1)', [code])).rejects.toThrow(/own gym/)
    await expect(q(asha, `select join_gym('ZZZZZZZZ')`)).rejects.toThrow(/no such gym/)
    expect(await q(asha, 'select name from my_gym_membership()')).toEqual([{ name: 'Iron Gym' }])
    await expect(q(asha, 'select * from gym_members')).rejects.toThrow(/permission denied/)
    await expect(q(other, 'select * from gyms')).rejects.toThrow(/permission denied/)
  })

  it('3. the owner sees use of the app only, for their own members', async () => {
    await q(asha, `insert into food_logs (logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values (current_date - 1, 'lunch', 'x', 'Dal', 200, 230, 14, 30, 5)`)
    await q(asha, `insert into weigh_ins (measured_on, weight_kg) values (current_date - 3, 62.5)`)
    const rows = await q<{ name: string; last_active: string | null; active_days: number }>(owner, 'select name, last_active::text, active_days from gym_dashboard()')
    expect(rows.map((r) => [r.name, r.active_days, r.last_active !== null])).toEqual([['Asha', 2, true], ['Ravi', 0, false]])
    // Only these columns: no food, weight or workouts.
    const cols = Object.keys((await q<Record<string, unknown>>(owner, 'select * from gym_dashboard()'))[0]).sort()
    expect(cols).toEqual(['active_days', 'joined_at', 'last_active', 'member_id', 'name'])
    expect(await q(other, 'select * from gym_dashboard()')).toEqual([])
  })

  it('4. the owner removes a member; a member leaves; the switch turns joining off', async () => {
    await expect(q(other, 'select remove_gym_member($1)', [ravi])).rejects.toThrow(/not your member/)
    await q(owner, 'select remove_gym_member($1)', [ravi])
    await q(asha, 'select leave_gym()')
    expect(await q(owner, 'select members from my_gym()')).toEqual([{ members: 0 }])
    await t.db.query(`update app_settings set value = 'false' where key = 'feature:gyms'`)
    await expect(q(asha, 'select join_gym($1)', [code])).rejects.toThrow(/feature is off/)
  })
})
