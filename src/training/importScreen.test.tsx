// @vitest-environment jsdom
// The "Bring in workouts" screen (spec T-045).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { memoryExerciseStore } from './exerciseStore'
import { setCustomExercises } from './exercises'

afterEach(() => {
  cleanup()
  setCustomExercises([])
})

const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2024-03-02 07:10:00,Push Day,1h,Bench Press (Barbell),1,60,8,0,0,,,
2024-03-02 07:10:00,Push Day,1h,Cable Fly Crossovers,1,15,12,0,0,,,
2024-03-04 18:00:00,Legs,50m,Squat (Barbell),1,100,5,0,0,,,
`

const pick = async (text: string) =>
  fireEvent.change(await screen.findByLabelText('Workout file'), { target: { files: [new File([text], 'strong.csv', { type: 'text/csv' })] } })

describe('bring in workouts screen (T-045)', () => {
  it('shows what it found, makes new exercises and saves the workouts once', async () => {
    const store = memoryWorkoutStore({ sessions: [{ id: 's1', performedOn: '2024-03-04', planDayId: null, name: 'Workout', sets: [] }] })
    const exercises = memoryExerciseStore()
    render(<Workouts store={store} exercises={exercises} today="2024-04-01" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Bring in workouts from another app' }))
    await pick(STRONG)
    expect(await screen.findByText('From Strong')).toBeTruthy()
    expect(screen.getByText(/2 workouts from/)).toBeTruthy()
    // 4 March already has a workout here, so only 2 March comes in.
    expect(await screen.findByText('1 workout to bring in, with 2 sets.')).toBeTruthy()
    expect(screen.getByText(/1 day has a workout here already/)).toBeTruthy()
    const muscle = screen.getByLabelText('Muscle for Cable Fly Crossovers') as HTMLSelectElement
    expect(muscle.value).toBe('chest')
    fireEvent.change(muscle, { target: { value: 'frontDelts' } })

    fireEvent.click(screen.getByRole('button', { name: 'Bring them in' }))
    expect((await screen.findByRole('status')).textContent).toBe('We brought in 1 workout. 1 day had a workout already, so we left it out.')
    const [own] = await exercises.custom()
    expect(own).toMatchObject({ name: 'Cable Fly Crossovers', primary: 'frontDelts', equipment: 'cable' })
    const [saved] = await store.sessionsOn('2024-03-02')
    expect(saved.note).toBe('From Strong: Push Day')
    expect(saved.sets.map((s) => s.exerciseId)).toEqual(['bench-press', own.id])

    // The same file again adds nothing.
    await pick(STRONG)
    expect(await screen.findByText('0 workouts to bring in, with 0 sets.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Bring them in' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('says so when the file is not a workout export', async () => {
    render(<Workouts store={memoryWorkoutStore()} today="2024-04-01" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Bring in workouts from another app' }))
    await pick('name,calories\nroti,100\n')
    expect((await screen.findByRole('alert')).textContent).toMatch(/can’t read this file/)
  })
})
