// Spec T-158: the "Since you started" story numbers.
import { describe, expect, it } from 'vitest'
import { sinceYouStarted } from './story'

const T = '2026-10-25'
const day = (n: number) => new Date(Date.parse(T) - n * 86_400_000).toISOString().slice(0, 10)
// 43 days of weigh-ins, from 80 kg down 0.1 kg a day.
const losing = Array.from({ length: 43 }, (_, k) => ({ date: day(42 - k), kg: Math.round((80 - k * 0.1) * 10) / 10 }))

describe('since you started (T-158)', () => {
  it('1. tells weight, waist and workouts since the first day', () => {
    const s = sinceYouStarted({ weighIns: losing, waists: [{ date: day(42), cm: 92 }, { date: day(1), cm: 88.5 }], workouts: 14, goal: 'lose', today: T })
    expect(s?.since).toBe('6 weeks')
    expect(s?.lines[0]).toMatch(/^You are \d\.\d kg lighter\.$/)
    expect(s?.lines.slice(1)).toEqual(['Your waist is 3.5 cm smaller.', 'You did 14 workouts.'])
  })

  it('2. waits for the first week, and for something to tell', () => {
    expect(sinceYouStarted({ weighIns: losing.slice(-5), waists: [], workouts: 3, goal: 'lose', today: T })).toBeNull()
    expect(sinceYouStarted({ weighIns: [], waists: [], workouts: 3, goal: 'lose', today: T })).toBeNull()
    expect(sinceYouStarted({ weighIns: [{ date: day(20), kg: 70 }], waists: [], workouts: 0, goal: 'lose', today: T })).toBeNull()
    expect(sinceYouStarted({ weighIns: [{ date: day(10), kg: 70 }], waists: [], workouts: 1, goal: 'lose', today: T })).toEqual(
      expect.objectContaining({ since: '10 days', lines: ['You did 1 workout.'] }),
    )
  })

  it('3. stays kind when weight goes the other way, and plain for other goals', () => {
    const rising = losing.map((w, k) => ({ ...w, kg: 70 + k * 0.1 }))
    expect(sinceYouStarted({ weighIns: rising, waists: [], workouts: 0, goal: 'lose', today: T })?.lines[0]).toMatch(
      /^Your weight is \d\.\d kg up\. Bodies go up and down\. Your plan keeps going\.$/,
    )
    expect(sinceYouStarted({ weighIns: rising, waists: [], workouts: 0, goal: 'gain', today: T })?.lines[0]).toMatch(/^You gained \d\.\d kg\.$/)
    expect(sinceYouStarted({ weighIns: rising, waists: [], workouts: 0, goal: 'recomp', today: T })?.lines[0]).toMatch(/^Your weight moved \d\.\d kg up\.$/)
    const flat = losing.map((w) => ({ ...w, kg: 65 }))
    expect(sinceYouStarted({ weighIns: flat, waists: [], workouts: 0, goal: 'maintain', today: T })?.lines[0]).toBe('Your weight is steady at about 65 kg.')
  })
})
