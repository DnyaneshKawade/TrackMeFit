// Spec T-163: when phone alerts go out.
import { describe, expect, it } from 'vitest'
import { alertsDue, shouldAskForAlerts, NO_ALERTS, type AlertInput } from './alerts'

const ALL = { food: true, weekly: true, coach: true }
const base: AlertInput = { hour: 20, switches: ALL, logTime: 'after_meals', loggedToday: false, loggedYesterday: true, weeklyCheckDue: false, coachUnread: 0, sentToday: [] }
const kinds = (i: Partial<AlertInput>) => alertsDue({ ...base, ...i }).map((a) => a.kind)

describe('phone alerts (T-163)', () => {
  it('1. nothing goes out while every switch is off', () => {
    expect(kinds({ switches: NO_ALERTS, coachUnread: 2, weeklyCheckDue: true, hour: 10 })).toEqual([])
  })

  it('2. the food reminder comes at their log time, only when nothing is logged', () => {
    expect(kinds({})).toEqual(['food'])
    expect(kinds({ loggedToday: true })).toEqual([])
    expect(kinds({ hour: 19 })).toEqual([])
    expect(kinds({ logTime: 'night', hour: 21 })).toEqual(['food'])
    const morning = alertsDue({ ...base, logTime: 'morning', hour: 9, loggedYesterday: false })
    expect(morning.map((a) => a.body)).toEqual(['Log yesterday’s food now. It takes one minute.'])
    expect(kinds({ logTime: 'morning', hour: 9, loggedYesterday: true })).toEqual([])
    expect(alertsDue(base)[0].reason).toBe('Food alerts are on. It is your log time. Today is empty.')
  })

  it('3. the weekly check comes at 10 am on check day; coach messages come any waking hour', () => {
    expect(kinds({ hour: 10, weeklyCheckDue: true })).toEqual(['weekly'])
    expect(kinds({ hour: 11, weeklyCheckDue: true })).toEqual([])
    expect(kinds({ hour: 15, coachUnread: 1 })).toEqual(['coach'])
    expect(alertsDue({ ...base, hour: 15, coachUnread: 3 })[0].body).toBe('Your coach sent you 3 messages.')
  })

  it('4. two a day at most, each kind once, and none from 10 pm to 8 am', () => {
    expect(kinds({ hour: 10, weeklyCheckDue: true, coachUnread: 1, logTime: 'night' })).toEqual(['coach', 'weekly'])
    expect(kinds({ coachUnread: 1, sentToday: ['weekly'] })).toEqual(['coach'])
    expect(kinds({ coachUnread: 1, sentToday: ['weekly', 'coach'] })).toEqual([])
    expect(kinds({ coachUnread: 1, sentToday: ['coach'] })).toEqual(['food'])
    expect(kinds({ hour: 22, coachUnread: 1 })).toEqual([])
    expect(kinds({ hour: 7, coachUnread: 1 })).toEqual([])
    expect(kinds({ hour: 8, coachUnread: 1 })).toEqual(['coach'])
  })

  it('5. the app asks once, after 3 days of use, where the phone can show alerts', () => {
    const ask = { activeDays: 3, asked: false, supported: true, switches: NO_ALERTS }
    expect(shouldAskForAlerts(ask)).toBe(true)
    expect(shouldAskForAlerts({ ...ask, activeDays: 2 })).toBe(false)
    expect(shouldAskForAlerts({ ...ask, asked: true })).toBe(false)
    expect(shouldAskForAlerts({ ...ask, supported: false })).toBe(false)
    expect(shouldAskForAlerts({ ...ask, switches: { ...NO_ALERTS, coach: true } })).toBe(false)
  })
})
