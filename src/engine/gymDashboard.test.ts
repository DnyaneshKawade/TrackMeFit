import { describe, expect, it } from 'vitest'
import { gymSummary, memberNote, type GymMember } from './gymDashboard'

// Spec T-263: the owner sees who is active and who may leave.

const today = '2027-01-10'
const m = (id: string, joinedOn: string, lastActive: string | null, activeDays: number): GymMember => ({ id, name: id, joinedOn, lastActive, activeDays })

describe('gym dashboard (T-263)', () => {
  it('1. a member is active, using it less, may leave, or new, each with a reason', () => {
    expect(memberNote(m('a', '2026-12-01', '2027-01-09', 5), today)).toMatchObject({ state: 'active', reason: 'Used the app on 5 of the last 7 days.' })
    expect(memberNote(m('b', '2026-12-01', '2027-01-08', 1), today)).toMatchObject({ state: 'slipping', reason: 'Used the app on 1 of the last 7 days.' })
    expect(memberNote(m('c', '2026-12-01', '2026-12-30', 0), today)).toMatchObject({ state: 'at-risk', reason: 'Last used the app 11 days ago.' })
    expect(memberNote(m('d', '2027-01-08', null, 0), today)).toMatchObject({ state: 'new', reason: 'Joined 2 days ago. Not started yet.' })
    expect(memberNote(m('e', '2026-12-20', null, 0), today)).toMatchObject({ state: 'at-risk', reason: 'Has not used the app since joining.' })
  })

  it('2. the summary counts active members and lists the most urgent first', () => {
    const s = gymSummary([m('a', '2026-12-01', '2027-01-09', 5), m('new', '2027-01-08', null, 0), m('less', '2026-12-01', '2027-01-08', 1), m('gone2', '2026-12-01', '2027-01-01', 0), m('gone1', '2026-12-01', '2026-12-25', 0)], today)
    expect(s.total).toBe(5)
    expect(s.active).toBe(1)
    expect(s.needHelp.map((n) => n.member.id)).toEqual(['gone1', 'gone2', 'less', 'new'])
    expect(gymSummary([], today)).toEqual({ total: 0, active: 0, needHelp: [] })
  })
})
