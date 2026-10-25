import { describe, expect, it } from 'vitest'
import { privacyPage, termsPage } from './privacyPage'
import { readFileSync } from 'node:fs'

// The terms of use page (spec T-168).

describe('terms of use page (T-168)', () => {
  it('1. says people own what they add, that we only show it in the app, and bans copying', () => {
    const html = termsPage()
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).not.toMatch(/<script/i)
    expect(html).toMatch(/<p class="muted">Updated on \d{1,2} \w+ \d{4}\.<\/p>/)
    expect(html).toContain('<h2>What you add is yours</h2>')
    expect(html).toContain('You own what you add: foods, photos, notes and plans.')
    expect(html).toContain('You let us keep it and show it in the app.')
    expect(html).toContain('Do not copy other people’s photos, plans or food lists.')
    expect(html).toContain('A coach may share only plans they made or may use.')
  })

  it('2. says how to report a copy, and links to the privacy policy both ways', () => {
    const html = termsPage()
    expect(html).toContain('<h2>Report a copy</h2>')
    expect(html).toContain('<p>Or email us at trackmefit5@gmail.com.</p>')
    expect(html).toContain('<a href="/privacy.html">Read our privacy policy</a>')
    expect(privacyPage()).toContain('<a href="/terms.html">Read our terms of use</a>')
  })

  it('3. covers age, not being a doctor and the law of India, and the build writes /terms.html', () => {
    const html = termsPage()
    expect(html).toContain('You must be 18 or older.')
    expect(html).toContain('It is not medical advice, and it is not a doctor.')
    expect(html).toContain('These rules follow the law of India.')
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("writeFileSync(resolve(outDir, 'terms.html'), termsPage())")
  })
})
