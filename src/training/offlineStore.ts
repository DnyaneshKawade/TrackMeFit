// Workout logging that keeps working without a connection, for gyms with no
// signal (spec T-027b). Sessions and sets get their id on the phone and wait
// in an outbox like food entries. The last plans, viewed days, exercise
// history and feedback are kept so a session can be run offline. Editing
// plans and starting a block still need a connection.

import { createOutbox, isRefusal, readJson, type KeyValue, type Outbox, type Sync } from '../sync/outbox'
import type { Feedback } from './progression'
import type { PastSession, Plan, PlanDay, Session, SessionSummary, SetLog, WorkoutStore } from './types'

type Op =
  | { kind: 'start'; session: Session; day: PlanDay | null }
  | { kind: 'set'; sessionId: string; set: SetLog }
  | { kind: 'unset'; id: string }
  /** `setIds` lets graphs hide its sets while the delete waits. */
  | { kind: 'unsession'; id: string; setIds?: string[] }
  | { kind: 'feedback'; sessionId: string; feedback: Feedback[] }
  | { kind: 'note'; sessionId: string; note: string }

/** The session with this note, or none when it is empty. */
function withNote(s: Session, note: string | undefined): Session {
  const copy = { ...s }
  if (note) copy.note = note
  else delete copy.note
  return copy
}

/** How many viewed days and exercise histories the phone keeps. */
export const CACHED_DAYS = 14
export const CACHED_HISTORIES = 60

