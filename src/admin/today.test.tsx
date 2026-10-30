// @vitest-environment jsdom
// Spec T-042c: the owners' Today page and safety alerts.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Today } from './Today'
import { memoryAdmin, type CoachFile, type SafetyAlert } from './service'

afterEach(cleanup)

const COUNTS = { joinedToday: 3, joinedWeek: 12, activeToday: 40, activeWeek: 95, coachesWaiting: 2, openRequests: 1, openFoodReports: 4, foodsWaiting: 5, databaseMb: 61.2, filesMb: 230 }
const alert = (over: Partial<SafetyAlert>): SafetyAlert => ({
  kind: 'low target', personId: 'asha', person: 'Asha', email: 'asha@example.com', coachId: 'meera', coach: 'Meera', kcal: 1100, weeklyLoss: null, age: 30, parentOk: false, since: '2026-10-28', ...over,
})

describe('owners Today page (T-042c)', () => {
  it('3. shows today’s numbers and space against the free plan', async () => {
    render(<Today service={memoryAdmin({ me: 'dk', level: 'owner', step: 'on', today: COUNTS })} />)
    const today = await screen.findByRole('region', { name: 'Today' })
    expect(await within(today).findByText('40')).toBeTruthy()
    expect(within(today).getByText('61.2 of 500 MB')).toBeTruthy()
    expect(within(today).getByText('230 of 1024 MB')).toBeTruthy()
  })

  it('4. safety alerts say why in plain words; an owner emails the person or pauses the coach with a reason', async () => {
    const coach = { userId: 'meera', email: 'meera@example.com', name: 'Meera', status: 'approved' } as CoachFile
    const service = memoryAdmin({
      me: 'dk',
      level: 'owner',
      step: 'on',
      today: COUNTS,
      coaches: [coach],
      alerts: [
        alert({}),
        alert({ kind: 'fast loss', kcal: null, weeklyLoss: 1.5 }),
        alert({ kind: 'under 18', personId: 'teen', person: 'Teen', email: 'teen@example.com', coachId: null, coach: null, kcal: null, age: 16, since: '2026-10-29' }),
      ],
    })
    render(<Today service={service} />)
    const list = await screen.findByRole('region', { name: 'Safety alerts' })
    const items = await within(list).findAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining('Very low targetMeera set Asha’s target to 1100 calories.Our lowest is 1,200 calories.'),
      expect.stringContaining('Losing fastAsha lost about 1.5% a week for 3 weeks.Safe is up to 1% a week.Their coach is Meera.'),
      expect.stringContaining('Under 18Teen is 16 and joined on 29 Oct 2026.No parent has said yes yet.'),
    ])
    expect(within(items[2]).getByRole('link', { name: 'Email Teen' }).getAttribute('href')).toBe('mailto:teen@example.com')
    expect(within(items[2]).queryByRole('button', { name: /^Pause/ })).toBeNull()
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Pause Meera' }))
    fireEvent.change(within(items[0]).getByLabelText('Reason'), { target: { value: 'Target too low' } })
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Pause coach' }))
    expect((await screen.findByRole('status')).textContent).toBe('Meera is paused.')
    expect(service.log).toEqual([expect.stringContaining('Target too low')])
  })
})
