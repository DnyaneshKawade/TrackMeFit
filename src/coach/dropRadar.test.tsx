// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Clients } from './Clients'
import { emptyClient, memoryCoachStore, type ClientRow } from './store'
import { memoryChatStore } from './chat'
import { shiftDate } from '../log/types'

// Spec T-294: the drop-off radar on the Clients tab.

afterEach(cleanup)
const TODAY = '2026-12-26'
const steady = { lastFoodOn: TODAY, foodDays: 6, workouts: 3, trainingDays: 3, lastWorkoutOn: TODAY, weighIns: [{ date: TODAY, kg: 70 }] }
const asha: ClientRow = { ...emptyClient('l1', 'Asha Rao'), ...steady, foodDays: 2 }
const ravi: ClientRow = { ...emptyClient('l2', 'Ravi Kumar'), ...steady }

describe('drop-off radar screen (T-294)', () => {
  it('6. lists a client logging far below their usual, and sends the kind message in one tap', async () => {
    const chat = memoryChatStore('coach-1')
    const store = memoryCoachStore({
      clients: [asha, ravi],
      activity: {
        [asha.clientId]: { coachedSince: shiftDate(TODAY, -60), foodWeeks: [2, 6, 6, 6], workoutWeeks: [3, 3, 3, 3], lastCheckIn: shiftDate(TODAY, -5) },
        [ravi.clientId]: { coachedSince: shiftDate(TODAY, -60), foodWeeks: [6, 6, 6, 6], workoutWeeks: [3, 3, 3, 3], lastCheckIn: shiftDate(TODAY, -5) },
      },
    })
    render(<Clients store={store} today={TODAY} chat={chat} />)
    const radar = await screen.findByRole('region', { name: 'Might stop soon' })
    const items = within(radar).getAllByRole('listitem', { name: /Rao|Kumar/ })
    expect(items.map((li) => li.getAttribute('aria-label'))).toEqual(['Asha Rao'])
    expect(within(items[0]).getByText('Drifting')).toBeTruthy()
    expect(within(items[0]).getByText('Food logged on 2 days this week. Usually about 6.')).toBeTruthy()
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Send to Asha' }))
    expect(await within(items[0]).findByText('Sent ✓')).toBeTruthy()
    expect((await chat.list('l1')).map((m) => m.body)).toEqual(["Hi Asha, this week looked busier. What got in the way? Let's pick one easy step."])
  })

  it('7. shows nothing when every client is on their usual track', async () => {
    const store = memoryCoachStore({
      clients: [ravi],
      activity: { [ravi.clientId]: { coachedSince: shiftDate(TODAY, -60), foodWeeks: [6, 6, 6, 6], workoutWeeks: [3, 3, 3, 3], lastCheckIn: shiftDate(TODAY, -5) } },
    })
    render(<Clients store={store} today={TODAY} />)
    await screen.findByRole('region', { name: 'Your clients' })
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByRole('region', { name: 'Might stop soon' })).toBeNull()
  })
})
