// @vitest-environment jsdom
// Copy a meal or a whole earlier day to today (spec T-048).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import type { LogEntry, LogStore } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-14'
const EARLIER = '2026-10-12'
const POHA: LogEntry = { id: 'e1', loggedOn: EARLIER, meal: 'breakfast', foodId: 'tmf:dish:poha', foodName: 'Poha', grams: 150, kcal: 195, proteinG: 3.8, carbG: 36, fatG: 4.5, planItem: 'p1' }
const TEA: LogEntry = { id: 'e2', loggedOn: EARLIER, meal: 'breakfast', foodId: 'quick', foodName: 'Tea', grams: null, kcal: 80, proteinG: 2, carbG: 10, fatG: 3 }
const DAL: LogEntry = { id: 'e3', loggedOn: EARLIER, meal: 'lunch', foodId: 'tmf:dish:dal', foodName: 'Dal', grams: 200, kcal: 220, proteinG: 12, carbG: 30, fatG: 5 }

const show = (store: LogStore) => render(<FoodLog store={store} loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))} today={TODAY} />)
const day = async (store: LogStore, date = TODAY) => (await store.listDay(date)).map((e) => `${e.meal} ${e.foodName} ${e.grams} ${e.kcal}`).sort()
const goBack = async (days: number) => {
  for (let i = 0; i < days; i++) fireEvent.click(await screen.findByRole('button', { name: 'Previous day' }))
}

describe('copy a meal or day (T-048)', () => {
  it('1. on an earlier day, one tap adds the whole day to today', async () => {
    const store = memoryLogStore([POHA, TEA, DAL])
    show(store)
    await goBack(2)
    fireEvent.click(await screen.findByRole('button', { name: 'Add this day to today' }))
    expect(await screen.findByText('Added 3 foods to today.')).toBeTruthy()
    expect(await day(store)).toEqual(['breakfast Poha 150 195', 'breakfast Tea null 80', 'lunch Dal 200 220'])
    // The earlier day stays as it was, and the copy is not a plan tick.
    expect(await day(store, EARLIER)).toEqual(['breakfast Poha 150 195', 'breakfast Tea null 80', 'lunch Dal 200 220'])
    expect((await store.listDay(TODAY)).every((e) => e.planItem === undefined)).toBe(true)
  })

  it('2. one meal of an earlier day can be added to today', async () => {
    const store = memoryLogStore([POHA, TEA, DAL])
    show(store)
    await goBack(2)
    fireEvent.click(await screen.findByRole('button', { name: 'Add Lunch to today' }))
    expect(await screen.findByText('Added 1 food to today.')).toBeTruthy()
    expect(await day(store)).toEqual(['lunch Dal 200 220'])
    // Empty meals have no button.
    expect(screen.queryByRole('button', { name: 'Add Dinner to today' })).toBeNull()
  })

  it('3. no copy buttons on today or on an empty earlier day', async () => {
    const store = memoryLogStore([{ ...DAL, loggedOn: TODAY }])
    show(store)
    await screen.findByText('Dal')
    expect(screen.queryByRole('button', { name: /to today$/ })).toBeNull()
    await goBack(2)
    await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull())
    expect(screen.queryByRole('button', { name: /to today$/ })).toBeNull()
  })

  it('4. a lost connection keeps what was saved and says so', async () => {
    const inner = memoryLogStore([POHA, TEA, DAL])
    let adds = 0
    const store: LogStore = { ...inner, add: (e, id) => (++adds > 1 ? Promise.reject(new Error('offline')) : inner.add(e, id)) }
    show(store)
    await goBack(2)
    fireEvent.click(await screen.findByRole('button', { name: 'Add this day to today' }))
    expect(await screen.findByText('Added 1 of 3. Try again for the rest.')).toBeTruthy()
    expect(await day(inner)).toHaveLength(1)
  })
})
