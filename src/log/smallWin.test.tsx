// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { memoryWorkoutStore } from '../training/memoryStore'
import type { Win } from '../engine/wins'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-25'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const firstWin: Win = { id: 'first-workout', message: 'Your first workout is done. The first one is the hardest. 🎉' }
const show = (wins: () => Promise<Win[]>) =>
  render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" wins={wins} today={TODAY} />)

describe('small win on the Food tab (T-148)', () => {
  it('shows one calm win; OK hides it, and no other win shows that day', async () => {
    const wins = vi.fn(async () => [firstWin, { id: 'first-meal', message: 'Your first meal is logged. Small steps add up. 🎉' }])
    show(wins)
    const card = await screen.findByRole('status', { name: 'Small win' })
    expect(card.textContent).toMatch(/^Your first workout is done\. The first one is the hardest\. 🎉/)
    fireEvent.click(within(card).getByRole('button', { name: 'OK' }))
    expect(screen.queryByRole('status', { name: 'Small win' })).toBeNull()
    cleanup()
    show(wins)
    await screen.findByText('No food logged yet.', {}, { timeout: 2000 }).catch(() => null)
    expect(screen.queryByRole('status', { name: 'Small win' })).toBeNull()
  })

  it('a seen win does not show again on a later day', async () => {
    localStorage.setItem('tmf:wins:me', JSON.stringify({ ids: ['first-workout'], day: '2026-10-20' }))
    show(async () => [firstWin])
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('status', { name: 'Small win' })).toBeNull()
  })
})

describe('counts for wins (T-148)', () => {
  it('the first day with food, and workouts done without skipped days', async () => {
    const log = memoryLogStore([])
    expect(await log.firstLoggedOn!()).toBeNull()
    await log.add({ loggedOn: '2026-10-21', meal: 'lunch', foodId: 'x', foodName: 'Dal', grams: 100, kcal: 100, proteinG: 5, carbG: 10, fatG: 2 })
    await log.add({ loggedOn: '2026-10-19', meal: 'lunch', foodId: 'x', foodName: 'Dal', grams: 100, kcal: 100, proteinG: 5, carbG: 10, fatG: 2 })
    expect(await log.firstLoggedOn!()).toBe('2026-10-19')
    const w = memoryWorkoutStore()
    await w.startSession('2026-10-20', null)
    await w.skipDay('2026-10-21', { dayIndex: 0, name: 'Push', exercises: [] })
    expect(await w.countWorkouts!()).toBe(1)
  })

  it('T-150. shows "We now know your body" as a win', async () => {
    show(async () => [{ id: 'body-learned', message: 'We now know your body. You burn about 2,150 calories a day. 🎉' }])
    expect((await screen.findByRole('status', { name: 'Small win' })).textContent).toMatch(/^We now know your body\. You burn about 2,150 calories a day\./)
  })
})
