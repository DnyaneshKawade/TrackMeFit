// Gyms (spec T-263): an owner's gym and its members' use of the app, and a
// member's own gym. All through the database functions in the gyms migration.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { GymMember } from '../engine/gymDashboard'

export interface MyGym {
  name: string
  code: string
  members: number
}

export interface GymStore {
  myGym(): Promise<MyGym | null>
  /** Makes or renames the owner's gym; returns its code. */
  saveGym(name: string): Promise<string>
  dashboard(): Promise<GymMember[]>
  remove(memberId: string): Promise<void>
  /** The gym the person belongs to, by name. */
  membership(): Promise<string | null>
  /** Joins with a code; returns the gym's name. */
  join(code: string): Promise<string>
  leave(): Promise<void>
}

/** "ABCD2345" shown as "ABCD-2345". */
export const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`

export function memoryGymStore(init: { gym?: MyGym | null; members?: GymMember[]; codes?: Record<string, string>; joined?: string | null } = {}): GymStore {
  let gym = init.gym ?? null
  let members = [...(init.members ?? [])]
  let joined = init.joined ?? null
  const clean = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return {
    async myGym() {
      return gym && { ...gym, members: members.length }
    },
    async saveGym(name) {
      if (name.trim().length < 2) throw new Error('gym name not valid')
      gym = { name: name.trim(), code: gym?.code ?? 'IRON2345', members: members.length }
      return gym.code
    },
    async dashboard() {
      return structuredClone(members)
    },
    async remove(id) {
      members = members.filter((m) => m.id !== id)
    },
    async membership() {
      return joined
    },
    async join(code) {
      const name = init.codes?.[clean(code)]
      if (!name) throw new Error('no such gym code')
      joined = name
      return name
    },
    async leave() {
      joined = null
    },
  }
}

export function supabaseGymStore(sb: SupabaseClient): GymStore {
  const check = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw error
    return data
  }
  return {
    async myGym() {
      const rows = check(await sb.rpc('my_gym')) as MyGym[]
      return rows[0] ?? null
    },
    async saveGym(name) {
      return check(await sb.rpc('save_my_gym', { gym_name: name })) as string
    },
    async dashboard() {
      const rows = check(await sb.rpc('gym_dashboard')) as { member_id: string; name: string; joined_at: string; last_active: string | null; active_days: number }[]
      return rows.map((r) => ({ id: r.member_id, name: r.name, joinedOn: r.joined_at.slice(0, 10), lastActive: r.last_active, activeDays: r.active_days }))
    },
    async remove(id) {
      check(await sb.rpc('remove_gym_member', { member: id }))
    },
    async membership() {
      const rows = check(await sb.rpc('my_gym_membership')) as { name: string }[]
      return rows[0]?.name ?? null
    },
    async join(code) {
      return check(await sb.rpc('join_gym', { gym_code: code })) as string
    },
    async leave() {
      check(await sb.rpc('leave_gym'))
    },
  }
}
