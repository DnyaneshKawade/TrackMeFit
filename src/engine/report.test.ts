import { describe, expect, it } from 'vitest'
import { reportText, type Report } from './report'

const empty: Report = {
  food: { days: 0, first_day: null, avg_kcal: null, avg_protein: null, days_with_target: 0, days_near_target: 0, target: null, top_foods: [] },
  workouts: { count: 0, first_day: null, sets: 0, best: [] },
  progress: { weigh_ins: 0, first_weight: null, last_weight: null, first_waist: null, last_waist: null, photos: 0 },
}
const names = (id: string) => (id === 'bench-press' ? 'Bench press (barbell)' : id)

describe('report text (T-188)', () => {
  it('1. says plainly when nothing was logged', () => {
    expect(reportText(empty, 30, '2026-11-02', names)).toEqual({
      food: ['No food logged in this time.'],
      workouts: ['No workouts logged in this time.'],
      progress: ['No weigh-ins in this time.'],
    })
  })

  it('2. turns the totals into short sentences, with workouts a week', () => {
    const r: Report = {
      food: { days: 20, first_day: '2026-10-04', avg_kcal: 1820.4, avg_protein: 96, days_with_target: 20, days_near_target: 14, target: { kcal: 1800, protein_g: 100 }, top_foods: [{ name: 'Roti', times: 30 }, { name: 'Dal tadka', times: 12 }] },
      workouts: { count: 12, first_day: '2026-10-05', sets: 180, best: [{ exercise_id: 'bench-press', kg: 42.5, sets: 40 }] },
      progress: { weigh_ins: 18, first_weight: { on: '2026-10-04', kg: 72.4 }, last_weight: { on: '2026-11-01', kg: 70.9 }, first_waist: { on: '2026-10-04', cm: 90 }, last_waist: { on: '2026-11-01', cm: 87.5 }, photos: 2 },
    }
    const t = reportText(r, 28, '2026-11-02', names)
    expect(t.food).toEqual([
      'You logged food on 20 days.',
      'On those days you ate about 1,820 calories.',
      'You ate about 96 g protein a day.',
      'Your target now is 1,800 calories and 100 g protein.',
      'You were close to your calorie target on 14 of 20 days.',
      'Your most logged foods: Roti, Dal tadka.',
    ])
    expect(t.workouts).toEqual(['You did 12 workouts with 180 sets.', 'That is about 3 workouts a week.', 'Bench press (barbell): best 42.5 kg, over 40 sets.'])
    expect(t.progress).toEqual([
      'You weighed in 18 times.',
      'Your weight went from 72.4 kg to 70.9 kg.',
      'Your waist went from 90 cm to 87.5 cm.',
      'You took 2 progress photos.',
    ])
  })

  it('3. for all time, workouts a week count from the first workout', () => {
    const r = { ...empty, workouts: { count: 4, first_day: '2026-10-06', sets: 40, best: [] } }
    expect(reportText(r, null, '2026-11-02', names).workouts[1]).toBe('That is about 1 workout a week.')
  })
})
