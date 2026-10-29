// @vitest-environment jsdom
// Measure our own set rules (spec T-178): the owners' counts per rule.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { Feedback } from './Feedback'
import { memoryAdmin } from './service'

afterEach(cleanup)

describe('set rule counts (T-178)', () => {
  it('3. owners see each rule in plain words, how often it was used and applied, and how the next workout went', async () => {
    const service = memoryAdmin({
      me: 'dk',
      level: 'owner',
      step: 'on',
      rules: [
        { rule: 'healing', fired: 12, applied: 9, nextUp: 5, nextSame: 3, nextDown: 1 },
        { rule: 'somethingNew', fired: 1, applied: 0, nextUp: 0, nextSame: 0, nextDown: 0 },
      ],
    })
    render(<Feedback service={service} />)
    const table = await within(screen.getByRole('region', { name: 'Set rules' })).findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(rows).toEqual([
      ['Healed well: one more set', '12', '9', '5', '3', '1'],
      ['somethingNew', '1', '0', '0', '0', '0'],
    ])
  })

  it('4. with no saved rules yet, the page says so', async () => {
    render(<Feedback service={memoryAdmin({ me: 'dk', level: 'owner', step: 'on' })} />)
    expect(await within(screen.getByRole('region', { name: 'Set rules' })).findByText('No workouts with answers yet.')).toBeTruthy()
  })
})
