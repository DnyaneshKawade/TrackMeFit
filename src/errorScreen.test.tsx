// @vitest-environment jsdom
// Spec T-166: a message and a reload button instead of a blank page.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ErrorScreen } from './ErrorScreen'
import { reloadOnStaleFiles } from './staleFiles'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

function Broken(): never {
  throw new Error('x is undefined')
}

describe('error screen (T-166)', () => {
  it('1. a crash shows a message, the error and a Reload button, not a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ErrorScreen>
        <Broken />
      </ErrorScreen>,
    )
    expect(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeTruthy()
    expect(screen.getByText('x is undefined')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
  })

  it('2. a missing file after an update reloads the page once, not again and again', () => {
    const reload = vi.fn()
    const listeners: ((e: Event) => void)[] = []
    const page = { addEventListener: (_: string, fn: (e: Event) => void) => listeners.push(fn), sessionStorage, location: { reload } } as unknown as Window
    reloadOnStaleFiles(page)
    listeners[0](new Event('vite:preloadError', { cancelable: true }))
    listeners[0](new Event('vite:preloadError', { cancelable: true }))
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
