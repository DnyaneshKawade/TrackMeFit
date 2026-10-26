// @vitest-environment jsdom
// Tapping a point on a workout graph (spec T-170).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { memoryWorkoutStore } from './memoryStore'
import { RecordsView } from './RecordsView'
import { ExerciseDetail } from './ExerciseDetail'
import type { Session, SetLog } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-21'
let n = 0
const set = (weightKg: number, reps: number): SetLog => ({ id: `x${n++}`, exerciseId: 'bench-press', setIndex: n, weightKg, reps, rir: null })
const day = (id: string, performedOn: string, sets: SetLog[]): Session => ({ id, performedOn, planDayId: null, name: 'Workout', sets })
const SESSIONS = [day('a', '2026-10-06', [set(60, 10)]), day('b', '2026-10-08', [set(60, 10), set(60, 8)]), day('c', '2026-10-15', [set(65, 8)])]
const hits = (box: HTMLElement) => box.querySelectorAll('circle.hit')

describe('tap a point on a workout graph (T-170)', () => {
  it('1. shows the value by the dot and opens that day’s workout', async () => {
    const onOpen = vi.fn()
    render(<RecordsView store={memoryWorkoutStore({ sessions: SESSIONS })} today={TODAY} onClose={() => {}} onOpen={onOpen} />)
    const box = await screen.findByRole('region', { name: 'Training volume' })
    await within(box).findByRole('img')
    fireEvent.click(hits(box)[1])
    expect(box.querySelector('.dot-label')!.textContent).toBe('1080 kg, 8 Oct')
    fireEvent.click(within(box).getByRole('button', { name: 'Go to this workout' }))
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' })))
    // Tapping again hides it.
    fireEvent.click(hits(box)[1])
    expect(box.querySelector('.dot-label')).toBeNull()
  })

  it('2. for weekly sets, it opens the last workout that week', async () => {
    const onOpen = vi.fn()
    render(<RecordsView store={memoryWorkoutStore({ sessions: SESSIONS })} today={TODAY} onClose={() => {}} onOpen={onOpen} />)
    const box = await screen.findByRole('region', { name: 'Training volume' })
    await within(box).findByRole('img')
    fireEvent.change(within(box).getByLabelText('Graph shows'), { target: { value: 'chest' } })
    fireEvent.click(within(box).getByRole('button', { name: /Week of 5 Oct/ }))
    expect(box.querySelector('.dot-label')!.textContent).toBe('3 sets, 5 Oct')
    fireEvent.click(within(box).getByRole('button', { name: 'Go to the last workout that week' }))
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' })))
  })

  it('3. the exercise graph shows the value and opens the workout', async () => {
    const onOpen = vi.fn()
    render(<ExerciseDetail store={memoryWorkoutStore({ sessions: SESSIONS })} exerciseId="bench-press" today={TODAY} onBack={() => {}} onOpen={onOpen} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Graph' }))
    await screen.findByRole('img')
    fireEvent.click(hits(document.body)[2])
    expect(document.querySelector('.dot-label')!.textContent).toMatch(/kg, 15 Oct$/)
    fireEvent.click(screen.getByRole('button', { name: 'Go to this workout' }))
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'c' })))
  })
})
