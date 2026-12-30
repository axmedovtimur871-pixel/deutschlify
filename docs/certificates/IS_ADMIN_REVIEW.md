# public.is_admin(): Prüfung der Produktionsdefinition (nur lesend)

Geprüft am Produktionsprojekt per reiner `SELECT`-Abfrage auf den Systemkatalog. Es wurde nichts geschrieben.

## Tatsächliche Definition (Produktion)
```sql
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ select coalesce(current_role_() in ('admin','super_admin'), false) $function$

CREATE OR REPLACE FUNCTION public.current_role_()
 RETURNS user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ select role from profiles where id = auth.uid() $function$
```

Bewertung:
- Die Rolle kommt aus `profiles.role` (Enum `user_role`) für `auth.uid()`. Ohne Anmeldung ist `auth.uid()` null, dann liefert die Funktion `false`.
- Die Funktion ist `SECURITY DEFINER` und hat einen festen `search_path`. Das ist korrekt.
- Der Enum `user_role` enthält `student, mentor, moderator, admin, super_admin, teach…` (Wert vollständig in der Produktion geprüft).

## Kompatibilität mit der neuen Migration `20261231000001_level_certificates.sql`
- Die Migration ruft `public.is_admin()` nur mit Argumenten auf, die es in dieser Form gibt (keine Argumente). Kompatibel.
- Die Migration liest oder schreibt `profiles.role` nicht. Keine Enum-Konflikte.
- Namenskollisionen: In der Produktion existieren weder die Tabellen `level_assessment_*`, `certificate_*`, `certificates` noch die Funktionen `level_*`, `admin_*_certificate`, `verify_certificate`, `certificate_new_code`. Kein `CREATE` überschreibt etwas.
- Die lokale Testdefinition in `tests/cert-local/baseline_auth.sql` ist eine Nachbildung mit `text`-Rolle. Sie ist nicht identisch: in der Produktion ist die Rolle ein Enum und die Prüfung läuft über `current_role_()`. Die Semantik (admin oder super_admin) ist gleich.
- Offener Punkt: Die lokalen Tests prüfen die Migration gegen die Nachbildung, nicht gegen die echte Funktion. Vor einer Anwendung sollte die Migration in einer Testkopie der Produktion (Branch) laufen. Eine Freigabe ist dafür nötig.

## Ergebnis
Die Migration ist mit der Produktionsdefinition von `is_admin()` kompatibel. Keine Änderung an `is_admin()` nötig.
