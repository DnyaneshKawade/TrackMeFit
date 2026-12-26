// Coach links (spec T-026a): a coach makes a one-time code, the person who
// enters it joins that coach. Either side can end the link.

import type { Activity } from '../engine/dropRisk'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Nudge } from '../engine/coachNudges'
import type { Habit } from '../engine/habits'
import type { Payment, PaySettings } from '../engine/coachPay'
import type { ClientSummary, Goal } from '../engine/attention'
import { shiftDate } from '../log/types'

export interface Invite {
  code: string
  expiresAt: string
}

export interface CoachLink {
  id: string
  /** The other person: the client for a coach, the coach for a client. */
  personId: string
  name: string
  /** The coach is paused by Track Me Fit (T-042a3); only set for a client's coach. */
  paused?: boolean
  /** When the client said yes to sharing (T-087); only set for a client's coach. */
  since?: string | null
  /** What the client shares beyond the basics (T-096); only set for a client's coach. */
  shares?: Shares
}

/** Parts a client chooses to share with their coach (T-096). Both start off. */
export interface Shares {
  photos: boolean
  health: boolean
}

export const NO_SHARES: Shares = { photos: false, health: false }

/** A link that ended in the last 30 days (T-094). */
export interface LinkEnd {
  linkId: string
  /** The other person. */
  name: string
  endedAt: string
  /** Who ended it: this person, the other person, or the app (an owner). */
  by: 'me' | 'them' | 'app'
}

/** A client in the coach's list, with what the attention rules need (T-026b). */
export type ClientRow = ClientSummary & { linkId: string }

export interface CoachStore {
  /** The person's active coach, if any. */
  myCoach(): Promise<CoachLink | null>
  /** The coach's name for a code, without using the code up (T-087). */
  lookup(code: string): Promise<string>
  /** Joins the coach whose code this is; returns the coach's name. */
  join(code: string): Promise<string>
  /** A coach's active clients with last week's numbers, in two requests. */
  clients(today: string): Promise<ClientRow[]>
  /** A new one-time code for a coach, valid for 7 days. */
  createInvite(): Promise<Invite>
  /** A coach's codes that still work, newest first (T-095). */
  invites(): Promise<Invite[]>
  /** Cancels a code so nobody can use it (T-095). */
  cancelInvite(code: string): Promise<void>
  /** Ends a link, from either side. */
  end(linkId: string): Promise<void>
  /** The client turns photos and health answers on or off for their coach (T-096). */
  setShares(linkId: string, shares: Shares): Promise<void>
  /** Links that ended in the last 30 days, newest first (T-094). */
  recentEnds(): Promise<LinkEnd[]>
  /** Most active clients a coach may have (T-026i). */
  clientLimit(): Promise<number>
  /** The coach's automatic messages (T-287). */
  nudges?(): Promise<Nudge[]>
  saveNudge?(n: Nudge): Promise<void>
  /** Habits the coach set on a link, with days ticked since `from` (T-289). */
  habits?(linkId: string, from: string): Promise<Habit[]>
  addHabit?(linkId: string, body: string): Promise<Habit>
  removeHabit?(id: string): Promise<void>
  /** The client ticks or unticks a habit for a day. */
  tickHabit?(id: string, day: string, done: boolean): Promise<void>
  /** The coach's own UPI ID and fee (T-142). */
  paySettings?(): Promise<PaySettings | null>
  savePaySettings?(s: PaySettings): Promise<void>
  /** A client's coach's UPI ID and fee, to pay them. */
  coachPaySettings?(coachId: string): Promise<PaySettings | null>
  payments?(linkId: string): Promise<Payment[]>
  /** The client says they paid; or the coach records cash as confirmed. */
  addPayment?(linkId: string, amount: number, paidOn: string, confirmed: boolean): Promise<Payment>
  confirmPayment?(id: string): Promise<void>
  /** Group board (T-290): members ranked by habit days in the last 7 days. */
  groupBoard?(today: string): Promise<BoardRow[]>
  inGroup?(linkId: string): Promise<boolean>
  setInGroup?(linkId: string, on: boolean): Promise<void>
  /** Result shares (T-292): the coach asks, the client answers. Newest first. */
  resultShares?(linkId: string): Promise<ResultShare[]>
  askResultShare?(linkId: string, body: string): Promise<ResultShare>
  answerResultShare?(id: string, yes: boolean): Promise<void>
  /** Clients (of these) with a check-in from the last 2 weeks still waiting
   * for a reply (T-293). One request for all clients. */
  openCheckIns?(clientIds: string[], today: string): Promise<Set<string>>
  /** Four weeks of activity per client, for the drop-off radar (T-294). One request. */
  activity?(today: string): Promise<Map<string, Activity>>
}

