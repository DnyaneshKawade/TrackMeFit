// Spec T-163b: what the alert server job reads, in one query.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

const TODAY = '2026-10-25'
type Row = { user_id: string; food: boolean; log_time: string | null; logged_today: boolean; logged_yesterday: boolean; weekly_due: boolean; coach_unread: number; sent_today: string[] }

describe('alert job read (T-163b)', () => {
  it('14. lists people with an alert on and a phone, with what the rules need', async () => {
    const t = await createTestDb()
    const me = await t.signUp('me@x.in')
    const quiet = await t.signUp('quiet@x.in')
    const coach = await t.signUp('coach@x.in', { role: 'coach' })
    await t.as(me, async (db) => {
      await db.query(`update profiles set log_time = 'night' where id = $1`, [me])
      await db.query(`insert into alert_settings (food, weekly, coach) values (true, true, true)`)
      await db.query(`insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/me', 'k', 's')`)
      await db.query(`insert into food_logs (logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ('2026-10-24', 'lunch', 'x', 'Dal', 100, 120, 7, 18, 2)`)
      await db.query(`insert into diet_targets (user_id, starts_on, kcal, protein_g, carb_g, fat_g, source) values ($1, '2026-10-11', 1800, 100, 200, 50, 'suggested')`, [me])
    })
    // Switched on, but no phone added: left out.
    await t.as(quiet, (db) => db.query(`insert into alert_settings (food) values (true)`))
    const code = await t.as(coach, (db) => db.query<{ code: string }>('insert into coach_invites default values returning code').then((r) => r.rows[0].code))
    await t.as(me, (db) => db.query('select join_coach($1)', [code]))
    const link = (await t.db.query<{ id: string }>('select id from coach_clients where client_id = $1', [me])).rows[0].id
    await t.as(coach, (db) => db.query(`insert into chat_messages (link_id, body) values ($1, 'How was lunch?')`, [link]))
    await t.db.query(`insert into alerts_sent (user_id, kind, sent_on) values ($1, 'food', $2)`, [me, TODAY])

    let rows: Row[]
    try {
      await t.db.exec('set role service_role')
      rows = (await t.db.query<Row>('select * from alert_candidates($1)', [TODAY])).rows
    } finally {
      await t.db.exec('reset role')
    }
    expect(rows).toEqual([
      expect.objectContaining({ user_id: me, food: true, log_time: 'night', logged_today: false, logged_yesterday: true, weekly_due: true, coach_unread: 1, sent_today: ['food'] }),
    ])
    await expect(t.as(me, (db) => db.query(`select * from alert_candidates($1)`, [TODAY]))).rejects.toThrow()
  })
})
