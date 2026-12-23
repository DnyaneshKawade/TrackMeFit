// @vitest-environment jsdom
// Spec T-240: a mic inside the search box, for foods and exercises.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ExercisePicker } from '../training/ExercisePicker'
import { errorKind, type Listen } from '../log/voice'

afterEach(cleanup)
beforeEach(() => localStorage.setItem('tmf-voice-note-seen', '1'))

describe('mic in search (T-240)', () => {
  it('1. the exercise search has the mic, and the words fill the search as they come', () => {
    let h: Parameters<Listen>[0] | null = null
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} listen={(x) => ((h = x), { stop: () => x.onEnd() })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    act(() => h!.onText('bench'))
    act(() => h!.onText('bench press'))
    expect((screen.getByLabelText('Search exercises') as HTMLInputElement).value).toBe('bench press')
    fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
    expect(screen.getByRole('button', { name: 'Search by voice' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^Bench press/ }).length).toBeGreaterThan(0)
  })

  it('2. each failure gives its own message, and a phone that cannot listen points to the keyboard mic', () => {
    expect(['not-allowed', 'service-not-allowed', 'no-speech', 'network', 'x'].map(errorKind)).toEqual(['denied', 'unavailable', 'noSpeech', 'unavailable', 'other'])
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} listen={(x) => (x.onError('noSpeech'), { stop: () => {} })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    expect(screen.getByRole('alert').textContent).toBe('We didn’t hear anything. Tap the mic and speak.')
    cleanup()
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} listen={(x) => (x.onError('unavailable'), { stop: () => {} })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    expect(screen.getByRole('alert').textContent).toBe('Voice search doesn’t work here. Tap the mic on your keyboard instead.')
    expect(document.activeElement).toBe(screen.getByLabelText('Search exercises'))
  })
})
