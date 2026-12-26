import { describe, expect, it } from 'vitest'
import { dropRisk, type Activity } from './dropRisk'
import type { ClientSummary } from './attention'
import { shiftDate } from '../log/types'

// Spec T-294: the drop-off radar.

const TODAY = '2026-12-26'
const client = (o: Partial<ClientSummary> = {}): ClientSummary => ({
  clientId: 'c1', name: 'Asha Rao', goal: 'lose', trainingDays: 3, lastFoodOn: TODAY, foodDays: 6,
  avgKcal: 1800, avgProteinG: 100, targetKcal: 1800, targetProteinG: 110,
  weighIns: Array.from({ length: 21 }, (_, i) => ({ date: shiftDate(TODAY, -20 + i), kg: 72 - i * 0.05 })),
  workouts: 3, lastWorkoutOn: TODAY, ...o,
})
const act = (o: Partial<Activity> = {}): Activity => ({ coachedSince: shiftDate(TODAY, -60), foodWeeks: [6, 6, 7, 6], workoutWeeks: [3, 3, 3, 3], lastCheckIn: shiftDate(TODAY, -5), ...o })

describe('drop-off radar (T-294)', () => {
  it('1. a client logging as usual is fine', () => {
    expect(dropRisk(client(), act(), TODAY)).toBeNull()
  })

  it('2. logging falls to half their own usual: drifting, with a kind message', () => {
    const r = dropRisk(client({ foodDays: 2 }), act({ foodWeeks: [2, 6, 7, 6] }), TODAY)!
    expect(r.level).toBe('drifting')
    expect(r.reasons).toEqual(['Food logged on 2 days this week. Usually about 6.'])
    expect(r.message).toBe("Hi Asha, this week looked busier. What got in the way? Let's pick one easy step.")
    expect(r.evidence).toBe('drop-off')
    // The same 2 days is normal for someone who usually logs 2 days.
    expect(dropRisk(client({ foodDays: 2 }), act({ foodWeeks: [2, 2, 2, 2] }), TODAY)).toBeNull()
  })

  it('3. no food for days plus fewer workouts and a missed check-in: at risk', () => {
    const r = dropRisk(
      client({ lastFoodOn: shiftDate(TODAY, -5) }),
      act({ foodWeeks: [2, 6, 6, 6], workoutWeeks: [0, 3, 3, 3], lastCheckIn: shiftDate(TODAY, -19) }),
      TODAY,
    )!
    expect(r.level).toBe('at-risk')
    expect(r.signs).toEqual(['quiet', 'training-down', 'check-in-missed'])
    expect(r.message).toMatch(/^Hi Asha, I haven't seen you log for a few days/)
  })

  it('4. a new client with little early weight change is flagged, with the early-results research', () => {
    const flat = Array.from({ length: 14 }, (_, i) => ({ date: shiftDate(TODAY, -13 + i), kg: 80 }))
    const r = dropRisk(client({ weighIns: flat }), act({ coachedSince: shiftDate(TODAY, -14), foodWeeks: [6, 6, 0, 0], workoutWeeks: [3, 3, 0, 0], lastCheckIn: null }), TODAY)!
    expect(r.signs).toEqual(['slow-start'])
    expect(r.evidence).toBe('early-results')
    expect(r.message).toContain('the first weeks are the hardest')
  })

  it('5. a single small sign alone is not enough to flag', () => {
    expect(dropRisk(client(), act({ lastCheckIn: shiftDate(TODAY, -20) }), TODAY)).toBeNull()
  })
})
