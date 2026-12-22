// "Add to home screen" (spec T-226). Android Chrome offers an install event;
// we keep it and show our own calm card after 3 days of use, not on day one.

import { useSyncExternalStore } from 'react'

/** The browser's install event. Not in TypeScript's DOM types yet. */
export interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const FIRST = 'tmf-first-use'
const HIDDEN = 'tmf-install-hidden'
/** Days of use before the card shows. */
export const INSTALL_AFTER_DAYS = 3
/** Days "Not now" hides it for. */
export const HIDE_DAYS = 30

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** Whether to show the card, with the reason. Pure. */
export function installCard(i: { canPrompt: boolean; standalone: boolean; firstUse: string | null; hiddenOn: string | null; today: string }): { show: boolean; reason: string } {
  if (i.standalone) return { show: false, reason: 'The app is already on the home screen.' }
  if (!i.canPrompt) return { show: false, reason: 'This browser does not offer install.' }
  if (!i.firstUse || days(i.firstUse, i.today) < INSTALL_AFTER_DAYS) return { show: false, reason: 'Wait until the third day of use.' }
  if (i.hiddenOn && days(i.hiddenOn, i.today) < HIDE_DAYS) return { show: false, reason: 'Hidden for now.' }
  return { show: true, reason: 'Ask once, after 3 days of use.' }
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const set = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    // Private mode: nothing is kept.
  }
}

/** Notes the first day of use, once. */
export function noteFirstUse(today: string) {
  if (!get(FIRST)) set(FIRST, today)
}
export const firstUse = () => get(FIRST)
export const hiddenOn = () => get(HIDDEN)
export const hideInstall = (today: string) => set(HIDDEN, today)

let saved: InstallEvent | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())

/** Catches the install event early, before the app draws. */
export function listenForInstall(win: Window = window) {
  win.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    saved = e as InstallEvent
    tell()
  })
  win.addEventListener('appinstalled', () => {
    saved = null
    tell()
  })
}

/** For tests. */
export function setInstallEvent(e: InstallEvent | null) {
  saved = e
  tell()
}

export function useInstallEvent(): InstallEvent | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => saved,
  )
}

/** Shows the phone's own install box. True if the person said yes. */
export async function runInstall(): Promise<boolean> {
  const e = saved
  if (!e) return false
  await e.prompt()
  const { outcome } = await e.userChoice
  saved = null
  tell()
  return outcome === 'accepted'
}

export const isStandalone = (win: Window = window) => win.matchMedia?.('(display-mode: standalone)').matches === true
