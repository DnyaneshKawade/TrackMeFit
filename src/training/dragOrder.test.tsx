// @vitest-environment jsdom
// Drag to change the order, day colours, folding cards and history in the plan (spec T-171).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { PlanEditor } from './PlanEditor'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { exerciseById } from './exercises'
import type { Plan } from './types'
import { readFileSync } from 'node:fs'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

// jsdom has no PointerEvent; a mouse event carries the same position.
if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: MouseEvent })

const TODAY = '2026-10-12'
const name = (id: string) => exerciseById.get(id)!.name
const BENCH = name('bench-press')
const ROW = name('barbell-row')
const DIPS = name('dips')
const plan: Plan = {
  id: 'p1',
  name: 'PPL',
  hardWeeks: 4,
  blockStartedOn: '2026-10-05',
  days: [
    {
      id: 'a',
      dayIndex: 0,
      name: 'Push',
      exercises: [
        { exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10, supersetNext: true },
        { exerciseId: 'barbell-row', sets: 3, repMin: 6, repMax: 10 },
        { exerciseId: 'dips', sets: 3, repMin: 8, repMax: 12 },
      ],
    },
    { id: 'b', dayIndex: 1, name: 'Pull', exercises: [{ exerciseId: 'lat-pulldown', sets: 3, repMin: 8, repMax: 12 }] },
  ],
}

const order = () => [...document.querySelectorAll('section.session section.exercise')].map((s) => s.getAttribute('aria-label'))

const startPush = async (store = memoryWorkoutStore({ plans: [plan] })) => {
  render(<Workouts store={store} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  fireEvent.click(await screen.findByRole('button', { name: /^Push/ }))
  await screen.findByRole('region', { name: BENCH })
  return store
}

describe('drag to change the order (T-171)', () => {
  it('2. moving an exercise in a plan day saves the new order and leaves its superset', () => {
    const onSave = vi.fn<(p: Plan) => Promise<void>>(async () => {})
    render(<PlanEditor initial={plan} onSave={onSave} onClose={() => {}} />)
    fireEvent.keyDown(screen.getByRole('button', { name: `Move ${BENCH}` }), { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    const saved = onSave.mock.calls[0][0].days[0].exercises
    expect(saved.map((e) => e.exerciseId)).toEqual(['barbell-row', 'bench-press', 'dips'])
    expect(saved.some((e) => e.supersetNext)).toBe(false)
  })

  it('2. dragging with a finger moves the exercise to the row under it', () => {
    const onSave = vi.fn<(p: Plan) => Promise<void>>(async () => {})
    render(<PlanEditor initial={plan} onSave={onSave} onClose={() => {}} />)
    const day = document.querySelector('fieldset.plan-day')!
    const rows = [...day.querySelectorAll<HTMLElement>('[data-reorder-row]')]
    rows.forEach((r, i) => vi.spyOn(r, 'getBoundingClientRect').mockReturnValue({ top: i * 50, bottom: i * 50 + 50 } as DOMRect))
    fireEvent.pointerDown(screen.getByRole('button', { name: `Move ${DIPS}` }), { clientY: 120 })
    fireEvent.pointerMove(window, { clientY: 10 })
    fireEvent.pointerUp(window)
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(onSave.mock.calls[0][0].days[0].exercises.map((e) => e.exerciseId)).toEqual(['dips', 'bench-press', 'barbell-row'])
  })

  it('3. moving an exercise in a workout keeps the order when it is opened again', async () => {
    const store = await startPush()
    expect(order()).toEqual([BENCH, ROW, DIPS])
    fireEvent.keyDown(screen.getByRole('button', { name: `Move ${DIPS}` }), { key: 'ArrowUp' })
    expect(order()).toEqual([BENCH, DIPS, ROW])
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(await screen.findByRole('button', { name: /^Push/ }))
    await screen.findByRole('region', { name: BENCH })
    expect(order()).toEqual([BENCH, DIPS, ROW])
    // The plan itself keeps its order.
    expect((await store.plans())[0].days[0].exercises.map((e) => e.exerciseId)).toEqual(['bench-press', 'barbell-row', 'dips'])
  })

  it('5. History in the plan opens the graph, and Back keeps what was typed', async () => {
    render(<PlanEditor initial={plan} onSave={async () => {}} onClose={() => {}} history={{ store: memoryWorkoutStore(), today: TODAY }} />)
    fireEvent.change(screen.getByLabelText('Day 1 name'), { target: { value: 'Chest day' } })
    fireEvent.click(screen.getByRole('button', { name: `History and graph for ${ROW}` }))
    fireEvent.click(await screen.findByRole('button', { name: '← Back to plan' }))
    expect((screen.getByLabelText('Day 1 name') as HTMLInputElement).value).toBe('Chest day')
  })

  it('6. plan days take turns between two theme colours', () => {
    const css = readFileSync('src/training/training.css', 'utf8')
    expect(css).toMatch(/\.plan-day:nth-of-type\(odd\)[^{]*\{ background: var\(--card\); \}/)
    expect(css).toMatch(/\.plan-day:nth-of-type\(even\)[^{]*\{ background: var\(--tint\); \}/)
  })

  it('7. cards start folded, except the first one with sets still to do', async () => {
    await startPush()
    const open = (n: string) => within(screen.getByRole('region', { name: n })).getByRole('button', { name: n }).getAttribute('aria-expanded')
    expect([open(BENCH), open(ROW), open(DIPS)]).toEqual(['true', 'false', 'false'])
  })

  it('7. tapping a name folds the card to one line, and a second tap opens it', async () => {
    await startPush()
    const card = within(screen.getByRole('region', { name: BENCH }))
    fireEvent.change(card.getByLabelText(`${BENCH} weight (kg)`), { target: { value: '60' } })
    const fold = card.getByRole('button', { name: BENCH })
    fireEvent.click(fold)
    expect(fold.getAttribute('aria-expanded')).toBe('false')
    expect(card.getByText(/0 sets done/)).toBeTruthy()
    expect(card.getByLabelText(`${BENCH} weight (kg)`).closest('[hidden]')).toBeTruthy()
    fireEvent.click(fold)
    expect(card.getByLabelText(`${BENCH} weight (kg)`).closest('[hidden]')).toBeNull()
    expect((card.getByLabelText(`${BENCH} weight (kg)`) as HTMLInputElement).value).toBe('60')
  })
})
