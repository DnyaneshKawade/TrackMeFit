import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Challenges (T-216).

let t: TestDb
let asha: string
let ravi: string
let meena: string

const join = (id: string, challenge: string, started = 'current_date', ends = 'current_date + 29') =>
  t.as(id, (db) => db.query(`insert into challenge_joins (challenge_id, started_on, ends_on, target) values ($1, ${started}, ${ends}, 21)`, [challenge]))
const friends = (id: string) => t.as(id, (db) => db.query<{ name: string; challenge_id: string; done: number; target: number; state: string }>('select * from friend_challenges()')).then((r) => r.rows)

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com', { full_name: 'Asha Patil' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  meena = await t.signUp('meena@example.com', { full_name: 'Meena' })
  const code = (await t.as(asha, (db) => db.query<{ c: string }>('select my_friend_code() as c'))).rows[0].c
  await t.as(ravi, (db) => db.query('select follow_by_code($1)', [code]))
  await t.as(meena, (db) => db.query('select follow_by_code($1)', [code]))
  const asks = (await t.as(asha, (db) => db.query<{ link_id: string; friend_id: string }>('select link_id, friend_id from my_friends()'))).rows
  await t.as(asha, (db) => db.query('select answer_follow($1, true)', [asks.find((a) => a.friend_id === ravi)!.link_id]))
}, 30_000)

describe('challenges (T-216)', () => {
  it('1. a person joins, saves progress and leaves their own challenges only', async () => {
    await join(asha, 'food-21')
    await t.as(asha, (db) => db.query(`update challenge_joins set done = 5 where challenge_id = 'food-21'`))
    const mine = await t.as(asha, (db) => db.query<{ done: number }>('select done from challenge_joins'))
    expect(mine.rows).toEqual([{ done: 5 }])
    // Ravi can't see or change Asha's rows directly.
    expect((await t.as(ravi, (db) => db.query('select * from challenge_joins'))).rows).toEqual([])
    await t.as(ravi, (db) => db.query(`update challenge_joins set done = 99`))
    expect((await t.as(asha, (db) => db.query<{ done: number }>('select done from challenge_joins'))).rows).toEqual([{ done: 5 }])
  })

  it('2. bad rows are refused: unknown shapes, too long, too many', async () => {
    await expect(join(asha, 'Food 21!')).rejects.toThrow()
    await expect(join(asha, 'long-one', 'current_date', 'current_date + 200')).rejects.toThrow()
    await expect(t.as(asha, (db) => db.query(`update challenge_joins set done = 5000`))).rejects.toThrow()
  })

  it('3. an allowed friend sees the challenge and its count; others see nothing', async () => {
    expect(await friends(ravi)).toEqual([expect.objectContaining({ name: 'Asha', challenge_id: 'food-21', done: 5, target: 21, state: 'going' })])
    expect(await friends(meena)).toEqual([])
  })

  it('4. challenges that ended over a week ago drop off the friend list', async () => {
    await join(asha, 'food-7', 'current_date - 30', 'current_date - 24')
    expect((await friends(ravi)).map((r) => r.challenge_id)).toEqual(['food-21'])
  })

  it('5. the person’s data holds their challenges', async () => {
    const own = await t.db.query<{ d: { challenge_joins: unknown[] } }>('select person_data($1) as d', [asha])
    expect(own.rows[0].d.challenge_joins).toHaveLength(2)
  })

  it('6. with the challenges switch off, joining and friend lists are refused', async () => {
    await t.db.query(`update app_settings set value = 'false' where key = 'feature:challenges'`)
    await expect(join(asha, 'weigh-8')).rejects.toThrow(/feature is off/)
    await expect(friends(ravi)).rejects.toThrow(/feature is off/)
    await t.db.query(`update app_settings set value = 'true' where key = 'feature:challenges'`)
  })
})
