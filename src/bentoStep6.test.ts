// Spec T-283: Bento look on setup, gym, family and admin pages.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
const step6 = css.slice(css.indexOf('/* Bento look step 6'))

describe('Bento look step 6 (T-283)', () => {
  it('1. setup fields are 48 px tall with 14 px corners', () => {
    expect(step6).toMatch(/\.onboarding \.field input[^{]*\{[^}]*min-height: 48px;[^}]*border-radius: 14px/)
  })
  it('2. setup headings use the heading font', () => {
    expect(step6).toMatch(/\.onboarding h1 \{[^}]*font-family: var\(--head\)/)
  })
  it('3. gym and admin sections are round tiles', () => {
    expect(step6).toMatch(/:root \.gym \{[^}]*border-radius: 24px/)
    expect(step6).toMatch(/:root \.admin > section[^{]*\{[^}]*border-radius: 24px/)
    expect(step6).toMatch(/:root \.install-card \{[^}]*border-radius: 24px/)
    expect(step6).toMatch(/:root \.empty \{[^}]*border-radius: 24px/)
  })
})
