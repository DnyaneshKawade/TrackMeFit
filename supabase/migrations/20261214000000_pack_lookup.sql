-- Look up packs we don't have on Open Food Facts (spec T-018d). The food-pack
-- server function keeps each pack it finds in off_products, so the next scan
-- finds it straight away. Packs Open Food Facts didn't have are noted here,
-- so the same code isn't asked for again for 7 days.
-- Only the server function (service role) reads or writes this table.

create table public.off_misses (
  barcode text primary key check (barcode ~ '^[0-9]{8,14}$'),
  checked_at timestamptz not null default now()
);

alter table public.off_misses enable row level security;
revoke all on public.off_misses from anon, authenticated;
