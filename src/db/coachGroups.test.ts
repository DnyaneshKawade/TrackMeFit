// Spec T-290: coach groups. A board of habit days; joining is the client's choice.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

type Row = { first_name: string; days: number; is_me: boolean }

async function setup() {
  const t = await createTestDb()
  const coach = await t.signUp('coach@x.in', { role: 'coach' })
  const people: Record<string, { id: string; link: string }> = {}
  for (const name of ['Asha Rao', 'Ravi Kumar', 'Meena Shah']) {
    const id = await t.signUp(`${name.split(' ')[0].toLowerCase()}@x.in`)
    await t.db.query('update profiles set full_name = $2 where id = $1', [id, name])
    const code = await t.as(coach, (db) => db.query<{ code: string }>('insert into coach_invites default values returning code').then((r) => r.rows[0].code))
    await t.as(id, (db) => db.query('select join_coach($1)', [code]))
    const link = (await t.db.query<{ id: string }>('select id from coach_clients where client_id = $1', [id])).rows[0].id
    people[name.split(' ')[0]] = { id, link }
  }
  const habit = async (who: string, days: number) => {
    const h = await t.as(coach, (db) => db.query<{ id: string }>(`insert into coach_habits (link_id, body) values ($1, 'Walk') returning id`, [people[who].link]))
    for (let i = 0; i < days; i++) await t.db.query('insert into habit_ticks (habit_id, done_on) values ($1, current_date - $2::int)', [h.rows[0].id, i])
  }
  const join = (who: string) => t.as(people[who].id, (db) => db.query('insert into group_members (link_id) values ($1)', [people[who].link]))
  const board = (id: string) => t.as(id, (db) => db.query<Row>('select * from coach_group_board(current_date)')).then((r) => r.rows)
  return { t, coach, people, habit, join, board }
}

describe('coach groups (T-290)', () => {
  it('1. members see a board of habit days, first names only, most days first', async () => {
    const { people, habit, join, board } = await setup()
    await habit('Asha', 3)
    await habit('Ravi', 5)
    await join('Asha')
    await join('Ravi')
    expect(await board(people.Asha.id)).toEqual([
      { first_name: 'Ravi', days: 5, is_me: false },
      { first_name: 'Asha', days: 3, is_me: true },
    ])
  })
  it('2. a client who has not joined sees nothing and is not shown', async () => {
    const { coach, people, join, board } = await setup()
    await join('Asha')
    expect(await board(people.Meena.id)).toEqual([])
    expect((await board(coach)).map((r) => r.first_name)).toEqual(['Asha'])
  })
  it('3. only the client can join or leave; strangers get nothing', async () => {
    const { t, coach, people, join, board } = await setup()
    await expect(t.as(coach, (db) => db.query('insert into group_members (link_id) values ($1)', [people.Asha.link]))).rejects.toThrow()
    await join('Asha')
    await t.as(people.Asha.id, (db) => db.query('delete from group_members where link_id = $1', [people.Asha.link]))
    expect(await board(coach)).toEqual([])
    const stranger = await t.signUp('z@x.in')
    expect(await board(stranger)).toEqual([])
  })
})
