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
pg_dump "$DATABASE_URL" --data-only --schema=public \
  -t public.vocabulary -t public.vocabulary_topics -t public.user_vocabulary \
  -f backup_wortschatz_$(date +%Y%m%d_%H%M).sql
```
Prüfen Sie, dass die Datei existiert und nicht leer ist. Bewahren Sie sie außerhalb des Repos auf.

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

## Vor dem Merge von PR #50
- Die Migration zuerst auf Ihrer Datenbank anwenden, weil `pg_trgm` installiert wird.
- Der PR enthält keine Änderung an Auth, Zahlungen oder bestehenden Nutzerdaten.
- Der Merge ist noch nicht erfolgt. Er bleibt bis zu Ihrer Freigabe offen.
