-- Ask box (T-242): questions our library had no answer for. No name, no
-- account and no time are kept, only the words and the day. People can add
-- a question; only admins can read them, to choose which cards to write.
create table public.ask_misses (
  id bigint generated always as identity primary key,
  question text not null check (char_length(question) between 4 and 200),
  asked_on date not null default current_date
);

alter table public.ask_misses enable row level security;

create policy "people add missed questions" on public.ask_misses
  for insert to authenticated with check (asked_on = current_date);

create policy "admins read missed questions" on public.ask_misses
  for select using (public.is_admin('content'));

create policy "admins clear missed questions" on public.ask_misses
  for delete using (public.is_admin('content'));

-- People may only write the words; the day is set by the database.
grant insert (question) on public.ask_misses to authenticated;
grant select, delete on public.ask_misses to authenticated;

create index ask_misses_asked_on on public.ask_misses (asked_on desc);
