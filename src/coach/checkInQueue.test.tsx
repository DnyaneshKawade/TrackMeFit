// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Clients } from './Clients'
import { emptyClient, memoryCoachStore, type ClientRow } from './store'
import type { ClientStores } from './ClientView'
import { memoryLogStore } from '../log/memoryStore'
import { memoryTargetStore } from '../targets/stores'
import { memoryProgressStore } from '../progress/stores'
import { memoryPhotoStore } from '../progress/photoStore'
import { memoryWorkoutStore } from '../training/memoryStore'
import { memoryExerciseStore } from '../training/exerciseStore'
import { memoryCheckInStore, type CheckIn } from './checkIns'
import { shiftDate } from '../log/types'

// Spec T-293: drafted check-in replies and the review queue.

afterEach(cleanup)
const TODAY = '2026-12-26'
const flat = Array.from({ length: 21 }, (_, i) => ({ date: shiftDate(TODAY, -i), kg: 70 }))
const check = (id: string): CheckIn => ({ id, weekStart: '2026-12-21', energy: 4, sleep: 4, mood: 4, diet: 4, training: 4, hunger: 4, note: '', ask: '', reply: null, repliedOn: null })

const asha: ClientRow = {
  ...emptyClient('l1', 'Asha Rao'),
  goal: 'lose',
  trainingDays: 3,
  lastFoodOn: TODAY,
  foodDays: 6,
  avgKcal: 1780,
  avgProteinG: 105,
  targetKcal: 1800,
  targetProteinG: 115,
  weighIns: flat,
  workouts: 3,
  lastWorkoutOn: TODAY,
}
const ravi = emptyClient('l2', 'Ravi Kumar')

function setup() {
  const stores = new Map<string, ClientStores>()
  for (const [c, kg] of [[asha, 70], [ravi, 80]] as const) {
    stores.set(c.clientId, {
      log: memoryLogStore(),
      targets: memoryTargetStore(c.clientId, c === asha ? [{ id: 't1', startsOn: '2026-12-01', kcal: 1800, proteinG: 115, carbG: 200, fatG: 60, source: 'manual', setBy: c.clientId }] : []),
      progress: memoryProgressStore(c === asha ? flat : [{ date: TODAY, kg }]),
      photos: memoryPhotoStore([]),
      workouts: memoryWorkoutStore({}),
      exercises: memoryExerciseStore(),
      checkIns: memoryCheckInStore([check(`ci-${c.linkId}`)], TODAY),
    })
  }
  const store = memoryCoachStore({ clients: [asha, ravi], openCheckIns: [asha.clientId, ravi.clientId] })
  render(<Clients store={store} storesFor={(id) => stores.get(id)!} coachId="coach-1" today={TODAY} />)
  return stores
}

describe('check-in review queue (T-293)', () => {
  it('7. the coach goes client by client: each reply is drafted, and a suggested change is saved with it', async () => {
    const stores = setup()
    const queue = await screen.findByRole('region', { name: 'Check-ins to answer' })
    expect(within(queue).getByText('2')).toBeTruthy()
    // Ravi needs the coach most, so he comes first. He has no target, so no change.
    fireEvent.click(within(queue).getByRole('button', { name: 'Start with Ravi' }))
    const raviBox = (await screen.findByLabelText('Reply to Ravi')) as HTMLTextAreaElement
    expect(raviBox.value).toMatch(/^Hi Ravi, well done/)
    expect(screen.getByRole('note', { name: 'Drafted reply' }).textContent).toContain('No target change this week.')
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Next check-in: Asha' }))

    const box = (await screen.findByLabelText('Reply to Asha')) as HTMLTextAreaElement
    expect(box.value).toContain('Hi Asha, well done: you logged food on 6 of 7 days.')
    expect(box.value).toContain('eat 1,700 calories a day')
    const note = screen.getByRole('note', { name: 'Drafted reply' })
    expect(within(note).getByText('Suggested change: Calories 1,800 → 1,700')).toBeTruthy()
    expect(within(note).getByText('Weight is flat. Calories were on target on 6 of 7 days.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }))
    expect((await screen.findByText(/^Reply sent\. New targets saved/)).textContent).toContain('Calories 1,800 → 1,700')
    const t = await stores.get(asha.clientId)!.targets.forDate(TODAY)
    expect([t?.kcal, t?.proteinG, t?.carbG, t?.fatG]).toEqual([1700, 115, 185, 56])
    const sent = await stores.get(asha.clientId)!.checkIns.list()
    expect(sent[0].reply).toContain('eat 1,700 calories a day')
  })

  it('8. the coach can change the draft and send without the target change', async () => {
    const stores = setup()
    fireEvent.click(await screen.findByRole('button', { name: 'Open Asha Rao' }))
    const box = await screen.findByLabelText('Reply to Asha')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Save this change when I send' }))
    fireEvent.change(box, { target: { value: 'Great week, Asha. Same plan.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }))
    // Ravi's check-in still waits, so the next one is offered.
    expect((await screen.findByText(/^Reply sent\./)).textContent).toBe('Reply sent. Next check-in: Ravi')
    expect((await stores.get(asha.clientId)!.targets.forDate(TODAY))?.kcal).toBe(1800)
    expect((await stores.get(asha.clientId)!.checkIns.list())[0].reply).toBe('Great week, Asha. Same plan.')
  })
})
