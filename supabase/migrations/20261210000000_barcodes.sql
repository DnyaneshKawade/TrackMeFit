-- Find a pack by its barcode quickly (T-018c). The scan screen looks up
-- food_search by barcode; without these it would read every row.
create index if not exists foods_barcode on public.foods (barcode) where barcode is not null;
create index if not exists off_products_barcode on public.off_products (barcode) where barcode is not null;
create index if not exists custom_foods_owner_barcode on public.custom_foods (owner_id, barcode) where barcode is not null;
