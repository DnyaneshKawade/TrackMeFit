// @vitest-environment jsdom
// The app opens from the phone's saved sign-in, with no network wait (spec T-299).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseAuth } from './supabaseAuth'

const user = (id: string) => ({ id, email: `${id}@example.com`, user_metadata: { full_name: 'Asha' }, app_metadata: { providers: ['email'] } })

function fakeSupabase(sessionUser: ReturnType<typeof user> | null) {
  let listener: (event: string, session: unknown) => void = () => {}
  let release: () => void = () => {}
  const gate = new Promise<void>((r) => (release = r))
  const profileReads = vi.fn()
  const getUser = vi.fn()
  const sb = {
    auth: {
      getSession: async () => ({ data: { session: sessionUser ? { user: sessionUser } : null } }),
      getUser,
      onAuthStateChange: (cb: typeof listener) => {
        listener = cb
        return { data: { subscription: { unsubscribe: () => {} } } }
      },
      signOut: async () => ({ error: null }),
    },
    rpc: async () => ({ error: null }),
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            profileReads()
            await gate
            return { data: { role: 'user', full_name: 'Asha Fresh', role_chosen: true } }
          },
        }),
      }),
    }),
  } as unknown as SupabaseClient
  return { sb, profileReads, getUser, release, fire: (e: string) => listener(e, sessionUser ? { user: sessionUser } : null) }
}

describe('fast start (T-299)', () => {
  beforeEach(() => localStorage.clear())

  it('1. a returning person opens from the saved account, with no network trip, and the sign-in event refreshes it', async () => {
    const first = fakeSupabase(user('u1'))
    first.release()
    await createSupabaseAuth(first.sb).current()

    const f = fakeSupabase(user('u1'))
    const auth = createSupabaseAuth(f.sb)
    const seen: (string | undefined)[] = []
    auth.onChange((a) => seen.push(a?.name))
    const a = await auth.current()
    expect(a?.name).toBe('Asha Fresh')
    expect(f.profileReads).not.toHaveBeenCalled()
    expect(f.getUser).not.toHaveBeenCalled()
    f.fire('INITIAL_SESSION')
    f.release()
    await vi.waitFor(() => expect(seen).toEqual(['Asha Fresh']))
    expect(f.profileReads).toHaveBeenCalledTimes(1)
  })

  it('2. the first check and the sign-in event share one account read', async () => {
    const f = fakeSupabase(user('u2'))
    const auth = createSupabaseAuth(f.sb)
    const seen: string[] = []
    auth.onChange((a) => a && seen.push(a.id))
    const first = auth.current()
    f.fire('INITIAL_SESSION')
    f.release()
    expect((await first)?.id).toBe('u2')
    await vi.waitFor(() => expect(seen).toEqual(['u2']))
    expect(f.profileReads).toHaveBeenCalledTimes(1)
  })

  it("3. another person's saved account is never used", async () => {
    const a = fakeSupabase(user('u3'))
    a.release()
    await createSupabaseAuth(a.sb).current()
    const b = fakeSupabase(user('u4'))
    b.release()
    expect((await createSupabaseAuth(b.sb).current())?.id).toBe('u4')
    expect(b.profileReads).toHaveBeenCalledTimes(1)
  })

  it('4. signing out, or a missing sign-in, forgets the saved account', async () => {
    const a = fakeSupabase(user('u5'))
    a.release()
    const auth = createSupabaseAuth(a.sb)
    await auth.current()
    expect(localStorage.getItem('tmf:account')).toContain('u5')
    await auth.signOut()
    expect(localStorage.getItem('tmf:account')).toBeNull()

    await auth.current()
    const none = fakeSupabase(null)
    expect(await createSupabaseAuth(none.sb).current()).toBeNull()
    expect(localStorage.getItem('tmf:account')).toBeNull()
  })

  it('5. choosing a role is kept, so the next open does not ask again', async () => {
    const f = fakeSupabase(user('u6'))
    f.release()
    const auth = createSupabaseAuth(f.sb)
    await auth.current()
    localStorage.setItem('tmf:account', JSON.stringify({ ...JSON.parse(localStorage.getItem('tmf:account')!), roleChosen: false }))
    await auth.chooseRole!('coach')
    expect(JSON.parse(localStorage.getItem('tmf:account')!)).toMatchObject({ role: 'coach', roleChosen: true })
  })
})
