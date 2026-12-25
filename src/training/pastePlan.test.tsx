// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { PlanEditor } from './PlanEditor'

// Spec T-288: paste a plan as text in the plan editor.

afterEach(cleanup)

describe('paste a plan (T-288)', () => {
  it('4. the coach pastes text, checks what was found, and the days are added', async () => {
    const onSave = vi.fn(async () => {})
    render(<PlanEditor initial={{ name: 'PPL', days: [] }} onSave={onSave} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Paste a plan as text' }))
    const box = screen.getByRole('region', { name: 'Paste a plan' })
    fireEvent.change(within(box).getByRole('textbox'), { target: { value: 'Push day: bench press 4x8, overhead press 3x10\nLegs:\nSquat 4x6\nZorbo twist 3x10' } })
    fireEvent.click(within(box).getByRole('button', { name: 'Read it' }))
    expect(within(box).getByRole('status').textContent).toBe('Found 2 days and 3 exercises. Add 1 by hand.')
    expect(within(box).getByText('Not found: Zorbo twist.')).toBeTruthy()
    fireEvent.click(within(box).getByRole('button', { name: 'Add these days' }))
    expect(screen.queryByRole('region', { name: 'Paste a plan' })).toBeNull()
    expect((screen.getByRole('textbox', { name: 'Day 1 name' }) as HTMLInputElement).value).toBe('Push day')
    expect((screen.getByRole('textbox', { name: 'Day 2 name' }) as HTMLInputElement).value).toBe('Legs')
  })
})
