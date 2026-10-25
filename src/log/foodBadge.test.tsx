// @vitest-environment jsdom
// Spec T-049: the source and "Checked" badge in search and on the amount screen.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import type { Food } from '../food/types'

afterEach(cleanup)

const PARLE: Food = { id: 'off:1', name: 'Parle-G', brand: 'Parle', state: 'asSold', per100g: { kcal: 454, proteinG: 6.9, carbG: 77, fatG: 13 }, portions: [], source: 'openFoodFacts' }
const foods: Food[] = [
  { id: 'tmf:dish:poha', name: 'Poha', state: 'cooked', per100g: { kcal: 130, proteinG: 2.5, carbG: 24, fatG: 3 }, portions: [{ label: '1 plate', grams: 150 }], source: 'trackMeFit' },
  PARLE,
  { ...PARLE, id: 'off:2', barcode: '2' },
]
const show = () => render(<FoodLog store={memoryLogStore()} loadFoods={() => Promise.resolve(localFinder(createSearchIndex(foods)))} today="2026-10-12" />)
const search = async (q: string) => {
  const section = await screen.findByRole('region', { name: 'Snacks' })
  fireEvent.click(within(section).getByRole('button', { name: /^Add food to/ }))
  fireEvent.change(await screen.findByLabelText('Search foods'), { target: { value: q } })
}

describe('food badge (T-049)', () => {
  it('5. search shows the source, a Checked badge for our dishes, and each pack once', async () => {
    show()
    await search('poha')
    expect(await screen.findByText(/130 calories per 100 g · Indian dish/)).toBeTruthy()
    expect(screen.getByText('· ✓ Checked')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'parle' } })
    expect(await screen.findAllByText(/454 calories per 100 g · Open Food Facts/)).toHaveLength(1)
    expect(screen.queryByText('· ✓ Checked')).toBeNull()
  })

  it('6. the amount screen says where the numbers come from', async () => {
    show()
    await search('parle')
    fireEvent.click(await screen.findByText(/^Parle-G/))
    expect(await screen.findByText('From the pack label. Not checked by us.')).toBeTruthy()
  })
})
