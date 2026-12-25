// One question card in the Ask library (spec T-242, docs/ask-library.md).
// Pure data: the answer is written ahead of time and checked by a person.

/** How sure the research is: strong (many good studies agree), good (some
 * studies agree) or early (a few small studies). Same scale as the coach. */
export type Sure = 'strong' | 'good' | 'early'

export interface AskCard {
  /** Stable id, like "loss-why-slow". Never reuse an old id. */
  id: string
  /** Topic id from TOPICS. */
  topic: string
  /** The question as the card shows it. */
  q: string
  /** Other ways people ask it, in English and Hinglish. */
  ask: string[]
  /** The answer, a few short paragraphs of short sentences. */
  answer: string[]
  /** One small thing to try today. */
  step?: string
  sure: Sure
  /** Short study or guideline names. */
  sources: string[]
  /** Card ids to show as "You can also ask". */
  related?: string[]
  /** True when the answer tells people to see a doctor. */
  doctor?: boolean
  /** False when the answer is only numbers, as on dish cards, so its common
   * words do not crowd the search index (T-249). Its questions still match. */
  answerSearched?: false
  /** The same card in Hinglish, shown when the question is asked in Hinglish (T-247). */
  hi?: AskHinglish
}

export interface AskHinglish {
  q: string
  answer: string[]
  step?: string
}

export interface Topic {
  id: string
  name: string
}

/** Topics in the library. The full plan is in docs/ask-library.md. */
export const TOPICS: Topic[] = [
  { id: 'loss', name: 'Losing fat' },
  { id: 'gain', name: 'Gaining weight and muscle' },
  { id: 'protein', name: 'Protein' },
  { id: 'indian', name: 'Indian food' },
  { id: 'train', name: 'Workouts' },
  { id: 'sleep', name: 'Sleep and rest' },
  { id: 'water', name: 'Water' },
  { id: 'habits', name: 'Habits and the mind' },
  { id: 'myths', name: 'Myths' },
  { id: 'safety', name: 'Pain and safety' },
  { id: 'supplements', name: 'Supplements' },
  { id: 'vitamins', name: 'Vitamins and minerals' },
  { id: 'drinks', name: 'Drinks' },
  { id: 'women', name: "Women's health" },
  { id: 'conditions', name: 'Health conditions' },
  { id: 'ages', name: 'Teens and older adults' },
  { id: 'moves', name: 'Exercises' },
  { id: 'home', name: 'Home workouts' },
  { id: 'yoga', name: 'Yoga and stretching' },
  { id: 'cardio', name: 'Cardio and running' },
  { id: 'mind', name: 'Mind and stress' },
  { id: 'body', name: 'How the body works' },
  { id: 'dishes', name: 'Calories in Indian food' },
  { id: 'burn', name: 'Calories burned by activity' },
  { id: 'swaps', name: 'Exercise muscles and swaps' },
]
