// @vitest-environment jsdom
// Spec T-146: the first steps card on the Food tab.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import type { FirstStepsDone } from '../engine/firstSteps'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const show = (done: FirstStepsDone) =>
  render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" firstStepsDone={async () => done} today="2026-10-22" />)

describe('first steps on the Food tab (T-146)', () => {
  it('5. shows the steps left; Hide keeps it hidden; all done shows nothing', async () => {
    show({ meal: false, workout: false, weighIn: false })
    const card = await screen.findByRole('region', { name: 'First steps' })
    expect(within(card).getByRole('heading').textContent).toBe('First steps: 2 of 5 done')
    expect(within(card).getByText('Log one meal')).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Hide' }))
    expect(screen.queryByRole('region', { name: 'First steps' })).toBeNull()
    cleanup()
    show({ meal: false, workout: false, weighIn: false })
    await screen.findByRole('region', { name: 'Breakfast' })
    expect(screen.queryByRole('region', { name: 'First steps' })).toBeNull()
    cleanup()
    localStorage.clear()
    show({ meal: true, workout: true, weighIn: true })
    await screen.findByRole('region', { name: 'Breakfast' })
    await Promise.resolve()
    expect(screen.queryByRole('region', { name: 'First steps' })).toBeNull()
  })
})
