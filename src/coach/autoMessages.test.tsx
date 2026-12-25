// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AutoMessages } from './AutoMessages'
import { memoryCoachStore } from './store'

// Spec T-287: the coach's switches for automatic messages.

afterEach(cleanup)

describe('automatic messages screen (T-287)', () => {
  it('8. the coach turns a rule on and changes its words', async () => {
    const store = memoryCoachStore()
    render(<AutoMessages store={store} />)
    const section = await screen.findByRole('region', { name: 'Automatic messages' })
    const sw = within(section).getByRole('switch', { name: 'No food logged' }) as HTMLInputElement
    expect(sw.checked).toBe(false)
    fireEvent.click(sw)
    expect((await store.nudges!()).find((n) => n.kind === 'no-food')?.isOn).toBe(true)
    fireEvent.click(within(section).getByRole('button', { name: 'Change words for No food logged' }))
    fireEvent.change(within(section).getByRole('textbox'), { target: { value: 'Hi {name}, one meal today please.' } })
    fireEvent.click(within(section).getByRole('button', { name: 'Save' }))
    expect(await within(section).findByText(/“Hi Asha, one meal today please\.”/)).toBeTruthy()
    expect((await store.nudges!()).find((n) => n.kind === 'no-food')).toEqual({ kind: 'no-food', isOn: true, body: 'Hi {name}, one meal today please.' })
  })
})
