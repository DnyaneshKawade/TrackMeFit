// Spec T-163: the server job sends alerts with the same rules as the app.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import type { LogTime as AlertLogTime } from './alerts'
import type { LogTime } from '../profile/types'

// Both ways round, so the two answer lists can't drift apart.
const one: LogTime = 'night' as AlertLogTime
const two: AlertLogTime = one

describe('alert rules copy (T-163)', () => {
  it('13. the server job’s rules match the app’s rules exactly', () => {
    const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
    expect(read('../../supabase/functions/send-alerts/rules.ts')).toBe(read('./alerts.ts'))
    expect(two).toBe('night')
  })
})
