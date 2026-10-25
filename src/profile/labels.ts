// Words for the signup answers, shared by the signup steps and the profile
// summary (T-084).

import type { Activity, DietPref, Equipment, Experience, GoalChoice, LogTime, SlipPlan } from './types'

export const STEPS = ['About you', 'Health check', 'Training', 'Your goal', 'Food habits', 'Your usual day', 'Your plan']

export const ACTIVITY: [Activity, string][] = [
  ['desk', 'Mostly sitting'],
  ['on_feet', 'On my feet a lot'],
  ['physical', 'Physical work'],
]
export const EXPERIENCE: [Experience, string][] = [
  ['beginner', 'New, or under a year'],
  ['intermediate', '1 to 3 years'],
  ['advanced', 'More than 3 years'],
]
export const EQUIPMENT: [Equipment, string][] = [
  ['gym', 'A gym'],
  ['home', 'Home, with dumbbells'],
  ['none', 'No equipment'],
]
export const GOALS: [GoalChoice, string][] = [
  ['lose', 'Lose fat'],
  ['recomp', 'Lose fat and build muscle'],
  ['gain', 'Build muscle and gain weight'],
  ['maintain', 'Stay as I am'],
]
export const DIETS: [DietPref, string][] = [
  ['veg', 'Vegetarian'],
  ['eggetarian', 'Eggetarian'],
  ['nonveg', 'I eat everything (veg and non-veg)'],
  ['vegan', 'Vegan'],
  ['jain', 'Jain'],
]
export const LOG_TIMES: [LogTime, string][] = [
  ['after_meals', 'Right after each meal'],
  ['night', 'Once at night'],
  ['morning', 'The next morning'],
]
export const SLIP_PLANS: [SlipPlan, string][] = [
  ['next_meal', 'Log my next meal'],
  ['next_day', 'Start fresh the next day'],
  ['from_memory', 'Add the missed day from memory'],
]

/** The lines of "Making your plan", one for each part of the answers. */
export function makingLines(trainingDays: number | null): string[] {
  const days = trainingDays ? `Your ${trainingDays} training ${trainingDays === 1 ? 'day' : 'days'}` : 'Your training'
  return ['Your weight and height', 'Your food habits', days, 'Done']
}
