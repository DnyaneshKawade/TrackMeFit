import { latestFeedback, type FeedbackRow } from './feedback'
import { MAX_RECORD_SESSIONS, MAX_SUMMARIES, type NewSet, type Plan, type PlanDay, type Session, type PastSession, type RuleEvent, type SessionSummary, type SetLog, type WorkoutStore } from './types'

export function memoryWorkoutStore(
  /** Pass `ruleEvents` to see what a test saved (T-178). */
  init: { plans?: Plan[]; sessions?: Session[]; feedback?: (FeedbackRow & { sessionId: string })[]; ruleEvents?: (RuleEvent & { sessionId: string })[] } = {},
): WorkoutStore {
  let n = 100
  const id = () => String(n++)
  let plans: Plan[] = structuredClone(init.plans ?? [])
  const sessions: Session[] = structuredClone(init.sessions ?? [])
  const feedback: (FeedbackRow & { sessionId: string; order: number })[] = (init.feedback ?? []).map((f, order) => ({ ...f, order }))
  const ruleEvents = init.ruleEvents ?? []
  const store: WorkoutStore = {
    async plans() {
      return structuredClone(plans)
    },
    async savePlan(plan) {
      const saved: Plan = { hardWeeks: 4, ...structuredClone(plan), id: plan.id ?? id() }
      saved.days = saved.days.map((d) => ({ ...d, id: d.id ?? id() }))
      plans = [...plans.filter((p) => p.id !== saved.id), saved]
      return structuredClone(saved)
    },
    async deletePlan(planId) {
      plans = plans.filter((p) => p.id !== planId)
    },
    async sessionsOn(date) {
      return structuredClone(sessions.filter((s) => s.performedOn === date))
    },
    async startSession(date, day: PlanDay | null, given?: string) {
      const old = given && sessions.find((s) => s.id === given)
      if (old) return structuredClone(old)
      const s: Session = { id: given ?? id(), performedOn: date, planDayId: day?.id ?? null, name: day?.name ?? 'Workout', sets: [] }
      sessions.push(s)
      return structuredClone(s)
    },
    async skipDay(date, day, reason) {
      const why = reason?.trim()
      sessions.push({ id: id(), performedOn: date, planDayId: day.id ?? null, name: day.name, sets: [], skipped: why ? { reason: why } : {} })
    },
    async addSet(sessionId, set: NewSet, given?: string) {
      const session = sessions.find((s) => s.id === sessionId)
      if (!session) throw Object.assign(new Error('no such session'), { code: '23503' })
      const old = given && session.sets.find((x) => x.id === given)
      if (old) return { ...old }
      const row: SetLog = { ...set, id: given ?? id() }
      session.sets.push(row)
      return row
    },
    async removeSet(setId) {
      for (const s of sessions) s.sets = s.sets.filter((x) => x.id !== setId)
    },
    async deleteSession(sessionId) {
      const i = sessions.findIndex((s) => s.id === sessionId)
      if (i >= 0) sessions.splice(i, 1)
      for (let j = feedback.length - 1; j >= 0; j--) if (feedback[j].sessionId === sessionId) feedback.splice(j, 1)
    },
    async history(exerciseId, beforeDate, limit = 3) {
      return sessions
        .filter((s) => s.performedOn < beforeDate)
        .map((s) => ({ performedOn: s.performedOn, sets: s.sets.filter((x) => x.exerciseId === exerciseId) }))
        .filter((s) => s.sets.length)
        .sort((a, b) => b.performedOn.localeCompare(a.performedOn))
        .slice(0, limit)
    },
    async exerciseHistory(exerciseId, limit = MAX_RECORD_SESSIONS) {
      return store.history(exerciseId, '9999-12-31', limit)
    },
    async countWorkouts() {
      return sessions.filter((s) => !s.skipped).length
    },
    async summaries(from, to) {
      return sessions
        .filter((s) => s.performedOn >= from && s.performedOn <= to)
        .sort((a, b) => b.performedOn.localeCompare(a.performedOn))
        .slice(0, MAX_SUMMARIES)
        .map((s): SessionSummary => ({ id: s.id, performedOn: s.performedOn, name: s.name, planDayId: s.planDayId, exerciseIds: [...new Set(s.sets.map((x) => x.exerciseId))], ...(s.skipped ? { skipped: s.skipped } : {}) }))
    },
    async sessionsBetween(from, to) {
      return sessions
        .filter((s) => s.performedOn >= from && s.performedOn <= to && s.sets.length)
        .sort((a, b) => b.performedOn.localeCompare(a.performedOn))
        .slice(0, MAX_SUMMARIES)
        .map((s): PastSession => ({ performedOn: s.performedOn, sets: s.sets.map((x) => ({ ...x })) }))
    },
    async saveNote(sessionId, note) {
      const s = sessions.find((x) => x.id === sessionId)
      if (!s) throw Object.assign(new Error('no such session'), { code: '23503' })
      if (note.trim()) s.note = note.trim()
      else delete s.note
    },
    async saveRuleEvents(sessionId, list) {
      // Like the database: one row per muscle per workout; a repeat save is ignored.
      for (const e of list) if (!ruleEvents.some((x) => x.sessionId === sessionId && x.muscle === e.muscle)) ruleEvents.push({ ...e, sessionId })
    },
    async saveFeedback(sessionId, list) {
      // Like the database: a later save fills in its answers and keeps the rest (T-082g).
      for (const f of list) {
        const i = feedback.findIndex((x) => x.sessionId === sessionId && x.muscle === f.muscle)
        const had = i >= 0 ? feedback.splice(i, 1)[0] : undefined
        feedback.push({ ...had, ...f, sessionId, order: had?.order ?? feedback.length + 1000 })
      }
    },
    async feedbackSince(date) {
      const dated = feedback
        .map((f) => ({ f, on: sessions.find((s) => s.id === f.sessionId)?.performedOn ?? '' }))
        .filter((x) => x.on >= date)
        .sort((a, b) => a.on.localeCompare(b.on) || a.f.order - b.f.order)
      return latestFeedback(dated.map(({ f }) => f))
    },
    async workoutDates(from, to) {
      return new Set(sessions.filter((s) => s.performedOn >= from && s.performedOn <= to).map((s) => s.performedOn))
    },
    async importWorkouts(list) {
      for (const w of list) sessions.push({ id: id(), performedOn: w.performedOn, planDayId: null, name: 'Workout', note: w.note, sets: w.sets.map((x) => ({ ...x, id: id() })) })
      return list.length
    },
    async startBlock(planId, date, week = 1) {
      plans = plans.map((p) => (p.id === planId ? { ...p, blockStartedOn: date, blockStartWeek: week } : p))
    },
  }
  return store
}
