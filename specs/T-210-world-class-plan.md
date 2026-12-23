# T-210: Plan to make habits, phone, social and look world class

Status: agreed
Task: [T-210 to T-228](../tasks/TASKS.md)

## Problem
On 22 Dec 2026 DK asked to bring the four weakest parts of the app to the level of the best apps.
The study in `trackmefit-notes/competitor-study-dec-2026.md` scored them: habit hooks 5/10, look and feel 6/10, phone features 3/10, social 3/10.
Every part stays free forever, with no paid or outside AI.

## What the best apps do, and what we copy
- **Hevy and Strava:** a feed of friends' workouts, and one tap to cheer. People come back to see who cheered.
- **Strava and FITTR:** challenges with a goal, an end date and other people in them.
- **Duolingo and Apple Fitness:** badges you keep, and a calm weekly fresh start.
- **MyFitnessPal's 2026 redesign backlash:** keep the basics one tap away; don't bury them.
- **Material 3 and Apple's guidelines:** short menus with icons, one main action per screen, 48 px tap targets, switches for on and off.
- **Android web apps:** shortcuts on a long-press of the app icon, and a Play Store package from the same web app (Trusted Web Activity).

## Tasks, in build order
| ID | Area | What |
|---|---|---|
| T-211 | Look | Me becomes a short menu of rows with icons; each row opens its own page with Back. Sign out stays on Me. |
| T-212 | Look | Switches instead of tick boxes for on and off choices. |
| T-213 | Look | Workouts tab: one big "Start a workout" card, then a tidy list of rows with icons instead of a wall of dashed buttons. |
| T-214 | Phone | Long-press the app icon: Add food, Add water, Start a workout, Log weight. |
| T-215 | Social | Friends' feed: workouts of people you follow, newest first, with a 👏 cheer. You see who cheered you. |
| T-216 | Social | Challenges: ready-made goals like "Log food 21 days" and "12 workouts this month"; join, see progress, see friends who joined. |
| T-217 | Habits | Badge shelf: badges you keep for wins, shown on Progress. |
| T-218 | Habits | New week card on Monday: last week's best and one aim for this week. |
| T-203 | Habits | Missed days card: open a day you forgot and tick "Ate the whole plan". |
| T-219 | Phone | Play Store package (Trusted Web Activity) built in CI, with the site link file; DK makes the Play Console account. |
| T-220 | Phone | Phone alerts fix, after DK's setup check. |
| T-221 | Look | Progress tab: weight chart and story first; forms fold away. |
| T-222 | Look | Today tab: smaller water row, calmer cards, fewer lines. |
| T-223 | Look | Pictures for empty screens and food and exercise groups (small inline drawings, no downloads). |
| T-224 | Marketing | A welcome page for new visitors with what the app does, and store listing words and screenshots. |
| T-225 | Social | Share a win as a picture card (WhatsApp, Instagram). |
| T-226 | Habits | Install prompt: after 3 days of use, a kind card shows how to add the app to the home screen. |
| T-227 | Cost | Hosting on Cloudflare Pages instead of Vercel, then DK's own domain. |
| T-228 | Cost | Nightly encrypted backups while the database is on Supabase Free. |

## Rules for all of them
- Follow `docs/words.md` and `docs/engineering.md`. Specs before code, tests for every criterion.
- Social is opt-in and private by default: food, weight and photos are never shared.
- No streak that punishes. Rest days stay free, as in T-141.
- Each PR keeps the first download under the size budget.

## Out of scope
Paid AI, photo of a plate, iPhone App Store (parked), GPS runs.
