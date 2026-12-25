// Spec T-142: coach payments by UPI. The app keeps the record, never the money.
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
  return { t, coach, asha, other, link }
}

describe('coach payments (T-142)', () => {
  it('1. the coach saves a UPI ID and fee; only their clients can read it', async () => {
    const { t, coach, asha, other } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_pay_settings (upi_id, monthly_fee) values ('coachk@okaxis', 2000)`))
    await expect(t.as(coach, (db) => db.query(`update coach_pay_settings set upi_id = 'not a upi'`))).rejects.toThrow()
    expect((await t.as(asha, (db) => db.query('select upi_id, monthly_fee from coach_pay_settings'))).rows).toEqual([{ upi_id: 'coachk@okaxis', monthly_fee: 2000 }])
    expect((await t.as(other, (db) => db.query('select * from coach_pay_settings'))).rows).toEqual([])
    await expect(t.as(asha, (db) => db.query(`update coach_pay_settings set upi_id = 'asha@ybl' where coach_id = $1`, [coach]).then((r) => { if (!r.affectedRows) throw new Error('none') }))).rejects.toThrow()
  })
  it('2. the client says "I paid"; only the coach can confirm it', async () => {
    const { t, coach, asha, link } = await setup()
    const id = (await t.as(asha, (db) => db.query<{ id: string }>(`insert into coach_payments (link_id, amount) values ($1, 2000) returning id`, [link]))).rows[0].id
    await expect(t.as(asha, (db) => db.query(`insert into coach_payments (link_id, amount, status) values ($1, 2000, 'confirmed')`, [link]))).rejects.toThrow()
    await t.as(asha, (db) => db.query(`update coach_payments set status = 'confirmed' where id = $1`, [id]))
    expect((await t.db.query('select status from coach_payments where id = $1', [id])).rows[0]).toEqual({ status: 'claimed' })
    await t.as(coach, (db) => db.query(`update coach_payments set status = 'confirmed' where id = $1`, [id]))
    expect((await t.as(asha, (db) => db.query('select status from coach_payments'))).rows).toEqual([{ status: 'confirmed' }])
  })
  it('3. the coach records a cash payment; strangers see nothing; an ended link stops new claims', async () => {
    const { t, coach, asha, other, link } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_payments (link_id, amount, status) values ($1, 1500, 'confirmed')`, [link]))
    expect((await t.as(other, (db) => db.query('select * from coach_payments'))).rows).toEqual([])
    await expect(t.as(other, (db) => db.query(`insert into coach_payments (link_id, amount) values ($1, 10)`, [link]))).rejects.toThrow()
    await t.db.query(`update coach_clients set status = 'ended' where id = $1`, [link])
    await expect(t.as(asha, (db) => db.query(`insert into coach_payments (link_id, amount) values ($1, 2000)`, [link]))).rejects.toThrow()
  })
})
