// Admin access (spec T-042a1): the admin's level, the second step at sign-in
// (a code from an app like Google Authenticator) and the admin team. The
// database checks every rule; this only calls it.

import type { SupabaseClient } from '@supabase/supabase-js'
import { memoryFoodAdmin, type FoodAdmin } from './foodAdmin'
import { ALL_ON, type FeatureKey, type FeatureSet } from '../features'
import type { AskMissRow } from '../ask/missGroups'

export type { AskMissRow }

export type AdminLevel = 'content' | 'owner'

/** Where this sign-in stands with the second step. */
export type SecondStep = 'on' | 'needs code' | 'not set up'

export interface AdminMember {
  userId: string
  email: string
  name: string
  level: AdminLevel
  addedAt: string
  lastActionAt: string | null
}

/** One account on the People page (T-042a2). Account facts only, no health data. */
export interface PersonRow {
  userId: string
  email: string
  phone: string
  name: string
  role: 'user' | 'coach'
  joinedAt: string
  lastActiveAt: string | null
  blocked: boolean
  confirmed: boolean
  onboarded: boolean
  coachName: string | null
  adminLevel: AdminLevel | null
}

export type AccountAction = 'block' | 'unblock' | 'delete' | 'sign out' | 'resend confirm'

/** People shown per page. */
export const PEOPLE_PAGE = 50

/** Coach statuses (T-042a3). */
export type CoachStatus = 'approved' | 'waiting' | 'needs more' | 'not approved' | 'paused'
/** The lists on the Coaches page; "waiting" also holds "needs more". */
export type CoachGroup = 'waiting' | 'approved' | 'paused' | 'not approved'
export type CoachDecision = 'approve' | 'ask more' | 'decline' | 'pause'

/** One coach in a Coaches list. */
export interface CoachRow {
  userId: string
  email: string
  name: string
  status: CoachStatus
  statusAt: string
  clients: number
  clientLimit: number
  hasDetails: boolean
}

/** One coach opened for review. */
export interface CoachFile extends CoachRow {
  note: string
  phone: string
  city: string
  years: number | null
  link: string
  answer: string
  certificates: { id: string; name: string; url: string }[]
}

/** Coaches shown per page. */
export const COACH_PAGE = 50

/** A person's request to correct their data (T-042a5). */
export interface RequestRow {
  id: string
  personId: string
  email: string
  name: string
  note: string
  status: 'open' | 'closed'
  answer: string
  createdAt: string
  closedAt: string | null
  /** Days left to answer, out of 90. */
  daysLeft: number
  /** "coach" asks to become a coach (T-103); "summary" asks for a summary of their data (T-189). */
  kind: 'change' | 'coach' | 'summary'
}

/** Requests shown per page. */
export const REQUEST_PAGE = 50

/** A note someone sent from Me (T-140a). */
export interface FeedbackRow {
  id: string
  personId: string
  email: string
  name: string
  kind: 'problem' | 'idea' | 'other'
  note: string
  createdAt: string
}

/** Feedback shown per page. */
export const FEEDBACK_PAGE = 50

/** Newest Ask questions with no answer that the Questions page loads (T-245). */
export const ASK_MISS_LIMIT = 500

/** People who joined in one week, and how many came back (T-140a). */
export interface ComeBackWeek {
  /** Monday of the week they joined. */
  weekStart: string
  joined: number
  /** People whose week 2 has passed, and how many of them came back in it. */
  reached2: number
  back2: number
  reached4: number
  back4: number
}

/** How one set rule did in the last 90 days, counts only (T-178). */
export interface RuleCount {
  rule: string
  fired: number
  applied: number
  /** For applied changes with a later workout: stronger, same or weaker then. */
  nextUp: number
  nextSame: number
  nextDown: number
}

/** Today's numbers for owners (T-042c1). */
export interface TodayCounts {
  joinedToday: number
  joinedWeek: number
  activeToday: number
  activeWeek: number
  coachesWaiting: number
  openRequests: number
  openFoodReports: number
  foodsWaiting: number
  databaseMb: number
  filesMb: number
}

/** Steps from sign-up, and feature use; counts only (T-042c2). */
export interface GrowthCounts {
  /** People who joined in the last 30 days, and how far they got. */
  joined: number
  setUp: number
  loggedFood: number
  loggedWorkout: number
  loggedWeight: number
  /** Of those whose week 2 has passed, how many came back in it. */
  reachedWeek2: number
  backWeek2: number
  /** Everyone, and how many use each part. */
  people: number
  mealPlans: number
  photos: number
  coached: number
  friends: number
}

