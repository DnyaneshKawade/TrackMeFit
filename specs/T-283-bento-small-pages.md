# T-283: Bento tiles look, step 6 (setup, gym, family, admin)

Status: built
Task: T-283

## What
The setup questions, the welcome page, the gym page, the family sign-in and the admin pages use the Bento look. Fields are soft filled boxes with round corners. Headings use Sora. Info boxes and the plan summary are blue tiles.

## Acceptance criteria
1. Setup fields are 48 px tall with 14 px corners (CSS rule check).
2. Setup headings use the heading font (CSS rule check).
3. Gym, admin, friends, challenges, install and empty boxes are round tiles (CSS rule check).
4. All setup, gym and admin tests still pass.

## Tests
`src/bentoStep6.test.ts` reads `src/index.css` for criteria 1 to 3; the existing page tests cover 4.
