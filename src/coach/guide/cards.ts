// The coach guide (spec T-296): short research cards for coaching every
// part of a client's journey. Each card says what to do, what the studies
// found, and how sure the science is. Pure data, no I/O.

import type { Sureness } from '../../engine/evidence'

export interface GuideCard {
  id: string
  topic: GuideTopic
  title: string
  /** What the coach does, in a few short steps. */
  doThis: string[]
  /** What the studies found. */
  says: string[]
  sure: Sureness
  studies: string[]
}

export const TOPICS = ['Calories', 'Protein and food', 'Training', 'Body and health', 'Habits and mind', 'Talking with clients', 'Safety'] as const
export type GuideTopic = (typeof TOPICS)[number]

export const GUIDE: GuideCard[] = [
  // Calories
  {
    id: 'start-calories', topic: 'Calories', title: 'Setting starting calories',
    doThis: ['Start from the app’s burn number, not the client’s food diary.', 'Cut 10 to 20% below it for fat loss.', 'Check real weight change after 2 to 3 weeks.'],
    says: ['People often report eating 20 to 40% less than they do.', 'Burn formulas are off by about 10% for most people.'],
    sure: 'strong', studies: ['Lichtman 1992', 'Frankenfield 2005', 'Hall 2011'],
  },
  {
    id: 'loss-rate', topic: 'Calories', title: 'How fast to lose',
    doThis: ['Aim for 0.5 to 1% of body weight a week.', 'Go slower for lean clients and older clients.', 'Faster is fine early for clients with a lot to lose.'],
    says: ['Slow loss keeps more muscle and strength.', 'Very fast loss raises hunger and drop-out.'],
    sure: 'good', studies: ['Garthe 2011', 'Helms 2014'],
  },
  {
    id: 'plateau', topic: 'Calories', title: 'When weight stops moving',
    doThis: ['First check the last 3 weeks, not 3 days.', 'Check logging and steps before cutting food.', 'Then cut 5 to 10%, or add 2,000 steps a day.'],
    says: ['Water hides fat loss for 1 to 2 weeks at a time.', 'The body burns a little less as weight drops.', 'People move less without noticing as they diet.'],
    sure: 'good', studies: ['Hall 2011', 'Rosenbaum 2010', 'Levine 1999'],
  },
  {
    id: 'diet-break', topic: 'Calories', title: 'Diet breaks',
    doThis: ['After 8 to 12 weeks of loss, offer a break.', 'Eat at burn calories for 1 to 2 weeks.', 'Tell the client 1 kg of water may come back.', 'Explain this is planned, not a failure.'],
    says: ['Planned breaks may help people keep fat off.', 'Breaks lower hunger and tiredness for many people.'],
    sure: 'early', studies: ['Byrne 2018', 'Peos 2021'],
  },
  {
    id: 'gain-rate', topic: 'Calories', title: 'Gaining muscle',
    doThis: ['Add 200 to 300 calories above burn.', 'Aim for 0.25 to 0.5% weight gain a week.', 'Beginners can gain faster than trained people.'],
    says: ['Big extra calories add more fat, not more muscle.', 'New lifters build muscle fastest in their first year.'],
    sure: 'good', studies: ['Iraki 2019', 'Slater 2019'],
  },
  {
    id: 'recomp', topic: 'Calories', title: 'Losing fat and gaining muscle together',
    doThis: ['Best for beginners, returners and clients with more fat.', 'Keep calories near burn and protein high.', 'Track waist and strength, not only the scale.'],
    says: ['New lifters can gain muscle while losing fat.', 'The scale may stay flat while the body changes.'],
    sure: 'good', studies: ['Barakat 2020', 'Longland 2016'],
  },
  {
    id: 'keep-off', topic: 'Calories', title: 'Keeping weight off',
    doThis: ['Raise calories slowly, about 100 a week.', 'Keep weighing at least weekly.', 'Keep protein, steps and training the same.'],
    says: ['People who keep weighing keep more weight off.', 'Most weight comes back when all habits stop at once.'],
    sure: 'good', studies: ['Wing 2005', 'Butryn 2007', 'Varkevisser 2019'],
  },

  // Protein and food
  {
    id: 'protein-target', topic: 'Protein and food', title: 'How much protein',
    doThis: ['Set 1.4 to 2 g per kg of body weight.', 'Use goal weight for clients with a lot of fat.', 'Split it over 3 to 4 meals.'],
    says: ['About 1.6 g per kg helps build muscle.', 'More than 2.2 g adds little.', 'Higher protein helps keep muscle while losing.'],
    sure: 'strong', studies: ['Morton 2018', 'Helms 2014', 'Schoenfeld 2018'],
  },
  {
    id: 'veg-protein', topic: 'Protein and food', title: 'Protein for vegetarian clients',
    doThis: ['Use paneer, curd, milk, soya, dal and chana.', 'Mix dal with rice or roti in the same day.', 'Low-fat paneer and soya chunks give the most protein per calorie.'],
    says: ['Plant protein builds muscle when the total is high enough.', 'Mixing foods covers all the parts the body needs.'],
    sure: 'good', studies: ['Hevia-Larraín 2021', 'Messina 2018'],
  },
  {
    id: 'carbs-fat', topic: 'Protein and food', title: 'Carbs and fat',
    doThis: ['Once calories and protein are set, let the client choose.', 'Keep fat above about 20% of calories.', 'Put more carbs near training for hard workouts.'],
    says: ['Low-carb and low-fat diets lose the same fat.', 'The diet a person can follow works best.'],
    sure: 'strong', studies: ['Gardner 2018', 'Hall 2015'],
  },
  {
    id: 'fibre', topic: 'Protein and food', title: 'Fibre and vegetables',
    doThis: ['Aim for 25 to 35 g of fibre a day.', 'Add one katori of vegetables to two meals.', 'Raise fibre slowly with more water.'],
    says: ['Fibre helps fullness and gut health.', 'More fibre is linked with lower heart risk.'],
    sure: 'strong', studies: ['Reynolds 2019'],
  },
  {
    id: 'indian-meals', topic: 'Protein and food', title: 'Indian home food',
    doThis: ['Keep their usual dishes and change amounts.', 'Cut oil by a spoon per meal first.', 'Swap one roti for more dal or sabzi.'],
    says: ['Home food plans people already like are easier to follow.', 'Cooking oil is often the biggest hidden calorie source.'],
    sure: 'good', studies: ['Shrivastava 2017', 'ICMR-NIN 2024'],
  },
  {
    id: 'eating-out', topic: 'Protein and food', title: 'Weddings, travel and eating out',
    doThis: ['Plan the event ahead, do not ban it.', 'Eat protein first and take one plate.', 'Return to the plan at the next meal.'],
    says: ['One big meal does not undo a week.', 'Planning ahead lowers overeating.'],
    sure: 'good', studies: ['Gollwitzer 2006', 'Hollands 2015'],
  },
  {
    id: 'supplements', topic: 'Protein and food', title: 'Supplements worth it',
    doThis: ['Creatine: 3 to 5 g a day, every day.', 'Whey only if food protein is short.', 'Test vitamin D and B12 before adding them.'],
    says: ['Creatine helps strength and is safe for healthy adults.', 'Most other supplements show little benefit.'],
    sure: 'strong', studies: ['Kreider 2017', 'Morton 2018'],
  },

  // Training
  {
    id: 'sets-week', topic: 'Training', title: 'How many sets',
    doThis: ['Start beginners at about 10 sets per muscle a week.', 'Add sets only when progress stalls.', 'Cap most muscles near 20 sets a week.'],
    says: ['More sets build more muscle, up to a point.', 'Beginners grow well on low sets.'],
    sure: 'good', studies: ['Schoenfeld 2017', 'Pelland 2024'],
  },
  {
    id: 'frequency', topic: 'Training', title: 'How often to train',
    doThis: ['Train each muscle at least twice a week.', 'Pick the days the client can really come.', '3 full-body days beat 6 missed days.'],
    says: ['Twice a week builds more muscle than once.', 'Total sets matter more than how they are split.'],
    sure: 'good', studies: ['Schoenfeld 2016', 'Schoenfeld 2019'],
  },
  {
    id: 'reps-effort', topic: 'Training', title: 'Reps and effort',
    doThis: ['Use 6 to 15 reps for most sets.', 'Stop 1 to 3 reps before failure.', 'Add weight when the top of the range feels easy.'],
    says: ['Light and heavy weights build similar muscle if sets are hard.', 'Going to failure every set adds tiredness, not muscle.'],
    sure: 'strong', studies: ['Schoenfeld 2017b', 'Refalo 2023'],
  },
  {
    id: 'light-week', topic: 'Training', title: 'Light weeks',
    doThis: ['Plan a light week every 4 to 8 weeks.', 'Cut sets by half and keep the weights.', 'Use one sooner after poor sleep or stress.'],
    says: ['Light weeks help joints and energy recover.', 'Strength often goes up after a light week.'],
    sure: 'early', studies: ['Bell 2023', 'Coleman 2024'],
  },
  {
    id: 'steps-cardio', topic: 'Training', title: 'Steps and cardio',
    doThis: ['Set a step goal near their usual plus 2,000.', 'Add 150 minutes of brisk walking a week for health.', 'Keep hard cardio away from leg days.'],
    says: ['Walking more burns calories with little hunger rise.', 'About 7,000 to 8,000 steps lowers death risk a lot.'],
    sure: 'strong', studies: ['Paluch 2022', 'WHO 2020'],
  },
  {
    id: 'beginner-plan', topic: 'Training', title: 'The first month',
    doThis: ['Teach 6 to 8 main moves well.', 'Keep sessions under 60 minutes.', 'Praise showing up more than weights lifted.'],
    says: ['Early strength gains come from learning the move.', 'Most drop-out happens in the first 3 months.'],
    sure: 'good', studies: ['Moritani 1979', 'Linke 2011'],
  },
  {
    id: 'older-clients', topic: 'Training', title: 'Clients over 60',
    doThis: ['Train strength 2 to 3 days a week.', 'Add balance work every session.', 'Raise protein to about 1.2 to 1.6 g per kg.'],
    says: ['Strength training slows muscle loss with age.', 'Balance work lowers falls.'],
    sure: 'strong', studies: ['Fragala 2019', 'Sherrington 2019'],
  },

  // Body and health
  {
    id: 'sleep', topic: 'Body and health', title: 'Sleep',
    doThis: ['Ask about sleep in every check-in.', 'Aim for 7 to 9 hours.', 'Hold calorie cuts while sleep is under 6 hours.'],
    says: ['Short sleep raises hunger and lowers muscle kept on a diet.', 'Better sleep helps training and mood.'],
    sure: 'good', studies: ['Nedeltcheva 2010', 'Spiegel 2004'],
  },
  {
    id: 'stress', topic: 'Body and health', title: 'Stress and busy weeks',
    doThis: ['In a hard week, drop to the lowest plan that still counts.', 'Keep protein and walking, pause new changes.', 'Say the plan will wait for them.'],
    says: ['Stress raises comfort eating for many people.', 'Small wins during stress keep the habit alive.'],
    sure: 'good', studies: ['Torres 2007', 'Lally 2010'],
  },
  {
    id: 'pcos', topic: 'Body and health', title: 'PCOS',
    doThis: ['Use the same calorie rules as other clients.', 'Keep protein high and carbs from whole foods.', 'Add strength training 2 to 3 days a week.'],
    says: ['Losing 5 to 10% of weight helps cycles and blood sugar.', 'No one diet beats others for PCOS.'],
    sure: 'good', studies: ['Teede 2023', 'Moran 2013'],
  },
  {
    id: 'thyroid', topic: 'Body and health', title: 'Low thyroid',
    doThis: ['Make sure they take their medicine as told.', 'Then use normal calorie rules.', 'Expect slower loss only if levels are off.'],
    says: ['With treated thyroid, burn is close to normal.', 'Weight gain from low thyroid is mostly water.'],
    sure: 'good', studies: ['Jonklaas 2014'],
  },
  {
    id: 'diabetes', topic: 'Body and health', title: 'Type 2 diabetes',
    doThis: ['Get the doctor’s OK before starting.', 'Spread carbs across meals.', 'Ask about low sugar signs if they take insulin or tablets.'],
    says: ['Losing 10 to 15 kg can put type 2 diabetes in remission.', 'Walking after meals lowers sugar spikes.'],
    sure: 'strong', studies: ['Lean 2018 (DiRECT)', 'Buffey 2022'],
  },
  {
    id: 'periods', topic: 'Body and health', title: 'Periods and weight',
    doThis: ['Compare weight to the same week of the last cycle.', 'Expect 0.5 to 2 kg of water before a period.', 'Let them train lighter on hard days.'],
    says: ['Water weight rises before a period and falls after.', 'Strength changes little across the cycle for most women.'],
    sure: 'good', studies: ['White 2011', 'McNulty 2020'],
  },

  // Habits and mind
  {
    id: 'one-habit', topic: 'Habits and mind', title: 'One habit at a time',
    doThis: ['Give one new habit a week.', 'Tie it to something they already do.', 'Make it so small it cannot fail.'],
    says: ['Habits form faster when linked to a cue.', 'Most habits take 2 to 8 months to feel easy.'],
    sure: 'good', studies: ['Lally 2010', 'Gardner 2012'],
  },
  {
    id: 'if-then', topic: 'Habits and mind', title: 'If-then plans',
    doThis: ['Ask: “If this happens, what will you do?”', 'Write the plan in their own words.', 'Check it at the next check-in.'],
    says: ['If-then plans double how often people follow through.'],
    sure: 'strong', studies: ['Gollwitzer 2006'],
  },
  {
    id: 'logging', topic: 'Habits and mind', title: 'Food logging',
    doThis: ['Ask for logging most days, not perfect days.', 'Log the first 2 weeks fully, then lighter.', 'Praise logs on bad days most of all.'],
    says: ['People who log more lose more.', 'Logging drops for weeks before people quit.'],
    sure: 'strong', studies: ['Burke 2011', 'Harvey 2019'],
  },
  {
    id: 'weighing', topic: 'Habits and mind', title: 'How often to weigh',
    doThis: ['Weigh daily or most days, then look at the weekly average.', 'Same time, after the toilet, before food.', 'Skip daily weighing if it upsets them.'],
    says: ['Daily weighing helps loss without harming mood for most people.', 'Weekly averages hide water swings.'],
    sure: 'good', studies: ['Steinberg 2013', 'Zheng 2015'],
  },
  {
    id: 'slip-ups', topic: 'Habits and mind', title: 'After a slip-up',
    doThis: ['Say a slip is normal and expected.', 'Ask what made it hard, without blame.', 'Plan the next meal, not a punishment.'],
    says: ['All-or-nothing thinking predicts weight gain back.', 'Kind self-talk helps people restart.'],
    sure: 'good', studies: ['Byrne 2004', 'Adams 2007'],
  },
  {
    id: 'own-reasons', topic: 'Habits and mind', title: 'Their own reasons',
    doThis: ['Ask why this matters to them, not to you.', 'Write down their reason and use it later.', 'Give choices instead of orders.'],
    says: ['People keep going longer for their own reasons.', 'Choices raise motivation more than rules.'],
    sure: 'good', studies: ['Teixeira 2012', 'Ryan 2008'],
  },

  // Talking with clients
  {
    id: 'check-in-reply', topic: 'Talking with clients', title: 'A good check-in reply',
    doThis: ['Start with one real win.', 'Name one number that matters.', 'Give one change with its reason.', 'End with one habit for the week.'],
    says: ['One clear change is followed more than many.', 'Fast, personal replies keep clients longer.'],
    sure: 'good', studies: ['Michie 2009', 'Mohr 2011'],
  },
  {
    id: 'listening', topic: 'Talking with clients', title: 'Ask, listen, reflect',
    doThis: ['Ask open questions: “What felt hard?”', 'Repeat back what you heard.', 'Ask before giving advice.'],
    says: ['This way of talking helps weight loss in many trials.', 'People resist change when told what to do.'],
    sure: 'good', studies: ['Armstrong 2011', 'Miller 2013'],
  },
  {
    id: 'quiet-client', topic: 'Talking with clients', title: 'When a client goes quiet',
    doThis: ['Message within a week, kindly and short.', 'Do not mention what they missed.', 'Offer the smallest next step.'],
    says: ['A short note from a real person brings many back.', 'Guilt makes people stay away longer.'],
    sure: 'good', studies: ['Mohr 2011', 'Alexander 2018'],
  },
  {
    id: 'body-words', topic: 'Talking with clients', title: 'Words about bodies',
    doThis: ['Talk about health, strength and energy.', 'Never compare their body to others.', 'Let them choose if they see weight.'],
    says: ['Shame about weight leads to more eating and less exercise.'],
    sure: 'good', studies: ['Puhl 2020', 'Vartanian 2016'],
  },

  // Safety
  {
    id: 'doctor-first', topic: 'Safety', title: 'When to ask for a doctor’s OK',
    doThis: ['Heart or blood pressure problems.', 'Diabetes on medicine, kidney disease, pregnancy.', 'Chest pain, fainting or dizziness during exercise.'],
    says: ['Screening before exercise finds the few who need checks.', 'Most people can start light activity safely.'],
    sure: 'strong', studies: ['PAR-Q+ 2023', 'ACSM 2021'],
  },
  {
    id: 'eating-disorder', topic: 'Safety', title: 'Signs of an eating disorder',
    doThis: ['Watch for very low logs or fear of foods.', 'Watch for extra exercise to make up for eating.', 'Stop calorie targets and talk kindly.', 'Suggest they see a doctor or counsellor.'],
    says: ['Calorie counting can make eating disorders worse.', 'Early help leads to better recovery.'],
    sure: 'good', studies: ['Simpson 2017', 'Treasure 2020'],
  },
  {
    id: 'pain', topic: 'Safety', title: 'Pain and injury',
    doThis: ['Sharp or rising pain: stop that move.', 'Mild ache: lighter weight or a swap.', 'Pain over 2 weeks: send them to a physio or doctor.'],
    says: ['Staying active usually helps back pain heal.', 'Swapping moves keeps progress while healing.'],
    sure: 'good', studies: ['Foster 2018', 'Smith 2017'],
  },
  {
    id: 'pregnancy', topic: 'Safety', title: 'Pregnancy',
    doThis: ['No calorie cuts or weight loss goals.', 'Keep 150 minutes of easy activity a week, with the doctor’s OK.', 'Avoid lying flat on the back after 20 weeks.'],
    says: ['Exercise in pregnancy is safe for most and lowers risks.', 'Dieting in pregnancy can harm the baby.'],
    sure: 'strong', studies: ['Mottola 2018', 'ACOG 2020'],
  },
]

/** Cards whose words contain every word of the search. */
export function searchGuide(query: string, topic: GuideTopic | null = null): GuideCard[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return GUIDE.filter((c) => {
    if (topic && c.topic !== topic) return false
    if (!words.length) return true
    const text = [c.title, c.topic, ...c.doThis, ...c.says].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
}
