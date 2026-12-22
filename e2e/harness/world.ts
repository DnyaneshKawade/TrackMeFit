// One shared in-memory world for browser tests, so two accounts can meet:
// a coach's code links a client, and the coach then sees that client's own
// data (T-183). Each account keeps its stores while the page is open.

import { memoryChallengeStore } from '../../src/challenges/store'
import type { Account } from '../../src/auth/types'
import { memoryChatStore } from '../../src/coach/chat'
import { memoryCheckInStore } from '../../src/coach/checkIns'
import type { ClientStores } from '../../src/coach/ClientView'
import { CLIENT_LIMIT, emptyClient, NO_SHARES, type CoachStore, type Invite, type LinkEnd, type Shares } from '../../src/coach/store'
import { FEED_PAGE, FRIEND_PAGE, type CheerNote, type FeedItem, type Friend, type FriendStore } from '../../src/friends/store'
import { memoryLogStore } from '../../src/log/memoryStore'
import { memoryMealPlanStore, type MealPlanStore } from '../../src/profile/mealPlanStore'
import { memoryProfileStore } from '../../src/profile/stores'
import { memoryPhotoStore } from '../../src/progress/photoStore'
import { memoryProgressStore } from '../../src/progress/stores'
import { memoryTargetStore } from '../../src/targets/stores'
import type { TargetStore } from '../../src/targets/types'
import { memoryExerciseStore } from '../../src/training/exerciseStore'
import { memoryWorkoutStore } from '../../src/training/memoryStore'
import type { SetLog } from '../../src/training/types'

interface Link {
  id: string
  coachId: string
  coachName: string
  clientId: string
  clientName: string
  since: string
  shares: Shares
}

