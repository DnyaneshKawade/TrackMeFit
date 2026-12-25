// Automatic coach messages (spec T-287). Pure, no I/O. The server sends them
// (supabase/migrations/20270105000000_coach_nudges.sql); this file names the
// rules, their default words and when each one fits, in plain words.

export type NudgeKind = 'welcome' | 'no-food' | 'no-workout' | 'no-weigh'

export interface Nudge {
  kind: NudgeKind
  isOn: boolean
  body: string
}

export interface NudgeRule {
  kind: NudgeKind
  title: string
  /** When the server sends it. */
  when: string
  body: string
}

/** In the order the server tries them; one message a day at most. */
export const NUDGE_RULES: NudgeRule[] = [
  { kind: 'welcome', title: 'Welcome', when: 'Once, the morning after a client joins.', body: 'Welcome, {name}! I am glad to coach you. Log your meals today, and I will check in.' },
  { kind: 'no-food', title: 'No food logged', when: 'After 2 days with no food logged.', body: 'Hi {name}, I missed your food log. Just log your next meal. Small steps count.' },
  { kind: 'no-workout', title: 'No workout', when: 'After 4 days with no workout.', body: 'Hi {name}, let us get moving again. Even 20 minutes today counts.' },
  { kind: 'no-weigh', title: 'No weigh-in', when: 'After 7 days with no weigh-in.', body: 'Hi {name}, please weigh in tomorrow morning. It helps me plan your week.' },
]

/** The coach's saved rules, with the default words for any not saved yet. */
export function withDefaults(saved: Nudge[]): Nudge[] {
  const byKind = new Map(saved.map((n) => [n.kind, n]))
  return NUDGE_RULES.map((r) => byKind.get(r.kind) ?? { kind: r.kind, isOn: false, body: r.body })
}

/** The message as a client named `name` will see it. */
export const fillName = (body: string, name: string) => body.split('{name}').join(name.split(' ')[0] || 'there')

/** A problem with the words, or null when they are fine. */
export function checkNudge(body: string): string | null {
  const t = body.trim()
  if (!t) return 'Write a message first.'
  if (t.length > 300) return 'Keep it under 300 letters.'
  return null
}
