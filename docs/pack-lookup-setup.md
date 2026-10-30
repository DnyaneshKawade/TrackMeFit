# Set up the pack lookup (T-018d)

When a scanned pack isn't in our foods, the app asks Open Food Facts for it.
This needs one database change and one server function. It takes about 5 minutes.
No keys are needed: Open Food Facts is free.

## Step 1. Run the database change (Supabase tab)
1. On the left, click **SQL Editor**. Then click **New query**.
2. Open [20261214000000_pack_lookup.sql on GitHub](../supabase/migrations/20261214000000_pack_lookup.sql).
   Click the **Copy raw file** button (two squares, top right).
3. Paste it in the editor. Click **Run**. You should see **Success. No rows returned**.

## Step 2. Add the server function (Supabase tab)
1. On the left, click **Edge Functions**. Then click **Functions**.
2. Click **Deploy a new function**. Then click **Via Editor**.
3. At the bottom, change the function name to `food-pack`.
4. The editor has one file, `index.ts`. Click inside it. Press Ctrl+A, then Delete.
5. Open [index.ts on GitHub](../supabase/functions/food-pack/index.ts).
   Click **Copy raw file**. Paste it in the editor.
6. Click **Add file** (the **+** next to the file list). Name it `handler.ts`.
   Paste [handler.ts](../supabase/functions/food-pack/handler.ts) the same way.
7. Click **Deploy function**. Wait for the green **Deployed** message.
8. Leave **Verify JWT** on. Only people who are signed in can look up packs.

## Check it works
1. In the app, open **Add food**, then **Scan**.
2. Type the barcode of a pack that showed "We don't have this pack yet" before. Tap **Find**.
3. The pack opens, with "© Open Food Facts contributors" under it.

## If something goes wrong
- **"We don't have this pack yet" for every pack**: open **Edge Functions**,
  then **food-pack**, then **Logs**. A `502` line means Open Food Facts didn't answer.
  The app asks again next time.
- **A pack Open Food Facts lacks** is asked for again after 7 days.
