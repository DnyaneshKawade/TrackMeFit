// @vitest-environment jsdom
// Spec T-159: plans feel made for you. The name and chips on the meal and
// workout plans, "Why this?" on each planned food, and the journey bar.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './log/FoodLog'
import { memoryLogStore } from './log/memoryStore'
import { createSearchIndex } from './food/search'
import { localFinder } from './food/finder'
import { memoryMealPlanStore } from './profile/mealPlanStore'
import type { MealPlan } from './engine/mealPlan'
import { Workouts } from './training/Workouts'
import { memoryWorkoutStore } from './training/memoryStore'
import { JourneyBar } from './JourneyBar'
import { mealChips, owner, trainingChips } from './profile/chips'
import { AppShell } from './App'
import type { AuthService } from './auth/types'
import { memoryProfileStore } from './profile/stores'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const DAY = '2026-10-25'
const macros = { kcal: 260, proteinG: 18, carbG: 30, fatG: 6 }
const PLAN: MealPlan = {
  targets: macros,
  totals: macros,
  meals: [
    { name: 'Breakfast', macros, items: [{ foodId: 'tmf:paneer', name: 'Paneer', grams: 100, weighed: 'raw', macros, reason: 'One of your protein picks.' }] },
    { name: 'Lunch', macros: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }, items: [] },
    { name: 'Snack', macros: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }, items: [] },
    { name: 'Dinner', macros: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }, items: [] },
  ],
  feasibility: { reachableProteinG: 18, feasible: true, message: '', suggestions: [] },
  onTarget: true,
  notes: [],
}
const veg = { dietPref: 'veg' as const, foodRules: [], allergies: [], currentDiet: { counts: {} }, medical: {}, goal: 'lose' as const }

describe('plans feel made for you (T-159)', () => {
  it('1. the meal plan carries the name and chips, and "Why this?" shows the reason', async () => {
    render(
      <FoodLog
        store={memoryLogStore()}
        loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))}
        today={DAY}
        diet={veg}
        mealPlans={memoryMealPlanStore('me', [{ id: '1', plan: PLAN, picks: ['tmf:paneer'], createdAt: DAY, createdBy: 'me' }])}
        userId="me"
        name="Riya Shah"
      />,
    )
    const plan = await screen.findByRole('region', { name: 'Your meal plan' })
    expect(within(plan).getByText('Riya’s meal plan')).toBeTruthy()
    expect(within(within(plan).getByRole('list', { name: 'Made for you' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Lose fat', 'Veg'])
    expect(screen.queryByText('One of your protein picks.')).toBeNull()
    const why = screen.getByRole('button', { name: 'Why Paneer?' })
    fireEvent.click(why)
    expect(why.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('One of your protein picks.')).toBeTruthy()
    fireEvent.click(why)
    expect(screen.queryByText('One of your protein picks.')).toBeNull()
  })

  it('2. workout plans carry the name and chips: days, goal and place', async () => {
    const store = memoryWorkoutStore({
      plans: [{ id: 'p1', name: 'Strong Start', days: [{ id: 'd1', dayIndex: 0, name: 'Day A', exercises: [] }, { id: 'd2', dayIndex: 1, name: 'Day B', exercises: [] }] }],
    })
    render(<Workouts store={store} today={DAY} name="Riya" answers={{ trainingDays: 2, experience: 'beginner', equipment: 'home', goal: 'gain' }} />)
    expect(await screen.findByRole('heading', { name: 'Riya’s plans' })).toBeTruthy()
    const card = screen.getByRole('button', { name: /^Strong Start/ })
    expect(within(card).getByLabelText('Made for you').textContent).toBe('2 daysBuild muscleHome')
    // Without a name, the old words stay.
    expect(owner('')).toBe('Your')
    expect(mealChips({ dietPref: null })).toEqual([])
    expect(trainingChips(1, null)).toEqual(['1 day'])
  })

  it('3. the journey bar marks the step, and a tap shows why', () => {
    render(<JourneyBar journey={{ stage: 1, reason: 'We are learning how much you burn. Keep logging food and weight.' }} />)
    const bar = screen.getByRole('region', { name: 'Your journey' })
    const steps = within(bar).getAllByRole('listitem')
    expect(steps.map((s) => s.textContent)).toEqual(['Start', 'Learning your body', 'Steady progress', 'Goal'])
    expect(steps[1].getAttribute('aria-current')).toBe('step')
    expect(steps[0].className).toBe('done')
    expect(within(bar).queryByText(/learning how much/)).toBeNull()
    fireEvent.click(within(bar).getByRole('button'))
    expect(within(bar).getByText('We are learning how much you burn. Keep logging food and weight.')).toBeTruthy()
  })

  it('4. the app shows the journey bar under the greeting after setup', async () => {
    const account = { id: 'u1', email: 'asha@gmail.com', name: 'Asha', role: 'user' as const }
    const auth = { current: vi.fn().mockResolvedValue(account), onChange: vi.fn().mockReturnValue(() => {}) } as unknown as AuthService
    const done = { fullName: 'Asha', sex: 'female' as const, birthDate: '1995-06-15', heightCm: 160, activity: 'desk' as const, trainingDays: 3, goal: 'lose' as const, onboardedAt: '2026-10-12T10:00:00Z' }
    render(<AppShell auth={auth} profileStoreFor={() => memoryProfileStore(done)} />)
    const bar = await screen.findByRole('region', { name: 'Your journey' })
    expect(within(bar).getByText('Start').getAttribute('aria-current')).toBe('step')
    fireEvent.click(within(bar).getByRole('button'))
    expect(within(bar).getByText('This is your first week. Log food and weight most days.')).toBeTruthy()
  })
})
