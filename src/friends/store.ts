// Friends (spec T-145): follow a friend by their code, and see their
// workouts once they allow it. The database checks every rule.

import type { SupabaseClient } from '@supabase/supabase-js'

export interface Friend {
  linkId: string
  friendId: string
  /** First name only. */
  name: string
  /** 'following': I follow them. 'follower': they follow me. */
  direction: 'following' | 'follower'
  status: 'asked' | 'allowed'
}

export interface FriendSet {
  exerciseId: string
  weightKg: number
  reps: number
  tag?: string | null
  durationSec?: number | null
  distanceKm?: number | null
}

export interface FriendWorkout {
  id: string
  performedOn: string
  name: string
  sets: FriendSet[]
}

/** Workouts shown per page. */
export const FRIEND_PAGE = 10

export interface FriendStore {
  myCode(): Promise<string>
  follow(code: string): Promise<void>
  answer(linkId: string, allow: boolean): Promise<void>
  /** Unfollow, or stop someone following. */
  end(linkId: string): Promise<void>
  list(): Promise<Friend[]>
  /** Newest first; `before` is the oldest date already shown. */
  workouts(friendId: string, before?: string): Promise<FriendWorkout[]>
}

/** Database errors in plain words. */
export function friendError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e)
  if (/no such friend code/.test(msg)) return 'No one has this code. Check it and try again.'
  if (/your own code/.test(msg)) return 'This is your own code.'
  return 'Couldn’t do that. Check your connection and try again.'
}

export function supabaseFriendStore(sb: SupabaseClient): FriendStore {
  const rpc = async <T>(fn: string, args?: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(fn, args)
    if (error) throw error
    return data as T
  }
  return {
    myCode: () => rpc<string>('my_friend_code'),
    follow: (code) => rpc('follow_by_code', { friend_code: code }),
    answer: (linkId, allow) => rpc('answer_follow', { link: linkId, allow }),
    end: (linkId) => rpc('end_follow', { link: linkId }),
    async list() {
      const rows = await rpc<Record<string, string>[]>('my_friends')
      return rows.map((r) => ({ linkId: r.link_id, friendId: r.friend_id, name: r.name, direction: r.direction as Friend['direction'], status: r.status as Friend['status'] }))
    },
    async workouts(friendId, before) {
      const rows = await rpc<{ session_id: string; performed_on: string; name: string; sets: Record<string, unknown>[] }[]>('friend_workouts', { friend: friendId, before: before ?? null, lim: FRIEND_PAGE })
      return rows.map((r) => ({
        id: r.session_id,
        performedOn: r.performed_on,
        name: r.name,
        sets: r.sets.map((s) => ({
          exerciseId: s.exercise_id as string,
          weightKg: Number(s.weight_kg),
          reps: s.reps as number,
          tag: s.tag as string | null,
          durationSec: s.duration_sec as number | null,
          distanceKm: s.distance_km === null ? null : Number(s.distance_km),
        })),
      }))
    },
  }
}

/** In-memory stand-in for tests: `me` and a few people with codes. */
export function memoryFriendStore(opts: { me: string; codes: Record<string, string>; names: Record<string, string>; workouts?: Record<string, FriendWorkout[]> }): FriendStore & { as(id: string): FriendStore } {
  const links: { id: string; follower: string; followed: string; status: Friend['status'] }[] = []
  let next = 1
  const storeFor = (me: string): FriendStore => ({
    async myCode() {
      return opts.codes[me]
    },
    async follow(code) {
      const them = Object.keys(opts.codes).find((id) => opts.codes[id] === code.replace(/[^A-Za-z0-9]/g, '').toUpperCase())
      if (!them) throw new Error('no such friend code')
      if (them === me) throw new Error('this is your own code')
      if (!links.some((l) => l.follower === me && l.followed === them)) links.push({ id: `l${next++}`, follower: me, followed: them, status: 'asked' })
    },
    async answer(linkId, allow) {
      const i = links.findIndex((l) => l.id === linkId && l.followed === me && l.status === 'asked')
      if (i < 0) throw new Error('no such ask')
      if (allow) links[i].status = 'allowed'
      else links.splice(i, 1)
    },
    async end(linkId) {
      const i = links.findIndex((l) => l.id === linkId && (l.follower === me || l.followed === me))
      if (i < 0) throw new Error('no such friend')
      links.splice(i, 1)
    },
    async list() {
      return links
        .filter((l) => l.follower === me || l.followed === me)
        .map((l) => {
          const friendId = l.follower === me ? l.followed : l.follower
          return { linkId: l.id, friendId, name: opts.names[friendId], direction: l.follower === me ? 'following' : 'follower', status: l.status }
        })
    },
    async workouts(friendId, before) {
      if (!links.some((l) => l.follower === me && l.followed === friendId && l.status === 'allowed')) throw new Error('not allowed')
      return (opts.workouts?.[friendId] ?? []).filter((w) => !before || w.performedOn < before).slice(0, FRIEND_PAGE)
    },
  })
  return { ...storeFor(opts.me), as: storeFor }
}
