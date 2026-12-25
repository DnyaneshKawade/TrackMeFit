// Spec T-287: automatic coach messages, sent once a day by the server.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

const TODAY = '2026-10-25'

async function setup() {
  const t = await createTestDb()
  const coach = await t.signUp('coach@x.in', { role: 'coach' })
  const asha = await t.signUp('asha@x.in')
  await t.db.query(`update profiles set full_name = 'Asha Rao', training_days = 3 where id = $1`, [asha])
  const code = await t.as(coach, (db) => db.query<{ code: string }>('insert into coach_invites default values returning code').then((r) => r.rows[0].code))
  await t.as(asha, (db) => db.query('select join_coach($1)', [code]))
  const link = (await t.db.query<{ id: string }>('select id from coach_clients where client_id = $1', [asha])).rows[0].id
  // The link started 10 days ago.
  await t.db.query(`update coach_clients set created_at = $2::date - 10 where id = $1`, [link, TODAY])
  const run = async (day = TODAY) => {
    try {
      await t.db.exec('set role service_role')
      return (await t.db.query<{ n: number }>('select run_coach_nudges($1) as n', [day])).rows[0].n
    } finally {
      await t.db.exec('reset role')
    }
  }
  const bodies = async () => (await t.db.query<{ body: string; sender_id: string }>('select body, sender_id from chat_messages where link_id = $1 order by created_at', [link])).rows
  return { t, coach, asha, link, run, bodies }
}

describe('coach nudges (T-287)', () => {
  it('1. a coach keeps their own rules; nobody else can see them', async () => {
    const { t, coach, asha } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_nudges (kind, body) values ('no-food', 'Hi {name}, log one meal today.')`))
    expect((await t.as(asha, (db) => db.query('select * from coach_nudges'))).rows).toEqual([])
    await expect(t.as(asha, (db) => db.query(`insert into coach_nudges (coach_id, kind, body) values ($1, 'welcome', 'x')`, [coach]))).rejects.toThrow()
  })
  it('2. sends one message a day in the coach name, with the first name, most important rule first', async () => {
    const { t, coach, run, bodies } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_nudges (kind, body) values ('no-food', 'Hi {name}, log one meal today.'), ('no-weigh', 'Hi {name}, weigh in tomorrow.')`))
    expect(await run()).toBe(1)
    expect(await bodies()).toEqual([{ body: 'Hi Asha, log one meal today.', sender_id: coach }])
    // Not twice in a day.
    expect(await run()).toBe(0)
  })
  it('3. skips when the coach wrote in the last 20 hours, or the rule does not fit', async () => {
    const { t, coach, asha, link, run } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_nudges (kind, body) values ('no-food', 'Hi {name}, log one meal today.')`))
    await t.as(asha, (db) => db.query(`insert into food_logs (logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ($1, 'lunch', 'x', 'Dal', 100, 120, 7, 18, 2)`, [TODAY]))
    expect(await run()).toBe(0)
    await t.db.query(`delete from food_logs`)
    await t.as(coach, (db) => db.query(`insert into chat_messages (link_id, body) values ($1, 'How are you?')`, [link]))
    expect(await run()).toBe(0)
  })
  it('4. the same rule at most once a week, and a welcome only once', async () => {
    const { t, coach, run } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_nudges (kind, body) values ('welcome', 'Welcome {name}!'), ('no-food', 'Hi {name}, log one meal.')`))
    expect(await run('2026-10-25')).toBe(1)
    expect(await run('2026-10-26')).toBe(1)
    expect(await run('2026-10-27')).toBe(0)
    const sent = (await t.db.query<{ kind: string }>('select kind from coach_nudges_sent order by sent_on')).rows.map((r) => r.kind)
    expect(sent).toEqual(['welcome', 'no-food'])
    expect(await run('2026-11-02')).toBe(1)
  })
  it('5. a rule switched off, or an ended link, sends nothing; only the server may run it', async () => {
    const { t, coach, asha, link, run } = await setup()
    await t.as(coach, (db) => db.query(`insert into coach_nudges (kind, body, is_on) values ('no-food', 'Hi {name}.', false)`))
    expect(await run()).toBe(0)
    await t.as(coach, (db) => db.query(`update coach_nudges set is_on = true`))
    await t.db.query(`update coach_clients set status = 'ended' where id = $1`, [link])
    expect(await run()).toBe(0)
    await expect(t.as(asha, (db) => db.query('select run_coach_nudges($1)', [TODAY]))).rejects.toThrow()
  })
})
