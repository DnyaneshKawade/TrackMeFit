// A person's own data (spec T-042a5): see a report of it (T-188), ask for
// a change or a summary (T-189), or delete the account. The database and the delete-account function check
// every rule; this only calls them.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Report } from '../engine/report'

export interface DataRequest {
  id: string
  note: string
  status: 'open' | 'closed'
  answer: string
  createdAt: string
  closedAt: string | null
  /** "coach" asks to become a coach (T-103); "change" fixes data; "summary" asks for a summary of their data (T-189). */
  kind: 'change' | 'coach' | 'summary'
}

/** What a feedback note is about (T-140a). */
export type FeedbackKind = 'problem' | 'idea' | 'other'

export interface DataStore {
  /** Totals for a period (T-188): `from` null means all time. Stats only, no rows. */
  report(from: string | null, to: string): Promise<Report>
  /** Asks the team for a summary of everything kept about this person (DPDP Act s.11). */
  askSummary(): Promise<void>
  /** This person's requests, newest first. */
  requests(): Promise<DataRequest[]>
  ask(note: string): Promise<void>
  /** Asks the owner to make this account a coach (T-103). */
  askToCoach(note: string): Promise<void>
  /** Takes back a request nobody has answered yet (T-124). */
  withdraw(id: string): Promise<void>
  /** Deletes the account and all its data, then ends the sign-in here. */
  deleteMe(): Promise<void>
  /** Sends a short note to the team (T-140a). */
  sendFeedback(kind: FeedbackKind, note: string): Promise<void>
}

/** Saves text as a file on this device. */
export function saveFile(name: string, text: string) {
  const type = name.endsWith('.csv') ? 'text/csv' : 'application/json'
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** The database's errors in plain words. */
export function dataError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e)
  if (/remove them as admin first/.test(msg)) return 'You are an admin. Ask another owner to remove you as admin first.'
  if (/not signed in/.test(msg)) return 'Please sign in again.'
  if (/duplicate key/.test(msg)) return 'We already have your request.'
  if (/violates check constraint/.test(msg)) return 'Please write what is wrong, in 1,000 letters or less.'
  if (/network|fetch/i.test(msg)) return 'No internet connection. Check it and try again.'
  return 'Something went wrong. Please try again.'
}

/** The note saved with a summary request. */
export const SUMMARY_NOTE = 'Please send me a summary of my data.'

/** A report with nothing logged. */
export const EMPTY_REPORT: Report = {
  food: { days: 0, first_day: null, avg_kcal: null, avg_protein: null, days_with_target: 0, days_near_target: 0, target: null, top_foods: [] },
  workouts: { count: 0, first_day: null, sets: 0, best: [] },
  progress: { weigh_ins: 0, first_weight: null, last_weight: null, first_waist: null, last_waist: null, photos: 0 },
}

/** An in-memory stand-in, for screen tests. */
export function memoryDataStore(
  opts: { report?: (from: string | null, to: string) => Report; requests?: DataRequest[]; refuseDelete?: string } = {},
): DataStore & { deleted: boolean; feedback: { kind: FeedbackKind; note: string }[] } {
  const requests = [...(opts.requests ?? [])]
  const store = {
    deleted: false,
    feedback: [] as { kind: FeedbackKind; note: string }[],
    async sendFeedback(kind: FeedbackKind, note: string) {
      if (!note.trim() || note.length > 1000) throw new Error('violates check constraint')
      store.feedback.push({ kind, note: note.trim() })
    },
    report: async (from: string | null, to: string) => (opts.report ? opts.report(from, to) : EMPTY_REPORT),
    async askSummary() {
      if (requests.some((r) => r.kind === 'summary' && r.status === 'open')) throw new Error('duplicate key')
      requests.push({ id: `r${requests.length + 1}`, note: SUMMARY_NOTE, status: 'open', answer: '', createdAt: new Date().toISOString(), closedAt: null, kind: 'summary' })
    },
    requests: async () => [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    async ask(note: string) {
      if (!note.trim() || note.length > 1000) throw new Error('violates check constraint')
      requests.push({ id: `r${requests.length + 1}`, note: note.trim(), status: 'open', answer: '', createdAt: new Date().toISOString(), closedAt: null, kind: 'change' })
    },
    async withdraw(id: string) {
      const i = requests.findIndex((r) => r.id === id && r.status === 'open')
      if (i >= 0) requests.splice(i, 1)
    },
    async askToCoach(note: string) {
      if (requests.some((r) => r.kind === 'coach' && r.status === 'open')) throw new Error('duplicate key')
      requests.push({ id: `r${requests.length + 1}`, note: note.trim(), status: 'open', answer: '', createdAt: new Date().toISOString(), closedAt: null, kind: 'coach' })
    },
    async deleteMe() {
      if (opts.refuseDelete) throw new Error(opts.refuseDelete)
      store.deleted = true
    },
  }
  return store
}

/** Adds a 7-day link to each row that names a file in this bucket. */
export function supabaseDataStore(sb: SupabaseClient, userId: string): DataStore {
  return {
    async report(from, to) {
      const { data, error } = await sb.rpc('my_report', { from_day: from, to_day: to })
      if (error) throw error
      return data as Report
    },
    async askSummary() {
      const { error } = await sb.from('data_requests').insert({ note: SUMMARY_NOTE, kind: 'summary' })
      if (error) throw error
    },
    async requests() {
      const { data, error } = await sb
        .from('data_requests')
        .select('id, note, status, answer, created_at, closed_at, kind')
        .eq('person_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)
      if (error) throw error
      return (data ?? []).map((r) => ({ id: r.id, note: r.note, status: r.status, answer: r.answer, createdAt: r.created_at, closedAt: r.closed_at, kind: r.kind }))
    },
    async ask(note) {
      const { error } = await sb.from('data_requests').insert({ note: note.trim() })
      if (error) throw error
    },
    async askToCoach(note) {
      const { error } = await sb.from('data_requests').insert({ note: note.trim(), kind: 'coach' })
      if (error) throw error
    },
    async sendFeedback(kind, note) {
      const { error } = await sb.from('feedback').insert({ kind, note: note.trim() })
      if (error) throw error
    },
    async withdraw(id) {
      const { error } = await sb.from('data_requests').delete().eq('id', id).eq('status', 'open')
      if (error) throw error
    },
    async deleteMe() {
      // Runs on the server, which holds the key that removes a sign-in.
      const { error } = await sb.functions.invoke('delete-account', { body: { confirm: 'DELETE' } })
      if (error) {
        const body = await (error as { context?: Response }).context?.json?.().catch(() => null)
        throw new Error((body as { error?: string } | null)?.error ?? error.message)
      }
      // The account is gone, so only this device's sign-in is left to end.
      await sb.auth.signOut({ scope: 'local' })
    },
  }
}
