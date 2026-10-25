// @vitest-environment jsdom
// Spec T-162: the message bell on the Today tab.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import type { Win } from '../engine/wins'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-22'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const quiet: Win = { id: 'quiet-2026-10-19', message: 'No stress. Log one thing today and you are back.' }
const record: Win = { id: 'first-week', message: 'One full week of logging. Well done.' }
const show = (props: Partial<Parameters<typeof FoodLog>[0]> = {}) =>
  render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" today={TODAY} {...props} />)

describe('message bell on Today (T-162)', () => {
  it('1. Today shows only the most important message; the bell counts them all', async () => {
    show({ welcome: async () => quiet, wins: async () => [record] })
    await screen.findByRole('button', { name: 'Messages, 2 new' })
    expect(screen.getByRole('status', { name: 'Welcome back' })).toBeTruthy()
    expect(screen.queryByRole('status', { name: 'Small win' })).toBeNull()
  })

  it('2. the bell lists every message; OK clears one, and Today shows the next', async () => {
    show({ welcome: async () => quiet, wins: async () => [record] })
    fireEvent.click(await screen.findByRole('button', { name: 'Messages, 2 new' }))
    const list = screen.getByRole('dialog', { name: 'Messages' })
    expect(within(list).getByRole('status', { name: 'Welcome back' })).toBeTruthy()
    expect(within(list).getByRole('status', { name: 'Small win' })).toBeTruthy()
    fireEvent.click(within(within(list).getByRole('status', { name: 'Welcome back' })).getByRole('button', { name: 'OK' }))
    expect(screen.getByRole('button', { name: 'Messages, 1 new' })).toBeTruthy()
    fireEvent.click(within(list).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog', { name: 'Messages' })).toBeNull()
    expect(screen.getByRole('status', { name: 'Small win' }).textContent).toMatch(/^One full week of logging\. Well done\./)
  })

  it('3. with no messages, the bell has no count and says so when opened', async () => {
    show()
    await screen.findByRole('region', { name: 'Breakfast' })
    fireEvent.click(screen.getByRole('button', { name: 'Messages' }))
    expect(screen.getByText('No new messages. Wins and notes show here.')).toBeTruthy()
    expect(document.querySelector('.bell .badge')).toBeNull()
  })

  it('4. the week dots sit inside the Today checklist box', async () => {
    const at = (id: string, loggedOn: string) => ({ id, loggedOn, meal: 'lunch' as const, foodId: 'x', foodName: 'Roti', grams: 40, kcal: 120, proteinG: 4, carbG: 23, fatG: 1, createdAt: loggedOn })
    show({ store: memoryLogStore([at('a', '2026-10-19')]), trainedDays: async () => ({ done: ['2026-10-20'], rested: [] }) })
    const line = await screen.findByRole('status', { name: 'This week' })
    expect(within(screen.getByRole('region', { name: 'Today checklist' })).getByRole('status', { name: 'This week' })).toBe(line)
  })

  it('5. the list opens as a side panel; a tap outside or Escape closes it (T-164)', async () => {
    show({ welcome: async () => quiet })
    fireEvent.click(await screen.findByRole('button', { name: 'Messages, 1 new' }))
    expect(screen.getByRole('dialog', { name: 'Messages' }).className).toBe('message-panel')
    fireEvent.click(screen.getByTestId('panel-shade'))
    expect(screen.queryByRole('dialog', { name: 'Messages' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Messages, 1 new' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Messages' })).toBeNull()
    expect(screen.getByRole('status', { name: 'Welcome back' })).toBeTruthy()
  })
})
