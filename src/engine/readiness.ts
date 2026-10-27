// "How do you feel today?" before a workout (spec T-082m). Optional, as in
// Juggernaut AI and Dr. Muscle. Tired takes one set off each exercise today
// and keeps the weights; the weekly review is not changed. Pure, no I/O.

export type Feel = 'good' | 'ok' | 'tired'

export const FEELS: [Feel, string][] = [
  ['good', 'Good'],
  ['ok', 'OK'],
  ['tired', 'Tired'],
]

/** Planned sets for today, after the answer. Never below one set. */
export function setsToday(planned: number, feel: Feel | null | undefined): number {
  return feel === 'tired' ? Math.max(1, planned - 1) : planned
}

/** What the answer does, in plain words. */
export function feelNote(feel: Feel): string {
  return feel === 'tired'
    ? 'Tired today, so one set less on each exercise. Weights stay the same.'
    : 'Good to go. Train as planned.'
}

export const toFeel = (v: string | undefined): Feel | null => (v === 'good' || v === 'ok' || v === 'tired' ? v : null)