export interface ResultShare {
  id: string
  body: string
  status: 'asked' | 'yes' | 'no'
}

export interface BoardRow {
  firstName: string
  days: number
  isMe: boolean
}

/** Clients a coach may have unless an admin changes it. */
export const CLIENT_LIMIT = 30

/** "ABCDE12345" shown as "ABCDE-12345" so it is easy to read out. */
export const showCode = (code: string) => (code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code)

/** The message a coach sends, ready for WhatsApp. */
export const inviteMessage = (code: string) =>
  `Join me as your coach on Track Me Fit. Open the app and go to Progress. Enter this code under Your coach: ${showCode(code)}`

/** A client row with nothing logged yet, for tests and new clients. */
export const emptyClient = (linkId: string, name: string): ClientRow => ({
  linkId,
  clientId: `client-${linkId}`,
  name,
  goal: null,
  trainingDays: null,
  lastFoodOn: null,
  foodDays: 0,
  avgKcal: null,
  avgProteinG: null,
  targetKcal: null,
  targetProteinG: null,
  weighIns: [],
  workouts: 0,
  lastWorkoutOn: null,
})

/** For tests and offline previews: codes map to coach names. */
export function memoryCoachStore(
  start: {
    coach?: CoachLink | null
    clients?: ClientRow[]
    codes?: Record<string, string>
    limit?: number
    fullCodes?: string[]
    ends?: LinkEnd[]
    invites?: Invite[]
    /** The group board as the server would return it (T-290). */
    board?: BoardRow[]
    openCheckIns?: string[]
    activity?: { [clientId: string]: Activity }
  } = {},
): CoachStore {
  const limit = start.limit ?? CLIENT_LIMIT
  const nudges = new Map<string, Nudge>()
  let habitList: { id: string; linkId: string; body: string; done: Set<string> }[] = []
  let pay: PaySettings | null = null
  const paid: (Payment & { linkId: string })[] = []
  const group = new Set<string>()
  const shares: (ResultShare & { linkId: string })[] = []
  let board: BoardRow[] = start.board ?? []
  // Codes from coaches who have no room left.
  const full = new Set(start.fullCodes ?? [])
  let coach = start.coach ?? null
  let clients = [...(start.clients ?? [])]
  let ends = [...(start.ends ?? [])]
  let open: Invite[] = [...(start.invites ?? [])]
  const codes = new Map(Object.entries(start.codes ?? {}))
  let n = 0
  const clean = (code: string) => code.replace(/[^a-z0-9]/gi, '').toUpperCase()
  const lookup = async (code: string) => {
    const name = codes.get(clean(code))
    if (name === undefined) throw new Error('invite not valid')
    if (full.has(clean(code))) throw new Error('coach is full')
    return name
  }
  return {
    async myCoach() {
      return coach
    },
    lookup,
    async join(code) {
      const name = await lookup(code)
      codes.delete(clean(code))
      coach = { id: `link-${++n}`, personId: `coach-${n}`, name, since: new Date().toISOString(), shares: NO_SHARES }
      return name
    },
    async clients() {
      return [...clients]
    },
    async createInvite() {
      if (clients.length >= limit) throw new Error('client limit reached')
      const code = `ABCDE${String(++n).padStart(5, '0')}`
      const invite = { code, expiresAt: '2026-10-22T00:00:00Z' }
      open = [invite, ...open]
      return invite
    },
    async invites() {
      return [...open]
    },
    async cancelInvite(code) {
      open = open.filter((i) => i.code !== code)
    },
    async end(id) {
      const name = coach?.id === id ? coach.name : clients.find((c) => c.linkId === id)?.name
      if (name) ends = [{ linkId: id, name, endedAt: new Date().toISOString(), by: 'me' }, ...ends]
      if (coach?.id === id) coach = null
      clients = clients.filter((c) => c.linkId !== id)
    },
    async setShares(id, shares) {
      if (coach?.id !== id) throw new Error('not your coach')
      coach = { ...coach, shares: { ...shares } }
    },
    async recentEnds() {
      return [...ends]
    },
    async clientLimit() {
      return limit
    },
    async nudges() {
      return [...nudges.values()]
    },
    async saveNudge(n: Nudge) {
      nudges.set(n.kind, { ...n })
    },
    async habits(linkId: string, from: string) {
      return habitList.filter((h) => h.linkId === linkId).map((h) => ({ id: h.id, body: h.body, done: [...h.done].filter((d) => d >= from).sort() }))
    },
    async addHabit(linkId: string, body: string) {
      if (habitList.filter((h) => h.linkId === linkId).length >= 3) throw new Error('A client can have 3 habits at most.')
      const h = { id: `h${habitList.length + 1}`, linkId, body: body.trim(), done: new Set<string>() }
      habitList.push(h)
      return { id: h.id, body: h.body, done: [] }
    },
    async removeHabit(id: string) {
      habitList = habitList.filter((h) => h.id !== id)
    },
    async paySettings() {
      return pay
    },
    async savePaySettings(s: PaySettings) {
      pay = { ...s }
    },
    async coachPaySettings() {
      return pay
    },
    async payments(linkId: string) {
      return paid.filter((p) => p.linkId === linkId).map((p) => ({ id: p.id, amount: p.amount, paidOn: p.paidOn, status: p.status })).sort((a, b) => b.paidOn.localeCompare(a.paidOn))
    },
    async addPayment(linkId: string, amount: number, paidOn: string, confirmed: boolean) {
      const p = { id: `p${paid.length + 1}`, linkId, amount, paidOn, status: confirmed ? ('confirmed' as const) : ('claimed' as const) }
      paid.push(p)
      return { id: p.id, amount, paidOn, status: p.status }
    },
    async confirmPayment(id: string) {
      const p = paid.find((x) => x.id === id)
      if (p) p.status = 'confirmed'
    },
    async groupBoard() {
      return board
    },
    async inGroup(linkId: string) {
      return group.has(linkId)
    },
    async activity() {
      return new Map(Object.entries(start.activity ?? {}))
    },
    async openCheckIns(clientIds: string[]) {
      return new Set((start.openCheckIns ?? []).filter((id) => clientIds.includes(id)))
    },
    async resultShares(linkId: string) {
      return shares.filter((s) => s.linkId === linkId).map((s) => ({ id: s.id, body: s.body, status: s.status })).reverse()
    },
    async askResultShare(linkId: string, body: string) {
      const s = { id: `r${shares.length + 1}`, linkId, body, status: 'asked' as const }
      shares.push(s)
      return { id: s.id, body, status: s.status }
    },
    async answerResultShare(id: string, yes: boolean) {
      const s = shares.find((x) => x.id === id)
      if (s && s.status === 'asked') s.status = yes ? 'yes' : 'no'
    },
    async setInGroup(linkId: string, on: boolean) {
      if (on) group.add(linkId)
      else {
        group.delete(linkId)
        board = board.filter((r) => !r.isMe)
      }
    },
    async tickHabit(id: string, day: string, done: boolean) {
      const h = habitList.find((x) => x.id === id)
      if (!h) throw new Error('No habit')
      if (done) h.done.add(day)
      else h.done.delete(day)
    },
  }
}

