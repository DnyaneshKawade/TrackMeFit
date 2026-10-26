// @vitest-environment jsdom
// The "reps left" check in a workout (spec T-082k).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { exerciseById } from './exercises'
import { suggestNext } from './suggestNext'
import type { Plan, Session } from './types'

afterEach(cleanup)

const TODAY = '2026-10-12'
const plan: Plan = {
  id: 'p1',
  name: 'Upper',
  hardWeeks: 4,
  blockStartedOn: '2026-10-05',
  days: [
    {
      id: 'd1',
      dayIndex: 0,
      name: 'Upper A',
      exercises: [
        { exerciseId: 'bench-press', sets: 2, repMin: 6, repMax: 10 },
        { exerciseId: 'db-curl', sets: 2, repMin: 10, repMax: 15 },
      ],
    },
  ],
}
const curl = (id: string, on: string, tag?: 'failure'): Session => ({
  id,
  performedOn: on,
  planDayId: 'd1',
  name: 'Upper A',
  sets: [0, 1].map((i) => ({ id: `${id}-${i}`, exerciseId: 'db-curl', setIndex: i, weightKg: 10, reps: 12, rir: 2, ...(tag && i === 1 ? { tag } : {}) })),
})
const CURL = 'Dumbbell curl'

async function start(sessions: Session[]) {
  render(<Workouts store={memoryWorkoutStore({ plans: [plan], sessions })} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  fireEvent.click(screen.getByRole('button', { name: /^Upper A/ }))
  const card = within(await screen.findByRole('region', { name: CURL }))
  // Cards after the first start folded (T-171); tap the name to open it.
  const name = card.getByRole('button', { name: CURL })
  if (name.getAttribute('aria-expanded') === 'false') fireEvent.click(name)
  return card
}
async function logSet(card: ReturnType<typeof within>, reps: number, left?: number) {
  fireEvent.change(card.getByLabelText(`${CURL} weight (kg)`), { target: { value: '10' } })
  fireEvent.change(card.getByLabelText(`${CURL} reps`), { target: { value: String(reps) } })
  if (left !== undefined) fireEvent.change(card.getByLabelText(`${CURL} reps left`), { target: { value: String(left) } })
  fireEvent.click(card.getByRole('button', { name: 'Log set' }))
}

describe('reps left check (T-082k)', () => {
  it('3. asks for an all-out last set on the curl, then says how good the guess was', async () => {
    // One workout of a one-day plan done, so this is week 2.
    const card = await start([curl('s0', '2026-10-05')])
    expect(card.queryByText(/do as many good reps as you can/)).toBeNull() // not before the last set
    await logSet(card, 12, 2)
    await card.findByText('Set 1: 10 kg × 12 · 2 reps left')
    expect(card.getByText(/Last set: do as many good reps as you can./)).toBeTruthy()
    expect(screen.queryAllByText(/Last set: do as many/)).toHaveLength(1) // not on the bench press
    await logSet(card, 17)
    expect(await card.findByText('You had more left than you thought. Try a little closer to failure.')).toBeTruthy()
    expect(card.getAllByRole('listitem').map((li) => li.textContent)).toContain('Set 2: 10 kg × 17 · 0 reps left · to failure✎✕')
  })

  it('4. not again once done in this block', async () => {
    const card = await start([curl('s0', '2026-10-05'), curl('s1', '2026-10-09', 'failure')])
    await logSet(card, 12, 2)
    await card.findByText('Set 1: 10 kg × 12 · 2 reps left')
    expect(card.queryByText(/do as many good reps as you can/)).toBeNull()
  })

  it('5. next time, the all-out set does not count as going too close to failure', () => {
    const s = curl('s1', '2026-10-09', 'failure')
    s.sets[1] = { ...s.sets[1], rir: 0 }
    expect(suggestNext([s], exerciseById.get('db-curl')!, [10, 15], 2, TODAY)?.why).toBe('Same weight; aim for one more rep.')
  })
})
