// One shared in-memory world for browser tests, so two accounts can meet:
// a coach's code links a client, and the coach then sees that client's own
// data (T-183). Each account keeps its stores while the page is open.

import type { Account } from '../../src/auth/types'
import { memoryCheckInStore } from '../../src/coach/checkIns'
import type { ClientStores } from '../../src/coach/ClientView'
import { CLIENT_LIMIT, emptyClient, NO_SHARES, type CoachStore, type Invite, type LinkEnd, type Shares } from '../../src/coach/store'
import { memoryLogStore } from '../../src/log/memoryStore'
import { memoryMealPlanStore } from '../../src/profile/mealPlanStore'
import { memoryProfileStore } from '../../src/profile/stores'
import { memoryPhotoStore } from '../../src/progress/photoStore'
import { memoryProgressStore } from '../../src/progress/stores'
import { memoryTargetStore } from '../../src/targets/stores'
import type { TargetStore } from '../../src/targets/types'
import { memoryExerciseStore } from '../../src/training/exerciseStore'
import { memoryWorkoutStore } from '../../src/training/memoryStore'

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
  // The account signed in now: a coach writes targets as themselves.
  let current: Account | null = null

  const own = {
    log: (id: string) => once(`log:${id}`, () => memoryLogStore()),
    targets: (id: string) => once(`targets:${id}`, () => memoryTargetStore(id)),
    progress: (id: string) => once(`progress:${id}`, () => memoryProgressStore()),
    photos: (id: string) => once(`photos:${id}`, () => memoryPhotoStore()),
    workouts: (id: string) => once(`workouts:${id}`, () => memoryWorkoutStore()),
    exercises: (id: string) => once(`exercises:${id}`, () => memoryExerciseStore()),
    checkIns: (id: string) => once(`checkIns:${id}`, () => memoryCheckInStore()),
    profile: (id: string) => once(`profile:${id}`, () => memoryProfileStore({ birthDate: '1995-06-15' })),
    mealPlans: (id: string) => once(`mealPlans:${id}`, () => memoryMealPlanStore()),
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
