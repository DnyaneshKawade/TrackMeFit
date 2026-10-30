// @vitest-environment jsdom
// Your data as tables for a spreadsheet (spec T-045b).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Account } from './Account'
import { memoryDataStore } from './data'
import { bodyTable, csvCell, foodTable, workoutTable } from './tables'

afterEach(cleanup)

const data = {
  food_logs: [
    { logged_on: '2026-10-02', created_at: '2026-10-02T09:00:00Z', meal: 'lunch', food_name: 'Dal, tadka', grams: 150, kcal: 180, protein_g: 9, carb_g: 24, fat_g: 5 },
    { logged_on: '2026-10-01', created_at: '2026-10-01T09:00:00Z', meal: 'breakfast', food_name: 'Poha "lite"', grams: 200, kcal: 260, protein_g: 5, carb_g: 46, fat_g: 6 },
  ],
  workout_sessions: [{ id: 's1', performed_on: '2026-10-03' }],
  set_logs: [
    { session_id: 's1', exercise_id: 'bench-press', set_index: 1, weight_kg: 60, reps: 7, rir: 1 },
    { session_id: 's1', exercise_id: 'bench-press', set_index: 0, weight_kg: 60, reps: 8, rir: 2 },
  ],
  weigh_ins: [{ measured_on: '2026-10-05', weight_kg: 70.4 }, { measured_on: '2026-10-01', weight_kg: 71 }],
  measurements: [{ measured_on: '2026-10-05', waist_cm: 84, hip_cm: null, chest_cm: null, arm_cm: 31, thigh_cm: null }],
}

describe('data as tables (T-045b)', () => {
  it('1. the food log, sets and body data become tables, oldest first, with commas and quotes kept safe', () => {
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(foodTable(data).split('\r\n')).toEqual([
      'date,meal,food,grams,calories,protein_g,carbs_g,fat_g',
      '2026-10-01,breakfast,"Poha ""lite""",200,260,5,46,6',
      '2026-10-02,lunch,"Dal, tadka",150,180,9,24,5',
      '',
    ])
    expect(workoutTable(data, (id) => (id === 'bench-press' ? 'Bench press' : id)).split('\r\n').slice(0, 3)).toEqual([
      'date,exercise,set,weight_kg,reps,reps_left',
      '2026-10-03,Bench press,1,60,8,2',
      '2026-10-03,Bench press,2,60,7,1',
    ])
    expect(bodyTable(data).split('\r\n').slice(0, 3)).toEqual(['date,weight_kg,waist_cm,hip_cm,chest_cm,arm_cm,thigh_cm', '2026-10-01,71,,,,,', '2026-10-05,70.4,84,,,31,'])
  })

  it('2. Account offers each table as its own file', async () => {
    const saved: { name: string; text: string }[] = []
    render(<Account store={memoryDataStore({ data })} onBack={() => {}} onDeleted={() => {}} save={(name, text) => saved.push({ name, text })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Food log' }))
    await waitFor(() => expect(saved).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Workouts' }))
    await waitFor(() => expect(saved).toHaveLength(2))
    fireEvent.click(screen.getByRole('button', { name: 'Weight and body size' }))
    await waitFor(() => expect(saved).toHaveLength(3))
    expect(saved.map((f) => f.name.replace(/\d{4}-\d{2}-\d{2}/, 'DATE'))).toEqual(['trackmefit-food-DATE.csv', 'trackmefit-workouts-DATE.csv', 'trackmefit-body-DATE.csv'])
    expect(saved[1].text).toContain('Bench press (barbell)')
  })
})
