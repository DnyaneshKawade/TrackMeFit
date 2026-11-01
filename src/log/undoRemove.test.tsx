// @vitest-environment jsdom
// Undo after removing a food (spec T-054e).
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

const DAY = '2026-10-14'
const POHA: LogEntry = { id: 'e1', loggedOn: DAY, meal: 'breakfast', foodId: 'tmf:dish:poha', foodName: 'Poha', grams: 150, kcal: 195, proteinG: 3.8, carbG: 36, fatG: 4.5 }
const show = (store: LogStore) => render(<FoodLog store={store} loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))} today={DAY} />)
const day = async (store: LogStore) => (await store.listDay(DAY)).map((e) => `${e.meal} ${e.foodName} ${e.grams} ${e.kcal}`)

describe('undo a removed food (T-054e)', () => {
  it('given a removed food, when Undo is tapped, then the same food, amount and meal come back', async () => {
    const store = memoryLogStore([POHA])
    show(store)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Poha' }))
    await waitFor(async () => expect(await day(store)).toEqual([]))
    expect(screen.getByText('Removed Poha.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(async () => expect(await day(store)).toEqual(['breakfast Poha 150 195']))
    expect(await screen.findByRole('button', { name: 'Remove Poha' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('given the undo note, when it is closed or the day changes, then it goes away and the food stays removed', async () => {
    const store = memoryLogStore([POHA])
    show(store)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Poha' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }).then(() => screen.getByRole('button', { name: 'Close' })))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(await day(store)).toEqual([])

    const again = memoryLogStore([POHA])
    cleanup()
    show(again)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Poha' }))
    await screen.findByRole('button', { name: 'Undo' })
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull())
  })
})
