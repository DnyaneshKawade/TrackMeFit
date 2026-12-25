// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { CoachHabits, MyHabits } from './Habits'
import { memoryCoachStore } from './store'

// Spec T-289: coach habits screens.

afterEach(cleanup)
const TODAY = '2026-12-25'

describe('habit screens (T-289)', () => {
  it('6. the coach adds habits, up to 3, and removes one', async () => {
    const store = memoryCoachStore()
    render(<CoachHabits store={store} linkId="L1" today={TODAY} />)
    const section = await screen.findByRole('region', { name: 'Habits' })
    for (const h of ['Walk 20 minutes', 'Protein at breakfast', 'Sleep by 11 pm']) {
      fireEvent.change(within(section).getByRole('textbox', { name: 'New habit' }), { target: { value: h } })
      fireEvent.click(within(section).getByRole('button', { name: 'Add' }))
      await within(section).findByText(h)
    }
    expect(within(section).queryByRole('textbox', { name: 'New habit' })).toBeNull()
    expect(within(section).getByLabelText('Walk 20 minutes: Not done this week. Ask what makes it hard.')).toBeTruthy()
    fireEvent.click(within(section).getByRole('button', { name: 'Remove Walk 20 minutes' }))
    await screen.findByRole('textbox', { name: 'New habit' })
    expect((await store.habits!('L1', '2026-01-01')).map((h) => h.body)).toEqual(['Protein at breakfast', 'Sleep by 11 pm'])
  })
  it('7. the client ticks a habit and sees the streak', async () => {
    const store = memoryCoachStore()
    const h = await store.addHabit!('L1', 'Walk 20 minutes')
    await store.tickHabit!(h.id, '2026-12-24', true)
    render(<MyHabits store={store} linkId="L1" today={TODAY} />)
    const section = await screen.findByRole('region', { name: 'Your habits' })
    expect(within(section).getByText('1 day in a row')).toBeTruthy()
    fireEvent.click(within(section).getByRole('checkbox', { name: /Walk 20 minutes/ }))
    expect(await within(section).findByText('2 days in a row')).toBeTruthy()
    expect((await store.habits!('L1', '2026-01-01'))[0].done).toEqual(['2026-12-24', '2026-12-25'])
  })
})
