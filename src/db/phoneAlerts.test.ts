// Spec T-163: phone alert tables keep each person's switches and phones private.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

describe('phone alert tables (T-163)', () => {
  it('6. switches start off; people see and change only their own switches and phones', async () => {
    const t = await createTestDb()
    const me = await t.signUp('me@x.in')
    const other = await t.signUp('other@x.in')
    await t.as(me, (db) => db.query(`insert into alert_settings (food) values (true)`))
    const mine = await t.as(me, (db) => db.query<{ food: boolean; weekly: boolean; coach: boolean }>('select food, weekly, coach from alert_settings'))
    expect(mine.rows).toEqual([{ food: true, weekly: false, coach: false }])
    await t.as(me, (db) => db.query(`insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/abc', 'key', 'secret')`))
    expect((await t.as(other, (db) => db.query('select * from push_subscriptions'))).rows).toEqual([])
    expect((await t.as(other, (db) => db.query('select * from alert_settings'))).rows).toEqual([])
    await expect(t.as(other, (db) => db.query(`insert into push_subscriptions (endpoint, user_id, p256dh, auth) values ('https://push.example/x', $1, 'k', 's')`, [me]))).rejects.toThrow()
    await expect(t.as(me, (db) => db.query(`insert into push_subscriptions (endpoint, p256dh, auth) values ('http://plain/abc', 'k', 's')`))).rejects.toThrow()
  })

  it('7. only the server job writes alerts sent; people read their own, and Download my data has them', async () => {
    const t = await createTestDb()
    const me = await t.signUp('me@x.in')
    await expect(t.as(me, (db) => db.query(`insert into alerts_sent (user_id, kind, sent_on) values ($1, 'food', '2026-10-25')`, [me]))).rejects.toThrow()
    await t.db.query(`insert into alerts_sent (user_id, kind, sent_on) values ($1, 'food', '2026-10-25')`, [me])
    await t.as(me, (db) => db.query(`insert into alert_settings (coach) values (true)`))
    await t.as(me, (db) => db.query(`insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/abc', 'key', 'secret')`))
    const out = await t.as(me, (db) => db.query<{ d: Record<string, unknown> }>('select export_my_data() as d'))
    const d = out.rows[0].d as { alert_settings: { coach: boolean }; alerts_sent: { kind: string }[] }
    expect(d.alert_settings.coach).toBe(true)
    expect(d.alerts_sent.map((a) => a.kind)).toEqual(['food'])
    expect(JSON.stringify(d)).not.toContain('push.example')
  })
})
