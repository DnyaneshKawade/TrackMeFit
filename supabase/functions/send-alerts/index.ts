// Supabase Edge Function: send-alerts (spec T-163b). A database timer calls
// it every hour with the CRON_SECRET header. The service role key and the
// alert private key are set in Supabase; they never reach the browser.
//
// Secrets to set in Supabase (Edge Functions > Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET

import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { sendAlerts, type Candidate } from './handler.ts'

webpush.setVapidDetails('mailto:trackmefit5@gmail.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('not allowed', { status: 401 })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  const result = await sendAlerts(
    {
      async candidates(today) {
        const { data, error } = await db.rpc('alert_candidates', { p_today: today })
        if (error) throw error
        return (data ?? []).map(
          (r: Record<string, unknown>): Candidate => ({
            userId: r.user_id as string,
            food: !!r.food,
            weekly: !!r.weekly,
            coach: !!r.coach,
            logTime: (r.log_time as Candidate['logTime']) ?? null,
            loggedToday: !!r.logged_today,
            loggedYesterday: !!r.logged_yesterday,
            weeklyDue: !!r.weekly_due,
            coachUnread: Number(r.coach_unread ?? 0),
            sentToday: (r.sent_today as Candidate['sentToday']) ?? [],
          }),
        )
      },
      async phones(userIds) {
        const { data, error } = await db.from('push_subscriptions').select('user_id, endpoint, p256dh, auth').in('user_id', userIds)
        if (error) throw error
        return (data ?? []).map((r) => ({ userId: r.user_id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }))
      },
      async push(phone, payload) {
        try {
          const res = await webpush.sendNotification({ endpoint: phone.endpoint, keys: { p256dh: phone.p256dh, auth: phone.auth } }, payload, { TTL: 3600 })
          return res.statusCode
        } catch (e) {
          return (e as { statusCode?: number }).statusCode ?? 0
        }
      },
      async logSent(rows) {
        const { error } = await db.from('alerts_sent').insert(rows.map((r) => ({ user_id: r.userId, kind: r.kind, sent_on: r.sentOn })))
        if (error) throw error
      },
      async dropPhones(endpoints) {
        const { error } = await db.from('push_subscriptions').delete().in('endpoint', endpoints)
        if (error) throw error
      },
    },
    new Date(),
  )
  return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' } })
})
