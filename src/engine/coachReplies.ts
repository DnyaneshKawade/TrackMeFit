// Coach Today and the week review (spec T-286). Pure, no I/O.
// Turns a client's week into a few number tiles and kind, ready-made messages
// a coach can send in one tap or change first. Each message carries the reason
// it was suggested.

import { weeklyRate, type ClientSummary, type Flag, type FlagKind } from './attention'

export interface Suggested {
  text: string
  /** Why the app suggests this message, in plain words. */
  why: string
}

/** One kind message for each kind of flag. Short, warm and one small step. */
const MESSAGES: Record<FlagKind, (first: string) => string> = {
  'no-food': (n) => `Hi ${n}, I missed your food log. Is all okay? Just log today's breakfast.`,
  'food-off': (n) => `Hi ${n}, your calories were off target last week. Let's fix one meal this week.`,
  protein: (n) => `Hi ${n}, protein was a bit low. Add dal, paneer, eggs or curd to one meal.`,
  'no-weigh': (n) => `Hi ${n}, please weigh in tomorrow. Do it after the toilet, before food.`,
  'weight-up': (n) => `Hi ${n}, weight went up a little. No stress. Let's look at snacks this week.`,
  'too-fast': (n) => `Hi ${n}, you are losing fast. Please eat a little more so it lasts.`,
  'weight-down': (n) => `Hi ${n}, weight went down. Let's add one more snack a day.`,
  'gain-fast': (n) => `Hi ${n}, you are gaining fast. Let's cut one extra snack a day.`,
  workouts: (n) => `Hi ${n}, I missed your workouts this week. Even 20 minutes today counts.`,
}

const WELL_DONE = (n: string) => `Great week, ${n}! You stayed on track. Keep going.`

/** The message to send for the client's most urgent flag, or a well done. */
export function suggestedMessage(flags: Flag[], first: string): Suggested {
  const top = flags[0]
  if (!top) return { text: WELL_DONE(first), why: 'On track this week. Praise keeps people going.' }
  return { text: MESSAGES[top.kind](first), why: top.reason }
}

/** Up to three ready-made replies: one for each kind of flag, then a well done. */
export function quickReplies(flags: Flag[], first: string): string[] {
  const kinds = [...new Set(flags.map((f) => f.kind))]
  const out = kinds.slice(0, 2).map((k) => MESSAGES[k](first))
  out.push(flags.length ? `Thanks for logging, ${first}. Small steps add up.` : WELL_DONE(first))
  return out
}

export interface ReviewTile {
  label: string
  value: string
  note: string
  good: boolean
}

const round = (n: number, step = 1) => Math.round(n / step) * step

/** The client's last 7 days as four number tiles, for the week review. */
export function weekReview(c: ClientSummary): ReviewTile[] {
  const tiles: ReviewTile[] = []
  tiles.push({ label: 'Food days', value: `${c.foodDays} of 7`, note: 'days with food logged', good: c.foodDays >= 5 })

  if (c.avgKcal !== null && c.foodDays) {
    const off = c.targetKcal ? Math.abs(c.avgKcal - c.targetKcal) / c.targetKcal : null
    tiles.push({
      label: 'Calories',
      value: round(c.avgKcal, 10).toLocaleString('en-IN'),
      note: c.targetKcal ? `a day, target ${c.targetKcal.toLocaleString('en-IN')}` : 'a day, no target yet',
      good: off !== null && off <= 0.15,
    })
  } else tiles.push({ label: 'Calories', value: '–', note: 'no food logged', good: false })

  if (c.avgProteinG !== null && c.foodDays)
    tiles.push({
      label: 'Protein',
      value: `${round(c.avgProteinG)} g`,
      note: c.targetProteinG ? `a day, target ${c.targetProteinG} g` : 'a day, no target yet',
      good: !!c.targetProteinG && c.avgProteinG >= c.targetProteinG * 0.8,
    })
  else tiles.push({ label: 'Protein', value: '–', note: 'no food logged', good: false })

  const planned = c.trainingDays ?? 0
  tiles.push({
    label: 'Workouts',
    value: planned ? `${c.workouts} of ${planned}` : String(c.workouts),
    note: planned ? 'planned workouts done' : 'workouts this week',
    good: planned ? c.workouts >= planned - 1 : c.workouts > 0,
  })

  const rate = weeklyRate(c.weighIns)
  const latest = c.weighIns.reduce<ClientSummary['weighIns'][number] | null>((m, w) => (m === null || w.date > m.date ? w : m), null)
  if (rate !== null && latest) {
    const kg = round(rate * latest.kg, 0.1)
    const sign = kg > 0 ? '+' : kg < 0 ? '−' : ''
    const good = c.goal === 'lose' ? kg <= 0 && rate >= -0.01 : c.goal === 'gain' ? kg >= 0 && rate <= 0.005 : Math.abs(rate) <= 0.005
    tiles.push({ label: 'Weight', value: `${sign}${Math.abs(kg).toFixed(1)} kg`, note: 'a week, by the average', good })
  } else tiles.push({ label: 'Weight', value: latest ? `${latest.kg} kg` : '–', note: latest ? 'last weigh-in' : 'no weigh-in yet', good: !!latest })

  return tiles
}
