import { describe, expect, it } from 'vitest'
import { sickAdvice } from './sickDays'

const well = { stillSick: false, lightWeek: false }

describe('training after being sick (T-046a)', () => {
  it('1. while sick: rest for fever or body aches, an easy workout for a head cold', () => {
    expect(sickAdvice({ stillSick: true, where: 'body', daysMissed: 0, lightWeek: false })).toMatchObject({ action: 'rest', reason: expect.stringMatching(/no fever/) })
    expect(sickAdvice({ stillSick: true, where: 'head', daysMissed: 0, lightWeek: false })).toMatchObject({ action: 'easy', reason: expect.stringMatching(/fewer sets/) })
  })

  it('2. back and well: carry on after a few days, a light week after more', () => {
    expect(sickAdvice({ ...well, where: 'head', daysMissed: 2 })).toEqual({ action: 'continue', reason: 'You missed only 2 days. Carry on with your plan.' })
    expect(sickAdvice({ ...well, where: 'head', daysMissed: 7 }).action).toBe('light')
    // Fever or aches take more out of the body, so 3 days is enough.
    expect(sickAdvice({ ...well, where: 'body', daysMissed: 3 })).toEqual({ action: 'light', reason: 'You missed 3 days. Take a light week now. It helps your body get back.' })
    expect(sickAdvice({ ...well, where: 'body', daysMissed: 3, lightWeek: true }).action).toBe('continue')
  })

  it('3. two weeks or more away starts a new block at week 1', () => {
    expect(sickAdvice({ ...well, where: 'head', daysMissed: 14 })).toEqual({ action: 'restart', reason: 'You missed 14 days. Start a new block at week 1. Your weights will start lighter.' })
  })
})
