# Setting up phone alerts (one time)

Phone alerts (spec T-163) start working after these 6 steps. Do them once,
in order, on a computer. It takes about 20 minutes.

## What you are making
- **Public key**: lets phones check that an alert really came from your app.
  It is safe to share.
- **Private key**: your app signs each alert with it. Keep it secret.
- **Timer secret**: a password. Only your hourly timer can start the alerts.
  Keep it secret.

Never paste the private key or the timer secret into GitHub or a chat.

## Before you start
Open these in three browser tabs:
1. **Key page**: https://track-me-fit-dpvu.vercel.app/alert-keys.html
2. **Vercel**: https://vercel.com, signed in.
3. **Supabase**: https://supabase.com/dashboard, signed in.

## Step 1. Make the keys (Key page tab)
1. Click **Make keys**. Boxes 1, 2 and 3 fill in.
2. Keep this tab open until you finish step 6. If you close it, the keys are
   gone. Then start again from step 1.

Each box has a **Copy** button. Use it, so nothing is missed.

## Step 2. Put the public key in Vercel (Vercel tab)
1. Click the **track-me-fit-dpvu** project.
2. Click **Settings** at the top. Then click **Environment Variables** on
   the left.
3. Fill in the form at the top of the page:
   - **Key**: type `VITE_VAPID_PUBLIC_KEY`
   - **Value**: on the Key page, click **Copy** under box 1. Paste it here.
   - **Type**: if Vercel asks **Secret** or **Config**, pick **Config**. The
     public key is safe to share.
   - **Environments**: pick **All Environments** (or tick Production,
     Preview and Development).
4. Click **Save**.
5. Now rebuild the app, so it picks up the key:
   1. Click **Deployments** at the top.
   2. On the top row, click the **⋯** button on the right.
   3. Click **Redeploy**. In the box that opens, click **Redeploy** again.
   4. Wait until it says **Ready**.

## Step 3. Add three secrets in Supabase (Supabase tab)
1. Click your Track Me Fit project.
2. On the left, click **Edge Functions**. Then click **Secrets**.
3. Under **Add new secrets**, fill in three rows. Click **Add another** to
   get a new row.

   | Name (type it) | Value (Copy from the Key page) |
   |---|---|
   | `VAPID_PUBLIC_KEY` | box 1 |
   | `VAPID_PRIVATE_KEY` | box 2 |
   | `CRON_SECRET` | box 3 |

4. Click **Save**. The three names now show in the list below.

Names must match exactly, in capitals. `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` are already there. Do not add or change them.

## Step 4. Make the server job (Supabase tab)
1. On the left, click **Edge Functions**. Then click **Functions**.
2. Click **Deploy a new function**. Then click **Via Editor**.
3. At the bottom, change the function name to `send-alerts`.
4. The editor has one file, `index.ts`. Click inside it. Press Ctrl+A, then
   Delete.
5. Open [index.ts on GitHub](../supabase/functions/send-alerts/index.ts).
   Click the **Copy raw file** button (two squares, top right). Paste it in
   the editor.
6. Click **Add file** (the **+** next to the file list). Name it
   `handler.ts`. Paste [handler.ts](../supabase/functions/send-alerts/handler.ts)
   the same way.
7. Click **Add file** again. Name it `rules.ts`. Paste
   [rules.ts](../supabase/functions/send-alerts/rules.ts) the same way.
8. Click **Deploy function**. Wait for the green **Deployed** message.
9. Click the **Details** tab of the function. Find **Verify JWT** (it may
   say **Enforce JWT verification**). Turn it off. Click **Save changes**.

Why off: the timer has no sign-in. The timer secret protects the job instead.

## Step 5. Turn on the hourly timer (Key page and Supabase tabs)
1. Find your Supabase project ID. It is the code in the Supabase web address,
   after `/project/`. For example: `supabase.com/dashboard/project/abcdefghijklmnopqrst`.
   You can paste the whole web address instead.
2. On the Key page, paste it in box 4. Box 5 fills in by itself.
3. In Supabase, click **Database** on the left. Then click **Extensions**.
4. In the search box, type `pg_cron`. Turn its switch on. Click **Enable
   extension** if asked.
5. Search `pg_net`. Turn it on the same way.
6. On the left, click **SQL Editor**. Click **+** for a new query.
7. On the Key page, click **Copy** under box 5. Paste it in the editor.
8. Click **Run**. It shows one row with a number. That means it worked.

The timer runs at half past every hour in UTC. That is on the hour in India.

## Step 6. Try it on your phone
1. Open the app on your phone. On iPhone, first add it to the home screen:
   tap **Share**, then **Add to Home Screen**. Open it from there.
2. Tap **Me**, then **Phone alerts**. Turn on **Food reminder**.
3. When the phone asks, tap **Allow**.
4. Log no food today. At your log time, an alert comes. It is 8 pm if you
   did not pick a time.

You can now close the Key page.

## If something goes wrong
- **The app says "Phone alerts are not set up yet."**: step 2 is
  missing. Check the key name, then redeploy again.
- **No alert came**: in Supabase, open **Edge Functions**, then
  **send-alerts**, then **Logs**. A `401` line means the timer secret in
  step 5 does not match `CRON_SECRET` from step 3.
- **You lost the keys before finishing**: make new ones and redo steps 2, 3
  and 5. To redo step 5, first run `select cron.unschedule('send-alerts');`.

To stop the timer later, run `select cron.unschedule('send-alerts');` in the
SQL Editor.
