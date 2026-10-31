// A sign-in service kept in memory, so browser tests run the real screens
// without a database. One account: the one that signs up or signs in.

import type { Account, AuthService } from '../../src/auth/types'

export function memoryAuth(): AuthService {
  let account: Account | null = null
  const users = new Map<string, { password: string; name: string; role: Account['role'] }>()
  const listeners = new Set<(a: Account | null) => void>()
  const set = (a: Account | null) => {
    account = a
    listeners.forEach((cb) => cb(a))
  }
  return {
    async signUp({ email, password, name, role }) {
      users.set(email, { password, name, role })
      set({ id: `user-${users.size}`, email, name, role, roleChosen: true, signInWith: 'email' })
      return { needsEmailConfirm: false }
    },
    async signIn(email, password) {
      const u = users.get(email)
      if (!u || u.password !== password) throw new Error('Invalid login credentials')
      set({ id: `user-${[...users.keys()].indexOf(email) + 1}`, email, name: u.name, role: u.role, roleChosen: true, signInWith: 'email' })
    },
    async signInWithGoogle() {
      throw new Error('Google is not set up in browser tests')
    },
    async chooseRole() {},
    async resetPassword() {},
    async signOut() {
      set(null)
    },
    async current() {
      return account
    },
    onChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
}
