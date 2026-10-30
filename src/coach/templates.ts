// Program templates (T-026g): a coach keeps plans as templates and copies one
// into a client's plans, starting at week 1 or partway through.

import type { Plan } from '../training/types'

/** A template copied for a client. The coach's own exercises are left out,
 * because the client can't see them; `dropped` counts them. */
export function copyTemplate(template: Plan, known: (exerciseId: string) => boolean): { plan: Plan; dropped: number } {
  let dropped = 0
  const days = template.days
    .map((d) => {
      const exercises = d.exercises.filter((e) => {
        const keep = !e.exerciseId.startsWith('custom:') || known(e.exerciseId)
        if (!keep) dropped++
        return keep
      })
      return { dayIndex: d.dayIndex, name: d.name, exercises: exercises.map((e) => ({ ...e })) }
    })
    .filter((d) => d.exercises.length)
  return { plan: { name: template.name, hardWeeks: template.hardWeeks ?? 4, days }, dropped }
}

/** The coach's own exercises a template uses that the client doesn't have (T-080). */
export function coachOnlyExercises(template: Plan, known: (exerciseId: string) => boolean): string[] {
  return [...new Set(template.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))].filter((id) => id.startsWith('custom:') && !known(id))
}

/** The template with some exercises swapped for others, such as the client's copies of the coach's own (T-080). */
export function swapExercises(template: Plan, to: ReadonlyMap<string, string>): Plan {
  return { ...template, days: template.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e, exerciseId: to.get(e.exerciseId) ?? e.exerciseId })) })) }
}

/** "Kavita joins in week 3, with the rest of the group." */
export function joinText(first: string, week: number, hardWeeks: number): string {
  if (week <= 1) return `${first} starts at week 1 today.`
  return `${first} joins in week ${week} of ${hardWeeks}. The light week comes after week ${hardWeeks}, as for others on it.`
}
