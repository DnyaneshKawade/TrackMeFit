// @vitest-environment jsdom
// A finished workout stays finished when opened again (spec T-196).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { isFinished, KEEP_START_MS, markEnd, markStart, readEnd } from './workoutClock'
import type { Session } from './types'

const TODAY = '2026-10-12'
const BENCH = 'bench-press'
const NAME = 'Bench press (barbell)'

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const today = (): Session => ({
  id: 's1',
  performedOn: TODAY,
  planDayId: null,
  name: 'Push',
  sets: [1, 2].map((i) => ({ id: `s1-${i}`, exerciseId: BENCH, setIndex: i, weightKg: 60, reps: 8, rir: 2 })),
})

/** Opens today's workout, taps Done, then Next and Skip, back to the list. */
const finishIt = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /^Push/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Done' }))
  fireEvent.click(within(screen.getByRole('region', { name: 'Workout done' })).getByRole('button', { name: 'Next' }))
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
  await screen.findByRole('button', { name: /^Push/ })
}

describe('finished workout (T-196)', () => {
  it('1. after Done, the list marks it done; opening the workout again shows a still clock and Close, not Done', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    localStorage.setItem('tmf:workout-start:s1', String(Date.now() - 40 * 60_000))
    render(<Workouts store={memoryWorkoutStore({ sessions: [today()] })} today={TODAY} />)
    await finishIt()
    expect(screen.getByRole('button', { name: /^Push/ }).textContent).toContain('✓ Done')
    await act(async () => void vi.advanceTimersByTime(10 * 60_000))
    fireEvent.click(screen.getByRole('button', { name: /^Push/ }))
    const clock = await screen.findByRole('timer', { name: 'Workout time' })
    expect(clock.textContent).toBe('40:00✓ Done')
    await act(async () => void vi.advanceTimersByTime(65_000))
    expect(screen.getByRole('timer', { name: 'Workout time' }).textContent).toBe('40:00✓ Done')
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByRole('button', { name: /^Push/ })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Workout done' })).toBeNull()
  })

  it('2. a new set after Done opens the workout again, with Done back', async () => {
    localStorage.setItem('tmf:workout-start:s1', String(Date.now() - 40 * 60_000))
    render(<Workouts store={memoryWorkoutStore({ sessions: [today()] })} today={TODAY} />)
    await finishIt()
    fireEvent.click(screen.getByRole('button', { name: /^Push/ }))
    const card = within(await screen.findByRole('region', { name: NAME }))
    fireEvent.change(card.getByLabelText(`${NAME} weight (kg)`), { target: { value: '60' } })
    fireEvent.change(card.getByLabelText(`${NAME} reps`), { target: { value: '8' } })
    fireEvent.click(card.getByRole('button', { name: 'Log set' }))
    expect(await screen.findByRole('button', { name: 'Done' })).toBeTruthy()
    expect(screen.getByRole('timer', { name: 'Workout time' }).textContent).toMatch(/Workout time$/)
  })

  it('3. the finish time is kept per workout, and old ones are cleared', () => {
    const now = 1_800_000_000_000
    markEnd('old', now - KEEP_START_MS - 1, 3)
    markEnd('w1', now, 4)
    markStart('w2', now)
    expect(readEnd('old')).toBeNull()
    expect(readEnd('w1')).toEqual({ at: now, sets: 4 })
    expect(isFinished(readEnd('w1'), 4)).toBe(true)
    expect(isFinished(readEnd('w1'), 5)).toBe(false)
    expect(isFinished(null, 0)).toBe(false)
  })
})
