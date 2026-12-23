// @vitest-environment jsdom
// Go to a day's workout from the calendar, and sort your exercises (spec T-199).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { exerciseById } from './exercises'
import type { Session } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-12'
const name = (id: string) => exerciseById.get(id)!.name
const workout = (id: string, performedOn: string, exercises: string[]): Session => ({
  id,
  performedOn,
  planDayId: null,
  name: `Workout ${id}`,
  sets: exercises.map((exerciseId, i) => ({ id: `${id}${i}`, exerciseId, setIndex: 0, weightKg: 50, reps: 8, rir: null })),
})
const sessions = [
  workout('a', '2026-10-01', ['back-squat', 'bench-press']),
  workout('b', '2026-10-05', ['back-squat']),
  workout('c', '2026-10-09', ['deadlift', 'back-squat']),
]
const openRecords = async () => {
  render(<Workouts store={memoryWorkoutStore({ sessions })} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Records and progress' }))
}

describe('calendar days and exercise sort (T-199)', () => {
  it('1. a day with a workout has a Go to workout button that opens it', async () => {
    await openRecords()
    fireEvent.click(await screen.findByRole('button', { name: /Friday, 9 October/ }))
    const list = screen.getByRole('list', { name: /Workouts on Friday, 9 October/ })
    fireEvent.click(within(list).getByRole('button', { name: 'Open Workout c on Friday, 9 October' }))
    expect(await screen.findByText('Past workout on 9 Oct 2026.')).toBeTruthy()
  })

  it('2. a past day with no workout opens Start a workout on that date', async () => {
    await openRecords()
    fireEvent.click(await screen.findByRole('button', { name: 'Wednesday, 7 October: no workout' }))
    expect(screen.getByText('No workout on Wednesday, 7 October.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Log a workout on this day' }))
    expect(await screen.findByRole('region', { name: 'Start a workout' })).toBeTruthy()
    expect((screen.getByLabelText('Workout date') as HTMLInputElement).value).toBe('2026-10-07')
  })

  it('3. days after today stay plain text', async () => {
    await openRecords()
    await screen.findByRole('button', { name: /Friday, 9 October/ })
    expect(screen.queryByRole('button', { name: /13 October/ })).toBeNull()
  })

  it('4. your exercises sort by last done, oldest, most done or name', async () => {
    await openRecords()
    const list = await screen.findByRole('list', { name: 'Exercises done' })
    const order = () => within(list).getAllByRole('button').map((b) => b.querySelector('strong')!.textContent)
    expect(order()[2]).toBe(name('bench-press'))
    const sort = screen.getByLabelText('Sort by')
    fireEvent.change(sort, { target: { value: 'oldest' } })
    expect(order()[0]).toBe(name('bench-press'))
    fireEvent.change(sort, { target: { value: 'most' } })
    expect(order()[0]).toBe(name('back-squat'))
    fireEvent.change(sort, { target: { value: 'name' } })
    expect(order()).toEqual([...order()].sort((a, b) => a!.localeCompare(b!)))
  })
})
