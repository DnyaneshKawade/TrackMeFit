# T-296: Coach guide

Status: built
Task: [T-296](../tasks/TASKS.md)

## Why
Coaches want science they can use on the spot, in every part of coaching. Looking it up takes time, and advice online often disagrees.

## What
- "Coach guide: what the research says" on the Clients page opens 40 short cards in 7 topics: calories, protein and food, training, body and health, habits and mind, talking with clients, safety.
- Each card says what to do, what studies found, how sure the science is, and the study names.
- Search by any word, or tap a topic. Cards use the same plain words as the rest of the app.
- Indian food, vegetarian protein, PCOS, thyroid, diabetes, periods, pregnancy, older clients and eating disorder signs are covered.

## Why people come back
Trigger: a client question the coach is unsure about. Action: one search. Reward: a clear answer with its reason. Investment: the coach learns to trust and reuse the app.

## Acceptance criteria and tests
| # | Criterion | Test |
|---|---|---|
| 1 | Every topic has 4+ cards, each complete | src/coach/guide/guide.test.tsx 1 |
| 2 | Search and topic filter work | src/coach/guide/guide.test.tsx 2 |
| 3 | Open from Clients, search, read, go back | src/coach/guide/guide.test.tsx 3 |
