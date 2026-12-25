import { describe, expect, it } from 'vitest'
import { checkNudge, fillName, NUDGE_RULES, withDefaults } from './coachNudges'

// Spec T-287: automatic coach messages.

describe('coach nudges engine (T-287)', () => {
  it('6. four rules in server order, off until the coach turns one on', () => {
    expect(NUDGE_RULES.map((r) => r.kind)).toEqual(['welcome', 'no-food', 'no-workout', 'no-weigh'])
    const list = withDefaults([{ kind: 'no-food', isOn: true, body: 'Hi {name}!' }])
    expect(list.map((n) => [n.kind, n.isOn])).toEqual([['welcome', false], ['no-food', true], ['no-workout', false], ['no-weigh', false]])
    expect(list[1].body).toBe('Hi {name}!')
  })
  it('7. fills the first name and checks the words', () => {
    expect(fillName('Hi {name}, and {name} again.', 'Asha Rao')).toBe('Hi Asha, and Asha again.')
    expect(checkNudge('  ')).toBe('Write a message first.')
    expect(checkNudge('x'.repeat(301))).toBe('Keep it under 300 letters.')
    expect(checkNudge('Hi {name}')).toBeNull()
    // Default words fit in the database limit.
    expect(NUDGE_RULES.every((r) => r.body.length <= 300 && r.body.includes('{name}'))).toBe(true)
  })
})
