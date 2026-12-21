# Local sync validation (no production, no paid service)

Runs Postgres 16 and PostgREST v12.2.3 in Docker on 127.0.0.1 with the structure of `public.user_data`
(columns, primary key, RLS policies, table grants). Contains no production data.

- `init.sql`: roles, auth.uid() shim, user_data DDL copied from production's catalog (structure only).
- `run.sh`: starts the two containers.
- `seed.sql`: two local test users and one existing row with unrelated fields.
- `pgrest_tests.js`: 11 REST and RLS checks (owner-only reads, conditional PATCH, two-device conflict).
- `e2e_local.js`: the real app sync (`frontend/build/sync.js`) in a browser. Every supabase.co request
  is intercepted: user_data goes to 127.0.0.1, everything else is aborted.

Limits: JWTs are signed with a local test secret, not by Supabase Auth; the PostgREST version may differ
from hosted Supabase; the hosted project still needs its own run after approval.
