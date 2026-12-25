// Spec T-289: coach habits. The coach sets them; the client ticks them.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

async function setup() {
  const t = await createTestDb()
  const coach = await t.signUp('coach@x.in', { role: 'coach' })
  const asha = await t.signUp('asha@x.in')
  const other = await t.signUp('ravi@x.in')
  const code = await t.as(coach, (db) => db.query<{ code: string }>('insert into coach_invites default values returning code').then((r) => r.rows[0].code))
  await t.as(asha, (db) => db.query('select join_coach($1)', [code]))
  const link = (await t.db.query<{ id: string }>('select id from coach_clients where client_id = $1', [asha])).rows[0].id
  const add = (body: string) =>
    t.as(coach, (db) => db.query<{ id: string }>('insert into coach_habits (link_id, body) values ($1, $2) returning id', [link, body]).then((r) => r.rows[0].id))
  return { t, coach, asha, other, link, add }
}

describe('coach habits (T-289)', () => {
  it('1. only the coach adds habits, 3 at most; both sides can read them', async () => {
    const { t, asha, other, link, add } = await setup()
    await add('Walk 20 minutes')
    await add('Protein at breakfast')
    await add('Sleep by 11 pm')
    await expect(add('One more')).rejects.toThrow(/3 habits/)
    await expect(t.as(asha, (db) => db.query(`insert into coach_habits (link_id, body) values ($1, 'x')`, [link]))).rejects.toThrow()
    expect((await t.as(asha, (db) => db.query('select body from coach_habits'))).rows).toHaveLength(3)
    expect((await t.as(other, (db) => db.query('select body from coach_habits'))).rows).toEqual([])
  })
  it('2. only the client ticks, for today or yesterday; the coach sees the ticks', async () => {
    const { t, coach, asha, other, add } = await setup()
    const id = await add('Walk 20 minutes')
    await t.as(asha, (db) => db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date), ($1, current_date - 1)', [id]))
    await expect(t.as(asha, (db) => db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date - 5)', [id]))).rejects.toThrow()
    await expect(t.as(coach, (db) => db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date - 2)', [id]))).rejects.toThrow()
    await expect(t.as(other, (db) => db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date - 2)', [id]))).rejects.toThrow()
    expect((await t.as(coach, (db) => db.query('select done_on from habit_ticks'))).rows).toHaveLength(2)
    await t.as(asha, (db) => db.query('delete from habit_ticks where habit_id = $1 and done_on = current_date', [id]))
    expect((await t.as(coach, (db) => db.query('select done_on from habit_ticks'))).rows).toHaveLength(1)
  })
  it('3. removing a habit removes its ticks; an ended link hides them', async () => {
    const { t, coach, asha, link, add } = await setup()
    const id = await add('Walk 20 minutes')
    await t.as(asha, (db) => db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date)', [id]))
    await add('Sleep by 11 pm')
    await t.as(coach, (db) => db.query('delete from coach_habits where id = $1', [id]))
    expect((await t.db.query('select * from habit_ticks')).rows).toEqual([])
    await t.db.query(`update coach_clients set status = 'ended' where id = $1`, [link])
    expect((await t.as(asha, (db) => db.query('select * from coach_habits'))).rows).toEqual([])
  })
})
