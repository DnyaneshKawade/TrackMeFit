// @vitest-environment jsdom
// Spec T-284: full-screen pages hide the top bar and tab bar while open.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { useFullScreen } from './fullScreen'

afterEach(cleanup)

function Page() {
  useFullScreen()
  return null
}

describe('useFullScreen (T-284)', () => {
  it('marks the page while open and clears it after', () => {
    const a = render(<Page />)
    const b = render(<Page />)
    expect(document.documentElement.classList.contains('full-screen')).toBe(true)
    a.unmount()
    expect(document.documentElement.classList.contains('full-screen')).toBe(true)
    b.unmount()
    expect(document.documentElement.classList.contains('full-screen')).toBe(false)
  })
})
