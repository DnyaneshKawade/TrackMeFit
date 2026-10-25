import { describe, expect, it } from 'vitest'
import { CARDIO } from './cardio'
import { EXERCISES } from './exercises'
import { detectApp, guessExercise, matchExercises, parseCsv, readDate, readExport, workoutsToSave } from './importWorkouts'

// Small copies of real export files, in each app's own columns.
const STRONG = `Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;Notes;Workout Notes;RPE
2024-03-02 07:10:00;Push Day;1h 2m;Bench Press (Barbell);W;40;10;0;0;;Felt good;
2024-03-02 07:10:00;Push Day;1h 2m;Bench Press (Barbell);1;60;8;0;0;"Pause, 1 sec";Felt good;8
2024-03-02 07:10:00;Push Day;1h 2m;Bench Press (Barbell);Rest Timer;0;0;0;90;;Felt good;
2024-03-02 07:10:00;Push Day;1h 2m;Cable Fly Crossovers;1;15;12;0;0;;Felt good;
2024-03-04 18:00:00;Legs;50m;Squat (Barbell);1;100;5;0;0;;;9.5
2024-03-04 18:00:00;Legs;50m;Treadmill;1;0;0;3;1200;;;
`

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Pull","5 Jan 2024, 18:30","5 Jan 2024, 19:30","","Lat Pulldown (Cable)",,"",0,"normal",50,10,,,
"Pull","5 Jan 2024, 18:30","5 Jan 2024, 19:30","","Lat Pulldown (Cable)",,"",1,"dropset",40,8,,,7
"Pull","5 Jan 2024, 18:30","5 Jan 2024, 19:30","","Plank",,"",0,"normal",,,,60,
"Pull","5 Jan 2024, 18:30","5 Jan 2024, 19:30","","Bench Press (Barbell)",,"",0,"normal",900,5,,,
`

const FITNOTES = `Date,Exercise,Category,Weight (lbs),Reps,Distance,Distance Unit,Time,Comment
2023-11-20,Flat Barbell Bench Press,Chest,135,8,,,,
2023-11-20,Seated Calf Thing,Legs,90,15,,,,
2023-11-21,Running,Cardio,,,2,mi,0:20:00,
`

const library = [...EXERCISES]

describe('bring in workouts (T-045)', () => {
  it('1. reads Strong, Hevy and FitNotes files and tells them apart', () => {
    expect(detectApp(parseCsv(STRONG)[0])).toBe('strong')
    expect(detectApp(parseCsv(HEVY)[0])).toBe('hevy')
    expect(detectApp(parseCsv(FITNOTES)[0])).toBe('fitnotes')
    expect(readExport('name,calories\nroti,100')).toBeNull()
    expect(parseCsv('a,"b, ""c"""\n1,"two\nlines"')).toEqual([['a', 'b, "c"'], ['1', 'two\nlines']])
    expect(readDate('5 Jan 2024, 18:30')).toBe('2024-01-05')
    expect(readDate('2024-03-02T07:10:00Z')).toBe('2024-03-02')
    expect(readDate('soon')).toBeNull()
  })

  it('2. keeps sets, tags, reps left, time and distance; drops timer rows', () => {
    const strong = readExport(STRONG)!
    expect(strong.workouts.map((w) => [w.date, w.name, w.sets.length])).toEqual([
      ['2024-03-02', 'Push Day', 3],
      ['2024-03-04', 'Legs', 2],
    ])
    const [warm, work] = strong.workouts[0].sets
    expect(warm).toMatchObject({ exercise: 'Bench Press (Barbell)', weightKg: 40, reps: 10, tag: 'warmup' })
    expect(work).toMatchObject({ weightKg: 60, reps: 8, rir: 2, note: 'Pause, 1 sec' })
    expect(strong.workouts[1].sets[1]).toMatchObject({ seconds: 1200, distanceKm: 3 })
    // Strong doesn't say its unit, so the person picks it.
    expect(readExport(STRONG, 'lb')!.workouts[0].sets[1].weightKg).toBe(27.22)

    const hevy = readExport(HEVY)!
    expect(hevy.workouts[0].sets.map((s) => s.tag ?? null)).toEqual([null, 'drop', null, null])
    expect(hevy.workouts[0].sets[2]).toMatchObject({ exercise: 'Plank', seconds: 60, reps: 0 })

    const fit = readExport(FITNOTES)!
    expect(fit.workouts.map((w) => w.date)).toEqual(['2023-11-20', '2023-11-21'])
    expect(fit.workouts[0].sets[0].weightKg).toBe(61.23)
    expect(fit.workouts[1].sets[0]).toMatchObject({ seconds: 1200 })
    expect(fit.workouts[1].sets[0].distanceKm).toBeCloseTo(3.22, 2)
  })

  it('3. matches names to our exercises, with equipment that agrees', () => {
    const ids = matchExercises(['Bench Press (Barbell)', 'Squat (Barbell)', 'Lat Pulldown (Cable)', 'Treadmill', 'Flat Barbell Bench Press', 'Lat Pulldown (Smith Machine)', 'Cable Fly Crossovers'], library, CARDIO)
    expect(ids.get('Bench Press (Barbell)')).toBe('bench-press')
    expect(ids.get('Flat Barbell Bench Press')).toBe('bench-press')
    expect(ids.get('Squat (Barbell)')).toBe('back-squat')
    expect(ids.get('Lat Pulldown (Cable)')).toBe('lat-pulldown')
    expect(ids.get('Treadmill')).toBe('cardio-treadmill')
    expect(ids.get('Lat Pulldown (Smith Machine)')).toBeNull()
  })

  it('4. guesses a muscle for new exercises, from the name or the app’s group', () => {
    expect(guessExercise('Cable Fly Crossovers')).toMatchObject({ primary: 'chest', equipment: 'cable', isolation: true, guessed: false })
    expect(guessExercise('Seated Calf Thing', 'Legs')).toMatchObject({ primary: 'calves', guessed: false })
    expect(guessExercise('Mystery Move', 'Back')).toMatchObject({ primary: 'back', equipment: 'machine', guessed: false })
    expect(guessExercise('Mystery Move')).toMatchObject({ primary: 'chest', guessed: true })
  })

  it('5. leaves out days that already have a workout, and sets that look wrong', () => {
    const hevy = readExport(HEVY)!
    const ids = new Map([['Lat Pulldown (Cable)', 'lat-pulldown'], ['Plank', 'plank'], ['Bench Press (Barbell)', 'bench-press']])
    const out = workoutsToSave(hevy, ids, new Set())
    // 900 kg bench is a typo, so that set stays out.
    expect(out.skippedSets).toBe(1)
    expect(out.workouts).toHaveLength(1)
    const w = out.workouts[0]
    expect(w.performedOn).toBe('2024-01-05')
    expect(w.note).toBe('From Hevy: Pull')
    expect(w.sets.map((s) => [s.exerciseId, s.setIndex])).toEqual([['lat-pulldown', 1], ['lat-pulldown', 2], ['plank', 1]])
    expect(w.sets[2]).toEqual({ exerciseId: 'plank', setIndex: 1, weightKg: 0, reps: 0, rir: null, seconds: 60 })

    const again = workoutsToSave(hevy, ids, new Set(['2024-01-05']))
    expect(again).toEqual({ workouts: [], skippedDays: 1, skippedSets: 0 })

    // No id means no exercise to save it under.
    expect(workoutsToSave(hevy, new Map(), new Set()).workouts).toEqual([])
  })

  it('5. a set with reps keeps no time, like a set logged here', () => {
    const read = { app: 'strong' as const, badRows: 0, workouts: [{ date: '2024-01-01', name: 'Workout', sets: [{ exercise: 'Carry', weightKg: 20, reps: 1, rir: null, seconds: 40, tag: 'failure' as const }] }] }
    const [w] = workoutsToSave(read, new Map([['Carry', 'x']]), new Set()).workouts
    expect(w.note).toBe('From Strong')
    expect(w.sets[0]).toEqual({ exerciseId: 'x', setIndex: 1, weightKg: 20, reps: 1, rir: null, tag: 'failure' })
  })
})
