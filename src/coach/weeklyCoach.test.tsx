// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { WeeklyCoach } from './WeeklyCoach'
import { memoryCheckInStore, type CheckIn } from './checkIns'
import type { LogEntry } from '../log/types'

afterEach(cleanup)

const TODAY = '2026-12-23' // a Wednesday; the week starts 21 Dec
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const score = (q: string, n: number) => fireEvent.click(within(screen.getByRole('group', { name: q })).getByRole('button', { name: String(n) }))
const QS = ['Energy', 'Sleep', 'Mood', 'Sticking to your food plan', 'Training', 'Feeling full']
const meal = (loggedOn: string) => ({ loggedOn }) as LogEntry
const data = (over: object = {}) => async () => ({
  weighIns: [],
  food: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'].map(meal),
  workouts: [],
  goal: 'lose' as const,
  plannedDays: null,
  ...over,
})
const sent = (over: Partial<CheckIn> = {}): CheckIn => ({
  id: 'c1', weekStart: '2026-12-21', energy: 4, sleep: 4, mood: 4, diet: 4, training: 4, hunger: 4, note: '', ask: '', reply: null, repliedOn: null, ...over,
})

describe('weekly check and coach (T-230)', () => {
  it('1. without a coach: six scores, no coach question, then one change with a habit and Why', async () => {
    const checkIns = memoryCheckInStore([], TODAY)
    render(<WeeklyCoach store={checkIns} load={data()} today={TODAY} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    await screen.findByRole('region', { name: 'Weekly check' })
    expect(screen.queryByLabelText('Anything you need from your coach?')).toBeNull()
    click('Save my week')
    expect((await screen.findByRole('alert')).textContent).toMatch(/feeling full/)
    for (const q of QS) score(q, 4)
    click('Save my week')
    const advice = await screen.findByRole('article', { name: 'This week’s change' })
    expect(within(advice).getByRole('heading', { name: 'Keep going' })).toBeTruthy()
    expect(advice.textContent).toMatch(/Small habit this week:/)
    fireEvent.click(within(advice).getByText('Why?'))
    expect(advice.textContent).toMatch(/How sure: Good/)
    expect(advice.textContent).toMatch(/Studies: Helms 2014/)
    const [saved] = await checkIns.list()
    expect([saved.weekStart, saved.hunger]).toEqual(['2026-12-21', 4])
  })

  it('2. few days of food logged: the coach keeps calories the same', async () => {
    render(<WeeklyCoach store={memoryCheckInStore([sent()], TODAY)} load={data({ food: [meal('2026-12-22')] })} today={TODAY} />)
    expect(await screen.findByRole('heading', { name: 'Make the plan easier to follow' })).toBeTruthy()
    expect(screen.getByText(/Food was logged on 1 of 7 days/)).toBeTruthy()
  })

  it('3. losing too fast: one tap adds 150 calories', async () => {
    const more = vi.fn(async () => {})
    // About 0.2 kg a day for 3 weeks: over 1% a week.
    const weighIns = Array.from({ length: 22 }, (_, d) => ({ date: `2026-12-${String(d + 2).padStart(2, '0')}`, kg: 74 - 0.2 * d }))
    render(<WeeklyCoach store={memoryCheckInStore([sent()], TODAY)} load={data({ weighIns })} onMoreCalories={more} today={TODAY} />)
    expect(await screen.findByRole('heading', { name: 'Slow down a little' })).toBeTruthy()
    click('Add 150 calories')
    expect(await screen.findByText('Done. Your target is 150 calories higher.')).toBeTruthy()
    expect(more).toHaveBeenCalledTimes(1)
  })

  it('4. with a coach: the coach question shows, and the reply shows after', async () => {
    const checkIns = memoryCheckInStore([], TODAY)
    render(<WeeklyCoach store={checkIns} linked load={data()} today={TODAY} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    fireEvent.change(await screen.findByLabelText('Anything you need from your coach?'), { target: { value: 'Swap rice?' } })
    for (const q of QS) score(q, 3)
    click('Send check-in')
    await screen.findByRole('article', { name: 'This week’s change' })
    const [saved] = await checkIns.list()
    expect(saved.ask).toBe('Swap rice?')
    await checkIns.reply(saved.id, 'Yes, swap it.')
    cleanup()
    render(<WeeklyCoach store={checkIns} linked load={data()} today={TODAY} />)
    expect(await screen.findByText('Yes, swap it.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Change answers' })).toBeNull()
  })

  it('5. a check from before the hunger question asks for it on change', async () => {
    render(<WeeklyCoach store={memoryCheckInStore([sent({ hunger: null })], TODAY)} load={data()} today={TODAY} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change answers' }))
    click('Save my week')
    expect((await screen.findByRole('alert')).textContent).toBe('Pick a number for feeling full.')
  })
})

describe('sleep and hunger on the weekly check (T-270)', () => {
  it('5. the weekly check shows the sleep link from earlier weeks', async () => {
    const weeks = [
      sent({ id: 'w0', weekStart: '2026-12-21', sleep: 2, hunger: 2 }),
      sent({ id: 'w1', weekStart: '2026-12-14', sleep: 4, hunger: 4 }),
      sent({ id: 'w2', weekStart: '2026-12-07', sleep: 1, hunger: 2 }),
      sent({ id: 'w3', weekStart: '2026-11-30', sleep: 5, hunger: 5 }),
    ]
    render(<WeeklyCoach store={memoryCheckInStore(weeks, TODAY)} load={data()} today={TODAY} />)
    const box = await screen.findByRole('article', { name: 'Something we noticed' })
    expect(box.textContent).toContain('In weeks you sleep badly, you feel hungrier.')
  })
})
