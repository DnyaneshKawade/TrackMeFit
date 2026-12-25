#!/usr/bin/env bash
# Nightly encrypted database backup (T-228). GitHub runs this each night.
# It needs SUPABASE_DB_URL and BACKUP_PASSPHRASE. Without them it does nothing.
#
# It makes the three files Supabase's own restore guide uses (roles, schema,
# data), packs them, and locks the pack with the passphrase (AES-256). The
# plain SQL never leaves the temporary folder. See docs/backups.md to restore.
set -euo pipefail

if [ -z "${SUPABASE_DB_URL:-}" ] || [ -z "${BACKUP_PASSPHRASE:-}" ]; then
  echo "SUPABASE_DB_URL or BACKUP_PASSPHRASE is not set, so no backup was made. See docs/backups.md."
  exit 0
fi

out_dir="${BACKUP_DIR:-backup}"
mkdir -p "$out_dir"
out="$out_dir/trackmefit-$(date -u +%Y-%m-%d).tar.gz.enc"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

supabase db dump --remote="$SUPABASE_DB_URL" --role-only -f "$work/roles.sql"
supabase db dump --remote="$SUPABASE_DB_URL" -f "$work/schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --data-only --use-copy -f "$work/data.sql"

for f in roles.sql schema.sql data.sql; do
  if [ ! -s "$work/$f" ]; then
    echo "The dump made an empty $f, so the backup was stopped."
    exit 1
  fi
done

tar -C "$work" -czf - roles.sql schema.sql data.sql \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_PASSPHRASE -out "$out.part"
mv "$out.part" "$out"
echo "Backup saved: $(basename "$out") ($(wc -c < "$out") bytes, encrypted)."
