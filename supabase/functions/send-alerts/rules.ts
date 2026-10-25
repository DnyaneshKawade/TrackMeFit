// Phone alerts (spec T-163): which alerts to send this hour. Pure, so the
// server job and the tests share one set of rules. Every alert says why.
// The server job runs a copy: supabase/functions/send-alerts/rules.ts must
// match this file exactly (src/engine/alertsCopy.test.ts checks it).

/** The answer to "When will you log your food?" (same as the profile's). */
export type LogTime = 'after_meals' | 'night' | 'morning'

export type AlertKind = 'food' | 'weekly' | 'coach'

/** The three switches in Me. All start off: alerts are opt-in. */
export interface AlertSwitches {
  food: boolean
  weekly: boolean
  coach: boolean
}

export const NO_ALERTS: AlertSwitches = { food: false, weekly: false, coach: false }

/** At most this many alerts a day, whatever is switched on. */
export const MAX_A_DAY = 2

/** No alerts from 10 pm to 8 am. */
export const QUIET_FROM = 22
export const QUIET_TO = 8

/** The weekly check alert goes out at this hour on check day. */
export const WEEKLY_HOUR = 10

/** The hour of the food reminder for each answer to "When will you log?". */
export const FOOD_HOUR: Record<LogTime | 'none', number> = { after_meals: 20, night: 21, morning: 9, none: 20 }

/** Days of use before the app asks about alerts. */
export const ASK_AFTER_DAYS = 3

export interface AlertInput {
  /** The hour now, 0 to 23, in the person's time (India time for now). */
  hour: number
  switches: AlertSwitches
  logTime: LogTime | null
  loggedToday: boolean
  loggedYesterday: boolean
  /** A weekly check waits for them today. */
  weeklyCheckDue: boolean
  /** New coach messages since their last coach alert. */
  coachUnread: number
  /** Alerts already sent today. */
  sentToday: readonly AlertKind[]
}

export interface Alert {
  kind: AlertKind
  title: string
  body: string
  /** Where a tap opens the app. */
  url: string
  reason: string
}

/** The alerts to send this hour, most important first, keeping to two a day
 * and to quiet hours. Each kind goes out once a day at most. */
export function alertsDue(i: AlertInput): Alert[] {
  if (i.hour >= QUIET_FROM || i.hour < QUIET_TO) return []
  const room = MAX_A_DAY - i.sentToday.length
  if (room <= 0) return []
  const sent = new Set(i.sentToday)
  const out: Alert[] = []
  if (i.switches.coach && !sent.has('coach') && i.coachUnread > 0)
    out.push({
      kind: 'coach',
      title: 'Message from your coach',
      body: i.coachUnread === 1 ? 'Your coach sent you a message.' : `Your coach sent you ${i.coachUnread} messages.`,
      url: '/',
      reason: 'Coach alerts are on, and a new message is waiting.',
    })
  if (i.switches.weekly && !sent.has('weekly') && i.weeklyCheckDue && i.hour === WEEKLY_HOUR)
    out.push({
      kind: 'weekly',
      title: 'Your weekly check',
      body: 'Your weekly check is ready. See how your week went.',
      url: '/',
      reason: 'Weekly check alerts are on, and today is check day.',
    })
  const morning = i.logTime === 'morning'
  const notLogged = morning ? !i.loggedYesterday : !i.loggedToday
  if (i.switches.food && !sent.has('food') && notLogged && i.hour === FOOD_HOUR[i.logTime ?? 'none'])
    out.push({
      kind: 'food',
      title: 'Time to log food',
      body: morning ? 'Log yesterday’s food now. It takes one minute.' : 'Log today’s food now. It takes one minute.',
      url: '/',
      reason: morning
        ? 'Food alerts are on. You log in the morning. Yesterday is empty.'
        : 'Food alerts are on. It is your log time. Today is empty.',
    })
  return out.slice(0, room)
}

/** Whether to ask about alerts: after a few days of use, once, and only
 * where the phone can show them. */
export function shouldAskForAlerts(i: { activeDays: number; asked: boolean; supported: boolean; switches: AlertSwitches }): boolean {
  const anyOn = i.switches.food || i.switches.weekly || i.switches.coach
  return i.supported && !i.asked && !anyOn && i.activeDays >= ASK_AFTER_DAYS
}
