// @vitest-environment jsdom
// Spec T-190: smart search, a meal in one line and what fits now, on screen.
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'
import type { Food } from '../food/types'
import type { LogEntry, NewLogEntry } from './types'

afterEach(cleanup)

const f = (id: string, name: string, p: [number, number], portions: Food['portions']): Food => ({
  id, name, source: 'trackMeFit', state: 'cooked', per100g: { kcal: p[0], proteinG: p[1], carbG: 15, fatG: 3 }, portions,
})
const roti = f('roti', 'Roti', [300, 9], [{ label: '1 roti', grams: 40 }])
const dal = f('dal', 'Dal', [120, 7], [{ label: '1 katori', grams: 150 }])
const rice = f('rice', 'Rice', [130, 3], [{ label: '1 plate', grams: 200 }])
const chicken = f('chicken', 'Chicken curry', [150, 18], [{ label: '1 katori', grams: 150 }])
const sprouts = f('sprouts', 'Moong sprouts chaat', [100, 7], [{ label: '1 katori', grams: 100 }])

function setup(over: { left?: { kcal: number; proteinG: number }; recent?: LogEntry[]; excluded?: Set<'meat' | 'fish' | 'egg'> } = {}) {
  const added: NewLogEntry[][] = []
  const single: NewLogEntry[] = []
  render(
    <AddFood
      meal="lunch"
      date="2026-11-02"
      index={localFinder(createSearchIndex([roti, dal, rice, chicken, sprouts]))}
      recent={over.recent ?? []}
      myFoods={[]}
      onAdd={async (e) => void single.push(e)}
      onAddMany={async (list) => void added.push(list)}
      onCreate={async (x) => ({ ...x, id: 'custom:1', source: 'user' })}
      onRemoveFood={async () => {}}
      onClose={() => {}}
      left={over.left ?? null}
      excluded={over.excluded}
    />,
  )
  return { added, single }
}

describe('smart food on screen (T-190)', () => {
  it('1. a wish search says what it read and shows one serving per food', async () => {
    setup()
    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'veg under 150 calories' } })
    expect(screen.getByRole('note').textContent).toBe('Showing veg, up to 150 calories.')
    expect((await screen.findByRole('button', { name: /^Moong sprouts chaat/ })).textContent).toContain('1 katori (100 g): 100 calories, 7 g protein')
    expect(screen.getByRole('button', { name: /^Roti/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Chicken curry/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Dal/ })).toBeNull()
  })

  it('6. a meal typed in one line is checked, then every food is logged once', async () => {
    const { added } = setup()
    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: '2 roti, 1 katori dal and half plate rice' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add as one meal: 3 foods' }))
    const meal = await screen.findByRole('region', { name: 'Your meal' })
    expect(within(meal).getByText('2 × 1 roti = 80 g · 240 calories · 7.2 g protein')).toBeTruthy()
    expect(within(meal).getByText('0.5 × 1 plate = 100 g · 130 calories · 3 g protein')).toBeTruthy()
    // Change the amount of dal to 2 katori.
    fireEvent.change(within(meal).getByLabelText('How many for 1 katori dal'), { target: { value: '2' } })
    await act(async () => fireEvent.click(within(meal).getByRole('button', { name: 'Add 3 foods to Lunch (730 calories)' })))
    expect(added).toHaveLength(1)
    expect(added[0].map((e) => [e.foodId, e.grams, e.meal])).toEqual([
      ['roti', 80, 'lunch'],
      ['dal', 300, 'lunch'],
      ['rice', 100, 'lunch'],
    ])
  })

  it('7. what fits now shows foods for what is left, with a reason, and + adds one serving', async () => {
    const { single } = setup({ left: { kcal: 400, proteinG: 30 }, excluded: new Set(['meat', 'fish', 'egg']) })
    const box = await screen.findByRole('region', { name: 'What fits now' })
    expect(within(box).queryByText('Chicken curry')).toBeNull()
    expect(within(box).getByText('Moong sprouts chaat')).toBeTruthy()
    expect(within(box).getAllByText('Fits your 400 calories left. Gives 11 g of your 30 g protein left.').length).toBeGreaterThan(0)
    await act(async () => fireEvent.click(within(box).getByRole('button', { name: 'Add Dal' })))
    expect(single.map((e) => [e.foodId, e.grams])).toEqual([['dal', 150]])
  })

  it('7. no target or little left: no suggestions', () => {
    setup({ left: { kcal: 60, proteinG: 2 } })
    expect(screen.queryByRole('region', { name: 'What fits now' })).toBeNull()
  })
})
