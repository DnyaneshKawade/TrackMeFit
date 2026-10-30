// Supabase Edge Function: food-pack (spec T-018d). Deploy with
//   supabase functions deploy food-pack
// Looks up a pack on Open Food Facts when we don't have it, and keeps it in
// off_products so the next scan finds it. The service role key is set by
// Supabase inside the function; it never reaches the browser.

import { createClient } from 'npm:@supabase/supabase-js@2'
import { handlePackLookup } from './handler.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
// Open Food Facts asks every app to name itself and give a contact.
const USER_AGENT = 'TrackMeFit/1.0 (trackmefit5@gmail.com)'
const FIELDS = 'code,product_name,product_name_en,brands,nutriments,serving_quantity'
// A pack Open Food Facts didn't have is asked for again after 7 days.
const MISS_DAYS = 7

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405, headers: CORS })
  const url = Deno.env.get('SUPABASE_URL')!
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  })
  const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  const reply = await handlePackLookup(await req.json().catch(() => null), {
    async signedIn() {
      const { data, error } = await caller.auth.getUser()
      return !error && !!data.user
    },
    async cached(forms) {
      const { data, error } = await service.from('off_products').select('*').in('barcode', forms).limit(1)
      if (error) throw error
      return data[0] ?? null
    },
    async missedRecently(code) {
      const since = new Date(Date.now() - MISS_DAYS * 86_400_000).toISOString()
      const { data, error } = await service.from('off_misses').select('barcode').eq('barcode', code).gte('checked_at', since).limit(1)
      if (error) throw error
      return data.length > 0
    },
    async fetchProduct(code) {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=${FIELDS}`, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(8000),
      })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`Open Food Facts ${res.status}`)
      return await res.json()
    },
    async save(row) {
      const { error } = await service.from('off_products').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw error
    },
    async saveMiss(code) {
      const { error } = await service.from('off_misses').upsert({ barcode: code, checked_at: new Date().toISOString() })
      if (error) throw error
    },
  })
  return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { ...CORS, 'Content-Type': 'application/json' } })
})
