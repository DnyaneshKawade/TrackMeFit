import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Ask box missed questions (spec T-242): words only, no name.

let t: TestDb
let editor: string
let asha: string

beforeAll(async () => {
  t = await createTestDb()
  editor = await t.signUp('editor@example.com')
  asha = await t.signUp('asha@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'content')`, [editor])
}, 30_000)

describe('missed questions (T-242)', () => {
  it('12. people add a missed question with no name; only admins read or clear them', async () => {
    await t.as(asha, (db) => db.query(`insert into ask_misses (question) values ('is ashwagandha good for muscle')`))
    const cols = await t.db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'ask_misses' order by ordinal_position`)
    expect(cols.rows.map((c) => c.column_name)).toEqual(['id', 'question', 'asked_on'])
    expect((await t.as(asha, (db) => db.query('select * from ask_misses'))).rows).toEqual([])
    await expect(t.as(asha, (db) => db.query(`insert into ask_misses (question) values ('hi')`))).rejects.toThrow()
    await expect(t.as(asha, (db) => db.query(`insert into ask_misses (question, asked_on) values ('old question here', '2020-01-01')`))).rejects.toThrow()
    const seen = await t.as(editor, (db) => db.query<{ question: string }>('select question from ask_misses'), true)
    expect(seen.rows).toEqual([{ question: 'is ashwagandha good for muscle' }])
    await t.as(editor, (db) => db.query('delete from ask_misses'), true)
    expect((await t.db.query('select * from ask_misses')).rows).toEqual([])
  })
})
