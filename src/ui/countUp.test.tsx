// @vitest-environment jsdom
// Spec T-268: numbers count up, unless motion is off.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { CountUp } from './CountUp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const media = (reduce: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduce && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))

describe('count up (T-268)', () => {
  it('1. a new number counts up over a short time', async () => {
    media(false)
    let now = 0
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    const { container, rerender } = render(<CountUp value={0} />)
    rerender(<CountUp value={400} />)
    now = 200
    act(() => frames.shift()!(now))
    const mid = Number(container.textContent)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(400)
    now = 400
    act(() => frames.shift()!(now))
    expect(container.textContent).toBe('400')
  })

  it('2. with less motion asked for, the number changes at once', () => {
    media(true)
    const { container, rerender } = render(<CountUp value={0} />)
    rerender(<CountUp value={400} />)
    expect(container.textContent).toBe('400')
  })
})
