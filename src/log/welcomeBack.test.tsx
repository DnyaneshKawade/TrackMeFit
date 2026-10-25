// @vitest-environment jsdom
// Spec T-151: welcome back on the Food tab.
import { afterEach, describe, expect, it, vi } from 'vitest'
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

const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const quiet: Win = { id: 'quiet-2026-10-19', message: 'No stress. Log one thing today and you are back.' }
const back: Win = { id: 'back-2026-10-19', message: 'Welcome back! Coming back is the real skill. 🎉' }
const show = (welcome: () => Promise<Win | null>) =>
  render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" welcome={welcome} today="2026-10-22" />)

describe('welcome back on the Food tab (T-151)', () => {
  it('5. shows the kind note once; OK hides it for good', async () => {
    const welcome = vi.fn(async () => quiet)
    show(welcome)
    const note = await screen.findByRole('status', { name: 'Welcome back' })
    expect(note.textContent).toMatch(/^No stress\. Log one thing today and you are back\./)
    fireEvent.click(within(note).getByRole('button', { name: 'OK' }))
    expect(screen.queryByRole('status', { name: 'Welcome back' })).toBeNull()
    cleanup()
    show(welcome)
    await screen.findByRole('region', { name: 'Breakfast' })
    await Promise.resolve()
    expect(screen.queryByRole('status', { name: 'Welcome back' })).toBeNull()
    // The comeback win is a new note, so it still shows.
    cleanup()
    show(async () => back)
    expect((await screen.findByRole('status', { name: 'Welcome back' })).textContent).toMatch(/^Welcome back! Coming back is the real skill\./)
  })
})
