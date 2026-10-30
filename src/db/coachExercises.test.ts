import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// A coach makes a new exercise for a client (spec T-080).

let t: TestDb
let asha: string
let ravi: string
let coach: string

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com', { full_name: 'Asha' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  coach = await t.signUp('coach@example.com', { role: 'coach' })
  await t.db.query(`update profiles set birth_date = '1990-01-01' where id = any($1)`, [[asha, ravi, coach]])
  await t.db.query(`update profiles set coach_status = 'approved' where id = $1`, [coach])
  await t.db.query(`insert into coach_clients (coach_id, client_id, status) values ($1, $2, 'active'), ($1, $3, 'ended')`, [coach, asha, ravi])
}, 30_000)

const add = (who: string, owner: string, name: string) =>
  t.as(who, (db) => db.query(`insert into custom_exercises (owner_id, name, primary_muscle) values ($1, $2, 'chest')`, [owner, name]))

describe('coach exercises (T-080)', () => {
  it('1. a coach adds an exercise to an active client’s list, and the client sees it as their own', async () => {
    await add(coach, asha, 'Band press')
    const mine = await t.as(asha, (db) => db.query<{ name: string; owner_id: string }>('select name, owner_id from custom_exercises'))
    expect(mine.rows).toEqual([{ name: 'Band press', owner_id: asha }])
  })

  it('2. a coach can’t add for an ended client or a stranger, and can’t change or hide the client’s exercises', async () => {
    await expect(add(coach, ravi, 'Band press')).rejects.toThrow()
    await expect(add(ravi, asha, 'Sneaky press')).rejects.toThrow()
    await t.as(coach, (db) => db.query(`update custom_exercises set name = 'Changed', hidden = true where owner_id = $1`, [asha]))
    const after = await t.as(asha, (db) => db.query<{ name: string; hidden: boolean }>('select name, hidden from custom_exercises'))
    expect(after.rows).toEqual([{ name: 'Band press', hidden: false }])
  })
})
