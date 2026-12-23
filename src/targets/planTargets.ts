// After the person changes their meal plan, offer the plan's totals as their
// daily targets (T-200, DK chose "targets follow plan"). The app only offers:
// targets change when the person taps "Use these targets". Pure, no I/O.

import type { Macros } from '../engine/diet'
import { LIMITS, type MacroKey, type TargetValues } from './types'

/** Smaller gaps than these are not worth asking about. */
const CLOSE: Record<MacroKey, number> = { kcal: 50, proteinG: 5, carbG: 5, fatG: 5 }
const KEYS: MacroKey[] = ['kcal', 'proteinG', 'carbG', 'fatG']

export interface PlanTargetOffer {
  values: TargetValues
  why: string
}

/** The plan's totals as targets, or null when they already match. */
export function planTargetOffer(totals: Macros, target: TargetValues | null): PlanTargetOffer | null {
  const values = Object.fromEntries(
    KEYS.map((k) => [k, Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(totals[k])))]),
  ) as Record<MacroKey, number>
  if (totals.kcal <= 0) return null
  if (target && KEYS.every((k) => Math.abs(values[k] - target[k]) < CLOSE[k])) return null
  const day = `${values.kcal.toLocaleString('en-IN')} calories, ${values.proteinG} g protein, ${values.carbG} g carbs and ${values.fatG} g fat`
  const why = target
    ? `Your new meal plan comes to ${day}. Use these as your daily targets?`
    : `Your meal plan comes to ${day}. Use these as your daily targets?`
  return { values, why }
}