interface SummaryRow {
  link_id: string
  client_id: string
  full_name: string
  goal: Goal | null
  training_days: number | null
  last_food_on: string | null
  food_days: number
  avg_kcal: number | string | null
  avg_protein_g: number | string | null
  target_kcal: number | null
  target_protein_g: number | null
  workouts: number
  last_workout_on: string | null
}

type LinkRow = {
  id: string
  coach_id: string
  consented_at?: string | null
  share_photos?: boolean
  share_health?: boolean
  coach: { full_name: string; coach_status?: string } | null
}

export function supabaseCoachStore(sb: SupabaseClient, userId: string): CoachStore {
  // The coach's name comes with the link in one request.
  const select = 'id, coach_id, consented_at, share_photos, share_health, coach:profiles!coach_clients_coach_id_fkey(full_name, coach_status)'
  return {
    async myCoach() {
      const { data, error } = await sb.from('coach_clients').select(select).eq('client_id', userId).eq('status', 'active').limit(1)
      if (error) throw error
      const r = (data as unknown as LinkRow[])[0]
      return r
        ? {
            id: r.id,
            personId: r.coach_id,
            name: r.coach?.full_name || 'Your coach',
            paused: !!r.coach?.coach_status && r.coach.coach_status !== 'approved',
            since: r.consented_at ?? null,
            shares: { photos: !!r.share_photos, health: !!r.share_health },
          }
        : null
    },
    async lookup(code) {
      const { data, error } = await sb.rpc('coach_for_code', { invite_code: code })
      if (error) throw error
      return (data as string) || 'Your coach'
    },
    async join(code) {
      const { data, error } = await sb.rpc('join_coach', { invite_code: code })
      if (error) throw error
      return (data as string) || 'your coach'
    },
    async clients(today) {
      const { data, error } = await sb.rpc('client_summaries', { today })
      if (error) throw error
      const rows = data as SummaryRow[]
      if (!rows.length) return []
      // Weigh-ins for every client in one request, three weeks back.
      const w = await sb
        .from('weigh_ins')
        .select('user_id, measured_on, weight_kg')
        .in('user_id', rows.map((r) => r.client_id))
        .gte('measured_on', shiftDate(today, -21))
      if (w.error) throw w.error
      const byClient = new Map<string, { date: string; kg: number }[]>()
      for (const x of w.data as { user_id: string; measured_on: string; weight_kg: number | string }[]) {
        const list = byClient.get(x.user_id) ?? []
        list.push({ date: x.measured_on, kg: Number(x.weight_kg) })
        byClient.set(x.user_id, list)
      }
      const num = (v: number | string | null) => (v === null ? null : Number(v))
      return rows.map((r) => ({
        linkId: r.link_id,
        clientId: r.client_id,
        name: r.full_name || 'No name yet',
        goal: r.goal,
        trainingDays: r.training_days,
        lastFoodOn: r.last_food_on,
        foodDays: r.food_days,
        avgKcal: num(r.avg_kcal),
        avgProteinG: num(r.avg_protein_g),
        targetKcal: r.target_kcal,
        targetProteinG: r.target_protein_g,
        weighIns: byClient.get(r.client_id) ?? [],
        workouts: r.workouts,
        lastWorkoutOn: r.last_workout_on,
      }))
    },
    async createInvite() {
      const { data, error } = await sb.from('coach_invites').insert({ coach_id: userId }).select('code, expires_at').single()
      if (error) throw error
      const row = data as { code: string; expires_at: string }
      return { code: row.code, expiresAt: row.expires_at }
    },
    async invites() {
      const { data, error } = await sb
        .from('coach_invites')
        .select('code, expires_at')
        .eq('coach_id', userId)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data as { code: string; expires_at: string }[]).map((r) => ({ code: r.code, expiresAt: r.expires_at }))
    },
    async cancelInvite(code) {
      const { error } = await sb.from('coach_invites').delete().eq('code', code)
      if (error) throw error
    },
    async end(id) {
      const { error } = await sb.from('coach_clients').update({ status: 'ended' }).eq('id', id)
      if (error) throw error
    },
    async setShares(id, shares) {
      const { error } = await sb.rpc('set_coach_shares', { link: id, photos: shares.photos, health: shares.health })
      if (error) throw error
    },
    async recentEnds() {
      const { data, error } = await sb.rpc('recent_link_ends')
      if (error) throw error
      return (data as { link_id: string; other_name: string | null; ended_at: string; ended_by_me: boolean; ended_by_other: boolean }[]).map((r) => ({
        linkId: r.link_id,
        name: r.other_name || 'Someone',
        endedAt: r.ended_at,
        by: r.ended_by_me ? 'me' : r.ended_by_other ? 'them' : 'app',
      }))
    },
    async clientLimit() {
      const { data, error } = await sb.from('profiles').select('client_limit').eq('id', userId).single()
      if (error) throw error
      return (data as { client_limit: number }).client_limit
    },
    async nudges() {
      const { data, error } = await sb.from('coach_nudges').select('kind, is_on, body')
      if (error) throw error
      return (data as { kind: Nudge['kind']; is_on: boolean; body: string }[]).map((r) => ({ kind: r.kind, isOn: r.is_on, body: r.body }))
    },
    async habits(linkId: string, from: string) {
      const { data, error } = await sb
        .from('coach_habits')
        .select('id, body, habit_ticks(done_on)')
        .eq('link_id', linkId)
        .gte('habit_ticks.done_on', from)
        .order('created_at')
      if (error) throw error
      return (data as { id: string; body: string; habit_ticks: { done_on: string }[] }[]).map((h) => ({ id: h.id, body: h.body, done: h.habit_ticks.map((t) => t.done_on).sort() }))
    },
    async paySettings() {
      const { data, error } = await sb.from('coach_pay_settings').select('upi_id, monthly_fee').eq('coach_id', userId).maybeSingle()
      if (error) throw error
      return data ? { upiId: (data as { upi_id: string }).upi_id, monthlyFee: (data as { monthly_fee: number }).monthly_fee } : null
    },
    async savePaySettings(s: PaySettings) {
      const { error } = await sb.from('coach_pay_settings').upsert({ upi_id: s.upiId.trim(), monthly_fee: s.monthlyFee, updated_at: new Date().toISOString() }, { onConflict: 'coach_id' })
      if (error) throw error
    },
    async coachPaySettings(coachId: string) {
      const { data, error } = await sb.from('coach_pay_settings').select('upi_id, monthly_fee').eq('coach_id', coachId).maybeSingle()
      if (error) throw error
      return data ? { upiId: (data as { upi_id: string }).upi_id, monthlyFee: (data as { monthly_fee: number }).monthly_fee } : null
    },
    async payments(linkId: string) {
      const { data, error } = await sb.from('coach_payments').select('id, amount, paid_on, status').eq('link_id', linkId).order('paid_on', { ascending: false }).limit(12)
      if (error) throw error
      return (data as { id: string; amount: number; paid_on: string; status: Payment['status'] }[]).map((r) => ({ id: r.id, amount: r.amount, paidOn: r.paid_on, status: r.status }))
    },
    async addPayment(linkId: string, amount: number, paidOn: string, confirmed: boolean) {
      const status = confirmed ? 'confirmed' : 'claimed'
      const { data, error } = await sb.from('coach_payments').insert({ link_id: linkId, amount, paid_on: paidOn, status }).select('id').single()
      if (error) throw error
      return { id: (data as { id: string }).id, amount, paidOn, status: status as Payment['status'] }
    },
    async groupBoard(today: string) {
      const { data, error } = await sb.rpc('coach_group_board', { p_today: today })
      if (error) throw error
      return (data as { first_name: string; days: number; is_me: boolean }[]).map((r) => ({ firstName: r.first_name, days: r.days, isMe: r.is_me }))
    },
    async activity(today: string) {
      const { data, error } = await sb.rpc('client_activity', { p_today: today })
      if (error) throw error
      type R = { client_id: string; coached_since: string; food_weeks: number[]; workout_weeks: number[]; last_check_in: string | null }
      return new Map((data as R[]).map((r) => [r.client_id, { coachedSince: r.coached_since, foodWeeks: r.food_weeks, workoutWeeks: r.workout_weeks, lastCheckIn: r.last_check_in }]))
    },
    async openCheckIns(clientIds: string[], today: string) {
      if (!clientIds.length) return new Set<string>()
      const from = new Date(today + 'T00:00:00')
      from.setDate(from.getDate() - 14)
      const since = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`
      const { data, error } = await sb.from('check_ins').select('user_id').in('user_id', clientIds).is('coach_reply', null).gte('week_start', since)
      if (error) throw error
      return new Set((data as { user_id: string }[]).map((r) => r.user_id))
    },
    async resultShares(linkId: string) {
      const { data, error } = await sb.from('result_shares').select('id, body, status').eq('link_id', linkId).order('created_at', { ascending: false }).limit(5)
      if (error) throw error
      return data as ResultShare[]
    },
    async askResultShare(linkId: string, body: string) {
      const { data, error } = await sb.from('result_shares').insert({ link_id: linkId, body }).select('id, body, status').single()
      if (error) throw error
      return data as ResultShare
    },
    async answerResultShare(id: string, yes: boolean) {
      const { error } = await sb.from('result_shares').update({ status: yes ? 'yes' : 'no', answered_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    async inGroup(linkId: string) {
      const { data, error } = await sb.from('group_members').select('link_id').eq('link_id', linkId).maybeSingle()
      if (error) throw error
      return !!data
    },
    async setInGroup(linkId: string, on: boolean) {
      const { error } = on
        ? await sb.from('group_members').upsert({ link_id: linkId }, { onConflict: 'link_id', ignoreDuplicates: true })
        : await sb.from('group_members').delete().eq('link_id', linkId)
      if (error) throw error
    },
    async confirmPayment(id: string) {
      const { error } = await sb.from('coach_payments').update({ status: 'confirmed' }).eq('id', id)
      if (error) throw error
    },
    async addHabit(linkId: string, body: string) {
      const { data, error } = await sb.from('coach_habits').insert({ link_id: linkId, body: body.trim() }).select('id, body').single()
      if (error) throw error
      return { ...(data as { id: string; body: string }), done: [] }
    },
    async removeHabit(id: string) {
      const { error } = await sb.from('coach_habits').delete().eq('id', id)
      if (error) throw error
    },
    async tickHabit(id: string, day: string, done: boolean) {
      const { error } = done
        ? await sb.from('habit_ticks').upsert({ habit_id: id, done_on: day }, { onConflict: 'habit_id,done_on', ignoreDuplicates: true })
        : await sb.from('habit_ticks').delete().eq('habit_id', id).eq('done_on', day)
      if (error) throw error
    },
    async saveNudge(n: Nudge) {
      const { error } = await sb.from('coach_nudges').upsert({ kind: n.kind, is_on: n.isOn, body: n.body.trim(), updated_at: new Date().toISOString() }, { onConflict: 'coach_id,kind' })
      if (error) throw error
    },
  }
}

/** What a client shares with this coach, read by the coach (T-096). */
export async function supabaseShares(sb: SupabaseClient, clientId: string): Promise<Shares> {
  const { data, error } = await sb.from('coach_clients').select('share_photos, share_health').eq('client_id', clientId).eq('status', 'active').limit(1)
  if (error) throw error
  const r = (data as { share_photos: boolean; share_health: boolean }[])[0]
  return r ? { photos: r.share_photos, health: r.share_health } : NO_SHARES
}
