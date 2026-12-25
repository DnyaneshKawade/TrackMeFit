# T-291: Coach pages on a laptop

Status: built
Task: T-291 (study gap C9, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
On screens 960 px wide or more, the Clients tab and a client's page use two columns, up to 1,040 px wide. Titles, the number tiles and Coach Today keep the full width. Phones are unchanged.

## Why
Coaches often plan on a laptop. One narrow column wastes the screen and means more scrolling.

## Acceptance criteria
1. On a 1,280 px screen, the Clients tab is wider than 900 px with two columns, and a client's page puts sections side by side with no side scroll. Test: e2e/app.e2e.ts "Coach pages use two columns on a laptop (T-291)".
