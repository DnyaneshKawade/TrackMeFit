// @vitest-environment jsdom
// Spec T-232: the months plan on Progress.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MonthsPlan } from './MonthsPlan'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('months plan screen (T-232)', () => {
  it('4. a person sees the plan for their goal and starts it', () => {
    render(<MonthsPlan userId="u1" goal="lose" weightKg={80} goalKg={70} today="2027-01-01" />)
    expect(screen.getByText('Lose fat 12 weeks, then Diet break 2 weeks, then Lose fat 11 weeks, then Hold your weight 4 weeks.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start this plan' }))
    expect(screen.getByText(/week 1 of 12/).textContent).toContain('Eat a little under what you burn.')
  })

  it('5. when a phase ends, the person moves on with a tap, or waits a week', () => {
    render(<MonthsPlan userId="u1" goal="lose" weightKg={80} goalKg={70} today="2027-01-01" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start this plan' }))
    cleanup()
    render(<MonthsPlan userId="u1" goal="lose" weightKg={78} goalKg={70} today="2027-03-26" />)
    expect(screen.getByText('Time for: Diet break, 2 weeks')).toBeTruthy()
    expect(screen.getByText('Why?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Not yet' }))
    expect(screen.queryByText('Time for: Diet break, 2 weeks')).toBeNull()
    cleanup()
    render(<MonthsPlan userId="u1" goal="lose" weightKg={78} goalKg={70} today="2027-04-02" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start it' }))
    expect(screen.getByText(/week 1 of 2/).textContent).toContain('Eat about what you burn.')
    expect(screen.getByRole('listitem', { current: 'step' }).textContent).toContain('Diet break')
  })

  it('6. a new goal shows a new plan to start', () => {
    render(<MonthsPlan userId="u1" goal="lose" weightKg={80} goalKg={70} today="2027-01-01" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start this plan' }))
    cleanup()
    render(<MonthsPlan userId="u1" goal="gain" weightKg={80} goalKg={null} today="2027-02-01" />)
    expect(screen.getByText('Build muscle 16 weeks, then Hold your weight 4 weeks.')).toBeTruthy()
  })
})
