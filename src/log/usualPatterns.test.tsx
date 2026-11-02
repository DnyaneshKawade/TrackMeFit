// @vitest-environment jsdom
// Specs T-191 and T-192: the usual meal in Add food, and Patterns on Progress.
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'
import { Patterns } from '../progress/Patterns'
import { shiftDate, type LogEntry, type LogStore, type NewLogEntry } from './types'

afterEach(cleanup)

let n = 0
const e = (loggedOn: string, foodName: string, meal: LogEntry['meal'] = 'breakfast', kcal = 120, proteinG = 3): LogEntry => ({
  id: `e${++n}`, loggedOn, meal, foodId: foodName.toLowerCase(), foodName, grams: 100, kcal, proteinG, carbG: 10, fatG: 2,
})
const usualLog = ['2026-11-01', '2026-10-31', '2026-10-30'].flatMap((d) => [e(d, 'Chai'), e(d, 'Poha')])

function setup(dayEntries: LogEntry[] = []) {
  const added: NewLogEntry[][] = []
  render(
    <AddFood
      meal="breakfast"
      date="2026-11-02"
      index={localFinder(createSearchIndex([]))}
      recent={usualLog}
      myFoods={[]}
      onAdd={async () => {}}
      onAddMany={async (l) => void added.push(l)}
      onCreate={async (x) => ({ ...x, id: 'c1', source: 'user' })}
      onRemoveFood={async () => {}}
      onClose={() => {}}
      dayEntries={dayEntries}
    />,
  )
  return added
}

describe('usual meal on screen (T-191)', () => {
  it('3. Add food offers the usual breakfast and adds it all in one tap', async () => {
    const added = setup()
    const box = screen.getByRole('region', { name: 'Your usual breakfast' })
    expect(within(box).getByText('You had this for breakfast on 3 recent days.')).toBeTruthy()
    await act(async () => fireEvent.click(within(box).getByRole('button', { name: 'Add all 2 to Breakfast' })))
    expect(added[0].map((x) => [x.foodName, x.loggedOn, x.meal])).toEqual([['Chai', '2026-11-02', 'breakfast'], ['Poha', '2026-11-02', 'breakfast']])
  })

  it('3. once breakfast has food today, the usual meal hides', () => {
    setup([e('2026-11-02', 'Chai')])
    expect(screen.queryByRole('region', { name: 'Your usual breakfast' })).toBeNull()
  })
})

describe('patterns on screen (T-192)', () => {
  it('4. Progress shows patterns from 4 weeks of food and 8 weeks of workouts, with what they rest on', async () => {
    const today = '2026-11-02'
    const asked: string[][] = []
    const food = Array.from({ length: 28 }, (_, i) => shiftDate(today, -28 + i)).flatMap((d) => {
      const wk = [0, 6].includes(new Date(`${d}T00:00:00`).getDay())
      return [e(d, 'Poha', 'breakfast', 400, 5), e(d, 'Dal rice', 'lunch', wk ? 1100 : 700, 25), e(d, 'Roti sabzi', 'dinner', 700, 20)]
    })
    const log = { listRange: async (from: string, to: string) => (asked.push([from, to]), food) } as unknown as LogStore
    render(<Patterns log={log} workouts={async () => []} today={today} />)
    const box = await screen.findByRole('region', { name: 'Patterns' })
    expect(within(box).getByText(/On weekends you eat about 400 calories more than on weekdays\./)).toBeTruthy()
    expect(within(box).getByText('From 8 weekend days and 20 weekdays.')).toBeTruthy()
    expect(within(box).getByText(/Breakfast has the least protein: about 5 g\./)).toBeTruthy()
    expect(asked).toEqual([['2026-10-05', '2026-11-01']])
  })

  it('4. with nothing to say, Patterns does not show', async () => {
    render(<Patterns log={{ listRange: async () => [] } as unknown as LogStore} workouts={async () => []} today="2026-11-02" />)
    await act(async () => {})
    expect(screen.queryByRole('region', { name: 'Patterns' })).toBeNull()
  })
})
