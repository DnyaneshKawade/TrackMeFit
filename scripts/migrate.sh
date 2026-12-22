#!/usr/bin/env bash
# Runs new SQL files in supabase/migrations on the live database (T-053a).
# GitHub runs this after each merge to main. It needs SUPABASE_DB_URL.
#
# Files up to BASELINE were run by hand before this script existed. The first
# time, they are marked as done without running them again. Supabase keeps
# that list in supabase_migrations.schema_migrations.
set -euo pipefail

BASELINE=20261228000000

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "SUPABASE_DB_URL is not set, so no SQL was run. See docs/supabase-setup.md."
  exit 0
fi

cd "$(dirname "$0")/.."

q() { psql "$SUPABASE_DB_URL" -tAX -v ON_ERROR_STOP=1 -c "$1"; }
done_count=0
if [ "$(q "select to_regclass('supabase_migrations.schema_migrations') is not null")" = "t" ]; then
  done_count=$(q "select count(*) from supabase_migrations.schema_migrations")
fi

if [ "$done_count" = "0" ]; then
  old=()
  for f in supabase/migrations/*.sql; do
    v=$(basename "$f" | cut -d_ -f1)
    if [ "$v" -le "$BASELINE" ]; then old+=("$v"); fi
  done
  echo "First run: marking ${#old[@]} files up to $BASELINE as already run."
  supabase migration repair --status applied --remote="$SUPABASE_DB_URL" --yes "${old[@]}"
fi

supabase db push --remote="$SUPABASE_DB_URL" --yes
