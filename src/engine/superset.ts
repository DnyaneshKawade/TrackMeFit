// A warning when a superset pairs two exercises for the same main muscle
// (spec T-181). Supersets of opposite muscles save time with equal growth;
// the same muscle twice cuts what you lift on the second (Zhang 2025).
// Pure function, no I/O. The person can keep the pair.

import type { Muscle } from './training'

/** The usual partner for a superset, so the warning can name one. */
const OPPOSITE: Partial<Record<Muscle, Muscle>> = {
  chest: 'back',
  back: 'chest',
  biceps: 'triceps',
  triceps: 'biceps',
  quads: 'hamstrings',
  hamstrings: 'quads',
  frontDelts: 'rearDelts',
  sideDelts: 'rearDelts',
  rearDelts: 'sideDelts',
}

/** The warning to show, or null when the pair works different muscles. */
export function supersetWarning(first: Muscle, second: Muscle, names: Record<Muscle, string>): string | null {
  if (first !== second) return null
  const name = names[first].toLowerCase()
  const other = OPPOSITE[first]
  const like = other ? `, like ${name} and ${names[other].toLowerCase()}` : ''
  return `Both work your ${name}. You'll lift less on the second one. Pair opposite muscles instead${like}.`
}
