// Test helper: runs our Supabase migrations in PGlite (Postgres compiled to
// WebAssembly) with a minimal stand-in for Supabase's auth schema, so
// row-level security can be tested without a server.

import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
// Every migration, in file-name (date) order, as Supabase applies them.
const MIGRATIONS = Object.entries(import.meta.glob('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, sql]) => sql as string)

const AUTH_STUB = `
  create role authenticated nologin;
  create role anon nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb,
    raw_app_meta_data jsonb default '{"provider":"email"}'::jsonb, phone text, created_at timestamptz default clock_timestamp(),
    last_sign_in_at timestamptz, banned_until timestamptz, email_confirmed_at timestamptz);
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id) on delete cascade);
  -- Code apps for two-step sign-in; "verified" once the first code worked.
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id) on delete cascade,
    factor_type text not null default 'totp', status text not null default 'unverified');
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  -- The session's claims; "aal" is "aal2" once the second factor is used.
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  grant usage on schema auth to authenticated, anon;
  -- Supabase Realtime sends changes of the tables in this publication.
  create publication supabase_realtime;

  -- The parts of Supabase Storage our migrations use.
  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id),
    name text not null, owner uuid default auth.uid(), unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
  grant usage on schema storage to authenticated, anon;
  grant select, insert, delete on storage.objects to authenticated;
`

export interface TestDb {
  db: PGlite
  /** Creates a sign-up (which creates its profile) and returns the user id.
   * `provider` is how they signed up: email (the default) or google. */
  signUp(email: string, meta?: Record<string, string>, provider?: string): Promise<string>
  /** Runs queries as the given user, like the app would with their session.
   * `secondFactor` is true when that sign-in used an authenticator code. */
  as<T>(userId: string | null, fn: (db: PGlite) => Promise<T>, secondFactor?: boolean): Promise<T>
}

let counter = 0

export async function createTestDb(): Promise<TestDb> {
  const db = new PGlite({ extensions: { pg_trgm } })
  await db.exec(AUTH_STUB)
  for (const sql of MIGRATIONS) await db.exec(sql)

  return {
    db,
    async signUp(email, meta = {}, provider = 'email') {
      counter++
      const id = `00000000-0000-4000-8000-${counter.toString().padStart(12, '0')}`
      await db.query('insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3, $4)', [id, email, meta, { provider }])
      return id
    },
    async as(userId, fn, secondFactor = false) {
      const claims = JSON.stringify({ sub: userId, aal: secondFactor ? 'aal2' : 'aal1' })
      await db.exec(userId ? `set role authenticated; set request.jwt.claim.sub = '${userId}'; set request.jwt.claims = '${claims}';` : `set role anon; reset request.jwt.claim.sub;`)
      try {
        return await fn(db)
      } finally {
        await db.exec('reset role; reset request.jwt.claim.sub; reset request.jwt.claims;')
      }
    },
  }
}
