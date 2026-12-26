// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Clients } from './Clients'
import { emptyClient, memoryCoachStore } from './store'
import type { ClientStores } from './ClientView'
import { ClientMealPlan } from './ClientMealPlan'
import { memoryLogStore } from '../log/memoryStore'
import { memoryTargetStore } from '../targets/stores'
import { memoryProgressStore } from '../progress/stores'
import { memoryPhotoStore } from '../progress/photoStore'
import { memoryWorkoutStore } from '../training/memoryStore'
import { memoryExerciseStore } from '../training/exerciseStore'
import { memoryCheckInStore } from './checkIns'
import { memoryProfileStore } from '../profile/stores'
import { setCustomExercises } from '../training/exercises'
import { buildMealPlan } from '../engine/mealPlan'
import { PROTEIN_PICKS, planFoodsFor } from '../profile/planFoods'
import { memoryMealPlanStore } from '../profile/mealPlanStore'
import { excludedTags } from '../profile/dietRules'
import type { DietTarget } from '../targets/types'
import type { ProfileInfo } from '../profile/types'

// Spec T-295: starting plan screens, and the meal plan following new targets.

afterEach(() => {
  cleanup()
  setCustomExercises([])
})

const TODAY = '2026-12-26'
const COACH = 'coach-1'
const ANSWERS: Partial<ProfileInfo> = {
  fullName: 'Asha Rao', sex: 'female', birthDate: '1994-05-01', heightCm: 160, activity: 'desk',
  trainingDays: 3, experience: 'beginner', equipment: 'gym', goal: 'lose', goalRate: -0.005, dietPref: 'veg',
  onboardedAt: '2026-12-20T00:00:00Z',
}

async function setup(answers: Partial<ProfileInfo>) {
  const all: ClientStores = {
    log: memoryLogStore(),
    targets: memoryTargetStore('client-l1', []),
    progress: memoryProgressStore([{ date: TODAY, kg: 70 }]),
    photos: memoryPhotoStore([]),
    workouts: memoryWorkoutStore({}),
    exercises: memoryExerciseStore(),
    checkIns: memoryCheckInStore([], TODAY),
    profile: memoryProfileStore(answers),
  }
  render(<Clients store={memoryCoachStore({ clients: [emptyClient('l1', 'Asha Rao')] })} storesFor={() => all} coachId={COACH} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open Asha Rao' }))
  return all
}

describe('starting plan screen (T-295)', () => {
  it('6. a new client gets targets and a plan in one tap', async () => {
    const all = await setup(ANSWERS)
    const kit = await screen.findByRole('region', { name: 'Starting plan' })
    expect(within(kit).getByText(/days a week$/)).toBeTruthy()
    fireEvent.click(within(kit).getByRole('button', { name: 'Start this plan' }))
    expect(await screen.findByText('Asha’s starting plan is set. Asha sees it today.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Starting plan' })).toBeNull()
    expect((await all.targets.forDate(TODAY))!.kcal).toBeGreaterThanOrEqual(1200)
    expect(await all.workouts.plans()).toHaveLength(1)
  })

  it('7. a heart condition needs the coach to confirm a doctor’s OK first', async () => {
    await setup({ ...ANSWERS, medical: { heart: true } })
    const kit = await screen.findByRole('region', { name: 'Starting plan' })
    const start = within(kit).getByRole('button', { name: 'Start this plan' }) as HTMLButtonElement
    expect(start.disabled).toBe(true)
    fireEvent.click(within(kit).getByRole('checkbox', { name: /doctor’s OK/ }))
    expect(start.disabled).toBe(false)
  })

  it('8. missing answers are named', async () => {
    await setup({ ...ANSWERS, heightCm: null })
    expect(await screen.findByText('Asha hasn’t given their height yet. Set targets and a plan below.')).toBeTruthy()
  })
})

describe('meal plan follows new targets (T-295)', () => {
  it('9. after targets change, one tap fits the same foods to them', async () => {
    const old: DietTarget = { id: 't0', kcal: 2000, proteinG: 110, fatG: 60, carbG: 250, startsOn: '2026-12-01', source: 'manual', setBy: COACH }
    const now: DietTarget = { ...old, id: 't1', kcal: 1800, proteinG: 120, carbG: 210, startsOn: TODAY }
    const picks = PROTEIN_PICKS.filter((p) => ['paneer', 'dal'].includes(p.key)).flatMap((p) => p.foods)
    const plan = buildMealPlan({ targets: old, weightKg: 70, base: [], picks, foods: planFoodsFor(excludedTags('veg')) })
    const mealPlans = memoryMealPlanStore(COACH, [{ id: 'p0', plan, picks, createdAt: '2026-12-01T08:00:00Z', createdBy: COACH }])
    render(<ClientMealPlan mealPlans={mealPlans} profile={memoryProfileStore({ dietPref: 'veg' })} progress={memoryProgressStore([])} target={now} coachId={COACH} first="Asha" />)
    const note = await screen.findByRole('note', { name: 'Meal plan is out of date' })
    fireEvent.click(within(note).getByRole('button', { name: 'Fit to new targets' }))
    await waitFor(() => expect(screen.queryByRole('note', { name: 'Meal plan is out of date' })).toBeNull())
    const latest = (await mealPlans.latest())!
    expect(latest.plan.targets.kcal).toBe(1800)
    expect(Math.abs(latest.plan.totals.kcal - 1800)).toBeLessThanOrEqual(150)
    expect(latest.plan.meals.flatMap((m) => m.items.map((i) => i.foodId))).toEqual(plan.meals.flatMap((m) => m.items.map((i) => i.foodId)))
  })
})
