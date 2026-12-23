// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readShortcut, startShortcut, tabFor, takeShortcut } from './shortcuts'

describe('app icon shortcuts (T-214)', () => {
  it('1. the app icon offers Add food, Add water, Start a workout and Log weight', () => {
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as { shortcuts: { name: string; url: string }[] }
    expect(manifest.shortcuts.map((s) => [s.name, s.url])).toEqual([
      ['Add food', '/?do=add-food'],
      ['Add water', '/?do=water'],
      ['Start a workout', '/?do=workout'],
      ['Log weight', '/?do=weight'],
    ])
  })

  it('2. each shortcut opens the right tab, and unknown ones open nothing', () => {
    expect(readShortcut('?do=add-food')).toBe('add-food')
    expect(readShortcut('?do=delete-everything')).toBeNull()
    expect(readShortcut('')).toBeNull()
    expect(tabFor('add-food')).toBe('food')
    expect(tabFor('water')).toBe('food')
    expect(tabFor('workout')).toBe('training')
    expect(tabFor('weight')).toBe('progress')
  })

  it('3. a shortcut is taken once and leaves the address, so a reload does not repeat it', () => {
    const calls: string[] = []
    expect(startShortcut({ search: '?do=workout', pathname: '/' }, { replaceState: (_d, _t, url) => void calls.push(String(url)) })).toBe('workout')
    expect(calls).toEqual(['/'])
    expect(takeShortcut('add-food')).toBe(false)
    expect(takeShortcut('workout')).toBe(true)
    expect(takeShortcut('workout')).toBe(false)
  })
})

describe('screens take their shortcut (T-214)', () => {
  it('4. Start a workout opens the workout picker straight away', async () => {
    const { render, screen, cleanup } = await import('@testing-library/react')
    const { createElement } = await import('react')
    const { Workouts } = await import('./training/Workouts')
    const { memoryWorkoutStore } = await import('./training/memoryStore')
    startShortcut({ search: '?do=workout', pathname: '/' }, { replaceState: () => {} })
    render(createElement(Workouts, { store: memoryWorkoutStore(), today: '2026-12-22' }))
    expect(await screen.findByRole('button', { name: 'Empty workout' })).toBeTruthy()
    cleanup()
  })
})
