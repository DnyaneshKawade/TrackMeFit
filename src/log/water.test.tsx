// @vitest-environment jsdom
// Spec T-144: the water card on the Food tab.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { WaterCard } from './WaterCard'
import { memoryWaterStore, type WaterStore } from './water'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'

afterEach(cleanup)

const card = () => screen.findByRole('region', { name: 'Water' })

describe('water card (T-144)', () => {
  it('5. a tap adds a glass and saves it; a new day starts at 0 with the last goal', async () => {
    const store = memoryWaterStore({ '2026-10-24': { glasses: 6, goal: 10 } })
    render(<WaterCard store={store} date="2026-10-25" limitFluids={false} />)
    const c = within(await card())
    expect(c.getByRole('status').textContent).toBe('0 of 10 glasses.')
    expect((c.getByRole('button', { name: 'One glass less' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(c.getByRole('button', { name: 'Add a glass' }))
    fireEvent.click(c.getByRole('button', { name: 'Add a glass' }))
    expect(c.getByRole('status').textContent).toBe('2 of 10 glasses.')
    await waitFor(async () => expect(await store.day('2026-10-25')).toEqual({ glasses: 2, goal: 10 }))
    fireEvent.click(c.getByRole('button', { name: 'One glass less' }))
    await waitFor(async () => expect(await store.day('2026-10-25')).toEqual({ glasses: 1, goal: 10 }))
  })

  it('6. the goal can change, and "Why this goal?" says how much it is', async () => {
    const store = memoryWaterStore({ '2026-10-25': { glasses: 7, goal: 8 } })
    render(<WaterCard store={store} date="2026-10-25" limitFluids={false} />)
    const c = within(await card())
    fireEvent.click(c.getByRole('button', { name: 'Why this goal?' }))
    expect(c.getByText('8 glasses is about 2 litres. Drink a little more on hot days and when you train.')).toBeTruthy()
    fireEvent.click(c.getByRole('button', { name: 'Change goal' }))
    fireEvent.change(c.getByLabelText('Daily goal'), { target: { value: '6' } })
    expect(c.getByRole('status').textContent).toBe('7 of 6 glasses. Well done.')
    await waitFor(async () => expect(await store.day('2026-10-25')).toEqual({ glasses: 7, goal: 6 }))
  })

  it('7. with a kidney or heart condition there is no goal, only the count and a doctor note', async () => {
    render(<WaterCard store={memoryWaterStore()} date="2026-10-25" limitFluids />)
    const c = within(await card())
    expect(c.getByRole('status').textContent).toBe('0 glasses today.')
    expect(c.getByText(/Ask your doctor how much water is right for you/)).toBeTruthy()
    expect(c.queryByRole('button', { name: 'Change goal' })).toBeNull()
  })

  it('8. a failed save goes back and says so', async () => {
    const broken: WaterStore = { day: async () => ({ glasses: 2, goal: 8 }), save: () => Promise.reject(new Error('offline')) }
    render(<WaterCard store={broken} date="2026-10-25" limitFluids={false} />)
    const c = within(await card())
    fireEvent.click(c.getByRole('button', { name: 'Add a glass' }))
    expect(await c.findByRole('alert')).toHaveProperty('textContent', 'Couldn’t save. Check your connection and try again.')
    expect(c.getByRole('status').textContent).toBe('2 of 8 glasses.')
  })

  it('9. the Food tab shows the card for the day on screen', async () => {
    const water = memoryWaterStore({ '2026-10-24': { glasses: 5, goal: 8 } })
    const diet = { dietPref: 'veg' as const, foodRules: [], allergies: [], medical: {} }
    render(<FoodLog store={memoryLogStore()} loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))} today="2026-10-25" diet={diet} water={water} />)
    expect(within(await card()).getByRole('status').textContent).toBe('0 of 8 glasses.')
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    await waitFor(async () => expect(within(await card()).getByRole('status').textContent).toBe('5 of 8 glasses.'))
  })
})
