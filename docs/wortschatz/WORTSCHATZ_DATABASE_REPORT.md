# Wortschatz: Datenbankbericht

## Bestehende Struktur (gelesen, nicht verändert)
- `vocabulary`: UUID-ID, `de_word`, `article` (Prüfung: der/die/das oder NULL), `plural`, `pos`, `uz_meaning`, `example_de`, `example_uz`, `level` (Enum `cefr_level` A1–C2), `topic`, `audio_path`, `status` (Enum `content_status`: draft, published), Zeitstempel.
- `user_vocabulary`: Lernfortschritt je Nutzer (`user_id`, `vocabulary_id`, `interval_days`, `ease`, `next_review_at`), eindeutig auf (`user_id`, `vocabulary_id`). RLS: nur eigene Zeilen.
- RLS auf `vocabulary`: Lesen nur für veröffentlichte Zeilen oder Admin. Schreiben nur Admin.

## Migrationen in diesem Branch
| Datei | Art | Inhalt |
|---|---|---|
| `20261225000001_vocabulary_topics_wortschatz.sql` | additiv | Themen-Tabelle mit RLS, neue Spalten, Indizes |
| `20261230000001_vocabulary_forms.sql` | additiv | Spalte `forms jsonb` mit Objekt-Prüfung |

Beide sind idempotent und löschen nichts. `user_vocabulary` wird nicht verändert.

## Seed
- `supabase/seed/build_wortschatz_seed.py` erzeugt `supabase/seed/wortschatz_700.sql` aus der Starterdatei und den kuratierten Dateien.
- Stabile IDs: `uuid5(Namespace, source_key)`. Der Namespace darf nie geändert werden.
- Wiederholtes Einspielen aktualisiert Inhalte, setzt aber **nie** `status` oder `editorial_status` zurück.
- Kuratierte Zeilen überschreiben die Schablone mit derselben ID.

## Prüfung
- Lokale Postgres-16-Kopie (`tests/vocab-local/run.sh`): Basis, Migrationen, Seed zweimal, Prüfungen, Rollback-Schutz, Verbformen gespeichert. **Alles bestanden.**
- Produktion: **nicht verändert**. Die Migration `forms` ist nicht angewendet.

## Freigabe-Reihenfolge für Produktion (unverändert)
1. Backup (Runbook, Schritt 2).
2. Migration `20261230000001_vocabulary_forms.sql`.
3. Seed `supabase/seed/wortschatz_700.sql`.
4. Prüfung `supabase/checks/wortschatz_verify.sql`.
5. Veröffentlichung **nur** für Themen mit geprüftem Inhalt. Die Veröffentlichung aller 700 Zeilen ist **nicht** empfohlen.

## Hinweis zur Veröffentlichung
Das Skript `supabase/seed/publish_wortschatz.sql` veröffentlicht alle 700 Zeilen. Es passt nicht mehr zum Qualitätsstand. Vor einer Veröffentlichung sollte es auf die geprüften Themen eingeschränkt werden.