export function offlineWorkoutStore(
  remote: WorkoutStore,
  opts: { storage: KeyValue; accountId: string; newId?: () => string },
): WorkoutStore & { sync: Sync } {
  const { storage, accountId } = opts
  const newId = opts.newId ?? (() => crypto.randomUUID())
  const key = (name: string) => `tmf:workouts:${name}:${accountId}`
  const plansKey = key('plans')
  const daysKey = key('days')
  const historyKey = key('history')
  const feedbackKey = key('feedback')

  // Newest last; pruned from the front.
  let days = readJson<[string, Session[]][]>(storage, daysKey, [])
  let histories = readJson<[string, PastSession[]][]>(storage, historyKey, [])
  const cachedDay = (date: string) => days.find(([d]) => d === date)?.[1]
  const cacheDay = (date: string, list: Session[]) => {
    days = [...days.filter(([d]) => d !== date), [date, list] as [string, Session[]]].slice(-CACHED_DAYS)
    storage.set(daysKey, JSON.stringify(days))
  }
  /** Applies an edit to every cached session (there are at most a few a day). */
  const editCachedSessions = (edit: (s: Session) => Session) => {
    for (const [date, list] of days) cacheDay(date, list.map(edit))
  }
  const dropSetFromCache = (id: string) => editCachedSessions((s) => (s.sets.some((x) => x.id === id) ? { ...s, sets: s.sets.filter((x) => x.id !== id) } : s))
  const dropSessionFromCache = (id: string) => {
    for (const [date, list] of days) if (list.some((s) => s.id === id)) cacheDay(date, list.filter((s) => s.id !== id))
  }

  const outbox: Outbox<Op> = createOutbox<Op>({
    storage,
    key: key('outbox'),
    async send(op) {
      if (op.kind === 'start') await remote.startSession(op.session.performedOn, op.day, op.session.id)
      else if (op.kind === 'set') {
        const { id, ...set } = op.set
        await remote.addSet(op.sessionId, set, id)
      } else if (op.kind === 'unset') await remote.removeSet(op.id)
      else if (op.kind === 'unsession') await remote.deleteSession(op.id)
      else if (op.kind === 'note') await remote.saveNote(op.sessionId, op.note)
      else await remote.saveFeedback(op.sessionId, op.feedback)
    },
    createdId: (op) => (op.kind === 'start' ? op.session.id : op.kind === 'set' ? op.set.id : undefined),
    // Sets and whole workouts can be removed (T-123).
    undo: (op) => (op.kind === 'start' ? { kind: 'unsession', id: op.session.id } : { kind: 'unset', id: op.kind === 'set' ? op.set.id : '' }),
    onRefused(op) {
      if (op.kind === 'set') dropSetFromCache(op.set.id)
      if (op.kind === 'start') {
        // Its sets and answers can't be saved without it.
        const id = op.session.id
        outbox.drop((o) => (o.kind === 'set' || o.kind === 'feedback' || o.kind === 'note') && o.sessionId === id)
        dropSessionFromCache(id)
      }
    },
  })

  /** Workouts and sets waiting to be deleted, so graphs and the calendar
   * stop showing them at once, not only after the delete is sent. */
  const waitingDeletes = () => {
    const sessions = new Set<string>()
    const sets = new Set<string>()
    for (const o of outbox.ops()) {
      if (o.kind === 'unset') sets.add(o.id)
      else if (o.kind === 'unsession') {
        sessions.add(o.id)
        for (const id of o.setIds ?? []) sets.add(id)
      }
    }
    return { sessions, sets }
  }
  const hideDeleted = (list: PastSession[]): PastSession[] => {
    const { sets } = waitingDeletes()
    if (!sets.size) return list
    return list.flatMap((p) => {
      const kept = p.sets.filter((x) => !sets.has(x.id))
      return kept.length ? [{ ...p, sets: kept }] : []
    })
  }

  /** Server or cached sessions of a day with the waiting work applied on top. */
  const withOutbox = (date: string, sessions: Session[]): Session[] => {
    const pending = outbox.pendingIds()
    const ops = outbox.ops()
    const removed = new Set(ops.flatMap((o) => (o.kind === 'unset' ? [o.id] : [])))
    const known = new Set(sessions.map((s) => s.id))
    const started = ops.flatMap((o) => (o.kind === 'start' && o.session.performedOn === date && pending.has(o.session.id) && !known.has(o.session.id) ? [o.session] : []))
    const gone = new Set(ops.flatMap((o) => (o.kind === 'unsession' ? [o.id] : [])))
    return [...sessions, ...started].filter((s) => !gone.has(s.id)).map((s) => {
      const have = new Set(s.sets.map((x) => x.id))
      const added = ops.flatMap((o) => (o.kind === 'set' && o.sessionId === s.id && pending.has(o.set.id) && !have.has(o.set.id) ? [o.set] : []))
      // The latest waiting note wins over the saved one.
      const note = ops.reduce<string | undefined>((n, o) => (o.kind === 'note' && o.sessionId === s.id ? o.note.trim() : n), s.note)
      return withNote({ ...s, sets: [...s.sets, ...added].filter((x) => !removed.has(x.id)) }, note)
    })
  }

  /** Reads from the server and keeps a copy; offline, answers from the copy. */
  async function cached<T>(load: () => Promise<T>, keep: (v: T) => void, fallback: () => T | undefined): Promise<T> {
    try {
      const v = await load()
      keep(v)
      return v
    } catch (e) {
      const v = isRefusal(e) ? undefined : fallback()
      if (v === undefined) throw e
      return v
    }
  }

  /** Sends at once when nothing is waiting; otherwise (or offline) queues. */
  async function sendOrQueue<T>(direct: () => Promise<T>, op: Op): Promise<T | undefined> {
    if (outbox.isEmpty()) {
      try {
        return await direct()
      } catch (e) {
        if (isRefusal(e)) throw e
      }
    }
    outbox.push(op)
    void outbox.run()
    return undefined
  }

  const sync: Sync = {
    pendingIds: outbox.pendingIds,
    refused: outbox.refused,
    clearRefused: outbox.clearRefused,
    run: outbox.run,
    subscribe: outbox.subscribe,
    clearCache() {
      days = []
      histories = []
      for (const k of [plansKey, daysKey, historyKey, feedbackKey]) storage.remove(k)
    },
  }

  return {
    sync,
    plans: () =>
      cached(
        () => remote.plans(),
        (p) => storage.set(plansKey, JSON.stringify(p)),
        () => readJson<Plan[] | undefined>(storage, plansKey, undefined),
      ),
    savePlan: (plan) => remote.savePlan(plan),
    deletePlan: (id) => remote.deletePlan(id),
    startBlock: (planId, date, week) => remote.startBlock(planId, date, week),
    // A skip needs a connection; it is rare and changes the plan's next day.
    skipDay: (date, day, reason) => remote.skipDay(date, day, reason),
    async sessionsOn(date) {
      const list = await cached(
        () => remote.sessionsOn(date),
        (s) => cacheDay(date, s),
        // A day never viewed still shows workouts started on it offline.
        () => cachedDay(date) ?? (outbox.ops().some((o) => o.kind === 'start' && o.session.performedOn === date) ? [] : undefined),
      )
      return withOutbox(date, list)
    },
    async startSession(date, day) {
      const session: Session = { id: newId(), performedOn: date, planDayId: day?.id ?? null, name: day?.name ?? 'Workout', sets: [] }
      const saved = (await sendOrQueue(() => remote.startSession(date, day, session.id), { kind: 'start', session, day })) ?? session
      const list = cachedDay(date)
      if (list && !list.some((s) => s.id === saved.id)) cacheDay(date, [...list, saved])
      return saved
    },
    async addSet(sessionId, set) {
      const full: SetLog = { ...set, id: newId() }
      const saved = (await sendOrQueue(() => remote.addSet(sessionId, set, full.id), { kind: 'set', sessionId, set: full })) ?? full
      editCachedSessions((s) => (s.id === sessionId && !s.sets.some((x) => x.id === saved.id) ? { ...s, sets: [...s.sets, saved] } : s))
      return saved
    },
    async removeSet(id) {
      // Made on the phone and not sent yet (or being sent): cancel it.
      if (outbox.cancel(id) === 'none') await sendOrQueue(() => remote.removeSet(id), { kind: 'unset', id })
      dropSetFromCache(id)
    },
    async deleteSession(id) {
      // Its waiting sets, answers and notes go first, so nothing is sent for it.
      for (const o of outbox.ops()) if (o.kind === 'set' && o.sessionId === id) outbox.cancel(o.set.id)
      outbox.drop((o) => (o.kind === 'feedback' || o.kind === 'note') && o.sessionId === id)
      // Started on the phone and not sent yet (or being sent): cancel it.
      const setIds = days.flatMap(([, list]) => list.filter((s) => s.id === id).flatMap((s) => s.sets.map((x) => x.id)))
      if (outbox.cancel(id) === 'none') await sendOrQueue(() => remote.deleteSession(id), { kind: 'unsession', id, setIds })
      dropSessionFromCache(id)
    },
    async history(exerciseId, beforeDate, limit = 3) {
      const k = `${exerciseId}|${beforeDate}|${limit}`
      const list = await cached(
        () => remote.history(exerciseId, beforeDate, limit),
        (h) => {
          histories = [...histories.filter(([x]) => x !== k), [k, h] as [string, PastSession[]]].slice(-CACHED_HISTORIES)
          storage.set(historyKey, JSON.stringify(histories))
        },
        () => histories.find(([x]) => x === k)?.[1],
      )
      return hideDeleted(list)
    },
    // Records read many workouts, so they are not kept on the phone.
    exerciseHistory: async (exerciseId, limit) => hideDeleted(await remote.exerciseHistory(exerciseId, limit)),
    sessionsBetween: async (from, to) => hideDeleted(await remote.sessionsBetween(from, to)),
    ...(remote.countWorkouts && { countWorkouts: remote.countWorkouts.bind(remote) }),
    ...(remote.workoutDates && { workoutDates: remote.workoutDates.bind(remote) }),
    ...(remote.importWorkouts && { importWorkouts: remote.importWorkouts.bind(remote) }),
    summaries: async (from, to) => {
      const gone = waitingDeletes().sessions
      const list = await cached(
        () => remote.summaries(from, to),
        () => {},
        // Offline, the calendar shows the days kept on the phone.
        () => {
          const kept = days.filter(([d]) => d >= from && d <= to).sort(([a], [b]) => b.localeCompare(a))
          if (!kept.length) return undefined
          return kept.flatMap(([, list]) =>
            list.map((x): SessionSummary => ({ id: x.id, performedOn: x.performedOn, name: x.name, planDayId: x.planDayId, exerciseIds: [...new Set(x.sets.map((y) => y.exerciseId))] })),
          )
        },
      )
      return gone.size ? list.filter((s) => !gone.has(s.id)) : list
    },
    // Counts only, so nothing waits on the phone: offline, the save just fails (T-178).
    saveRuleEvents: remote.saveRuleEvents && ((sessionId, events) => remote.saveRuleEvents!(sessionId, events)),
    async saveFeedback(sessionId, feedback) {
      if (!feedback.length) return
      await sendOrQueue(() => remote.saveFeedback(sessionId, feedback), { kind: 'feedback', sessionId, feedback })
    },
    async saveNote(sessionId, note) {
      await sendOrQueue(() => remote.saveNote(sessionId, note), { kind: 'note', sessionId, note })
      const clean = note.trim()
      editCachedSessions((s) => (s.id === sessionId ? withNote(s, clean) : s))
    },
    feedbackSince: (date) =>
      cached(
        () => remote.feedbackSince(date),
        (f) => storage.set(feedbackKey, JSON.stringify([date, f])),
        () => {
          const [d, f] = readJson<[string, Feedback[]] | []>(storage, feedbackKey, [])
          return d === date ? f : undefined
        },
      ),
  }
}
