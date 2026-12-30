#!/bin/bash
# LOCAL ONLY. Applies the migration and the generated answer-key seed to a local Postgres 16, then runs the checks.
# Refuses any URL that is not the local test cluster.
set -euo pipefail
: "${PGURL:?set PGURL to the local test database}"
case "$PGURL" in *127.0.0.1:55433*|*localhost:55433*) ;; *) echo "refusing: not the local test cluster"; exit 1;; esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PSQL="psql -X -q -v ON_ERROR_STOP=1 $PGURL"
$PSQL -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end \$\$;" >/dev/null
$PSQL -c "drop schema if exists public cascade; create schema public; grant usage on schema public to anon, authenticated; drop schema if exists auth cascade; drop schema if exists extensions cascade; create schema extensions; create extension pgcrypto with schema extensions;" >/dev/null
$PSQL -f "$ROOT/tests/cert-local/baseline_auth.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261231000001_level_certificates.sql" >/dev/null
$PSQL -f "$ROOT/supabase/seed/level_items.sql" >/dev/null
$PSQL -f "$ROOT/tests/cert-local/checks.sql" >/dev/null
echo "cert run.sh: all checks passed"
