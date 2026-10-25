// Phone alert switches and this phone's push address (spec T-163). The
// switches live in the database, so the server job can read them.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { AlertSwitches } from '../engine/alerts'

const NO_ALERTS: AlertSwitches = { food: false, weekly: false, coach: false }

/** A phone's web push address, as the browser gives it. */
export interface PushAddress {
  endpoint: string
  p256dh: string
  auth: string
}

export interface AlertStore {
  switches(): Promise<AlertSwitches>
  saveSwitches(s: AlertSwitches): Promise<void>
  /** Remembers this phone, so alerts can reach it. */
  addPhone(p: PushAddress): Promise<void>
}

export function memoryAlertStore(init: AlertSwitches = NO_ALERTS): AlertStore & { phones: PushAddress[] } {
  let current = { ...init }
  const phones: PushAddress[] = []
  return {
    phones,
    async switches() {
      return { ...current }
    },
    async saveSwitches(s) {
      current = { ...s }
    },
    async addPhone(p) {
      if (!phones.some((x) => x.endpoint === p.endpoint)) phones.push(p)
    },
  }
}

export function supabaseAlertStore(sb: SupabaseClient, userId: string): AlertStore {
  return {
    async switches() {
      const { data, error } = await sb.from('alert_settings').select('food, weekly, coach').eq('user_id', userId).maybeSingle()
      if (error) throw error
      return data ? { food: !!data.food, weekly: !!data.weekly, coach: !!data.coach } : { ...NO_ALERTS }
    },
    async saveSwitches(s) {
      const { error } = await sb.from('alert_settings').upsert({ user_id: userId, ...s, updated_at: new Date().toISOString() })
      if (error) throw error
    },
    async addPhone(p) {
      const { error } = await sb.from('push_subscriptions').upsert({ endpoint: p.endpoint, user_id: userId, p256dh: p.p256dh, auth: p.auth })
      if (error) throw error
    },
  }
}

export type PushResult = { ok: true; address: PushAddress } | { ok: false; why: string }

const askedKey = (userId: string) => `tmf:alerts-asked:${userId}`

/** Whether the app already asked about alerts on this phone. */
export function alertsAsked(userId: string): boolean {
  try {
    return localStorage.getItem(askedKey(userId)) === '1'
  } catch {
    return false
  }
}

export function markAlertsAsked(userId: string) {
  try {
    localStorage.setItem(askedKey(userId), '1')
  } catch {
    // Not kept; the question may show again after a reload.
  }
}
