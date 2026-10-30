import { supersetWarning } from '../engine/superset'
import { exerciseById, MUSCLE_NAMES } from './exercises'

/** Shown under a superset of two exercises for the same main muscle (T-181). */
export function PairWarning({ a, b }: { a: string; b: string }) {
  const first = exerciseById.get(a)
  const second = exerciseById.get(b)
  const text = first && second && supersetWarning(first.primary, second.primary, MUSCLE_NAMES)
  return text ? <p className="muted pair-warning">{text}</p> : null
}
