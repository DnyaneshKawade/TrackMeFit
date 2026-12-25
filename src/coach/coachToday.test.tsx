// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Clients } from './Clients'
import { emptyClient, memoryCoachStore } from './store'
import { memoryChatStore } from './chat'
import { Chat } from './Chat'
import { WeekReview } from './WeekReview'

// Spec T-286: Coach Today and the week review.

afterEach(cleanup)
const TODAY = '2026-10-15'

describe('Coach Today (T-286)', () => {
  it('5. lists who needs a message with one ready, and sends it in one tap', async () => {
    const chat = memoryChatStore('coach')
    const onTrack = { ...emptyClient('l1', 'Asha'), lastFoodOn: TODAY, weighIns: [{ date: TODAY, kg: 60 }] }
    const behind = { ...emptyClient('l2', 'Ravi Kumar'), trainingDays: 3 }
    render(<Clients store={memoryCoachStore({ clients: [onTrack, behind] })} today={TODAY} chat={chat} />)
    const today = await screen.findByRole('region', { name: 'Today' })
    const row = within(today).getByRole('listitem', { name: /^Ravi Kumar: No food logged yet\.$/ })
    expect(within(row).getByText('“Hi Ravi, I missed your food log. Is all okay? Just log today\'s breakfast.”')).toBeTruthy()
    expect(within(today).queryByText('Asha')).toBeNull()
    fireEvent.click(within(row).getByRole('button', { name: 'Send to Ravi' }))
    expect((await within(row).findByRole('status')).textContent).toBe('Sent ✓')
    expect((await chat.list('l2')).map((m) => m.body)).toEqual(["Hi Ravi, I missed your food log. Is all okay? Just log today's breakfast."])
  })
  it('6. a quick reply fills the message box to change or send', async () => {
    render(<Chat store={memoryChatStore('coach')} linkId="l1" name="Asha" suggestions={['Great week, Asha! You stayed on track. Keep going.']} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Great week, Asha! You stayed on track. Keep going.' }))
    expect((screen.getByLabelText('Message to Asha') as HTMLTextAreaElement).value).toBe('Great week, Asha! You stayed on track. Keep going.')
  })
  it('7. the week review shows the tiles with labels a screen reader reads', () => {
    render(<WeekReview client={{ ...emptyClient('l1', 'Asha'), trainingDays: 3 }} />)
    const tiles = within(screen.getByRole('region', { name: 'This week' })).getAllByRole('listitem')
    expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Food days: 0 of 7, days with food logged. Look at this',
      'Calories: –, no food logged. Look at this',
      'Protein: –, no food logged. Look at this',
      'Workouts: 0 of 3, planned workouts done. Look at this',
      'Weight: –, no weigh-in yet. Look at this',
    ])
  })
})
