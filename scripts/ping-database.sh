#!/usr/bin/env bash
# Asks the live database for a meal without signing in. Passes only if Postgres itself refuses (42501).
set -euo pipefail
cd "$(dirname "$0")/.."

read_env() { grep "^$1=" .env.production | cut -d= -f2- | tr -d '\r'; }
url=$(read_env VITE_SUPABASE_URL)
key=$(read_env VITE_SUPABASE_ANON_KEY)

answer=$(curl -sS --max-time 20 --retry 3 --retry-delay 10 --retry-all-errors \
  -H "apikey: $key" "$url/rest/v1/meals?select=id&limit=1") || {
  echo "No answer from Supabase. The project may be paused: resume it in the Supabase dashboard."
  exit 1
}

if [[ $answer == *'"42501"'* ]]; then
  echo "The database is awake and closed to visitors who are not signed in."
else
  # The answer itself is not printed: if access were ever open, it could hold someone's data.
  echo "Unexpected answer. The project may be paused, or meals may be readable without signing in."
  exit 1
fi
