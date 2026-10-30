// @vitest-environment jsdom
// Spec T-042b: the admin Foods page.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Foods } from './Foods'
import { memoryFoodAdmin } from './foodAdmin'
import type { Food } from '../food/types'

afterEach(cleanup)

const click = (name: string | RegExp, root: HTMLElement = document.body) => fireEvent.click(within(root).getByRole('button', { name }))
const type = (label: string, value: string, root: HTMLElement = document.body) => fireEvent.change(within(root).getByLabelText(label), { target: { value } })

const poha: Food = { id: 'dish:poha', name: 'Poha', source: 'trackMeFit', state: 'cooked', per100g: { kcal: 300, proteinG: 5, carbG: 40, fatG: 8 }, portions: [] }
const pack: Food = { id: 'off:1', name: 'Poha mix', source: 'openFoodFacts', state: 'asSold', per100g: { kcal: 350, proteinG: 7, carbG: 70, fatG: 4 }, portions: [] }

describe('admin Foods page (T-042b)', () => {
  it('6. shared foods are approved or kept private with a reason; reports are closed with a reason', async () => {
    const food = memoryFoodAdmin({
      queue: [
        { id: 'f1', name: 'Amma’s poha', brand: null, barcode: null, state: 'cooked', per100g: { kcal: 150, proteinG: 6, carbG: 20, fatG: 5 }, portions: [{ label: '1 plate', grams: 180 }], isRecipe: true, sharedAt: '2026-10-29T10:00:00Z' },
        { id: 'f2', name: 'Rava upma', brand: null, barcode: null, state: 'cooked', per100g: { kcal: 160, proteinG: 4, carbG: 22, fatG: 6 }, portions: [], isRecipe: false, sharedAt: '2026-10-29T11:00:00Z' },
      ],
      reports: [{ id: 'r1', foodId: 'dish:poha', foodName: 'Poha', problem: 'numbers', note: 'Too many calories', createdAt: '2026-10-29T10:00:00Z', reporters: 2 }],
    })
    render(<Foods food={food} />)
    const shared = await screen.findByRole('region', { name: 'Shared foods' })
    expect(await within(shared).findByText('150 calories per 100 g. Protein 6 g, carbs 20 g, fat 5 g.')).toBeTruthy()
    expect(within(shared).getByText('Portions: 1 plate 180 g')).toBeTruthy()
    click('Approve', within(shared).getAllByRole('listitem')[0])
    const save = within(shared.querySelector('form')!).getByRole('button', { name: 'Approve' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    type('Reason', 'Matches a home recipe', shared)
    click('Approve', shared.querySelector('form')!)
    expect((await screen.findByRole('status')).textContent).toBe('Amma’s poha is now shared.')
    click('Not approved', within(shared).getByRole('listitem'))
    type('Note for the person', 'We have this already', shared)
    click('Not approved', shared.querySelector('form')!)
    expect(await within(shared).findByText('No foods are waiting.')).toBeTruthy()

    const reports = screen.getByRole('region', { name: 'Wrong-food reports' })
    expect(within(reports).getByText(/Calories or numbers · .* · 2 people/)).toBeTruthy()
    click('Fixed', reports)
    type('Reason', 'Changed to 180', reports)
    click('Mark fixed', reports)
    expect(await within(reports).findByText('No open reports.')).toBeTruthy()
    expect(food.log).toEqual(['approve food f1 Matches a home recipe', 'reject food f2 We have this already', 'fix report r1 Changed to 180'])
  })

  it('7. an admin finds one of our foods and fixes its numbers; packs from Open Food Facts are not offered', async () => {
    const food = memoryFoodAdmin({ foods: [poha, pack], misses: [{ q: 'thalipeeth', times: 4, lastAt: '2026-10-29T10:00:00Z' }], popular: [{ name: 'sissy squat', people: 3 }] })
    render(<Foods food={food} />)
    const misses = await screen.findByRole('region', { name: 'Searches that found nothing' })
    expect(await within(misses).findByText('thalipeeth')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Popular own exercises' })).getByText('sissy squat')).toBeTruthy()
    const fix = screen.getByRole('region', { name: 'Fix a food' })
    type('Food name', 'poha', fix)
    click('Find', fix)
    const change = await within(fix).findByRole('button', { name: 'Change Poha' })
    expect(within(fix).queryByText('Poha mix')).toBeNull()
    fireEvent.click(change)
    type('Calories per 100 g', '1200', fix)
    type('Reason', 'Recipe check', fix)
    click('Save food', fix)
    expect((await screen.findByRole('alert')).textContent).toBe('Calories go from 0 to 950. The rest go from 0 to 100 g.')
    type('Calories per 100 g', '180', fix)
    click('Save food', fix)
    expect((await screen.findByRole('status')).textContent).toBe('Poha is saved.')
    expect((await food.search('poha'))[0].per100g.kcal).toBe(180)
  })
})
