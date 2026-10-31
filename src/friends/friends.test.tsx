// @vitest-environment jsdom
// Spec T-145: friends.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Friends } from './Friends'
import { memoryFriendStore, type FriendWorkout } from './store'
import { Workouts } from '../training/Workouts'
import { memoryWorkoutStore } from '../training/memoryStore'

afterEach(cleanup)

const click = (name: string | RegExp, root: HTMLElement = document.body) => fireEvent.click(within(root).getByRole('button', { name }))
const workout = (id: string, performedOn: string): FriendWorkout => ({
  id,
  performedOn,
  name: 'Push',
  sets: [
    { exerciseId: 'bench-press', weightKg: 50, reps: 8 },
    { exerciseId: 'bench-press', weightKg: 50, reps: 7 },
    { exerciseId: 'custom:x', weightKg: 10, reps: 12 },
  ],
})
const people = () =>
  memoryFriendStore({
    me: 'ravi',
    codes: { ravi: 'RAVI2345', asha: 'ASHA2345' },
    names: { ravi: 'Ravi', asha: 'Asha' },
    workouts: { asha: [workout('w1', '2026-10-29'), ...Array.from({ length: 10 }, (_, i) => workout(`old${i}`, `2026-09-${String(20 - i).padStart(2, '0')}`))] },
  })

describe('friends (T-145)', () => {
  it('3. a person shares their code and asks to follow a friend by code; wrong codes say why', async () => {
    const store = people()
    render(<Friends store={store} onClose={() => {}} />)
    expect(await screen.findByText('RAVI2345')).toBeTruthy()
    expect(screen.getByText('Friends see your workouts only. Never your food, weight or photos.')).toBeTruthy()
    const form = screen.getByRole('form', { name: 'Add a friend' })
    fireEvent.change(within(form).getByLabelText('Friend code'), { target: { value: 'RAVI2345' } })
    click('Ask to follow', form)
    expect((await screen.findByRole('alert')).textContent).toBe('This is your own code.')
    fireEvent.change(within(form).getByLabelText('Friend code'), { target: { value: 'nope2345' } })
    click('Ask to follow', form)
    expect((await screen.findByRole('alert')).textContent).toBe('No one has this code. Check it and try again.')
    fireEvent.change(within(form).getByLabelText('Friend code'), { target: { value: 'asha-2345' } })
    click('Ask to follow', form)
    expect((await screen.findByRole('status')).textContent).toBe('Asked. You will see their workouts once they allow it.')
    expect(await screen.findByText('· waiting for them to allow')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Asha' })).toBeNull()
  })

  it('4. the friend allows; their workouts show with sets and page back; either one can end it', async () => {
    const store = people()
    await store.follow('ASHA2345')
    const asha = store.as('asha')
    render(<Friends store={asha} onClose={() => {}} />)
    const asks = await screen.findByRole('region', { name: 'Want to follow you' })
    click('Allow Ravi', asks)
    expect((await screen.findByRole('status')).textContent).toBe('Ravi can now see your workouts.')
    expect(within(await screen.findByRole('region', { name: 'Follow you' })).getByText('Ravi')).toBeTruthy()
    cleanup()

    render(<Friends store={store} onClose={() => {}} />)
    fireEvent.click(await within(await screen.findByRole('region', { name: 'You follow' })).findByRole('button', { name: 'Asha' }))
    const list = await screen.findByRole('region', { name: 'Asha’s workouts' })
    const items = await within(list).findAllByRole('listitem')
    expect(items[0].textContent).toContain('Push · 29 Oct 2026')
    expect(items[0].textContent).toContain('Bench press (barbell)\n1. 50 kg × 8\n2. 50 kg × 7')
    expect(items[0].textContent).toContain('Their own exercise')
    expect(items[0].textContent).not.toContain('Logged with Track Me Fit')
    click('Show older', list)
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(11))
    expect(within(list).queryByRole('button', { name: 'Show older' })).toBeNull()
    click('← Back to friends')
    click('Unfollow Asha', await screen.findByRole('region', { name: 'You follow' }))
    expect(await screen.findByText('Ask a friend for their code to follow them.')).toBeTruthy()
    await expect(store.workouts('asha')).rejects.toThrow(/not allowed/)
  })

  it('5. the Workouts screen has Friends only when friends are on', async () => {
    render(<Workouts store={memoryWorkoutStore()} today="2026-10-30" friends={people()} />)
    click('Friends', document.body)
    expect(await screen.findByRole('heading', { name: 'Friends' })).toBeTruthy()
    cleanup()
    render(<Workouts store={memoryWorkoutStore()} today="2026-10-30" />)
    await screen.findByRole('button', { name: 'Start a workout' })
    expect(screen.queryByRole('button', { name: 'Friends' })).toBeNull()
  })
})
