# Ask library plan

The Ask box (spec [T-242](../specs/T-242-ask-box.md)) answers from cards we write. There is no chat AI. DK asked for a library that covers almost any fitness question, in depth, in simple words (24 Dec 2026).

## Target
- **10,000+ cards** across the topics below, written in batches of about 200.
- **10 to 20 ways of asking** per card, in English and Hinglish. That gives 1,00,000+ ways to ask.
- Missed questions from real users (the `ask_misses` table) decide which cards come next.

## How a card is written
- Grade 5 words, 12 words or fewer per sentence (`docs/words.md`). The test checks every card.
- Open with the direct answer. Then explain why, in a few short paragraphs. End with hope.
- One small "Try this today" step where it helps. Small steps build habits.
- "How sure": strong, good or early, the same scale as the coach's "Why?" cards.
- At least one source: a study, review or guideline (WHO, ICMR-NIN, ACSM, IFCT).
- Indian food and units first: roti, katori, dal, paneer.
- Health problems always point to a doctor. The card sets `doctor: true`.
- No fear, guilt or pressure. The habit topics teach healthy habits, not dependency on the app.

## Topics and target counts
| Topic | Cards |
|---|---|
| Losing fat | 600 |
| Gaining weight and muscle | 500 |
| Calories and energy | 400 |
| Protein | 400 |
| Carbs, fibre and sugar | 400 |
| Fats and oils | 250 |
| Vitamins and minerals | 400 |
| Indian food, dish by dish | 1,200 |
| Eating out, festivals and travel | 300 |
| Veg, vegan and Jain eating | 300 |
| Supplements | 400 |
| Drinks: water, tea, coffee, alcohol | 250 |
| Workouts: basics and plans | 500 |
| Exercises, move by move | 1,000 |
| Each muscle and body part | 400 |
| Cardio, walking, running, sports | 400 |
| Yoga and stretching | 300 |
| Home workouts | 250 |
| Rest, sleep and recovery | 300 |
| Pain and injuries | 400 |
| Women's health: periods, PCOS, pregnancy, menopause | 400 |
| Teens and older adults | 250 |
| Health conditions: diabetes, BP, thyroid, heart, kidney | 500 |
| Habits and motivation | 400 |
| Mind, stress and emotional eating | 300 |
| Body image and eating problems | 150 |
| Myths and facts | 400 |
| How the body works (fun facts) | 300 |
| Using Track Me Fit | 200 |
| **Total** | **12,750** |

## Size and speed
- Today the cards ship inside the Ask screen's own code chunk, so they only load when the box opens.
- Past about 1,000 cards (about 1 MB), they move to a database table. Search then runs on the server.
- Then each card gets one gte-small meaning-match (384 numbers). At 12,750 cards that is about 20 MB of vectors. Matching every phrasing by meaning would be about 300 MB, so phrasings stay as text search.
- Supabase Free gives 500 MB, so this fits with room to spare.
