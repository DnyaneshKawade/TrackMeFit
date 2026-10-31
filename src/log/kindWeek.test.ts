// Spec T-141: kind streaks.
import { describe, expect, it } from 'vitest'
import { kindWeek } from './week'

const THU = '2026-10-22' // Monday is 19 Oct
const marks = (w: ReturnType<typeof kindWeek>) => w.days.map((d) => d.mark).join(' ')

describe('T-141 kind week count', () => {
  it('1. counts days this week with food or a workout, not an unbroken chain', () => {
    const w = kindWeek(THU, new Set(['2026-10-19', '2026-10-21', '2026-10-22', '2026-10-15']), new Set())
    expect(marks(w)).toBe('done rest done done later later later')
    expect(w.count).toBe(4)
  })

  it('2. two missed days a week are free rest days, and today is never missed', () => {
    const w = kindWeek(THU, new Set(['2026-10-19']), new Set())
    expect(marks(w)).toBe('done rest rest open later later later')
    expect(w.count).toBe(3)
    expect(w.line).toBe('3 of 7 days this week. Rest days count too.')
    const sun = kindWeek('2026-10-25', new Set(['2026-10-19', '2026-10-20', '2026-10-21']), new Set())
    expect(marks(sun)).toBe('done done done rest rest open open')
  })

  it('3. a planned rest day counts and keeps the free rest days', () => {
    const w = kindWeek('2026-10-25', new Set(['2026-10-19', '2026-10-21', '2026-10-23', '2026-10-24', '2026-10-25']), new Set(['2026-10-20']))
    expect(marks(w)).toBe('done rest done rest done done done')
    expect(w.count).toBe(7)
    expect(w.line).toBe('A full week. Well done.')
  })

  it('4. never a sad message when the week has gaps', () => {
    const w = kindWeek('2026-10-25', new Set(['2026-10-25']), new Set())
    expect(w.line).toBe('3 of 7 days this week. Rest days count too.')
    expect(w.line).not.toMatch(/miss|lost|broke|fail|sorry/i)
    expect(kindWeek('2026-10-19', new Set(['2026-10-19']), new Set()).line).toBe('1 of 7 days logged this week.')
  })
  it('5. days before the first day are not rest days', () => {
    const w = kindWeek(THU, new Set([THU]), new Set(), THU)
    expect(marks(w)).toBe('open open open done later later later')
    expect(w.line).toBe('1 of 7 days logged this week.')
    const tue = kindWeek(THU, new Set(['2026-10-20', THU]), new Set(), '2026-10-20')
    expect(marks(tue)).toBe('open done rest done later later later')
  })
})
