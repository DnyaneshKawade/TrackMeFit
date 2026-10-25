// Sends the phone alerts due this hour (spec T-163b). Kept free of Deno and
// Supabase imports so it can be tested; index.ts wires it up. Runs every
// hour from a database timer.

import { alertsDue, type Alert, type AlertKind, type LogTime } from './rules.ts'

/** One person from alert_candidates. */
export interface Candidate {
  userId: string
  food: boolean
  weekly: boolean
  coach: boolean
  logTime: LogTime | null
  loggedToday: boolean
  loggedYesterday: boolean
  weeklyDue: boolean
  coachUnread: number
  sentToday: AlertKind[]
}

export interface Phone {
  userId: string
  endpoint: string
  p256dh: string
  auth: string
}

export interface AlertDeps {
  candidates(today: string): Promise<Candidate[]>
  /** Every phone of these people, in one read. */
  phones(userIds: string[]): Promise<Phone[]>
  /** Sends one push; gives the push service's HTTP status. */
  push(phone: Phone, payload: string): Promise<number>
  /** Saves alerts sent, in one write. */
  logSent(rows: { userId: string; kind: AlertKind; sentOn: string }[]): Promise<void>
  /** Removes phones the push service no longer knows, in one write. */
  dropPhones(endpoints: string[]): Promise<void>
}

/** India time: the date and hour now. */
export function indiaNow(now: Date): { today: string; hour: number } {
  const ist = new Date(now.getTime() + 330 * 60_000)
  return { today: ist.toISOString().slice(0, 10), hour: ist.getUTCHours() }
}

export async function sendAlerts(deps: AlertDeps, now: Date): Promise<{ sent: number; dropped: number }> {
  const { today, hour } = indiaNow(now)
  const due = new Map<string, Alert[]>()
  for (const c of await deps.candidates(today)) {
    const alerts = alertsDue({
      hour,
      switches: { food: c.food, weekly: c.weekly, coach: c.coach },
      logTime: c.logTime,
      loggedToday: c.loggedToday,
      loggedYesterday: c.loggedYesterday,
      weeklyCheckDue: c.weeklyDue,
      coachUnread: c.coachUnread,
      sentToday: c.sentToday,
    })
    if (alerts.length) due.set(c.userId, alerts)
  }
  if (!due.size) return { sent: 0, dropped: 0 }

  const byPerson = new Map<string, Phone[]>()
  for (const p of await deps.phones([...due.keys()])) byPerson.set(p.userId, [...(byPerson.get(p.userId) ?? []), p])

  const sent: { userId: string; kind: AlertKind; sentOn: string }[] = []
  const dead = new Set<string>()
  await Promise.all(
    [...due].map(async ([userId, alerts]) => {
      for (const a of alerts) {
        const payload = JSON.stringify({ title: a.title, body: a.body, kind: a.kind, url: a.url })
        const codes = await Promise.all(
          (byPerson.get(userId) ?? []).map((p) =>
            deps.push(p, payload).then(
              (code) => {
                // 404 and 410: the phone took the app's alerts away.
                if (code === 404 || code === 410) dead.add(p.endpoint)
                return code
              },
              () => 0,
            ),
          ),
        )
        if (codes.some((c) => c >= 200 && c < 300)) sent.push({ userId, kind: a.kind, sentOn: today })
      }
    }),
  )
  if (sent.length) await deps.logSent(sent)
  if (dead.size) await deps.dropPhones([...dead])
  return { sent: sent.length, dropped: dead.size }
}
