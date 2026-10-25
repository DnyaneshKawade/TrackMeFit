# Setting up phone alerts (one time)

Phone alerts (spec T-163) need four things: a key pair, the public key in
Vercel, the server job in Supabase, and an hourly timer. Do these once, in
order. Each step says exactly where to click.

## 1. Make the keys
1. On your computer, open https://trackmefit.vercel.app/alert-keys.html
2. Click **Make keys**. Three boxes fill in.
3. Keep this tab open. You will copy from it in the next steps.

The keys are made in your browser. Nothing is sent anywhere. Never paste
the private key or timer secret into GitHub or a chat.

## 2. Put the public key in Vercel
1. Open vercel.com, then the **track-me-fit** project.
2. Click **Settings**, then **Environment Variables**.
3. Key: `VITE_VAPID_PUBLIC_KEY`. Value: the **Public key** box. Tick
   Production, Preview and Development. Click **Save**.
4. Click **Deployments**. On the top one, click **⋯** then **Redeploy**.

## 3. Add the secrets in Supabase
1. Open supabase.com, then your project.
2. Click **Edge Functions** on the left, then **Secrets**.
3. Add these three, clicking **Save** after each:
   - `VAPID_PUBLIC_KEY`: the **Public key** box.
   - `VAPID_PRIVATE_KEY`: the **Private key** box.
   - `CRON_SECRET`: the **Timer secret** box.

## 4. Make the server job
1. Still in **Edge Functions**, click **Deploy a new function**, then
   **Via Editor**.
2. Name it `send-alerts`.
3. The editor starts with one file, `index.ts`. Replace all its text with
   [supabase/functions/send-alerts/index.ts](../supabase/functions/send-alerts/index.ts).
4. Click **Add file**. Name it `handler.ts`. Paste
   [handler.ts](../supabase/functions/send-alerts/handler.ts).
5. Click **Add file** again. Name it `rules.ts`. Paste
   [rules.ts](../supabase/functions/send-alerts/rules.ts).
6. Click **Deploy function**.
7. Open the function's **Details** tab. Turn **Verify JWT** off (it may say
   **Enforce JWT verification**), then
   click **Save**. The timer secret protects it instead.

## 5. Turn on the hourly timer
1. Click **Database** on the left, then **Extensions**.
2. Search `pg_cron` and turn it on. Search `pg_net` and turn it on.
3. Click **SQL Editor**. Paste the SQL below.
4. Change two things: `YOUR-PROJECT` to your project's ID (it is in your
   Supabase web address), and `YOUR-TIMER-SECRET` to the **Timer secret** box.
5. Click **Run**.

```sql
select cron.schedule('send-alerts', '30 * * * *', $$
  select net.http_post(
    url := 'https://YOUR-PROJECT.supabase.co/functions/v1/send-alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR-TIMER-SECRET'),
    body := '{}'::jsonb
  );
$$);
```

It runs at half past every hour in UTC, which is on the hour in India.

## 6. Try it
1. On your phone, open the app. On iPhone, add it to the home screen first.
2. Go to **Me**, then **Phone alerts**. Turn on **Food reminder**. Allow
   alerts when the phone asks.
3. Log nothing today. At your log time (8 pm if you didn't pick one), an
   alert comes.

To stop the timer later, run `select cron.unschedule('send-alerts');`.
