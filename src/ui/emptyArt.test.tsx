// @vitest-environment jsdom
// Spec T-223: drawings for empty screens are decoration only.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { EmptyArt, type ArtKind } from './EmptyArt'

afterEach(cleanup)

describe('empty screen drawings (T-223)', () => {
  it('every drawing is hidden from screen readers and has shapes', () => {
    for (const kind of ['friends', 'goal', 'search', 'workout'] as ArtKind[]) {
      const { container } = render(<EmptyArt kind={kind} />)
      const svg = container.querySelector('svg')!
      expect(svg.getAttribute('aria-hidden')).toBe('true')
      expect(svg.children.length).toBeGreaterThan(2)
      cleanup()
    }
  })
})
