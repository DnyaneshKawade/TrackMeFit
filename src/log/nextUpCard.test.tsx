// @vitest-environment jsdom
// Spec T-267: the Next up card.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NextUpCard } from './NextUpCard'

afterEach(cleanup)

describe('next up card (T-267)', () => {
  it('5. a usual meal logs with one tap, or opens Add for something else', async () => {
    const onUsual = vi.fn(async () => {})
    const onAdd = vi.fn()
    render(<NextUpCard next={{ kind: 'meal', meal: 'lunch', title: 'Your usual lunch?', reason: 'Roti, dal' }} onUsual={onUsual} onAdd={onAdd} />)
    expect(screen.getByRole('region', { name: 'Next up' }).textContent).toContain('Roti, dal')
    fireEvent.click(screen.getByRole('button', { name: 'Log it' }))
    await waitFor(() => expect(onUsual).toHaveBeenCalledOnce())
    fireEvent.click(screen.getByRole('button', { name: 'Something else' }))
    expect(onAdd).toHaveBeenCalledOnce()
  })

  it('6. a workout opens Workouts, and an all-done card has no button', () => {
    const onWorkout = vi.fn()
    render(<NextUpCard next={{ kind: 'workout', title: 'Time for your workout', reason: 'Your plan has one today.' }} onAdd={() => {}} onWorkout={onWorkout} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(onWorkout).toHaveBeenCalledOnce()
    cleanup()
    render(<NextUpCard next={{ kind: 'done', title: 'All caught up', reason: 'Every meal is in. Well done!' }} onAdd={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
