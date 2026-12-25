// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { CoachGroupBoard, GroupBoard } from './GroupBoard'
import { memoryCoachStore } from './store'

// Spec T-290: coach group board screens.

afterEach(cleanup)
const board = [
  { firstName: 'Ravi', days: 5, isMe: false },
  { firstName: 'Asha', days: 3, isMe: true },
]

describe('group board screens (T-290)', () => {
  it('4. the client chooses to join, then sees the board with "You"', async () => {
    const store = memoryCoachStore({ board })
    render(<GroupBoard store={store} linkId="L1" />)
    const section = await screen.findByRole('region', { name: 'Group board' })
    expect(within(section).queryByRole('list')).toBeNull()
    fireEvent.click(within(section).getByRole('switch', { name: 'Join the group board' }))
    expect(await within(section).findByLabelText('1. Ravi: 5 habit days')).toBeTruthy()
    expect(within(section).getByLabelText('2. You: 3 habit days')).toBeTruthy()
    expect(await store.inGroup!('L1')).toBe(true)
  })
  it('5. the coach sees who joined', async () => {
    render(<CoachGroupBoard store={memoryCoachStore({ board: [{ firstName: 'Ravi', days: 5, isMe: false }] })} />)
    expect(await screen.findByLabelText('1. Ravi: 5 habit days')).toBeTruthy()
  })
})
