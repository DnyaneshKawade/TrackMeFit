import { describe, expect, it } from 'vitest'
import { phaseNow, phasePlan, planLine } from './phasePlan'

// Spec T-232: the months plan.

describe('months plan (T-232)', () => {
  it('1. losing is split into blocks of at most 12 weeks with 2-week breaks, then a hold', () => {
    // 80 to 70 kg at 0.6% a week is 23 weeks.
    const plan = phasePlan('lose', 80, 70)
    expect(plan).toEqual([
      { kind: 'lose', weeks: 12 },
      { kind: 'break', weeks: 2 },
      { kind: 'lose', weeks: 11 },
      { kind: 'hold', weeks: 4 },
    ])
    expect(planLine(plan)).toBe('Lose fat 12 weeks, then Diet break 2 weeks, then Lose fat 11 weeks, then Hold your weight 4 weeks.')
    expect(phasePlan('lose', 80, 78)).toEqual([{ kind: 'lose', weeks: 5 }, { kind: 'hold', weeks: 4 }])
    expect(phasePlan('lose', 80, null)).toEqual([{ kind: 'lose', weeks: 12 }, { kind: 'hold', weeks: 4 }])
    expect(phasePlan('lose', 150, 60).filter((p) => p.kind === 'lose')).toHaveLength(4)
  })

  it('2. gaining builds for 16 weeks then holds; keeping weight just holds', () => {
    expect(phasePlan('gain', 60, 66)).toEqual([{ kind: 'build', weeks: 16 }, { kind: 'hold', weeks: 4 }])
    expect(phasePlan('maintain', 60, null)).toEqual([{ kind: 'hold', weeks: 4 }])
    expect(phasePlan('recomp', 60, null)).toEqual([{ kind: 'hold', weeks: 4 }])
  })

  it('3. the plan says the week and, when a phase ends, offers the next one with a reason', () => {
    const plan = phasePlan('lose', 80, 70)
    const mid = phaseNow(plan, 0, '2027-01-01', '2027-02-05')
    expect(mid).toMatchObject({ week: 6, weeksLeft: 7, moveOn: null })
    const end = phaseNow(plan, 0, '2027-01-01', '2027-03-26')
    expect(end.weeksLeft).toBe(0)
    expect(end.moveOn).toEqual({
      title: 'Time for: Diet break, 2 weeks',
      reason: 'You have lost for a while. A short break eases hunger and keeps you going.',
      evidence: 'diet-break',
    })
    // The last phase never offers a move.
    expect(phaseNow(plan, 3, '2027-01-01', '2027-06-01').moveOn).toBeNull()
  })
})
