-- A coach makes a new exercise while editing a client's plan (spec T-080).
-- The exercise is saved in the client's own list, so the client sees it in
-- their plan and can use it. Coaches can only add: changing or hiding it
-- stays with the client. Coaches of an ended link can't add any.

create policy "coach adds for client" on public.custom_exercises for insert to authenticated
  with check (public.is_coach_of(owner_id));
