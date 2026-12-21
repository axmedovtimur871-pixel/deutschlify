#!/bin/bash
# Local-only: Postgres 16 + PostgREST v12.2.3 on a private docker network. No internet, no production.
set -e
docker rm -f dk-pg dk-postgrest >/dev/null 2>&1 || true
docker network create dk-test >/dev/null 2>&1 || true
docker run -d --name dk-pg --network dk-test -e POSTGRES_PASSWORD=local-test-only -e POSTGRES_DB=test -p 127.0.0.1:55432:5432 -v "$PWD/init.sql:/docker-entrypoint-initdb.d/init.sql:ro" postgres:16 >/dev/null
for i in $(seq 1 30); do docker exec dk-pg pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
sleep 3
docker run -d --name dk-postgrest --network dk-test -p 127.0.0.1:53000:3000 \
  -e PGRST_DB_URI="postgres://authenticator:local-test-only@dk-pg:5432/test" \
  -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon \
  -e PGRST_JWT_SECRET="local-test-secret-0123456789abcdef0123456789" \
  postgrest/postgrest:v12.2.3 >/dev/null
sleep 4
echo "postgrest:"; curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:53000/user_data
