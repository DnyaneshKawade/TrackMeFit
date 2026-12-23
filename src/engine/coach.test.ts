import { describe, expect, it } from 'vitest'
import { coachWeek, habitFor, signals, type CoachInput, type WeekScores } from './coach'
import { EVIDENCE } from './evidence'

const good: WeekScores = { energy: 4, sleep: 4, mood: 4, diet: 4, training: 4, hunger: 4 }
const base: CoachInput = { checks: [good, good], goal: 'lose', ratePerWeek: -0.005, foodDays: 6, workouts: 3, plannedDays: 3 }
const week = (w: Partial<WeekScores>) => ({ ...good, ...w })

describe('weekly coach (T-230)', () => {
  it('1. no check this week means no advice', () => {
    expect(coachWeek({ ...base, checks: [] })).toBeNull()
  })

  it('2. a good week says keep going, without holding calories', () => {
    const a = coachWeek(base)!
    expect([a.kind, a.holdCalories]).toEqual(['keep-going', false])
    expect(a.reason).toMatch(/Food tab/)
  })

  it('3. losing over 1% a week comes first: eat a little more', () => {
    const a = coachWeek({ ...base, ratePerWeek: -0.014, foodDays: 1 })!
    expect([a.kind, a.holdCalories]).toEqual(['slow-down', true])
    expect(a.reason).toMatch(/1\.4% of your weight.*150 more calories.*doctor/)
  })

  it('4. food logged on few days: keep calories, make the plan easier', () => {
    const a = coachWeek({ ...base, foodDays: 2 })!
    expect([a.kind, a.holdCalories]).toEqual(['follow-plan', true])
    expect(a.reason).toMatch(/2 of 7 days/)
  })

  it('5. the plan felt hard 2 weeks running: same, with a swap tip', () => {
    const a = coachWeek({ ...base, checks: [week({ diet: 2 }), week({ diet: 1 })] })!
    expect(a.kind).toBe('follow-plan')
    expect(a.reason).toMatch(/Swap foods/)
    // Only one hard week is not enough.
    expect(coachWeek({ ...base, checks: [week({ diet: 2 }), good] })!.kind).toBe('keep-going')
  })

  it('6. hungry and tired 2 weeks running while losing: think about a break', () => {
    const worn = week({ hunger: 1, energy: 2 })
    const a = coachWeek({ ...base, checks: [worn, worn] })!
    expect([a.kind, a.holdCalories, a.evidence]).toEqual(['diet-break', true, 'diet-break'])
    // Not when the goal is to gain.
    expect(coachWeek({ ...base, goal: 'gain', checks: [worn, worn] })!.kind).toBe('keep-going')
  })

  it('7. poor sleep 2 weeks running: rest first, and hold calories when losing', () => {
    const tired = week({ sleep: 2 })
    const a = coachWeek({ ...base, checks: [tired, tired] })!
    expect([a.kind, a.holdCalories]).toEqual(['rest', true])
    expect(a.habit).toMatch(/bed 30 minutes earlier/)
    const gain = coachWeek({ ...base, goal: 'gain', checks: [tired, tired] })!
    expect([gain.kind, gain.holdCalories]).toEqual(['rest', false])
  })

  it('8. under half the planned workouts and training felt bad: try fewer days', () => {
    const a = coachWeek({ ...base, workouts: 1, plannedDays: 4, checks: [week({ training: 2 }), good] })!
    expect(a.kind).toBe('fewer-days')
    expect(a.reason).toMatch(/1 of 4 workouts.*Try 3 days/)
    // Training felt fine: no change.
    expect(coachWeek({ ...base, workouts: 1, plannedDays: 4 })!.kind).toBe('keep-going')
  })

  it('9. the habit comes from the weakest answer, sleep first on ties', () => {
    expect(habitFor(week({ hunger: 2 }))).toMatch(/dal, paneer, eggs or curd/)
    expect(habitFor(week({ sleep: 3, hunger: 3 }))).toMatch(/bed/)
    expect(habitFor(week({ hunger: null, mood: 1 }))).toMatch(/enjoy/)
  })

  it('10. older checks without hunger never count as hungry', () => {
    const old = week({ hunger: null, energy: 1 })
    expect(signals([old, old], 7).worn).toBe(false)
  })

  it('11. every decision points to research with a sureness and studies', () => {
    for (const e of Object.values(EVIDENCE)) {
      expect(e.says.length).toBeGreaterThan(0)
      expect(e.studies.length).toBeGreaterThan(0)
    }
  })
})
