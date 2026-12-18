#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

if [[ $# -ne 1 ]]; then
  echo "Usage: DATABASE_URL='postgres://...' $0 /private/path/backup.dump" >&2
  exit 2
fi

output_path="$1"
output_dir="$(dirname -- "$output_path")"
mkdir -p -- "$output_dir"
umask 077

# pg_dump reads the URL from the environment and writes only the dump path.
pg_dump --format=custom --no-owner --file="$output_path" "$DATABASE_URL"
chmod 600 -- "$output_path"
printf 'Database backup written to %s\n' "$output_path"
