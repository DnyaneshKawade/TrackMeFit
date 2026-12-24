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
    expect(within(card).getByText('1 Sept: 82 kg → 30 Sept: 80.5 kg')).toBeTruthy()
    // Shown as a story since T-272: Next to the last slide, then Done.
    fireEvent.click(within(card).getByRole('button', { name: 'Next' }))
    fireEvent.click(within(card).getByRole('button', { name: 'Next' }))
    fireEvent.click(within(card).getByRole('button', { name: 'Done' }))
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

describe('your week as a story (T-272)', () => {
  it('1. one idea per slide: each win, the weight, then the next step last', async () => {
    show(async () => [{ ...month, wins: ['You did 10 workouts.', 'Protein on 5 days.'] }], '2026-10-05')
    const card = await screen.findByRole('region', { name: 'Your month' })
    const slides = within(card).getAllByRole('group', { hidden: true })
    expect(slides.map((g) => g.getAttribute('aria-label'))).toEqual(['1 of 4', '2 of 4', '3 of 4', '4 of 4'])
    expect(slides[0].textContent).toBe('You did 10 workouts.')
    expect(slides[3].textContent).toBe('Next weekKeep the same plan this week. It is working.')
    expect(slides[0].getAttribute('aria-hidden')).toBe('false')
    fireEvent.click(within(card).getByRole('button', { name: 'Next' }))
    expect(slides[1].getAttribute('aria-hidden')).toBe('false')
    expect(within(card).queryByRole('button', { name: 'Done' })).toBeNull()
  })
})
