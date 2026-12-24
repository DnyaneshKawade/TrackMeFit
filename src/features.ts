// Feature switches (spec T-187). Owners turn a feature off in Admin; the
// app then hides it everywhere. The list is read once when the app opens
// and kept in memory. Until it arrives, every feature is on.

import { useSyncExternalStore } from 'react'

export const FEATURES = [
  { key: 'download my report', name: 'Download my report', what: 'Stats of food, workouts and progress on the Me tab.' },
  { key: 'friends', name: 'Friends', what: 'Follow friends and see their workouts.' },
  { key: 'coach messages', name: 'Coach messages', what: 'Messages between a coach and a client.' },
  { key: 'barcode scan', name: 'Barcode scan', what: 'Scan a pack to log it.' },
  { key: 'progress photos', name: 'Progress photos', what: 'Add and compare body photos.' },
  { key: 'phone alerts', name: 'Phone alerts', what: 'Food, weekly check and coach alerts.' },
  { key: 'bring in weights', name: 'Bring in weights', what: 'Bring in weights from another app.' },
  { key: 'share a workout', name: 'Share a workout', what: 'Share a workout as text.' },
  { key: 'challenges', name: 'Challenges', what: 'Join small goals, alone or with friends.' },
  { key: 'gyms', name: 'Gyms', what: 'Gym owners see which members use the app.' },
] as const

export type FeatureKey = (typeof FEATURES)[number]['key']
export type FeatureSet = Record<FeatureKey, boolean>

export const ALL_ON: FeatureSet = Object.fromEntries(FEATURES.map((f) => [f.key, true])) as FeatureSet

/** Rows from app_settings (key 'feature:<name>') as a feature set; a missing row is on. */
export function featuresFrom(rows: { key: string; value: unknown }[]): FeatureSet {
  const set = { ...ALL_ON }
  for (const r of rows) {
    const key = r.key.replace(/^feature:/, '') as FeatureKey
    if (key in set) set[key] = r.value !== false
  }
  return set
}

let current: FeatureSet = ALL_ON
const listeners = new Set<() => void>()

/** Sets the switches the app shows by. */
export function setFeatures(next: FeatureSet) {
  current = next
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** Whether a feature is on now; the screen updates when switches change. */
export function useFeature(key: FeatureKey): boolean {
  return useSyncExternalStore(subscribe, () => current[key])
}
