// Joined challenges (spec T-216), saved so friends can see progress.

import type { SupabaseClient } from '@supabase/supabase-js'

export interface Joined {
  challengeId: string
  startedOn: string
  endsOn: string
  target: number
  done: number
  state: 'going' | 'won' | 'ended'
}

export interface FriendChallenge extends Joined {
  friendId: string
  name: string
}

export interface ChallengeStore {
  /** My challenges that are going or ended in the last 30 days, newest first. */
  mine(): Promise<Joined[]>
  join(j: Joined): Promise<void>
  /** Saves the count and state worked out on the phone. */
  save(j: Joined): Promise<void>
  leave(challengeId: string, startedOn: string): Promise<void>
  /** Challenges of friends I follow; empty when friends are off. */
  friends(): Promise<FriendChallenge[]>
  /** Whether I ever won a challenge, for the badge shelf (T-217). */
  everWon(): Promise<boolean>
}

const key = (id: string, on: string) => `${id}@${on}`

export function memoryChallengeStore(init: Joined[] = [], friendRows: FriendChallenge[] = []): ChallengeStore {
  const rows = new Map(init.map((j) => [key(j.challengeId, j.startedOn), { ...j }]))
  return {
    async mine() {
      return [...rows.values()].sort((a, b) => b.startedOn.localeCompare(a.startedOn)).map((j) => ({ ...j }))
    },
    async join(j) {
      const k = key(j.challengeId, j.startedOn)
      if (rows.has(k)) throw new Error('already joined')
      rows.set(k, { ...j })
    },
    async save(j) {
      rows.set(key(j.challengeId, j.startedOn), { ...j })
    },
    async leave(id, on) {
      rows.delete(key(id, on))
    },
    async friends() {
      return friendRows.map((f) => ({ ...f }))
    },
    async everWon() {
      return [...rows.values()].some((j) => j.state === 'won')
    },
  }
}

type Row = { challenge_id: string; started_on: string; ends_on: string; target: number; done: number; state: Joined['state'] }
const fromRow = (r: Row): Joined => ({ challengeId: r.challenge_id, startedOn: r.started_on, endsOn: r.ends_on, target: r.target, done: r.done, state: r.state })
const toRow = (j: Joined) => ({ challenge_id: j.challengeId, started_on: j.startedOn, ends_on: j.endsOn, target: j.target, done: j.done, state: j.state, updated_at: new Date().toISOString() })

export function supabaseChallengeStore(sb: SupabaseClient, userId: string): ChallengeStore {
  return {
    async mine() {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)
      const { data, error } = await sb.from('challenge_joins').select('challenge_id, started_on, ends_on, target, done, state').eq('user_id', userId).gte('ends_on', since).order('started_on', { ascending: false }).limit(50)
      if (error) throw error
      return (data as Row[]).map(fromRow)
    },
    async join(j) {
      const { error } = await sb.from('challenge_joins').insert({ user_id: userId, ...toRow(j) })
      if (error) throw error
    },
    async save(j) {
      const { error } = await sb.from('challenge_joins').update({ done: j.done, state: j.state, updated_at: new Date().toISOString() }).eq('user_id', userId).eq('challenge_id', j.challengeId).eq('started_on', j.startedOn)
      if (error) throw error
    },
    async leave(id, on) {
      const { error } = await sb.from('challenge_joins').delete().eq('user_id', userId).eq('challenge_id', id).eq('started_on', on)
      if (error) throw error
    },
    async friends() {
      const { data, error } = await sb.rpc('friend_challenges')
      if (error) {
        if (/feature is off/.test(error.message)) return []
        throw error
      }
      return (data as (Row & { friend_id: string; name: string })[]).map((r) => ({ ...fromRow(r), friendId: r.friend_id, name: r.name }))
    },
    async everWon() {
      const { data, error } = await sb.from('challenge_joins').select('challenge_id').eq('user_id', userId).eq('state', 'won').limit(1)
      if (error) throw error
      return (data ?? []).length > 0
    },
  }
}