/** Switches owners turn on and off, and the banner (T-042c5). */
export interface Switches {
  signUps: boolean
  foodSharing: boolean
  banner: string
  /** Each feature people see (T-187). */
  features: FeatureSet
}
export type SwitchKey = 'new sign-ups' | 'food sharing' | `feature:${FeatureKey}`

/** A person to check on (T-042c4). */
export interface SafetyAlert {
  kind: 'low target' | 'fast loss' | 'under 18'
  personId: string
  person: string
  email: string
  coachId: string | null
  coach: string | null
  kcal: number | null
  /** Average weekly loss over 3 weeks, in percent. */
  weeklyLoss: number | null
  age: number | null
  parentOk: boolean
  since: string
}

export interface NewFactor {
  factorId: string
  /** A picture to scan, as an image link. */
  qr: string
  /** The same key, to type in by hand. */
  secret: string
}

export interface AdminService {
  /** This person's admin level, or null if they are not an admin. */
  myLevel(): Promise<AdminLevel | null>
  secondStep(): Promise<SecondStep>
  /** Starts setting up the code app. */
  setUp(): Promise<NewFactor>
  /** Checks a 6-digit code. With no factor id it uses the one already set up. */
  verify(code: string, factorId?: string): Promise<void>
  team(): Promise<AdminMember[]>
  add(email: string, level: AdminLevel, reason: string): Promise<void>
  setLevel(userId: string, level: AdminLevel, reason: string): Promise<void>
  remove(userId: string, reason: string): Promise<void>
  /** Accounts newest first, PEOPLE_PAGE at a time; `after` is the last row shown. */
  people(search: string, after?: PersonRow): Promise<PersonRow[]>
  /** Block, unblock, delete, sign out everywhere, or resend the confirm email. */
  accountAction(userId: string, action: AccountAction, reason: string): Promise<void>
  endCoachLink(userId: string, reason: string): Promise<void>
  setRole(userId: string, role: 'user' | 'coach', reason: string): Promise<void>
  /** Coaches with one status, COACH_PAGE at a time (T-042a3). Waiting comes oldest first. */
  coaches(group: CoachGroup, after?: CoachRow): Promise<CoachRow[]>
  coach(userId: string): Promise<CoachFile>
  decideCoach(userId: string, decision: CoachDecision, reason: string): Promise<void>
  setClientLimit(userId: string, limit: number, reason: string): Promise<void>
  /** Whether new coaches wait for a check. */
  coachApproval(): Promise<boolean>
  setCoachApproval(on: boolean, reason: string): Promise<void>
  /** Signs this device in as the person, read and write, until Exit or 30 idle minutes (T-042a4). */
  viewAs(userId: string, name: string, reason: string): Promise<void>
  /** Requests with one status, REQUEST_PAGE at a time (T-042a5). Open ones come oldest first. */
  requests(status: 'open' | 'closed', after?: RequestRow): Promise<RequestRow[]>
  /** Closes a request. The person sees the answer; the log saves it. */
  closeRequest(id: string, answer: string): Promise<void>
  /** Everything kept about a person, for an owner answering a summary request (T-189). Logged. */
  personData(personId: string, reason: string): Promise<Record<string, unknown>>
  /** Makes the person a coach and closes their request (T-103). */
  makeCoach(id: string, answer: string): Promise<void>
  /** Feedback newest first, FEEDBACK_PAGE at a time (T-140a). */
  feedback(after?: FeedbackRow): Promise<FeedbackRow[]>
  /** The newest ASK_MISS_LIMIT Ask questions with no answer (T-245). Content admins too. */
  askMisses(): Promise<AskMissRow[]>
  /** Removes saved questions once a card answers them. */
  clearAskMisses(ids: number[]): Promise<void>
  /** The last 8 weeks of people joining, newest first, with week 2 and 4 return counts. */
  comeBack(): Promise<ComeBackWeek[]>
  rules(): Promise<RuleCount[]>
  today(): Promise<TodayCounts>
  safetyAlerts(): Promise<SafetyAlert[]>
  growth(): Promise<GrowthCounts>
  switches(): Promise<Switches>
  setSwitch(key: SwitchKey, on: boolean, reason: string): Promise<void>
  /** Empty hides it. At most 160 letters. */
  setBanner(text: string, reason: string): Promise<void>
  /** The Foods page (T-042b), for content admins and owners. */
  food: FoodAdmin
}

