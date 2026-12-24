// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { GymOwner, JoinGym } from './Gym'
import { memoryGymStore } from './store'

// Spec T-263: gym owner and member screens.

const today = '2027-01-10'
afterEach(cleanup)
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })

describe('gym screens (T-263)', () => {
  it('3. an owner makes a gym and sees its code', async () => {
    render(<GymOwner store={memoryGymStore()} today={today} />)
    type(await screen.findByLabelText('Gym name'), 'Iron Gym')
    fireEvent.click(screen.getByRole('button', { name: 'Make my gym' }))
    expect(await screen.findByText('IRON-2345')).toBeTruthy()
  })

  it('4. the owner sees who needs a call, and removes a member after asking', async () => {
    const store = memoryGymStore({
      gym: { name: 'Iron Gym', code: 'IRON2345', members: 0 },
      members: [
        { id: '1', name: 'Asha', joinedOn: '2026-12-01', lastActive: '2027-01-09', activeDays: 4 },
        { id: '2', name: 'Ravi', joinedOn: '2026-12-01', lastActive: '2026-12-28', activeDays: 0 },
      ],
    })
    render(<GymOwner store={store} today={today} />)
    expect((await screen.findByText(/members used the app/)).textContent).toBe('1 of 2 members used the app on 3 or more days this week.')
    const ravi = screen.getByRole('listitem', { name: 'Ravi' })
    expect(within(ravi).getByText('May leave soon')).toBeTruthy()
    expect((ravi).textContent).toContain('Last used the app 13 days ago.')
    fireEvent.click(screen.getByText('All members'))
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[1])
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove' }))
    expect((await screen.findByText(/of 1 members/)).textContent).toContain('1 of 1 members')
    expect(await store.dashboard()).toHaveLength(1)
  })

  it('5. a member joins with a code, is told what the gym sees, and can leave', async () => {
    render(<JoinGym store={memoryGymStore({ codes: { IRON2345: 'Iron Gym' } })} />)
    type(await screen.findByLabelText('Gym code'), 'nope')
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect((await screen.findByRole('alert')).textContent).toContain('That code didn’t work.')
    type(screen.getByLabelText('Gym code'), 'iron-2345')
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(await screen.findByText('Iron Gym')).toBeTruthy()
    expect(screen.getByText(/Never your food, weight or workouts/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Leave this gym' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, leave' }))
    expect(await screen.findByLabelText('Gym code')).toBeTruthy()
  })
})
