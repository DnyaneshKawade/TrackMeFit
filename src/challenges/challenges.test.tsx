// @vitest-environment jsdom
// Spec T-216: challenges on the Progress tab.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Progress } from '../progress/Progress'
import { memoryProgressStore } from '../progress/stores'
import { memoryLogStore } from '../log/memoryStore'
import { memoryChallengeStore, type FriendChallenge } from './store'
import { setFeatures, ALL_ON } from '../features'
import type { NewLogEntry } from '../log/types'

afterEach(() => {
  cleanup()
  setFeatures(ALL_ON)
})

const TODAY = '2026-12-10'
const meal = (loggedOn: string): NewLogEntry => ({ loggedOn, meal: 'lunch', foodId: 'x', foodName: 'Dal', grams: 100, kcal: 120, proteinG: 7, carbG: 18, fatG: 2 })
const asha: FriendChallenge = { friendId: 'a', name: 'Asha', challengeId: 'food-21', startedOn: '2026-12-01', endsOn: '2026-12-30', target: 21, done: 9, state: 'going' }
const show = async (store = memoryChallengeStore(), entries: NewLogEntry[] = []) => {
  const log = memoryLogStore()
  for (const e of entries) await log.add(e)
  render(<Progress store={memoryProgressStore()} goal="lose" today={TODAY} log={log} challenges={store} />)
  return screen.findByRole('region', { name: 'Challenges' })
}

describe('challenges (T-216)', () => {
  it('8. with none joined, a short line explains, and Join one lists every challenge', async () => {
    const box = await show()
    expect(within(box).getByText('A challenge gives you a small goal for the next few weeks. Friends can join too.')).toBeTruthy()
    fireEvent.click(within(box).getByRole('button', { name: '+ Join one' }))
    const pick = within(box).getByRole('group', { name: 'Pick a challenge' })
    expect(within(pick).getAllByRole('button', { name: /^Join / })).toHaveLength(5)
  })

  it('9. joining starts today, and progress counts days already logged since then', async () => {
    const store = memoryChallengeStore()
    const box = await show(store, [meal('2026-12-09'), meal(TODAY)])
    fireEvent.click(within(box).getByRole('button', { name: '+ Join one' }))
    fireEvent.click(within(box).getByRole('button', { name: 'Join One week of food' }))
    const bar = await within(box).findByRole('progressbar', { name: 'One week of food progress' })
    await waitFor(() => expect(bar.getAttribute('aria-valuenow')).toBe('1'))
    expect(box.textContent).toContain('1 of 7. 6 days left.')
    expect((await store.mine())[0]).toMatchObject({ challengeId: 'food-7', startedOn: TODAY, endsOn: '2026-12-16', done: 1 })
  })

  it('10. a won challenge shows a trophy and is saved as won', async () => {
    const store = memoryChallengeStore([{ challengeId: 'food-7', startedOn: '2026-12-04', endsOn: '2026-12-10', target: 7, done: 3, state: 'going' }])
    const days = ['04', '05', '06', '07', '08', '09', '10'].map((d) => meal(`2026-12-${d}`))
    const box = await show(store, days)
    expect(await within(box).findByText('Done: 7 of 7. Well done!')).toBeTruthy()
    expect((await store.mine())[0].state).toBe('won')
  })

  it('11. friends doing the same one show under it; others can be joined with one tap', async () => {
    const store = memoryChallengeStore([{ challengeId: 'weigh-8', startedOn: '2026-12-01', endsOn: '2026-12-30', target: 8, done: 0, state: 'going' }], [
      asha,
      { ...asha, challengeId: 'weigh-8', name: 'Ravi', done: 3, target: 8 },
    ])
    const box = await show(store)
    expect(await within(box).findByText('Also doing it: Ravi 3/8')).toBeTruthy()
    expect(within(box).getByText(/Asha is doing “Log food 21 days”/)).toBeTruthy()
    fireEvent.click(within(box).getByRole('button', { name: 'Join Log food 21 days too' }))
    await waitFor(async () => expect((await store.mine()).map((j) => j.challengeId).sort()).toEqual(['food-21', 'weigh-8']))
  })

  it('12. leaving removes it', async () => {
    const store = memoryChallengeStore([{ challengeId: 'weigh-8', startedOn: '2026-12-01', endsOn: '2026-12-30', target: 8, done: 0, state: 'going' }])
    const box = await show(store)
    fireEvent.click(await within(box).findByRole('button', { name: 'Leave Weigh in 8 times' }))
    await waitFor(() => expect(within(box).queryByRole('progressbar')).toBeNull())
    expect(await store.mine()).toEqual([])
  })

  it('13. with the challenges switch off, the section is hidden', async () => {
    setFeatures({ ...ALL_ON, challenges: false })
    render(<Progress store={memoryProgressStore()} goal="lose" today={TODAY} challenges={memoryChallengeStore()} />)
    await screen.findByRole('heading', { name: 'Progress' })
    expect(screen.queryByRole('region', { name: 'Challenges' })).toBeNull()
  })
})