/** Database errors in plain words. */
export function adminError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e)
  if (/no account with this email/.test(msg)) return 'No account uses this email.'
  if (/already an admin/.test(msg)) return 'This person is already an admin.'
  if (/at least one owner/.test(msg)) return 'There must always be one owner.'
  if (/reason is needed|violates check constraint/.test(msg)) return 'Please write a reason.'
  if (/not on yourself/.test(msg)) return "You can't do this to your own account."
  if (/remove them as admin first/.test(msg)) return 'Remove them as admin first.'
  if (/already confirmed/.test(msg)) return 'Their email is already confirmed.'
  if (/no coach link/.test(msg)) return 'They have no coach now.'
  if (/coach has clients/.test(msg)) return 'End their client links first.'
  if (/already this role/.test(msg)) return 'They already have this role.'
  if (/they have a coach/.test(msg)) return 'They have a coach now. Their link must end first.'
  if (/admins cannot be viewed/.test(msg)) return "Admins can't be viewed."
  if (/email not confirmed/.test(msg)) return 'They must confirm their email first.'
  if (/decision not valid/.test(msg)) return 'That step does not fit their status now.'
  if (/limit not valid/.test(msg)) return 'The limit must be from 1 to 500.'
  if (/request not open/.test(msg)) return 'This request is already closed.'
  if (/report not open/.test(msg)) return 'This report is already closed.'
  if (/food not waiting/.test(msg)) return 'This food was already checked.'
  if (/banner too long/.test(msg)) return 'Keep the banner to 160 letters.'
  if (/food values not valid/.test(msg)) return 'Calories go from 0 to 950. The rest go from 0 to 100 g.'
  if (/action failed/.test(msg)) return "It didn't work. Please try again."
  if (/not allowed/.test(msg)) return 'Only owners who used the second step can do this.'
  if (/invalid totp|invalid code|expired/i.test(msg)) return 'That code is wrong or too old. Try the new one.'
  return 'Something went wrong. Please try again.'
}

/** What the app shell needs: the level now, the rest only when the tab opens. */
export interface AdminAccess {
  level(): Promise<AdminLevel | null>
  load(): Promise<AdminService>
}

export const supabaseAdminAccess = (sb: SupabaseClient): AdminAccess => ({
  async level() {
    const { data } = await sb.from('user_roles').select('level').maybeSingle()
    return (data?.level as AdminLevel | undefined) ?? null
  },
  load: () => import('./supabaseAdmin').then((m) => m.supabaseAdmin(sb)),
})

/** Wraps a ready service, for tests. */
export const readyAccess = (service: AdminService): AdminAccess => ({ level: () => service.myLevel(), load: async () => service })

