import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

describe('two setup questions (T-147)', () => {
  it('4. both answers start empty, the person saves them, and other values are refused', async () => {
    const t = await createTestDb()
    const me = await t.signUp('me@x.in')
    const read = () => t.db.query<{ log_time: string | null; slip_plan: string | null }>('select log_time, slip_plan from profiles where id = $1', [me]).then((r) => r.rows[0])
    expect(await read()).toEqual({ log_time: null, slip_plan: null })
    await t.as(me, (db) => db.query(`update profiles set log_time = 'night', slip_plan = 'next_meal' where id = $1`, [me]))
    expect(await read()).toEqual({ log_time: 'night', slip_plan: 'next_meal' })
    await expect(t.as(me, (db) => db.query(`update profiles set log_time = 'never' where id = $1`, [me]))).rejects.toThrow()
  })
})
