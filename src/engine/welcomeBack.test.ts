// Spec T-151: welcome back.
import { describe, expect, it } from 'vitest'
import { lastActiveDay, usedBeforeToday, welcomeBack, type WelcomeInput } from './welcomeBack'

// Thursday 22 Oct 2026; Monday is 19 Oct.
const base: WelcomeInput = { today: '2026-10-22', lastActive: '2026-10-19', usedBefore: true, activeToday: false, weekStart: '2026-10-19', birthDate: null }

describe('T-151 welcome back', () => {
  it('1. a kind note after 2 quiet days, once for each quiet stretch', () => {
    expect(welcomeBack(base)).toEqual({ id: 'quiet-2026-10-19', message: 'No stress. Log one thing today and you are back.' })
    expect(welcomeBack({ ...base, today: '2026-10-23' })?.id).toBe('quiet-2026-10-19')
    expect(welcomeBack({ ...base, lastActive: '2026-10-20' })).toBeNull()
  })

  it('2. a comeback win on the day they return', () => {
    expect(welcomeBack({ ...base, activeToday: true })).toEqual({ id: 'back-2026-10-19', message: 'Welcome back! Coming back is the real skill. 🎉' })
    expect(welcomeBack({ ...base, lastActive: null, activeToday: true })?.id).toBe('back-long-ago')
  })

  it('3. fresh starts on Monday, the 1st and birthdays, only after a slip', () => {
    const slipped = { ...base, lastActive: '2026-10-10' }
    expect(welcomeBack({ ...slipped, today: '2026-10-26', weekStart: '2026-10-26' })?.message).toBe('New week, fresh start. Want to begin again today?')
    expect(welcomeBack({ ...slipped, today: '2026-11-01', weekStart: '2026-10-26', lastActive: '2026-10-20' })?.message).toBe('New month, fresh start. Want to begin again today?')
    expect(welcomeBack({ ...slipped, birthDate: '1995-10-22' })?.message).toBe('Happy birthday! A new year is a fresh start. Log one thing today?')
    // Someone doing well gets no reset on Monday.
    expect(welcomeBack({ ...base, today: '2026-10-26', weekStart: '2026-10-26', lastActive: '2026-10-25' })).toBeNull()
  })

  it('4. new people get nothing, and no message lists missed days', () => {
    expect(welcomeBack({ ...base, usedBefore: false, lastActive: null })).toBeNull()
    for (const n of [welcomeBack(base), welcomeBack({ ...base, activeToday: true })]) expect(n?.message).not.toMatch(/\d+ days|missed|lost|again\?$|sorry/i)
    expect(lastActiveDay('2026-10-22', ['2026-10-19', '2026-10-22', '2026-10-15'])).toBe('2026-10-19')
    expect(lastActiveDay('2026-10-22', [])).toBeNull()
  })
})

describe('T-147 the person\'s own plan', () => {
  it('6. the kind note uses their plan for a missed day', () => {
    expect(welcomeBack({ ...base, slipPlan: 'next_meal' })?.message).toBe('No stress. You said you would log your next meal.')
    expect(welcomeBack({ ...base, slipPlan: 'next_day' })?.message).toBe('No stress. You said you would start fresh. Today is that day.')
    expect(welcomeBack({ ...base, slipPlan: 'from_memory' })?.message).toBe('No stress. You said you would add the missed day from memory.')
    expect(welcomeBack({ ...base, slipPlan: null })?.message).toBe('No stress. Log one thing today and you are back.')
  })

  it('no welcome back for a brand-new person on their first day', () => {
    expect(usedBeforeToday('2026-10-22', '2026-10-22', null)).toBe(false)
    expect(usedBeforeToday('2026-10-22', null, null)).toBe(false)
    expect(welcomeBack({ ...base, lastActive: null, activeToday: true, usedBefore: usedBeforeToday('2026-10-22', '2026-10-22', null) })).toBeNull()
    expect(usedBeforeToday('2026-10-22', '2026-09-01', null)).toBe(true)
    expect(usedBeforeToday('2026-10-22', null, '2026-10-20')).toBe(true)
  })
})
