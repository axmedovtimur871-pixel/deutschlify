# Zertifikate: Ausführung und Rückweg (nichts davon wurde in der Produktion ausgeführt)

## 1. Lokal prüfen (keine Produktion)
    PGURL='postgres://postgres@127.0.0.1:55433/postgres' bash tests/cert-local/run.sh
Erwartet: `cert run.sh: all checks passed`.

## 2. Backup (vor jeder Produktionsänderung)
    pg_dump "$DATABASE_URL" --data-only --column-inserts --schema=public -t public.level_assessment_attempts -t public.certificates -f backup_certs.sql
    pg_dump "$DATABASE_URL" --schema-only --schema=public -f schema_before_certs.sql

## 2b. Antwortschlüssel erzeugen (aus einer Quelle, deterministisch)
    python3 supabase/seed/build_level_items.py
    # erzeugt frontend/build/lvl_items.js (ohne Antworten) und supabase/seed/level_items.sql (mit Antworten, nur für die Datenbank)

## 3. Migration anwenden (zuerst in der Testkopie, dann Produktion nach Freigabe)
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261231000001_level_certificates.sql

Die Migration ist rein additiv und legt nichts ab, was schon existiert. Sie nutzt die bestehende Funktion `is_admin()`.
Vorher prüfen: `is_admin()` existiert und liest die Admin-Rolle richtig.

## 3b. Antwortschlüssel laden (nach der Migration, nur mit Dienstzugang, nicht im Browser)
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed/level_items.sql

## 4. Vorlagen prüfen
    select id, kind, active from public.certificate_templates;
Erwartet: `level_v1`, `course_v1`, `achievement_v1`.

## 5. Rückweg
- Nur Ausstellung stoppen: Administratoren nutzen die Funktion nicht mehr. Keine Daten löschen.
- Zertifikat widerrufen: `select public.admin_revoke_certificate('<id>', 'Grund');`
- Vollständiger Rückbau nur nach Export der Tabellen aus Schritt 2 und nur ohne ausgestellte Zertifikate:
  `drop table public.certificate_audit_logs, public.certificates, public.level_assessment_answers, public.level_assessment_attempts, public.certificate_templates; drop sequence public.certificate_seq;`
  Vorher prüfen, ob Zertifikate ausgestellt wurden. Ausgestellte Zertifikate dürfen nicht stillschweigend gelöscht werden: stattdessen widerrufen.

## Administratoren-Ablauf
1. Versuch auswählen, „KI-Antworten geprüft“ (protokolliert).
2. Niveau wählen und „Ausstellen“. Ablehnungen stehen im Protokoll.

## Freigaben
- Produktion erst nach Ihrer ausdrücklichen Freigabe.
- Vor dem öffentlichen Start: Rechtsprüfung (LEGAL_AND_TRUST.md) und Festlegung der Schwellen (THRESHOLDS.md).

## Edge Function `level-score` (nicht deployt, Freigabe nötig)
- Secrets: `ANTHROPIC_API_KEY` (bestehend), `SUPABASE_SERVICE_ROLE_KEY` (Plattform-Standard). Nie im Browser.
- Deployment erst nach ausdrücklicher Freigabe. Vorher: Migration in der Testkopie anwenden und die Funktion dort prüfen.
- Reine Regeln: `cd supabase/functions/level-score && node --experimental-strip-types --test rubric.test.ts`