export function memoryWorld() {
  // Every store is made once per account, the first time it is asked for.
  const made = new Map<string, unknown>()
  const once = <T>(key: string, make: () => T): T => {
    if (!made.has(key)) made.set(key, make())
    return made.get(key) as T
  }
  const names = new Map<string, string>()
  const codes = new Map<string, { coachId: string; invite: Invite }>()
  let links: Link[] = []
  const ends: (LinkEnd & { who: string })[] = []
  let n = 0
  // One chat for everyone: each side sees only the links it is part of (T-185).
  const chatRows: NonNullable<Parameters<typeof memoryChatStore>[1]> = []
  const chatListeners: NonNullable<Parameters<typeof memoryChatStore>[3]> = new Set()
  const follows: { id: string; follower: string; followed: string; status: Friend['status'] }[] = []
  // The account signed in now: a coach writes targets as themselves.
  let current: Account | null = null

  /** Meal plans carry who saved them and when, as the database fills in. */
  const savedBy = (store: MealPlanStore): MealPlanStore => ({
    ...store,
    async save(plan, picks) {
      const row = await store.save(plan, picks)
      return Object.assign(row, { createdBy: current?.id ?? null, createdAt: new Date().toISOString() })
    },
  })

  const own = {
    log: (id: string) => once(`log:${id}`, () => memoryLogStore()),
    targets: (id: string) => once(`targets:${id}`, () => memoryTargetStore(id)),
    progress: (id: string) => once(`progress:${id}`, () => memoryProgressStore()),
    photos: (id: string) => once(`photos:${id}`, () => memoryPhotoStore()),
    workouts: (id: string) => once(`workouts:${id}`, () => memoryWorkoutStore()),
    exercises: (id: string) => once(`exercises:${id}`, () => memoryExerciseStore()),
    checkIns: (id: string) => once(`checkIns:${id}`, () => memoryCheckInStore()),
    profile: (id: string) => once(`profile:${id}`, () => memoryProfileStore({ birthDate: '1995-06-15' })),
    mealPlans: (id: string) => once(`mealPlans:${id}`, () => savedBy(memoryMealPlanStore())),
  }

  /** The client's targets, as the coach sees them: saves carry the coach's id. */
  const coachTargets = (clientId: string): TargetStore => {
    const store = own.targets(clientId)
    return {
      ...store,
      async save(v, startsOn, source) {
        const row = await store.save(v, startsOn, source)
        if (current) row.setBy = current.id
        return row
      },
    }
  }

  const coachStore = (a: Account): CoachStore => ({
    async myCoach() {
      const l = links.find((x) => x.clientId === a.id)
      return l ? { id: l.id, personId: l.coachId, name: l.coachName, since: l.since, shares: { ...l.shares } } : null
    },
    async lookup(code) {
      const c = codes.get(code.replace(/[^a-z0-9]/gi, '').toUpperCase())
      if (!c) throw new Error('invite not valid')
      return names.get(c.coachId) ?? 'Coach'
    },
    async join(code) {
      const key = code.replace(/[^a-z0-9]/gi, '').toUpperCase()
      const c = codes.get(key)
      if (!c) throw new Error('invite not valid')
      codes.delete(key)
      const coachName = names.get(c.coachId) ?? 'Coach'
      links.push({ id: `link-${++n}`, coachId: c.coachId, coachName, clientId: a.id, clientName: a.name, since: new Date().toISOString(), shares: { ...NO_SHARES } })
      return coachName
    },
    async clients() {
      return links.filter((l) => l.coachId === a.id).map((l) => ({ ...emptyClient(l.id, l.clientName), clientId: l.clientId }))
    },
    async createInvite() {
      const invite = { code: `ABCDE${String(++n).padStart(5, '0')}`, expiresAt: '2099-01-01T00:00:00Z' }
      codes.set(invite.code, { coachId: a.id, invite })
      return invite
    },
    async invites() {
      return [...codes.values()].filter((c) => c.coachId === a.id).map((c) => c.invite).reverse()
    },
    async cancelInvite(code) {
      codes.delete(code)
    },
    async end(linkId) {
      const l = links.find((x) => x.id === linkId)
      if (!l) return
      const at = new Date().toISOString()
      ends.push({ who: l.coachId, linkId, name: l.clientName, endedAt: at, by: l.coachId === a.id ? 'me' : 'them' })
      ends.push({ who: l.clientId, linkId, name: l.coachName, endedAt: at, by: l.clientId === a.id ? 'me' : 'them' })
      links = links.filter((x) => x.id !== linkId)
    },
    async setShares(linkId, shares) {
      const l = links.find((x) => x.id === linkId && x.clientId === a.id)
      if (!l) throw new Error('not your coach')
      l.shares = { ...shares }
    },
    async recentEnds() {
      return ends.filter((e) => e.who === a.id).map((e) => ({ linkId: e.linkId, name: e.name, endedAt: e.endedAt, by: e.by })).reverse()
    },
    async clientLimit() {
      return CLIENT_LIMIT
    },
  })

  /** Friend codes are made from the account id, so each stays the same (T-184). */
  const cheers = new Map<string, Set<string>>()
  const cheerOwner = new Map<string, { owner: string; title: string; performedOn: string }>()
  const friendCode = (id: string) => `FRND${id.replace(/[^a-z0-9]/gi, '').toUpperCase().padEnd(6, '0').slice(-6)}`

  const friendStore = (a: Account): FriendStore => ({
    async myCode() {
      return friendCode(a.id)
    },
    async follow(code) {
      const key = code.replace(/[^a-z0-9]/gi, '').toUpperCase()
      const them = [...names.keys()].find((id) => friendCode(id) === key)
      if (!them) throw new Error('no such friend code')
      if (them === a.id) throw new Error('this is your own code')
      if (!follows.some((f) => f.follower === a.id && f.followed === them)) follows.push({ id: `follow-${++n}`, follower: a.id, followed: them, status: 'asked' })
    },
    async answer(linkId, allow) {
      const i = follows.findIndex((f) => f.id === linkId && f.followed === a.id && f.status === 'asked')
      if (i < 0) throw new Error('no such ask')
      if (allow) follows[i].status = 'allowed'
      else follows.splice(i, 1)
    },
    async end(linkId) {
      const i = follows.findIndex((f) => f.id === linkId && (f.follower === a.id || f.followed === a.id))
      if (i >= 0) follows.splice(i, 1)
    },
    async list() {
      return follows
        .filter((f) => f.follower === a.id || f.followed === a.id)
        .map((f) => {
          const friendId = f.follower === a.id ? f.followed : f.follower
          return { linkId: f.id, friendId, name: (names.get(friendId) ?? 'Friend').split(' ')[0], direction: f.follower === a.id ? 'following' : 'follower', status: f.status }
        })
    },
    async workouts(friendId, before) {
      if (!follows.some((f) => f.follower === a.id && f.followed === friendId && f.status === 'allowed')) throw new Error('not allowed')
      // The friend's own workouts, read from their store as the database would.
      const store = own.workouts(friendId)
      const all = (await store.summaries('2000-01-01', '2099-12-31')).filter((w) => !w.skipped && (!before || w.performedOn < before)).slice(0, FRIEND_PAGE)
      const sets = new Map<string, SetLog[]>()
      for (const date of new Set(all.map((w) => w.performedOn))) for (const s of await store.sessionsOn(date)) sets.set(s.id, s.sets)
      return all.map((w) => ({
        id: w.id,
        performedOn: w.performedOn,
        name: w.name,
        sets: (sets.get(w.id) ?? []).map((s) => ({ exerciseId: s.exerciseId, weightKg: s.weightKg, reps: s.reps, tag: s.tag ?? null, durationSec: s.seconds ?? null, distanceKm: s.distanceKm ?? null })),
      }))
    },
    // T-215: the feed reads each followed friend's workouts, as the database would.
    async feed(before) {
      const items: FeedItem[] = []
      for (const f of follows.filter((x) => x.follower === a.id && x.status === 'allowed')) {
        const store = own.workouts(f.followed)
        const all = (await store.summaries('2000-01-01', '2099-12-31')).filter((w) => !w.skipped && (!before || w.performedOn < before))
        for (const date of new Set(all.map((w) => w.performedOn)))
          for (const s of await store.sessionsOn(date)) {
            if (s.sets.length === 0 || s.skipped) continue
            const who = cheers.get(s.id) ?? new Set<string>()
            items.push({
              sessionId: s.id,
              friendId: f.followed,
              name: (names.get(f.followed) ?? 'Friend').split(' ')[0],
              performedOn: s.performedOn,
              title: all.find((w) => w.id === s.id)?.name ?? 'Workout',
              setCount: s.sets.length,
              exerciseIds: [...new Set(s.sets.map((x) => x.exerciseId))].slice(0, 3),
              cheers: who.size,
              cheered: who.has(a.id),
            })
            cheerOwner.set(s.id, { owner: f.followed, title: all.find((w) => w.id === s.id)?.name ?? 'Workout', performedOn: s.performedOn })
          }
      }
      return items.sort((x, y) => y.performedOn.localeCompare(x.performedOn)).slice(0, FEED_PAGE)
    },
    async cheer(sessionId, on) {
      const w = cheerOwner.get(sessionId)
      if (!w || !follows.some((f) => f.follower === a.id && f.followed === w.owner && f.status === 'allowed')) throw new Error('not allowed')
      const who = cheers.get(sessionId) ?? new Set<string>()
      if (on) who.add(a.id)
      else who.delete(a.id)
      cheers.set(sessionId, who)
    },
    async cheersForMe() {
      const notes: CheerNote[] = []
      for (const [id, who] of cheers) {
        const w = cheerOwner.get(id)
        if (w?.owner !== a.id) continue
        for (const p of who) notes.push({ name: (names.get(p) ?? 'Friend').split(' ')[0], performedOn: w.performedOn, title: w.title, cheeredAt: new Date().toISOString() })
      }
      return notes
    },
  })

  return {
    /** Keeps names and the signed-in account up to date. */
    signedIn(a: Account | null) {
      current = a
      if (a) names.set(a.id, a.name)
    },
    shell: {
      logStoreFor: (a: Account) => own.log(a.id),
      targetStoreFor: (a: Account) => own.targets(a.id),
      progressStoreFor: (a: Account) => own.progress(a.id),
      photoStoreFor: (a: Account) => own.photos(a.id),
      workoutStoreFor: (a: Account) => own.workouts(a.id),
      exerciseStoreFor: (a: Account) => own.exercises(a.id),
      checkInStoreFor: (a: Account) => own.checkIns(a.id),
      profileStoreFor: (a: Account) => own.profile(a.id),
      mealPlanStoreFor: (a: Account) => own.mealPlans(a.id),
      chatStoreFor: (a: Account) => once(`chat:${a.id}`, () => memoryChatStore(a.id, chatRows, undefined, chatListeners)),
      friendStoreFor: (a: Account) => once(`friends:${a.id}`, () => friendStore(a)),
      challengeStoreFor: (a: Account) => once(`challenges:${a.id}`, () => memoryChallengeStore()),
      coachStoreFor: (a: Account) => once(`coach:${a.id}`, () => coachStore(a)),
      clientStoresFor: (clientId: string): ClientStores => ({
        log: own.log(clientId),
        targets: coachTargets(clientId),
        progress: own.progress(clientId),
        photos: own.photos(clientId),
        workouts: own.workouts(clientId),
        exercises: own.exercises(clientId),
        checkIns: own.checkIns(clientId),
        mealPlans: own.mealPlans(clientId),
        profile: own.profile(clientId),
        shares: async () => links.find((l) => l.clientId === clientId)?.shares ?? NO_SHARES,
      }),
    },
  }
}
