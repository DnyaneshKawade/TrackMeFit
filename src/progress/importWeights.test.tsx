// @vitest-environment jsdom
// Bring in weights from another app (spec T-045b).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { parseWeights, readDate } from './importWeights'
import { ImportWeights } from './ImportWeights'
import { memoryProgressStore } from './stores'

afterEach(cleanup)

const TODAY = '2026-10-30'

describe('bring in weights (T-045b)', () => {
  it('3. dates in common forms are read, day first as in India; impossible dates are not', () => {
    expect(readDate('2026-10-05')).toBe('2026-10-05')
    expect(readDate('2026/10/05 07:30')).toBe('2026-10-05')
    expect(readDate('05/10/2026')).toBe('2026-10-05')
    expect(readDate('31-02-2026')).toBeNull()
    expect(readDate('yesterday')).toBeNull()
  })

  it('4. finds the date and weight columns, turns pounds into kg, and leaves out bad rows', () => {
    const csv = ['Date;Weight (lb);Body Fat', '2026-10-01;154,3;20', '2026-10-02;;19', '2026-11-30;150;19', '2026-10-01;155;20'].join('\n')
    expect(parseWeights(csv, TODAY)).toEqual({ weights: [{ date: '2026-10-01', kg: 70.3 }], skipped: 2, problem: undefined })
    const kg = parseWeights('"Time","Weight","Goal weight"\n"30/10/2026 08:00","70.2","65"', TODAY)
    expect(kg.weights).toEqual([{ date: '2026-10-30', kg: 70.2 }])
    expect(parseWeights('name,calories\nDal,180', TODAY).problem).toBe('We couldn’t find a date and a weight column.')
    expect(parseWeights('date,weight\n2026-10-01,5', TODAY).problem).toBe('No weights could be read from this file.')
  })

  it('5. the Progress panel brings in only days without a weigh-in', async () => {
    const store = memoryProgressStore([{ date: '2026-10-02', kg: 71 }])
    let reloaded = 0
    render(<ImportWeights store={store} have={await store.weighIns()} today={TODAY} onDone={async () => void reloaded++} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bring in weights from another app' }))
    const file = new File(['date,weight\n2026-10-01,70.5\n2026-10-02,72\n2026-10-03,70.1\nbad,70'], 'w.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('Table file'), { target: { files: [file] } })
    expect(await screen.findByText('Found 2 new weights, from 1 Oct 2026 to 3 Oct 2026.')).toBeTruthy()
    expect(screen.getByText('Days you already have stay as they are.')).toBeTruthy()
    expect(screen.getByText('1 row was left out: no date, or a weight outside 20 to 350 kg.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Bring them in' }))
    expect(await screen.findByText(/Brought in 2 weights\./)).toBeTruthy()
    expect(await store.weighIns()).toEqual([
      { date: '2026-10-01', kg: 70.5 },
      { date: '2026-10-02', kg: 71 },
      { date: '2026-10-03', kg: 70.1 },
    ])
    expect(reloaded).toBe(1)
  })
})
