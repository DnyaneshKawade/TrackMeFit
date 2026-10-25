// Spec T-163b: the hourly job sends due alerts, logs them, and drops dead phones.
import { describe, expect, it } from 'vitest'
import { indiaNow, sendAlerts, type AlertDeps, type Candidate, type Phone } from '../../supabase/functions/send-alerts/handler'

const person = (over: Partial<Candidate> = {}): Candidate => ({
  userId: 'me', food: true, weekly: false, coach: false, logTime: 'night', loggedToday: false, loggedYesterday: true, weeklyDue: false, coachUnread: 0, sentToday: [], ...over,
})
// 9 pm in India is 15:30 UTC.
const NINE_PM = new Date('2026-10-25T15:30:00Z')

function fake(people: Candidate[], phones: Phone[], codes: Record<string, number> = {}) {
  const log = { pushed: [] as string[], sent: [] as unknown[], dropped: [] as string[], reads: 0 }
  const deps: AlertDeps = {
    async candidates() {
      return people
    },
    async phones(ids) {
      log.reads++
      return phones.filter((p) => ids.includes(p.userId))
    },
    async push(p, payload) {
      log.pushed.push(`${p.endpoint} ${JSON.parse(payload).kind}`)
      return codes[p.endpoint] ?? 201
    },
    async logSent(rows) {
      log.sent.push(...rows)
    },
    async dropPhones(e) {
      log.dropped.push(...e)
    },
  }
  return { deps, log }
}

describe('alert job (T-163b)', () => {
  it('15. works in India time', () => {
    expect(indiaNow(NINE_PM)).toEqual({ today: '2026-10-25', hour: 21 })
    expect(indiaNow(new Date('2026-10-25T19:00:00Z'))).toEqual({ today: '2026-10-26', hour: 0 })
  })

  it('16. sends a due alert to every phone, logs it once, and reads phones once', async () => {
    const { deps, log } = fake([person(), person({ userId: 'done', loggedToday: true })], [
      { userId: 'me', endpoint: 'https://p/a', p256dh: 'k', auth: 's' },
      { userId: 'me', endpoint: 'https://p/b', p256dh: 'k', auth: 's' },
    ])
    expect(await sendAlerts(deps, NINE_PM)).toEqual({ sent: 1, dropped: 0 })
    expect(log.pushed.sort()).toEqual(['https://p/a food', 'https://p/b food'])
    expect(log.sent).toEqual([{ userId: 'me', kind: 'food', sentOn: '2026-10-25' }])
    expect(log.reads).toBe(1)
  })

  it('17. drops phones that took alerts away, and logs nothing when no phone got it', async () => {
    const { deps, log } = fake([person()], [{ userId: 'me', endpoint: 'https://p/gone', p256dh: 'k', auth: 's' }], { 'https://p/gone': 410 })
    expect(await sendAlerts(deps, NINE_PM)).toEqual({ sent: 0, dropped: 1 })
    expect(log.dropped).toEqual(['https://p/gone'])
    expect(log.sent).toEqual([])
  })

  it('18. sends nothing in quiet hours', async () => {
    const { deps, log } = fake([person({ coach: true, coachUnread: 2 })], [{ userId: 'me', endpoint: 'https://p/a', p256dh: 'k', auth: 's' }])
    expect(await sendAlerts(deps, new Date('2026-10-25T17:00:00Z'))).toEqual({ sent: 0, dropped: 0 })
    expect(log.pushed).toEqual([])
    expect(log.reads).toBe(0)
  })
})
