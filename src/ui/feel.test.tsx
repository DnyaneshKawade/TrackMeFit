// @vitest-environment jsdom
// A faster feel (specs T-251, T-252): placeholder shapes while loading, and a
// tiny buzz when a main button is pressed.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Skeleton } from './Skeleton'
import { listenForTaps, TAP_BUZZ } from '../settings/motion'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('placeholder shapes (T-252)', () => {
  it('1. show the screen shape, and screen readers hear "Loading…"', () => {
    const { container } = render(<Skeleton cards={2} lines={1} />)
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText('Loading…').className).toBe('sr-only')
    expect(container.querySelectorAll('.sk-card')).toHaveLength(2)
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4)
  })
})

describe('tap buzz (T-251)', () => {
  const setup = (reduce = false) => {
    const vibrate = vi.fn()
    const win = { navigator: { vibrate }, matchMedia: () => ({ matches: reduce }) } as unknown as Window
    document.body.innerHTML = '<button class="primary">Save</button><button class="primary" disabled>Off</button><button class="link">Later</button>'
    const stop = listenForTaps(document, win)
    const press = (i: number) => document.querySelectorAll('button')[i].dispatchEvent(new Event('pointerdown', { bubbles: true }))
    return { vibrate, stop, press }
  }

  it('2. a main button buzzes once, briefly; disabled and plain links do not', () => {
    const { vibrate, stop, press } = setup()
    press(0)
    press(1)
    press(2)
    expect(vibrate.mock.calls).toEqual([[TAP_BUZZ]])
    stop()
    press(0)
    expect(vibrate).toHaveBeenCalledTimes(1)
  })

  it('3. no buzz when motion is off or the phone asks for less motion', () => {
    localStorage.setItem('tmf-motion', 'off')
    const a = setup()
    a.press(0)
    expect(a.vibrate).not.toHaveBeenCalled()
    a.stop()
    localStorage.clear()
    const b = setup(true)
    b.press(0)
    expect(b.vibrate).not.toHaveBeenCalled()
    b.stop()
  })
})
