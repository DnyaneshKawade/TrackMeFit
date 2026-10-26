-- More on training days (spec T-047): an opt-in list of weekdays, Monday 0
-- to Sunday 6. Training days get more calories and rest days less, so the
-- week adds up the same. Row-level security is unchanged; diet_targets is
-- already in "Download my data".

alter table public.diet_targets
  add column training_days smallint[]
    constraint diet_targets_training_days check (
      training_days is null
      or (cardinality(training_days) between 1 and 6 and training_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[])
    );
