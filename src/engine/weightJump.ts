// A sudden jump on the scale (spec T-271). A big overnight gain scares people
// and can make them quit. A good coach explains it is water, and for women
// that the days before a period often add 1 to 2 kg. Pure, no I/O.

import type { WeighIn } from '../progress/types'
import { trendWeights } from './diet'

/** A jump this big over the average is worth explaining. */
export const JUMP_KG = 1
/** Periods are mentioned for women up to this age. */
const PERIOD_AGE_MAX = 52

export interface JumpNote {
  title: string
  lines: string[]
}

const kgText = (n: number) => `${n.toFixed(1)} kg`

/** The note for today's weigh-in, or null when it is not a jump. `age` may be
 * null when the birth date is not known. */
export function weightJump(weighIns: WeighIn[], today: string, sex: 'male' | 'female' | null, age: number | null): JumpNote | null {
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date))
  const last = sorted[sorted.length - 1]
  if (!last || last.date !== today || sorted.length < 4) return null
  const before = trendWeights(sorted.slice(0, -1))
  const avgBefore = before[before.length - 1].kg
  const jump = last.kg - avgBefore
  if (jump < JUMP_KG) return null
  const avgNow = trendWeights(sorted)[sorted.length - 1].kg
  const lines = ['Fat does not build up this fast. It is mostly water.', 'Salt, a big meal or poor sleep can hold extra water.']
  if (sex === 'female' && (age === null || age <= PERIOD_AGE_MAX))
    lines.push('Many women hold 1 to 2 kg more water around a period. It goes away by itself.')
  lines.push(`Your average moved only ${kgText(Math.max(0, avgNow - avgBefore))}. Go by the average.`)
  return { title: `Up ${kgText(jump)} today? Don't worry.`, lines }
}
