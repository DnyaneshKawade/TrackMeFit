// @vitest-environment jsdom
// Spec T-284: Workouts and Progress follow the template layout.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { Workouts } from './training/Workouts'
import { memoryWorkoutStore } from './training/memoryStore'
import { DietStats } from './progress/DietStats'
import { memoryLogStore } from './log/memoryStore'
import { memoryTargetStore } from './targets/stores'
import { shiftDate, type LogEntry } from './log/types'

afterEach(cleanup)

describe('template layout (T-284)', () => {
  it('4. Workouts shows the Today tile and two number tiles', async () => {
    const store = memoryWorkoutStore()
    await store.savePlan({ id: 'p1', name: 'Strong Start', days: [{ id: 'd1', dayIndex: 0, name: 'Push', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] }] })
    render(<Workouts store={store} today="2026-12-24" />)
    const hero = within(await screen.findByRole('region', { name: 'Today' }))
    expect(await hero.findByText('Push')).toBeTruthy()
    expect(hero.getByRole('button', { name: 'Start a workout' }).textContent).toBe('Start')
    expect((await screen.findByRole('status', { name: 'This week' })).textContent).toBe('This week0 of 1workouts done')
    expect(screen.getByRole('status', { name: 'Plan week' }).textContent).toMatch(/^Plan week\d of 4Strong Start$/)
  })

  it('5. Progress shows calorie and protein tiles when food is logged', async () => {
    const today = '2026-10-13'
    const e = (daysAgo: number, proteinG: number): LogEntry => ({ id: String(daysAgo), loggedOn: shiftDate(today, -daysAgo), meal: 'lunch', foodId: 'tmf:dish:dal', foodName: 'Dal', grams: 200, kcal: 1800, proteinG, carbG: 200, fatG: 50 })
    const target = { id: 't', startsOn: '2026-09-01', kcal: 2000, proteinG: 100, carbG: 250, fatG: 60, source: 'manual' as const, setBy: 'me' }
    render(<DietStats log={memoryLogStore([e(1, 95), e(2, 50)])} targets={memoryTargetStore('me', [target])} today={today} />)
    expect((await screen.findByRole('status', { name: 'Average calories' })).textContent).toBe('Average calories1,800per day, last 7 days')
    expect(screen.getByRole('status', { name: 'Protein days' }).textContent).toBe('Protein days1 of 2hit the target')
  })
})

describe('more pages like the template (T-284)', () => {
  it('6. ready-made plans show days, place and who as chips', async () => {
    const { readyChips } = await import('./training/readyPlans')
    expect(readyChips({ days: [1, 2, 3], kit: 'gym', levels: ['beginner'] })).toEqual(['3 days', 'Gym', 'New to it'])
    expect(readyChips({ days: [1, 2], kit: 'none', levels: ['beginner', 'advanced'] })).toEqual(['2 days', 'Anywhere'])
  })

  it('7. a sub page hides the top bar while it is open', async () => {
    const { useSubPage } = await import('./ui/fullScreen')
    const { renderHook } = await import('@testing-library/react')
    const h = renderHook(({ on }) => useSubPage(on), { initialProps: { on: true } })
    expect(document.documentElement.classList.contains('sub-page')).toBe(true)
    h.rerender({ on: false })
    expect(document.documentElement.classList.contains('sub-page')).toBe(false)
  })
})
