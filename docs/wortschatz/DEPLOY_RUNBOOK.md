# Mein Wortschatz: Schritt-für-Schritt-Einspielung (Seed und Veröffentlichung)

Ziel: 20 Themen und 700 Wörter erscheinen für Lernende, ohne bestehende Daten zu verändern.
Alle Befehle laufen auf **Ihrem Rechner** in einer Shell, in der Sie die Datenbank-URL selbst setzen.
Die URL gehört in Ihre Umgebung, nicht in den Chat. Setzen Sie sie so:

```bash
export DATABASE_URL='<Ihre Verbindungs-URL aus dem Supabase-Dashboard>'
```

## Stand vorab (wichtig)
- Die Migration `20261225000001_vocabulary_topics_wortschatz.sql` und die 20 Themen sind bereits in der Produktion (`deutschlify`). Das geschah **vor** Staging-Test und Backup. Diese Reihenfolge war ein Fehler. Die Migration ist idempotent und ergänzt nur. Deshalb verifizieren Sie den Stand in Schritt 2 und 3.
- Ein Staging-Projekt existiert für dieses Produkt nicht. Die Prüfung läuft deshalb über die lokale Kopie (Schritt 1) und über eine Prüfung der Produktion vor und nach dem Seed.
- Nutzerdaten: `user_vocabulary` ist derzeit leer. Der Seed fasst sie nicht an.

## Schritt 1: lokale Kopie prüfen (kein Netz, keine Produktion)
```bash
PGURL='postgres://postgres@127.0.0.1:55433/postgres' bash tests/vocab-local/run.sh
```
Erwartet: `run.sh: all checks passed`. Der Test verweigert jede andere URL als `127.0.0.1:55433`.

## Schritt 2: Backup der Produktion (vor jeder Änderung)
```bash
pg_dump "$DATABASE_URL" --data-only --column-inserts --schema=public \
  -t public.vocabulary -t public.vocabulary_topics -t public.user_vocabulary \
  -f backup_wortschatz_$(date +%Y%m%d_%H%M).sql
```
Prüfen Sie, dass die Datei existiert und nicht leer ist. Bewahren Sie sie außerhalb des Repos auf.
Die Datei enthält `INSERT`-Anweisungen. Sie können einzelne Zeilen gezielt prüfen oder zurückspielen.
Das Repo enthält absichtlich keine Backups.

Zusätzlich das Schema sichern (ohne Daten), damit eine Wiederherstellung auch die Struktur umfasst:
```bash
pg_dump "$DATABASE_URL" --schema-only --schema=public -f schema_before_wortschatz_$(date +%Y%m%d_%H%M).sql
```

## Schritt 3: Stand der Produktion prüfen (nur lesend)
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "select count(*) as vocabulary from public.vocabulary; select count(*) as user_vocabulary from public.user_vocabulary;"
```
Erwartet vor dem Seed: `vocabulary` 0 oder 0 seeded Zeilen, `user_vocabulary` unverändert.

## Schritt 4: Seed einspielen (idempotent, eine Transaktion)
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed/wortschatz_700.sql
```
Der Seed läuft in `begin … commit`. Bei einem Fehler wird nichts übernommen. Er ist beliebig oft wiederholbar, ohne Dubletten.

## Schritt 5: Prüfung nach dem Seed (nur lesend)
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/checks/wortschatz_verify.sql
```
Erwartet: `NOTICE: OK: 20 topics, 700 entries, every topic complete` und die Statusübersicht zeigt **draft: 700**.

## Schritt 6: Veröffentlichung (erst nach Schritt 5)
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed/publish_wortschatz.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/checks/wortschatz_verify.sql
```
Der Veröffentlichungsschritt bricht ab, wenn nicht genau 20 Themen und 700 Einträge vorhanden sind.

## Rückweg
- Nur Sichtbarkeit zurücknehmen: `psql "$DATABASE_URL" -f supabase/rollback/publish_wortschatz_unpublish.sql`. Alle Zeilen und Lesezeichen bleiben erhalten.
- Vollständiger Rückbau: `supabase/rollback/20261225000001_vocabulary_topics_wortschatz_down.sql`. Er bricht ab, wenn Lernende gespeicherte Wörter haben. Stellen Sie in diesem Fall das Backup aus Schritt 2 wieder her.

## Wiederherstellung (Restore)
Reihenfolge, wenn etwas nicht stimmt. Nichts davon läuft automatisch.
1. **Veröffentlichung zurücknehmen** (schnellster Weg, Zeilen und Lesezeichen bleiben):
   `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/rollback/publish_wortschatz_unpublish.sql`
2. **Seed-Zeilen entfernen** (nur möglich, solange kein Lernender ein Seed-Wort gespeichert hat):
   `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/rollback/20261225000001_vocabulary_topics_wortschatz_down.sql`
   Das Skript bricht ab, wenn gespeicherte Wörter existieren. Dann **nicht** erzwingen, sondern Schritt 3.
3. **Aus dem Backup wiederherstellen** (nur nach Prüfung, und nur mit dem Backup aus Schritt 2):
   - Vorher `user_vocabulary` aus der aktuellen Datenbank sichern.
   - Die `INSERT`-Anweisungen aus dem Backup prüfen. Dann mit `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backup_wortschatz_….sql` einspielen.
   - Anschließend mit `supabase/checks/wortschatz_verify.sql` und den Zeilenzahlen der Vorher-Prüfung vergleichen.
4. **Schema zurückbauen** (nur wenn nötig): Die Migration lässt sich mit dem Rollback-Skript aus Schritt 2 entfernen. Die Schema-Sicherung aus dem Backup-Schritt dient zum Vergleich.

Grundregel: Löschen Sie nie Zeilen, die Lernende gespeichert haben, ohne vorher `user_vocabulary` gesichert zu haben.

## Vor dem Merge von PR #50
- Die Migration zuerst auf Ihrer Datenbank anwenden, weil `pg_trgm` installiert wird.
- Der PR enthält keine Änderung an Auth, Zahlungen oder bestehenden Nutzerdaten.
- Der Merge ist noch nicht erfolgt. Er bleibt bis zu Ihrer Freigabe offen.
