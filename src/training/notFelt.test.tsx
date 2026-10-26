// @vitest-environment jsdom
// "Didn't feel it in the muscle" (spec T-046b).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FeedbackSheet } from './FeedbackSheet'
import { latestFeedback } from './feedback'
import { reviewWeek } from './progression'
import { LANDMARKS } from '../engine/training'
import type { Plan } from './types'

afterEach(cleanup)

const plan: Plan = {
  id: 'p1',
  name: 'Upper',
  hardWeeks: 4,
  days: [{ id: 'd1', dayIndex: 0, name: 'Upper A', exercises: [{ exerciseId: 'bench-press', sets: 10, repMin: 6, repMax: 10 }, { exerciseId: 'lat-pulldown', sets: 3, repMin: 8, repMax: 12 }] }],
}

describe('not felt in the muscle (T-046b)', () => {
  it('6. the question is optional and saves the exercises not felt', async () => {
    const onSave = vi.fn(async () => {})
    render(<FeedbackSheet muscles={['chest']} exercises={['bench-press']} onSave={onSave} onSkip={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Just right' }))
    fireEvent.click(screen.getByLabelText(/Didn’t feel bench press \(barbell\) in my chest/))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith([{ muscle: 'chest', effort: 'right', pain: false, notFelt: ['bench-press'] }])
    expect(latestFeedback([{ muscle: 'chest', effort: 'right', pain: false, notFelt: ['bench-press'] }])[0].notFelt).toEqual(['bench-press'])
  })

  it('7. the review suggests a similar exercise, with its reason, and sets don’t change for it', () => {
    const r = reviewWeek({ plan, week: 2, hardWeeks: 4, histories: {}, feedback: [{ muscle: 'chest', effort: 'right', pain: false, recovery: 'onTime', notFelt: ['bench-press'] }], runDown: false })
    const chest = r.muscles.find((m) => m.muscle === 'chest')!
    expect(chest.swaps).toHaveLength(1)
    expect(chest.swaps[0].why).toMatch(/^You didn’t feel Bench press \(barbell\) in your chest\. So try .+\.$/)
    expect(r.proposed.days[0].exercises[0].exerciseId).toBe(chest.swaps[0].to)
    // Hurt and not felt: only the hurt swap shows.
    const both = reviewWeek({ plan, week: 2, hardWeeks: 4, histories: {}, feedback: [{ muscle: 'chest', effort: 'right', pain: true, hurt: ['bench-press'], notFelt: ['bench-press'] }], runDown: false })
    expect(both.muscles.find((m) => m.muscle === 'chest')!.swaps.map((s) => s.why)).toEqual([expect.stringMatching(/hurt/)])
  })

  it('8. the review uses the person’s own top when one was learned', () => {
    const fb = [{ muscle: 'chest' as const, effort: 'easy' as const, pain: false, recovery: 'healedEarly' as const }]
    const histories = { 'bench-press': [{ performedOn: '2026-10-20', sets: [{ id: 'a', exerciseId: 'bench-press', setIndex: 1, weightKg: 70, reps: 8, rir: 2 }] }, { performedOn: '2026-10-13', sets: [{ id: 'b', exerciseId: 'bench-press', setIndex: 1, weightKg: 65, reps: 8, rir: 2 }] }] }
    const usual = reviewWeek({ plan, week: 2, hardWeeks: 4, histories, feedback: fb, runDown: false })
    expect(usual.muscles.find((m) => m.muscle === 'chest')!.nextSets).toBe(12)
    const own = reviewWeek({ plan, week: 2, hardWeeks: 4, histories, feedback: fb, runDown: false, landmarks: { chest: { ...LANDMARKS.chest, mavHigh: 10, mrv: 12 } } })
    expect(own.muscles.find((m) => m.muscle === 'chest')!.nextSets).toBe(10)
  })
})
