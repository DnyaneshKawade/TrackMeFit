// @vitest-environment jsdom
// Screen reader and keyboard checks on the main screens (spec T-055).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { a11yProblems } from './test/axe'
import { SignIn } from './auth/SignIn'
import type { AuthService } from './auth/types'
import { FoodLog } from './log/FoodLog'
import { memoryLogStore } from './log/memoryStore'
import { createSearchIndex } from './food/search'
import { localFinder } from './food/finder'
import type { Food } from './food/types'
import { Workouts } from './training/Workouts'
import { memoryWorkoutStore } from './training/memoryStore'
import { PlanEditor } from './training/PlanEditor'
import { Account } from './account/Account'
import { memoryDataStore } from './account/data'

afterEach(cleanup)

const auth = (): AuthService => ({
  signUp: vi.fn().mockResolvedValue({ needsEmailConfirm: true }),
  signIn: vi.fn().mockResolvedValue(undefined),
  signInWithGoogle: vi.fn().mockResolvedValue(undefined),
  chooseRole: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  current: vi.fn().mockResolvedValue(null),
  onChange: vi.fn().mockReturnValue(() => {}),
})

const dal: Food = {
  id: 'tmf:dish:dal-tadka',
  name: 'Dal tadka',
  aliases: [],
  state: 'cooked',
  per100g: { kcal: 120, proteinG: 6, carbG: 15, fatG: 4 },
  portions: [{ label: '1 katori (150 g)', grams: 150 }],
  source: 'trackMeFit',
}
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([dal])))

describe('screen reader checks (T-055)', () => {
  it('1. sign in and create account', async () => {
    render(<SignIn auth={auth()} />)
    expect(await a11yProblems()).toEqual([])
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }))
    expect(await a11yProblems()).toEqual([])
  })

  it('2. today’s food log, the add food search and the amount screen', async () => {
    render(<FoodLog store={memoryLogStore()} loadFoods={loadFoods} today="2026-10-12" />)
    const lunch = await screen.findByRole('region', { name: 'Lunch' })
    expect(await a11yProblems()).toEqual([])
    fireEvent.click(within(lunch).getByRole('button', { name: /^Add food to/ }))
    fireEvent.change(await screen.findByLabelText('Search foods'), { target: { value: 'dal' } })
    await screen.findByRole('button', { name: /Dal tadka/ })
    expect(await a11yProblems()).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: /Dal tadka/ }))
    await screen.findByRole('button', { name: 'Add to Lunch' })
    expect(await a11yProblems()).toEqual([])
  })

  it('3. workouts and the plan editor', async () => {
    render(<Workouts store={memoryWorkoutStore()} today="2026-10-12" />)
    await screen.findAllByRole('button')
    expect(await a11yProblems()).toEqual([])
    cleanup()
    render(
      <PlanEditor
        initial={{ name: 'Push Pull', days: [{ dayIndex: 0, name: 'Push', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] }] }}
        onSave={async () => {}}
        onClose={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Copy day' }))
    expect(await a11yProblems()).toEqual([])
  })

  it('4. the Me page', async () => {
    render(<Account store={memoryDataStore()} onBack={() => {}} onDeleted={() => {}} save={() => {}} />)
    expect(await a11yProblems()).toEqual([])
  })

  it('5. the check itself finds a button with no name and a box with no label', async () => {
    render(<div><button /><input /></div>)
    const found = await a11yProblems()
    expect(found.some((f) => f.startsWith('button-name'))).toBe(true)
    expect(found.some((f) => f.startsWith('label'))).toBe(true)
  })
})
