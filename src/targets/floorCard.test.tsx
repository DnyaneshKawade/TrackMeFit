// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog, type StepOffer } from '../log/FoodLog'
import { memoryLogStore } from '../log/memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { STUCK_CHECKS } from '../engine/steps'
import { memoryTargetStore } from './stores'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-12'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const atFloor = { id: 'f', startsOn: '2026-09-20', kcal: 1200, proteinG: 90, carbG: 140, fatG: 35, source: 'suggested' as const, setBy: 'me' }
const stuck: StepOffer = {
  values: { kcal: 1200, proteinG: 90, carbG: 140, fatG: 35 },
  message: 'Your weight has not moved much in 2 weeks. You are at the lowest safe calories.',
  hold: true,
  checks: STUCK_CHECKS,
}

describe('stuck at the floor card on the Food tab (T-083)', () => {
  it('shows the checks and an OK, and never a lower number', async () => {
    const targets = memoryTargetStore('me', [atFloor])
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} targets={targets} userId="me" nextStep={vi.fn(async () => stuck)} today={TODAY} />)
    const card = await screen.findByRole('status', { name: 'Weight not moving' })
    for (const c of STUCK_CHECKS) expect(within(card).getByText(c)).toBeTruthy()
    expect(within(card).queryByRole('button', { name: 'Take a 2-week break' })).toBeNull()
    fireEvent.click(within(card).getByRole('button', { name: 'OK' }))
    expect(screen.queryByRole('status', { name: 'Weight not moving' })).toBeNull()
    expect((await targets.forDate(TODAY))?.kcal).toBe(1200)
  })

  it('"Take a 2-week break" starts the break today as a suggested target', async () => {
    const targets = memoryTargetStore('me', [atFloor])
    const offer = { ...stuck, breakValues: { kcal: 1350, proteinG: 90, carbG: 175, fatG: 38 } }
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} targets={targets} userId="me" nextStep={vi.fn(async () => offer)} today={TODAY} />)
    const card = await screen.findByRole('status', { name: 'Weight not moving' })
    fireEvent.click(within(card).getByRole('button', { name: 'Take a 2-week break' }))
    expect(await screen.findByText(/ of 1,350 eaten$/)).toBeTruthy()
    expect(await targets.forDate(TODAY)).toMatchObject({ kcal: 1350, startsOn: TODAY, source: 'suggested' })
  })
})
