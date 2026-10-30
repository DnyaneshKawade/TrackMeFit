import type { MuscleReview } from './progression'
import type { RuleEvent } from './types'

/** What to save after a workout's set review (T-178): one event per muscle
 * the set table decided. A rule that kept sets stood either way; one that
 * changed sets stood only when the person tapped Apply. */
export function toRuleEvents(muscles: MuscleReview[], applied: boolean): RuleEvent[] {
  return muscles.flatMap((m) =>
    m.decision
      ? [{ muscle: m.muscle, rule: m.decision.rule, setsBefore: m.sets, change: m.nextSets - m.sets, performance: m.performance, applied: applied || m.nextSets === m.sets }]
      : [],
  )
}
