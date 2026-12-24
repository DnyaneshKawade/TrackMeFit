import { describe, expect, it } from 'vitest'
import { welcomePage } from './welcomePage'

// Spec T-224b: the welcome page.

describe('welcome page (T-224b)', () => {
  const html = welcomePage()
  it('1. a plain page with no scripts that opens the app', () => {
    expect(html).not.toMatch(/<script/i)
    expect(html).toContain('<a class="btn" href="/#start">Start free</a>')
    expect(html).toContain('Eat well. Train smart. Free for India.')
  })
  it('2. shows six features and the three phone pictures, with alt text', () => {
    expect(html.match(/<li>/g)).toHaveLength(6)
    expect(html.match(/<img src="\/screenshots\/\w+\.png" alt="[^"]+"/g)).toHaveLength(3)
    expect(html).toContain('og:image" content="/store/feature-graphic.png"')
  })
})
