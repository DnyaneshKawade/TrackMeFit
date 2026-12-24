// @vitest-environment jsdom
// Diet extras on the Food tab (spec T-047).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog, type StepOffer } from '../log/FoodLog'
import { memoryLogStore } from '../log/memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { STUCK_CHECKS } from '../engine/steps'
import { memoryTargetStore } from './stores'
import { TargetsForm } from './TargetsForm'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// 2026-10-26 is a Monday.
const MON = '2026-10-26'
const TUE = '2026-10-27'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const mine = { id: 't', startsOn: '2026-10-01', kcal: 2000, proteinG: 120, carbG: 220, fatG: 60, source: 'manual' as const, setBy: 'me', trainingDays: [0, 2, 4] }

describe('diet extras (T-047)', () => {
  it('6. turns on "more on training days" with the days picked', async () => {
    const onSave = vi.fn(async () => {})
    render(<TargetsForm initial={{ kcal: 2000, proteinG: 120, carbG: 220, fatG: 60 }} onSave={onSave} onCancel={() => {}} />)
    fireEvent.click(screen.getByLabelText('Eat more on training days'))
    const days = within(screen.getByRole('group', { name: 'Training days' }))
    fireEvent.click(days.getByRole('button', { name: 'Fri' }))
    fireEvent.click(days.getByRole('button', { name: 'Mon' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save targets' }))
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledWith({ kcal: 2000, proteinG: 120, carbG: 220, fatG: 60, trainingDays: [0, 4] }))
  })

  it('7. the Food tab shows the training-day and rest-day targets, with a reason', async () => {
    const targets = memoryTargetStore('me', [mine])
    const { unmount } = render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} targets={targets} userId="me" diet={{ dietPref: null, foodRules: [], allergies: [], sex: 'male' }} today={MON} />)
    expect(await screen.findByText(/ of 2,200 eaten$/)).toBeTruthy()
    expect(screen.getByText('Training day: 200 more calories, from carbs. Your week adds up the same.')).toBeTruthy()
    unmount()
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} targets={targets} userId="me" diet={{ dietPref: null, foodRules: [], allergies: [], sex: 'male' }} today={TUE} />)
    expect(await screen.findByText(/ of 1,850 eaten$/)).toBeTruthy()
  })

  it('8. stuck: "Stop the diet" saves it as their own target, keeping training days', async () => {
    const targets = memoryTargetStore('me', [{ ...mine, kcal: 1500, source: 'suggested' }])
    const offer: StepOffer = {
      values: { kcal: 1500, proteinG: 120, carbG: 120, fatG: 50 },
      message: 'Your weight has not moved much in 2 weeks. You are at the lowest safe calories.',
      hold: true,
      checks: STUCK_CHECKS,
      stallChoices: [
        { kind: 'ease', values: { kcal: 1650, proteinG: 120, carbG: 158, fatG: 50 }, reason: 'Eat 1,650 calories a day. You lose slower, but it is easier.' },
        { kind: 'end', values: { kcal: 2000, proteinG: 120, carbG: 245, fatG: 50 }, reason: 'Stop the diet. Eat 2,000 calories a day to keep your new weight.' },
      ],
    }
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} targets={targets} userId="me" nextStep={vi.fn(async () => offer)} today={TUE} />)
    const card = await screen.findByRole('status', { name: 'Weight not moving' })
    expect(within(card).getByText(/Eat 1,650 calories a day/)).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Stop the diet' }))
    await vi.waitFor(async () => expect(await targets.forDate(TUE)).toMatchObject({ kcal: 2000, source: 'manual', startsOn: TUE, trainingDays: [0, 2, 4] }))
  })
})
