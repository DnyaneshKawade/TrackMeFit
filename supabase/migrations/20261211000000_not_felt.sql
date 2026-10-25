-- "Didn't feel it in the muscle" (spec T-046b): an optional answer per
-- exercise after a workout. The week review suggests a similar exercise to
-- try. Row-level security is unchanged; muscle_feedback is already in
-- "Download my data".

alter table public.muscle_feedback
  add column not_felt_exercises text[] not null default '{}'
    constraint muscle_feedback_not_felt_exercises check (cardinality(not_felt_exercises) <= 20);
