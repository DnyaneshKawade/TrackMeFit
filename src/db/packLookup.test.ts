import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Look up packs we don't have on Open Food Facts (spec T-018d).

let t: TestDb
let asha: string

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com')
}, 30_000)

describe('pack misses (T-018d)', () => {
  it('9. only the server function keeps the list of missing packs; people can neither read nor write it', async () => {
    await t.db.query(`insert into off_misses (barcode) values ('8901063010321')`)
    await expect(t.as(asha, (db) => db.query('select * from off_misses'))).rejects.toThrow()
    await expect(t.as(asha, (db) => db.query(`insert into off_misses (barcode) values ('96385074')`))).rejects.toThrow()
    await expect(t.db.query(`insert into off_misses (barcode) values ('12ab')`)).rejects.toThrow()
  })
})
