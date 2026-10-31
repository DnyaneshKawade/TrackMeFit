// @vitest-environment jsdom
// Spec T-042b: people report a wrong food, share their own foods, and
// searches that find nothing are counted.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder, type FoodReportInput } from '../food/finder'
import { createSearchIndex } from '../food/search'
import type { CustomFood } from '../food/custom'
import type { Food } from '../food/types'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const poha: Food = { id: 'dish:poha', name: 'Poha', source: 'trackMeFit', state: 'cooked', per100g: { kcal: 180, proteinG: 4, carbG: 30, fatG: 6 }, portions: [{ label: '1 plate', grams: 150 }] }
const mine = (id: string, name: string, over: Partial<CustomFood> = {}): CustomFood => ({
  id, name, source: 'user', state: 'cooked', per100g: { kcal: 150, proteinG: 6, carbG: 20, fatG: 5 }, portions: [], ...over,
})

function setup(extra: { report?: (r: FoodReportInput) => Promise<void>; noteMiss?: (q: string) => Promise<void>; myFoods?: CustomFood[]; onShareFood?: (id: string, on: boolean) => Promise<void> } = {}) {
  render(
    <AddFood
      meal="breakfast"
      date="2026-10-30"
      index={{ ...localFinder(createSearchIndex([poha])), report: extra.report, noteMiss: extra.noteMiss }}
      recent={[]}
      myFoods={extra.myFoods ?? []}
      onAdd={async () => {}}
      onCreate={async (f) => ({ ...f, id: 'custom:9', source: 'user' })}
      onRemoveFood={async () => {}}
      onShareFood={extra.onShareFood}
      onClose={() => {}}
    />,
  )
}

describe('food help for people (T-042b)', () => {
  it('8. a person reports a mistake on one of our foods, with what looks wrong', async () => {
    const reports: FoodReportInput[] = []
    setup({ report: async (r) => void reports.push(r) })
    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'poha' } })
    fireEvent.click(await screen.findByRole('button', { name: /^Poha/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Report a mistake' }))
    const form = screen.getByRole('form', { name: 'Report a mistake' })
    fireEvent.change(within(form).getByLabelText('What looks wrong?'), { target: { value: 'portions' } })
    fireEvent.change(within(form).getByLabelText('More details (you can skip this)'), { target: { value: 'A plate is more like 200 g' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Send report' }))
    expect((await screen.findByRole('status')).textContent).toBe('Thank you. We will check it.')
    expect(reports).toEqual([{ foodId: 'dish:poha', foodName: 'Poha', problem: 'portions', note: 'A plate is more like 200 g' }])
  })

  it('9. a search that finds nothing is counted once, after a pause; partial typing is not', async () => {
    vi.useFakeTimers()
    const noted: string[] = []
    setup({ noteMiss: async (q) => void noted.push(q) })
    const box = screen.getByLabelText('Search foods')
    for (const q of ['th', 'tha', 'thal', 'Thalipeeth']) {
      fireEvent.change(box, { target: { value: q } })
      await act(async () => void vi.advanceTimersByTime(500))
    }
    await act(async () => void vi.advanceTimersByTime(2000))
    fireEvent.change(box, { target: { value: 'Thalipeeth ' } })
    await act(async () => void vi.advanceTimersByTime(3000))
    fireEvent.change(box, { target: { value: 'poha' } })
    await act(async () => void vi.advanceTimersByTime(3000))
    expect(noted).toEqual(['thalipeeth'])
  })

  it('10. a person asks to share an own food, sees its check, and can take the ask back', async () => {
    const asks: [string, boolean][] = []
    setup({
      myFoods: [mine('custom:1', 'Amma’s poha'), mine('custom:2', 'Rava upma', { share: 'rejected', reviewNote: 'We have this already.' }), mine('custom:3', 'Chikki', { share: 'approved' }), mine('custom:4', 'Dhokla', { share: 'waiting' })],
      onShareFood: async (id, on) => void asks.push([id, on]),
    })
    fireEvent.click(screen.getByRole('button', { name: 'My foods' }))
    expect(screen.getByText('Share a food so others can find it. We check it first, and your name is not shown.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Share Amma’s poha' }))
    expect(screen.getByText(/Not shared\. We have this already\./)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Share Rava upma' }).textContent).toBe('Ask again')
    expect(screen.getByText(/Shared with everyone\. Thank you!/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Share Chikki' })).toBeNull()
    expect(screen.getByText(/Waiting for our check\./)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Stop sharing Dhokla' }))
    await act(async () => {})
    expect(asks).toEqual([['custom:1', true], ['custom:4', false]])
  })
})
