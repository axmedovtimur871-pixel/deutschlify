#!/bin/bash
# STAGING ONLY. Builds an isolated database `dk_staging` on a LOCAL test cluster and loads the migration and the
# server item bank. Refuses any other host or database name. Contains synthetic data only. Never run against production.
set -euo pipefail
: "${STAGING_ADMIN_URL:?set STAGING_ADMIN_URL=postgres://postgres@127.0.0.1:55433/postgres}"
case "$STAGING_ADMIN_URL" in *127.0.0.1:55433/postgres*) ;; *) echo "refusing: not the local staging cluster"; exit 1;; esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ADMIN="psql -X -q -v ON_ERROR_STOP=1 $STAGING_ADMIN_URL"
$ADMIN -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end \$\$;" >/dev/null
$ADMIN -c "drop database if exists dk_staging with (force);" >/dev/null
$ADMIN -c "create database dk_staging;" >/dev/null
DB="postgres://postgres@127.0.0.1:55433/dk_staging"
PSQL="psql -X -q -v ON_ERROR_STOP=1 $DB"
$PSQL -c "create schema if not exists extensions; create extension if not exists pgcrypto with schema extensions; grant usage on schema public to anon, authenticated, service_role;" >/dev/null
$PSQL -f "$ROOT/tests/cert-local/baseline_auth.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261231000001_level_certificates.sql" >/dev/null
$PSQL -f "$ROOT/supabase/seed/level_items.sql" >/dev/null
$PSQL -c "grant all on all tables in schema public to service_role; grant usage, select on all sequences in schema public to authenticated, service_role;" >/dev/null
echo "staging database dk_staging ready: $($PSQL -At -c "select count(*) from public.level_assessment_items") items"
