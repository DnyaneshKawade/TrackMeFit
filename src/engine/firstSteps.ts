// "First steps" card (spec T-146): 5 small steps, starting at 2 of 5 done,
// as setup and the plan are finished. A card that starts part-full gets
// finished more often (Nunes and Drèze 2006). Pure, no I/O.

export interface FirstStepsDone {
  meal: boolean
  workout: boolean
  /** A weigh-in after the one from setup. */
  weighIn: boolean
}

export interface FirstSteps {
  count: number
  items: { label: string; done: boolean }[]
  /** All 5 done: the card goes away. */
  finished: boolean
}

export function firstSteps(d: FirstStepsDone): FirstSteps {
  const items = [
    { label: 'Answer the setup questions', done: true },
    { label: 'Get your plan', done: true },
    { label: 'Log one meal', done: d.meal },
    { label: 'Log one workout', done: d.workout },
    { label: 'Weigh in again on another day', done: d.weighIn },
  ]
  const count = items.filter((i) => i.done).length
  return { count, items, finished: count === items.length }
}
