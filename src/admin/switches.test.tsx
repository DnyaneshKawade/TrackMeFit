// @vitest-environment jsdom
// Spec T-042c5: switches and a banner.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Today } from './Today'
import { memoryAdmin } from './service'
import { SignIn } from '../auth/SignIn'
import { AppShell } from '../App'
import type { AuthService } from '../auth/types'
import { AddFood } from '../log/AddFood'
import { localFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'

afterEach(cleanup)

const auth = (over: Partial<AuthService> = {}): AuthService => ({
  signUp: vi.fn().mockResolvedValue({ needsEmailConfirm: true }),
  signIn: vi.fn().mockResolvedValue(undefined),
  signInWithGoogle: vi.fn().mockResolvedValue(undefined),
  chooseRole: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  current: vi.fn().mockResolvedValue(null),
  onChange: vi.fn().mockReturnValue(() => {}),
  ...over,
})

describe('switches and banner (T-042c5)', () => {
  it('4. owners turn switches off and set a banner, each with a reason', async () => {
    const service = memoryAdmin({ me: 'dk', level: 'owner', step: 'on', today: { joinedToday: 0, joinedWeek: 0, activeToday: 0, activeWeek: 0, coachesWaiting: 0, openRequests: 0, openFoodReports: 0, foodsWaiting: 0, databaseMb: 1, filesMb: 0 } })
    render(<Today service={service} />)
    const panel = await screen.findByRole('region', { name: 'Switches' })
    expect(within(panel).getByText(/New sign-ups:/).textContent).toBe('New sign-ups: On Turn off')
    fireEvent.click(within(panel).getAllByRole('button', { name: 'Turn off' })[0])
    fireEvent.change(within(panel).getByLabelText('Reason'), { target: { value: 'Spam sign-ups' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('status')).textContent).toBe('New sign-ups off.')
    fireEvent.change(within(panel).getByLabelText('Banner for everyone'), { target: { value: 'Logging is slow today.' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Save banner' }))
    fireEvent.change(within(panel).getByLabelText('Reason'), { target: { value: 'Server issue' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('status')).textContent).toBe('Banner saved.')
    expect(service.log).toEqual(['set switch new sign-ups false Spam sign-ups', 'set banner Logging is slow today. Server issue'])
  })

  it('T-187. owners turn any feature off with a reason; each feature says what it does', async () => {
    const service = memoryAdmin({ me: 'dk', level: 'owner', step: 'on', today: { joinedToday: 0, joinedWeek: 0, activeToday: 0, activeWeek: 0, coachesWaiting: 0, openRequests: 0, openFoodReports: 0, foodsWaiting: 0, databaseMb: 1, filesMb: 0 } })
    render(<Today service={service} />)
    const panel = await screen.findByRole('region', { name: 'Switches' })
    expect(within(panel).getByText(/^Friends:/).textContent).toBe('Friends: On Turn off')
    expect(within(panel).getByText('Follow friends and see their workouts.')).toBeTruthy()
    fireEvent.click(within(within(panel).getByText(/^Download my report:/)).getByRole('button', { name: 'Turn off' }))
    expect(within(panel).getByText('Turn download my report off?')).toBeTruthy()
    fireEvent.change(within(panel).getByLabelText('Reason'), { target: { value: 'Numbers look wrong' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('status')).textContent).toBe('Download my report off.')
    expect(within(panel).getByText(/^Download my report:/).textContent).toBe('Download my report: Off Turn on')
    expect(service.log).toEqual(['set switch feature:download my report false Numbers look wrong'])
    expect((await service.switches()).features['download my report']).toBe(false)
  })

  it('5. with sign-ups paused, Create account says so; the banner shows before and after signing in', async () => {
    const a = auth({ notice: async () => ({ signUpsOpen: false, banner: 'Logging is slow today.' }) })
    render(<SignIn auth={a} switches={{ signUpsOpen: false, banner: 'Logging is slow today.' }} />)
    expect(screen.getByRole('note').textContent).toBe('Logging is slow today.')
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }))
    expect(screen.getByText('New sign-ups are paused for now. Please try again later.')).toBeTruthy()
    expect((screen.getAllByRole('button', { name: 'Create account' }).find((b) => b.getAttribute('type') === 'submit') as HTMLButtonElement).disabled).toBe(true)
    cleanup()
    render(<AppShell auth={auth({ notice: a.notice, current: vi.fn().mockResolvedValue({ id: 'u1', email: 'asha@example.com', name: 'Asha', role: 'user' }) })} />)
    expect((await screen.findAllByRole('note')).some((n) => n.textContent === 'Logging is slow today.')).toBe(true)
  })

  it('6. with food sharing paused, sharing says so', async () => {
    render(
      <AddFood
        meal="lunch"
        date="2026-10-30"
        index={localFinder(createSearchIndex([]))}
        recent={[]}
        myFoods={[{ id: 'custom:1', name: 'Poha', source: 'user', state: 'cooked', per100g: { kcal: 150, proteinG: 4, carbG: 25, fatG: 4 }, portions: [] }]}
        onAdd={async () => {}}
        onCreate={async (f) => ({ ...f, id: 'custom:2', source: 'user' })}
        onRemoveFood={async () => {}}
        onShareFood={async () => {
          throw new Error('food sharing is paused')
        }}
        onClose={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'My foods' }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Share Poha' })))
    expect(screen.getByRole('alert').textContent).toBe('Sharing is paused for now. Please try again later.')
  })
})
