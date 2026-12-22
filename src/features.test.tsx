// @vitest-environment jsdom
// Feature switches hide what owners turn off (spec T-187), and the report (T-188).
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ALL_ON, featuresFrom, setFeatures } from './features'
import { Account } from './account/Account'
import { memoryDataStore } from './account/data'
import { Photos } from './progress/Photos'
import { memoryPhotoStore } from './progress/photoStore'
import { ImportWeights } from './progress/ImportWeights'
import { memoryProgressStore } from './progress/stores'
import type { Report } from './engine/report'

afterEach(() => {
  cleanup()
  setFeatures(ALL_ON)
})

const REPORT: Report = {
  food: { days: 3, first_day: '2026-10-30', avg_kcal: 1800, avg_protein: 90, days_with_target: 0, days_near_target: 0, target: null, top_foods: [{ name: 'Poha', times: 3 }] },
  workouts: { count: 2, first_day: '2026-10-28', sets: 20, best: [{ exercise_id: 'bench-press', kg: 40, sets: 8 }] },
  progress: { weigh_ins: 1, first_weight: { on: '2026-10-30', kg: 62 }, last_weight: { on: '2026-10-30', kg: 62 }, first_waist: null, last_waist: null, photos: 0 },
}

describe('feature switches (T-187)', () => {
  it('1. reads switch rows; a missing or unknown row leaves a feature on', () => {
    const set = featuresFrom([{ key: 'feature:friends', value: false }, { key: 'feature:made up', value: false }])
    expect(set.friends).toBe(false)
    expect(set['progress photos']).toBe(true)
    expect(Object.values(featuresFrom([])).every(Boolean)).toBe(true)
  })

  it('2. a feature switched off is hidden, and comes back when switched on', async () => {
    render(
      <>
        <Photos store={memoryPhotoStore()} today="2026-11-02" />
        <ImportWeights store={memoryProgressStore()} have={[]} today="2026-11-02" onDone={async () => {}} />
      </>,
    )
    expect(await screen.findByRole('region', { name: 'Progress photos' })).toBeTruthy()
    act(() => setFeatures({ ...ALL_ON, 'progress photos': false, 'bring in weights': false }))
    expect(screen.queryByRole('region', { name: 'Progress photos' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Bring in weights from another app' })).toBeNull()
    act(() => setFeatures(ALL_ON))
    expect(await screen.findByRole('region', { name: 'Progress photos' })).toBeTruthy()
  })
})

describe('My report (T-188)', () => {
  it('3. shows stats for 30 days, then all time, with no raw rows', async () => {
    const asked: (string | null)[] = []
    const store = memoryDataStore({ report: (from) => (asked.push(from), REPORT) })
    render(<Account store={store} onDeleted={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Your data and privacy' }))
    const report = await screen.findByRole('region', { name: 'My report' })
    expect(await within(report).findByText('You logged food on 3 days.')).toBeTruthy()
    expect(within(report).getByText('Bench press (barbell): best 40 kg, over 8 sets.')).toBeTruthy()
    expect(within(report).getByText('Your weight is 62 kg.')).toBeTruthy()
    expect(asked[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    fireEvent.click(within(report).getByRole('button', { name: 'All time' }))
    await within(report).findByText('You logged food on 3 days.')
    expect(asked.at(-1)).toBeNull()
    expect(within(report).getByRole('button', { name: 'Save as PDF' })).toBeTruthy()
  })

  it('4. the report is hidden while switched off', async () => {
    setFeatures({ ...ALL_ON, 'download my report': false })
    render(<Account store={memoryDataStore()} onDeleted={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Your data and privacy' }))
    await screen.findByRole('region', { name: 'Ask for a change' })
    expect(screen.queryByRole('region', { name: 'My report' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Send me a summary of my data' })).toBeTruthy()
  })
})
