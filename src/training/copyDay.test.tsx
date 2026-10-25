// @vitest-environment jsdom
// Copy a day in the plan editor (spec T-169).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { PlanEditor } from './PlanEditor'
import { copyDay, MAX_DAYS, type Plan, type PlanDay } from './types'

afterEach(cleanup)

const push: PlanDay = { id: 'd1', dayIndex: 0, name: 'Push', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] }
const pull: PlanDay = { id: 'd2', dayIndex: 1, name: 'Pull', exercises: [{ exerciseId: 'lat-pulldown', sets: 3, repMin: 8, repMax: 12 }] }
const plan: Plan = { id: 'p1', name: 'PPL', days: [push, pull, { dayIndex: 2, name: '', exercises: [] }] }

describe('copy a day (T-169)', () => {
  it('1. copies a day to a new day at the end, with the same name and exercises', () => {
    const days = copyDay(plan.days, 0)
    expect(days).toHaveLength(4)
    expect(days[3]).toEqual({ dayIndex: 3, name: 'Push', exercises: push.exercises })
    expect(days[3].exercises[0]).not.toBe(push.exercises[0])
  })

  it('2. adds the copies after the exercises already on the other day', () => {
    const days = copyDay(plan.days, 0, 1)
    expect(days[1].name).toBe('Pull')
    expect(days[1].exercises.map((e) => e.exerciseId)).toEqual(['lat-pulldown', 'bench-press'])
    expect(copyDay(plan.days, 0, 2)[2].name).toBe('Push')
  })

  it('3. does nothing past the day limit or onto the same day', () => {
    const full = Array.from({ length: MAX_DAYS }, (_, i) => ({ ...push, id: undefined, dayIndex: i }))
    expect(copyDay(full, 0)).toBe(full)
    expect(copyDay(plan.days, 0, 0)).toBe(plan.days)
  })

  it('4. the editor copies a day with "Copy day" and saves it', () => {
    const onSave = vi.fn<(p: Plan) => Promise<void>>(async () => {})
    render(<PlanEditor initial={plan} onSave={onSave} onClose={() => {}} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy day' })[0])
    const to = within(screen.getByRole('group', { name: 'Copy day 1 to' }))
    expect(to.queryByRole('button', { name: 'Push' })).toBeNull()
    fireEvent.click(to.getByRole('button', { name: 'Day 3' }))
    expect(screen.queryByRole('group', { name: 'Copy day 1 to' })).toBeNull()
    expect((screen.getByLabelText('Day 3 name') as HTMLInputElement).value).toBe('Push')
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy day' })[1])
    fireEvent.click(within(screen.getByRole('group', { name: 'Copy day 2 to' })).getByRole('button', { name: 'New day' }))
    expect((screen.getByLabelText('Day 4 name') as HTMLInputElement).value).toBe('Pull')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    const saved = onSave.mock.calls[0][0]
    expect(saved.days.map((d) => d.exercises.map((e) => e.exerciseId))).toEqual([['bench-press'], ['lat-pulldown'], ['bench-press'], ['lat-pulldown']])
  })
})
