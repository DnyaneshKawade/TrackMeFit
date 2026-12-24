// @vitest-environment jsdom
// Spec T-275: Today's small tiles in the Bento look.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-22'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))

describe('Bento tiles on Today (T-275)', () => {
  it('4. the Weight tile shows the newest weight and the change over a week, and opens Progress', async () => {
    const onWeigh = vi.fn()
    const weighIns = async () => [
      { date: '2026-10-14', kg: 69 },
      { date: '2026-10-22', kg: 68.4 },
    ]
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} today={TODAY} weighIns={weighIns} onWeigh={onWeigh} />)
    const tile = await screen.findByRole('button', { name: 'Weight 68.4 kg. Open Progress' })
    expect(tile.textContent).toBe('Weight68.4kg, down 0.6')
    fireEvent.click(tile)
    expect(onWeigh).toHaveBeenCalled()
    expect(within(screen.getByRole('region', { name: 'Today checklist' })).getAllByRole('listitem').length).toBeGreaterThan(0)
  })

  it('4. with no weigh-in yet, the Weight tile asks for one', async () => {
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} today={TODAY} />)
    expect((await screen.findByRole('button', { name: 'Weight. Log your weight' })).textContent).toBe('Weight—Tap to log')
  })
})
