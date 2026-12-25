// Spec T-292: shareable result card. The client says yes before the coach shares.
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
  const ask = () => t.as(coach, (db) => db.query<{ id: string }>(`insert into result_shares (link_id, body) values ($1, 'Down 6 kg in 10 weeks') returning id`, [link]).then((r) => r.rows[0].id))
  return { t, coach, asha, other, link, ask }
}

describe('result shares (T-292)', () => {
  it('1. only the coach asks; only the client says yes or no', async () => {
    const { t, coach, asha, link, ask } = await setup()
    await expect(t.as(asha, (db) => db.query(`insert into result_shares (link_id, body) values ($1, 'x')`, [link]))).rejects.toThrow()
    const id = await ask()
    await t.as(coach, (db) => db.query(`update result_shares set status = 'yes' where id = $1`, [id]))
    expect((await t.db.query('select status from result_shares')).rows[0]).toEqual({ status: 'asked' })
    await t.as(asha, (db) => db.query(`update result_shares set status = 'yes', answered_at = now() where id = $1`, [id]))
    expect((await t.as(coach, (db) => db.query('select status from result_shares'))).rows[0]).toEqual({ status: 'yes' })
  })
  it('2. an answer is final, and the client can not change the words', async () => {
    const { t, asha, ask } = await setup()
    const id = await ask()
    await t.as(asha, (db) => db.query(`update result_shares set status = 'no' where id = $1`, [id]))
    await t.as(asha, (db) => db.query(`update result_shares set status = 'yes' where id = $1`, [id]))
    expect((await t.db.query('select status from result_shares')).rows[0]).toEqual({ status: 'no' })
    await expect(t.as(asha, (db) => db.query(`update result_shares set body = 'x' where id = $1`, [id]))).rejects.toThrow()
  })
  it('3. strangers see nothing', async () => {
    const { t, other, ask } = await setup()
    await ask()
    expect((await t.as(other, (db) => db.query('select * from result_shares'))).rows).toEqual([])
  })
})
