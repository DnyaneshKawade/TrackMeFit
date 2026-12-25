// Supabase implementation of AuthService. The URL and anon key are public by
// design (row-level security protects the data) and come from .env.local:
//   VITE_SUPABASE_URL=...
//   VITE_SUPABASE_ANON_KEY=...

import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import type { Account, AuthService, Role } from './types'

export function supabaseFromEnv(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  return url && key ? createClient(url, key) : null
}

/** The last account read on this phone, so the app opens without waiting (T-299). */
const ACCOUNT_KEY = 'tmf:account'

function keepAccount(account: Account) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  } catch {
    // No storage: the app reads the account each time instead.
  }
}

function keptAccount(id: string): Account | null {
  try {
    const kept = JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null') as Account | null
    return kept && kept.id === id ? kept : null
  } catch {
    return null
  }
}

function forgetAccount() {
  try {
    localStorage.removeItem(ACCOUNT_KEY)
  } catch {
    // Nothing kept.
  }
}

export function createSupabaseAuth(sb: SupabaseClient): AuthService {
  // A "Forgot password" link lands with type=recovery in the address. The
  // client may handle it before the app listens, so remember it now (T-085).
  let recovery = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash)
  // One profile read per person at a time: the first check and the sign-in
  // event both ask at start (T-299).
  const reading = new Map<string, Promise<Account>>()
  const toAccount = async (user: User | null): Promise<Account | null> => {
    if (!user) {
      forgetAccount()
      return null
    }
    const inFlight = reading.get(user.id)
    if (inFlight) return inFlight
    const read = readAccount(user).finally(() => reading.delete(user.id))
    reading.set(user.id, read)
    return read
  }
  const readAccount = async (user: User): Promise<Account> => {
    const { data } = await sb.from('profiles').select('role, full_name, role_chosen').eq('id', user.id).maybeSingle()
    const account: Account = {
      id: user.id,
      email: user.email ?? '',
      name: data?.full_name || (user.user_metadata?.full_name as string | undefined) || '',
      role: (data?.role as Role | undefined) ?? 'user',
      ...(data?.role_chosen === false ? { roleChosen: false } : {}),
      signInWith: ((user.app_metadata?.providers as string[] | undefined) ?? ['email']).includes('email') ? 'email' : 'google',
    }
    keepAccount(account)
    return account
  }

  return {
    async signUp({ email, password, name, role }) {
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim(), role }, emailRedirectTo: window.location.origin },
      })
      if (error) throw error
      return { needsEmailConfirm: !data.session }
    },
    async notice() {
      const { data } = await sb.from('app_settings').select('key, value').in('key', ['new sign-ups', 'banner'])
      const value = new Map((data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]))
      return { signUpsOpen: value.get('new sign-ups') !== false, banner: typeof value.get('banner') === 'string' ? (value.get('banner') as string) : '' }
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw error
    },
    async signInWithGoogle() {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
      if (error) throw error
    },
    async chooseRole(role) {
      const { error } = await sb.rpc('choose_role', { picked: role })
      if (error) throw error
      // So the next open doesn't ask again before the fresh read lands.
      const { data } = await sb.auth.getSession()
      const kept = data.session ? keptAccount(data.session.user.id) : null
      if (kept) keepAccount({ ...kept, role, roleChosen: true })
    },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
      if (error) throw error
    },
    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password })
      if (error) throw error
    },
    async changePassword(oldPassword, newPassword) {
      return (await import('./accountAuth')).changePassword(sb, oldPassword, newPassword)
    },
    async changeEmail(email) {
      return (await import('./accountAuth')).changeEmail(sb, email)
    },
    async sendPasswordCode() {
      return (await import('./accountAuth')).sendPasswordCode(sb)
    },
    async addPassword(code, password) {
      return (await import('./accountAuth')).addPassword(sb, code, password)
    },
    onRecovery(cb) {
      if (recovery) {
        recovery = false
        queueMicrotask(cb)
      }
      const { data } = sb.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') cb()
      })
      return () => data.subscription.unsubscribe()
    },
    async signOut(where) {
      // Supabase signs out everywhere by default; "Sign out" means this phone.
      forgetAccount()
      const { error } = await sb.auth.signOut({ scope: where === 'all' ? 'global' : 'local' })
      if (error) throw error
    },
    async current() {
      // The saved sign-in on this phone answers at once, with no network
      // trip. The sign-in event that follows reads the account fresh, and
      // the database still checks every request (T-299).
      const { data } = await sb.auth.getSession()
      const user = data.session?.user ?? null
      const kept = user ? keptAccount(user.id) : null
      return kept ?? toAccount(user)
    },
    onChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_event, session) => {
        void toAccount(session?.user ?? null).then(cb)
      })
      return () => data.subscription.unsubscribe()
    },
  }
}
