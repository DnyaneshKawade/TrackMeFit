# T-052: Content security policy header

Status: built
Task: [T-052](../tasks/TASKS.md)

## Problem
If someone got bad code into a page, the browser would run it and could send data anywhere. A content security policy tells the browser where code and data may come from.

## Places the app loads from
- Our own site: app code, styles, the DM Sans font files, icons, the service worker and the manifest.
- Supabase (`*.supabase.co`): data, sign-in, edge functions, live chat (`wss://`) and signed photo links.
- `data:` images: the QR code for admin sign-in codes. `blob:` images: photos before upload.
- Google sign-in, YouTube and WhatsApp are links that open a new page, so the policy doesn't limit them.

## Acceptance criteria
1. Given any page, then scripts run only from our site, plus the alert keys page script by its hash. No inline or `eval` code.
2. Given the app, then it connects only to our site and Supabase.
3. Given another site, then it can't show the app in a frame, and plugins never load.
4. Given someone edits the alert keys script, then a test fails until the hash is updated.

## Rules and reasons
- Styles allow inline, because the plain pages (privacy, terms) use a `<style>` block. Styles can't send data.
- `*.supabase.co` instead of our project address, so a new project or preview project works too.

## Data and privacy
- No database change.

## Out of scope
- Reporting broken rules to a service (part of T-042c3).

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/csp.test.ts` |
| 1-3 | Manual: built pages loaded in Chromium with the header, no violations; sign-in on the preview link |
