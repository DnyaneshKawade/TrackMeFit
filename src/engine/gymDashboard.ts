// The gym owner's dashboard (spec T-263): who uses the app this week and who
// may be about to leave. Only use of the app is known, never health data.
// Members who stop showing up in the first months often quit; a call from
// the gym at that point is the cheapest way to keep them. Pure, no I/O.

export interface GymMember {
  id: string
  name: string
  /** Local date they joined, YYYY-MM-DD. */
  joinedOn: string
  /** The last day they logged food, a workout or a weight. */
  lastActive: string | null
  /** Days of use in the last 7. */
  activeDays: number
}

export type MemberState = 'active' | 'slipping' | 'at-risk' | 'new'

export interface MemberNote {
  member: GymMember
  state: MemberState
  reason: string
}

export interface GymSummary {
  total: number
  /** Used the app on 3 or more of the last 7 days. */
  active: number
  /** Most urgent first: at risk, then slipping, then new. */
  needHelp: MemberNote[]
}

/** Days of use a week that count as active. */
export const ACTIVE_DAYS = 3
/** Days without use after which a member may be leaving. */
export const AWAY_DAYS = 7

const DAY_MS = 86_400_000
const gap = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
const daysWord = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

export function memberNote(m: GymMember, today: string): MemberNote {
  const since = gap(m.joinedOn, today)
  if (m.lastActive === null)
    return since < AWAY_DAYS
      ? { member: m, state: 'new', reason: `Joined ${daysWord(since)} ago. Not started yet.` }
      : { member: m, state: 'at-risk', reason: 'Has not used the app since joining.' }
  const away = gap(m.lastActive, today)
  if (away >= AWAY_DAYS) return { member: m, state: 'at-risk', reason: `Last used the app ${daysWord(away)} ago.` }
  if (m.activeDays < ACTIVE_DAYS) return { member: m, state: 'slipping', reason: `Used the app on ${m.activeDays} of the last 7 days.` }
  return { member: m, state: 'active', reason: `Used the app on ${m.activeDays} of the last 7 days.` }
}

const ORDER: Record<MemberState, number> = { 'at-risk': 0, slipping: 1, new: 2, active: 3 }

export function gymSummary(members: GymMember[], today: string): GymSummary {
  const notes = members.map((m) => memberNote(m, today))
  const needHelp = notes
    .filter((n) => n.state !== 'active')
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || (a.member.lastActive ?? a.member.joinedOn).localeCompare(b.member.lastActive ?? b.member.joinedOn))
  return { total: members.length, active: notes.length - needHelp.length, needHelp }
}
