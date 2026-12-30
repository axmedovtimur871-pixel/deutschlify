#!/bin/bash
# LOCAL ONLY. Applies the baseline, the migration and the seed (twice), then checks the results.
# Requires a local Postgres 16 reachable as $PGURL (default: a throwaway local cluster). Never run against production.
set -euo pipefail
: "${PGURL:?set PGURL to a LOCAL test database, e.g. postgres://postgres@127.0.0.1:55433/postgres}"
case "$PGURL" in *127.0.0.1:55433*|*localhost:55433*) ;; *) echo "refusing: PGURL must be the local test cluster (127.0.0.1:55433)"; exit 1;; esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PSQL="psql -X -q -v ON_ERROR_STOP=1 $PGURL"
$PSQL -c "drop schema if exists public cascade; create schema public; grant usage on schema public to anon, authenticated;" >/dev/null 2>&1 || true
$PSQL -f "$ROOT/tests/vocab-local/baseline.sql"
$PSQL -f "$ROOT/supabase/migrations/20261225000001_vocabulary_topics_wortschatz.sql"
$PSQL -f "$ROOT/supabase/migrations/20261230000001_vocabulary_forms.sql"
$PSQL -f "$ROOT/supabase/seed/wortschatz_700.sql"
$PSQL -f "$ROOT/supabase/seed/wortschatz_700.sql"   # second run: must be a no-op in row count
$PSQL -f "$ROOT/tests/vocab-local/checks.sql"
$PSQL -c "do \$\$ begin if (select forms->>'infinitiv' from public.vocabulary where source_key='gesellschaft-032') is distinct from 'sich engagieren' then raise exception 'forms not stored'; end if; end \$\$;" >/dev/null
# Rollback must refuse while a learner has saved a seeded word (expected to fail here).
$PSQL -c "insert into public.user_vocabulary (user_id, vocabulary_id) select '00000000-0000-4000-8000-00000000000c', id from public.vocabulary where source_key='reisen-003';" >/dev/null
if $PSQL -f "$ROOT/supabase/rollback/20261225000001_vocabulary_topics_wortschatz_down.sql" >/dev/null 2>&1; then echo "rollback guard FAILED: it ran"; exit 1; fi
$PSQL -c "delete from public.user_vocabulary where user_id='00000000-0000-4000-8000-00000000000c';" >/dev/null
echo "rollback guard refused as expected"
echo "run.sh: all checks passed"