/** An in-memory stand-in with the same rules, for screen tests. */
export function memoryAdmin(opts: {
  me: string
  level: AdminLevel | null
  step?: SecondStep
  team?: AdminMember[]
  accounts?: Record<string, string>
  people?: PersonRow[]
  coaches?: CoachFile[]
  coachApproval?: boolean
  requests?: RequestRow[]
  feedback?: FeedbackRow[]
  askMisses?: AskMissRow[]
  comeBack?: ComeBackWeek[]
  rules?: RuleCount[]
  food?: FoodAdmin
  today?: TodayCounts
  alerts?: SafetyAlert[]
  growth?: GrowthCounts
  switches?: Switches
}): AdminService & { log: string[] } {
  let step: SecondStep = opts.step ?? 'not set up'
  let misses = [...(opts.askMisses ?? [])]
  const team = new Map((opts.team ?? []).map((m) => [m.userId, { ...m }]))
  const log: string[] = []
  const need = (reason: string) => {
    if (opts.level !== 'owner' || step !== 'on') throw new Error('not allowed')
    if (!reason.trim()) throw new Error('a reason is needed')
  }
  const owners = () => [...team.values()].filter((m) => m.level === 'owner').length
  const people = new Map((opts.people ?? []).map((p) => [p.userId, { ...p }]))
  const person = (id: string) => {
    const p = people.get(id)
    if (!p) throw new Error('no such account')
    return p
  }
  const coaches = new Map((opts.coaches ?? []).map((c) => [c.userId, { ...c }]))
  let approvalOn = opts.coachApproval ?? false
  const coach = (id: string) => {
    const c = coaches.get(id)
    if (!c) throw new Error('not a coach')
    return c
  }
  const NEXT: Record<CoachDecision, [CoachStatus[], CoachStatus]> = {
    approve: [['waiting', 'needs more', 'not approved', 'paused'], 'approved'],
    'ask more': [['waiting', 'needs more'], 'needs more'],
    decline: [['waiting', 'needs more'], 'not approved'],
    pause: [['approved'], 'paused'],
  }
  const requests = new Map((opts.requests ?? []).map((r) => [r.id, { ...r }]))
  const switches: Switches = { signUps: true, foodSharing: true, banner: '', features: { ...ALL_ON }, ...opts.switches }
  return {
    log,
    food: opts.food ?? memoryFoodAdmin(),
    async today() {
      need('x')
      if (!opts.today) throw new Error('action failed')
      return { ...opts.today }
    },
    async safetyAlerts() {
      need('x')
      return [...(opts.alerts ?? [])]
    },
    async switches() {
      need('x')
      return { ...switches, features: { ...switches.features } }
    },
    async setSwitch(key, on, reason) {
      need(reason)
      if (key === 'new sign-ups') switches.signUps = on
      else if (key === 'food sharing') switches.foodSharing = on
      else switches.features = { ...switches.features, [key.slice('feature:'.length)]: on }
      log.push(`set switch ${key} ${on} ${reason}`)
    },
    async setBanner(text, reason) {
      need(reason)
      if (text.length > 160) throw new Error('banner too long')
      switches.banner = text.trim()
      log.push(`set banner ${text.trim()} ${reason}`)
    },
    async growth() {
      need('x')
      const none = { joined: 0, setUp: 0, loggedFood: 0, loggedWorkout: 0, loggedWeight: 0, reachedWeek2: 0, backWeek2: 0, people: 0, mealPlans: 0, photos: 0, coached: 0, friends: 0 }
      return { ...none, ...opts.growth }
    },
    async feedback(after) {
      need('x')
      const all = [...(opts.feedback ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
      const start = after ? all.findIndex((f) => f.id === after.id) + 1 : 0
      return all.slice(start, start + FEEDBACK_PAGE)
    },
    async askMisses() {
      if (!opts.level || step !== 'on') throw new Error('not allowed')
      return [...misses].sort((a, b) => b.id - a.id).slice(0, ASK_MISS_LIMIT)
    },
    async clearAskMisses(ids) {
      if (!opts.level || step !== 'on') throw new Error('not allowed')
      const gone = new Set(ids)
      misses = misses.filter((m) => !gone.has(m.id))
    },
    async comeBack() {
      need('x')
      return [...(opts.comeBack ?? [])]
    },
    async rules() {
      need('x')
      return [...(opts.rules ?? [])]
    },
    async requests(status, after) {
      need('x')
      const sign = status === 'open' ? 1 : -1
      const all = [...requests.values()]
        .filter((r) => r.status === status)
        .sort((a, b) => sign * (a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)))
      const start = after ? all.findIndex((r) => r.id === after.id) + 1 : 0
      return all.slice(start, start + REQUEST_PAGE).map((r) => ({ ...r }))
    },
    async closeRequest(id, answer) {
      need(answer)
      const r = requests.get(id)
      if (!r || r.status !== 'open') throw new Error('request not open')
      Object.assign(r, { status: 'closed', answer: answer.trim(), closedAt: '2026-10-18T12:00:00Z' })
      log.push(`close request ${r.personId} ${answer}`)
    },
    async personData(personId: string, reason: string) {
      if (opts.level !== 'owner') throw new Error('not allowed')
      log.push(`read person data ${personId} ${reason}`)
      return { person: personId }
    },
    async makeCoach(id, answer) {
      need(answer)
      const r = requests.get(id)
      if (!r || r.status !== 'open' || r.kind !== 'coach') throw new Error('request not open')
      Object.assign(r, { status: 'closed', answer: answer.trim(), closedAt: '2026-10-18T12:00:00Z' })
      log.push(`change role ${r.personId} ${answer}`)
    },
    async coaches(group, after) {
      need('x')
      const wanted: CoachStatus[] = group === 'waiting' ? ['waiting', 'needs more'] : [group]
      const sign = group === 'waiting' ? 1 : -1
      const all = [...coaches.values()]
        .filter((c) => wanted.includes(c.status))
        .sort((a, b) => sign * (a.statusAt.localeCompare(b.statusAt) || a.userId.localeCompare(b.userId)))
      const start = after ? all.findIndex((c) => c.userId === after.userId) + 1 : 0
      return all.slice(start, start + COACH_PAGE).map((c) => ({
        userId: c.userId,
        email: c.email,
        name: c.name,
        status: c.status,
        statusAt: c.statusAt,
        clients: c.clients,
        clientLimit: c.clientLimit,
        hasDetails: c.hasDetails,
      }))
    },
    async coach(userId) {
      need('x')
      const c = coach(userId)
      return { ...c, certificates: [...c.certificates] }
    },
    async decideCoach(userId, decision, reason) {
      need(reason)
      const c = coach(userId)
      const [from, to] = NEXT[decision]
      if (!from.includes(c.status)) throw new Error('decision not valid')
      Object.assign(c, { status: to, note: reason.trim(), statusAt: '2026-10-18T12:00:00Z' })
      log.push(`coach ${decision} ${userId} ${reason}`)
    },
    async setClientLimit(userId, limit, reason) {
      need(reason)
      const c = coach(userId)
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new Error('limit not valid')
      c.clientLimit = limit
      log.push(`set client limit ${userId} ${reason}`)
    },
    async viewAs(userId, _name, reason) {
      need(reason)
      const p = person(userId)
      if (userId === opts.me) throw new Error('not on yourself')
      if (p.adminLevel) throw new Error('admins cannot be viewed')
      if (!p.confirmed) throw new Error('email not confirmed')
      log.push(`view as ${userId} ${reason}`)
    },
    coachApproval: async () => approvalOn,
    async setCoachApproval(on, reason) {
      need(reason)
      approvalOn = on
      log.push(`set switch ${on ? 'on' : 'off'} ${reason}`)
    },
    async people(search, after) {
      need('x')
      const q = search.trim().toLowerCase()
      const all = [...people.values()]
        .filter((p) => !q || [p.email, p.name, p.phone].some((v) => v.toLowerCase().includes(q)))
        .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt) || b.userId.localeCompare(a.userId))
      const start = after ? all.findIndex((p) => p.userId === after.userId) + 1 : 0
      return all.slice(start, start + PEOPLE_PAGE).map((p) => ({ ...p }))
    },
    async accountAction(userId, action, reason) {
      need(reason)
      const p = person(userId)
      if ((action === 'block' || action === 'delete') && userId === opts.me) throw new Error('not on yourself')
      if ((action === 'block' || action === 'delete') && p.adminLevel) throw new Error('remove them as admin first')
      if (action === 'resend confirm' && p.confirmed) throw new Error('already confirmed')
      log.push(`${action} ${userId} ${reason}`)
      if (action === 'block') p.blocked = true
      if (action === 'unblock') p.blocked = false
      if (action === 'delete') people.delete(userId)
    },
    async endCoachLink(userId, reason) {
      need(reason)
      const p = person(userId)
      if (!p.coachName) throw new Error('no coach link')
      p.coachName = null
      log.push(`end coach link ${userId} ${reason}`)
    },
    async setRole(userId, role, reason) {
      need(reason)
      const p = person(userId)
      if (p.role === role) throw new Error('already this role')
      p.role = role
      log.push(`change role ${userId} ${reason}`)
    },
    myLevel: async () => opts.level,
    secondStep: async () => step,
    setUp: async () => ({ factorId: 'f1', qr: 'data:image/svg+xml;utf8,<svg/>', secret: 'ABCD EFGH' }),
    async verify(code) {
      if (code.replace(/\D/g, '') !== '123456') throw new Error('Invalid TOTP code entered')
      step = 'on'
    },
    async team() {
      need('x')
      return [...team.values()]
    },
    async add(email, level, reason) {
      need(reason)
      const userId = opts.accounts?.[email.trim().toLowerCase()]
      if (!userId) throw new Error('no account with this email')
      if (team.has(userId)) throw new Error('already an admin')
      team.set(userId, { userId, email: email.trim().toLowerCase(), name: '', level, addedAt: '2026-10-18', lastActionAt: null })
      log.push(`add admin ${userId} ${reason}`)
    },
    async setLevel(userId, level, reason) {
      need(reason)
      const m = team.get(userId)
      if (!m) throw new Error('not an admin')
      if (m.level === 'owner' && level !== 'owner' && owners() === 1) throw new Error('there must be at least one owner')
      m.level = level
      log.push(`change admin level ${userId} ${reason}`)
    },
    async remove(userId, reason) {
      need(reason)
      const m = team.get(userId)
      if (!m) throw new Error('not an admin')
      if (m.level === 'owner' && owners() === 1) throw new Error('there must be at least one owner')
      team.delete(userId)
      log.push(`remove admin ${userId} ${reason}`)
    },
  }
}
