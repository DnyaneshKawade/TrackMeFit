// What the research says behind each coach decision (spec T-230). Shown
// under "Why?" so people can see the reason is not a guess. Each entry says
// how sure the science is: strong (many good studies agree), good (some
// studies agree) or early (a few small studies). Pure data, no I/O.

export type Sureness = 'strong' | 'good' | 'early'

export interface Evidence {
  /** What the studies found, in two or three short lines. */
  says: string[]
  sure: Sureness
  /** Short study names, for people who want to read more. */
  studies: string[]
}

export type EvidenceId = 'loss-pace' | 'follow-plan' | 'diet-break' | 'sleep' | 'fewer-days' | 'steady' | 'habit' | 'hold' | 'build' | 'balance' | 'calorie-step' | 'protein' | 'drop-off' | 'early-results'

export const EVIDENCE: Record<EvidenceId, Evidence> = {
  'drop-off': {
    says: ['People log less for weeks before they stop.', 'A short, kind message from a real person helps them come back.'],
    sure: 'good',
    studies: ['Mohr 2011', 'Alexander 2018', 'Burke 2011'],
  },
  'early-results': {
    says: ['Little change in the first 2 weeks often comes before quitting.', 'Praise the habits they kept, not only the scale.'],
    sure: 'good',
    studies: ['Greenberg 2009', 'Unick 2015'],
  },
  'calorie-step': {
    says: ['When weight stops moving, the body has adjusted to the calories.', 'A small step of 5 to 10% restarts the change.', 'Small steps cost less muscle than big cuts.'],
    sure: 'good',
    studies: ['Hall 2011', 'Trexler 2014', 'Helms 2014'],
  },
  protein: {
    says: ['About 1.6 g of protein per kg a day helps build muscle.', 'More than about 2.2 g adds little.'],
    sure: 'strong',
    studies: ['Morton 2018', 'Helms 2014'],
  },
  'loss-pace': {
    says: ['Losing fast can cost you muscle and strength.', 'Most people do best losing under 1% of their weight a week.'],
    sure: 'good',
    studies: ['Garthe 2011', 'Helms 2014'],
  },
  'follow-plan': {
    says: ['In diet studies, the plan people follow wins.', 'The type of diet matters much less.', 'So fix the plan before cutting calories.'],
    sure: 'strong',
    studies: ['Dansinger 2005', 'Johnston 2014'],
  },
  'diet-break': {
    says: ['Short breaks at the calories you burn can ease hunger.', 'People in breaks lost as much fat over time.'],
    sure: 'early',
    studies: ['Byrne 2018', 'Peos 2021'],
  },
  sleep: {
    says: ['Short sleep makes you hungrier.', 'You lose more muscle and less fat.', 'It also makes workouts feel harder.'],
    sure: 'good',
    studies: ['Nedeltcheva 2010', 'Knowles 2018'],
  },
  'fewer-days': {
    says: ['Muscles grow from the sets you do in a week.', 'Fewer days with the same sets work about as well.'],
    sure: 'good',
    studies: ['Schoenfeld 2016', 'Schoenfeld 2019'],
  },
  steady: {
    says: ['Small changes, kept for weeks, give the best results.', 'Change one thing at a time to see what works.'],
    sure: 'good',
    studies: ['Helms 2014', 'Wing 2005'],
  },
  hold: {
    says: ['Holding your new weight a few weeks helps you keep it.', 'It also gives your body and mind a rest from dieting.'],
    sure: 'early',
    studies: ['Trexler 2014', 'Peos 2021'],
  },
  build: {
    says: ['Gaining slowly adds more muscle and less fat.', 'Short rests from gaining let you check how you look and feel.'],
    sure: 'early',
    studies: ['Iraki 2019', 'Slater 2019'],
  },
  balance: {
    says: ['Your weight follows the week, not one day.', 'Flexible plans are easier to keep than strict ones.'],
    sure: 'good',
    studies: ['Westenhoefer 1999', 'Smith 1999'],
  },
  habit: {
    says: ['A small habit tied to a time and place sticks best.', 'Most habits take about 2 months to feel easy.'],
    sure: 'good',
    studies: ['Gollwitzer 2006', 'Lally 2010'],
  },
}

export const SURE_WORD: Record<Sureness, string> = {
  strong: 'Strong: many good studies agree.',
  good: 'Good: several studies agree.',
  early: 'Early: a few small studies so far.',
}
