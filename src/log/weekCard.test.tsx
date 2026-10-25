// @vitest-environment jsdom
// Spec T-149: the week card on the Food tab.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import type { PeriodCard } from '../engine/weekCard'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const month: PeriodCard = { id: 'month-2026-09-01', title: 'Your month', wins: ['You did 10 workouts.'], next: 'Keep the same plan this week. It is working.', before: '1 Sept: 82 kg', after: '30 Sept: 80.5 kg' }
const week: PeriodCard = { id: 'week-2026-09-28', title: 'Your week', wins: ['You logged food on 6 days.'], next: 'Keep the same plan this week. It is working.' }
const show = (cards: () => Promise<PeriodCard[]>, today: string) =>
  render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" periodCards={cards} today={today} />)

describe('week card on the Food tab (T-149)', () => {
  it('5. shows one card a day, wins first; OK hides it and it never shows again', async () => {
    const cards = vi.fn(async () => [month, week])
    show(cards, '2026-10-05')
    const card = await screen.findByRole('region', { name: 'Your month' })
    expect(within(card).getByText('You did 10 workouts.')).toBeTruthy()
    expect(within(card).getByText('Before: 1 Sept: 82 kg')).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'OK' }))
    expect(screen.queryByRole('region', { name: 'Your month' })).toBeNull()
    cleanup()
    show(cards, '2026-10-05')
    await screen.findByRole('region', { name: 'Breakfast' })
    expect(screen.queryByRole('region', { name: 'Your week' })).toBeNull()
    cleanup()
    show(cards, '2026-10-06')
    expect(await screen.findByRole('region', { name: 'Your week' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Your month' })).toBeNull()
  })
})
