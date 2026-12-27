# Rohaufnahmen (Produktions-Zwischenstände)

Dies ist **kein** fertiges Tutorial-Video, sondern Rohmaterial zur Weiterverarbeitung.

## `tutorial-raw-scenes1-4.mp4`

- **Inhalt:** echte Browseraufnahme der Wortschatz-Seite, Szenen 1–4 (0–52 s):
  Einführung · Themen · Wortkarte · Suche + CEFR-Filter.
- **Format:** 1920×1080, ~52 s, **stumm** (ohne Sprecherstimme/Musik).
- **Daten:** die projekteigenen Seed-Daten aus `supabase/seed/data/wortschatz_700.json`
  (20 reale Themen, reale Wortkarten), per Request-Interception in die echte App
  gespeist. **Nichts** wurde in die Datenbank geschrieben oder veröffentlicht.
- **Erzeugt mit:** `docs/wortschatz/capture-scenes-1-4.mjs` + ffmpeg-Trim des Vorlaufs.

> Hinweis: Die Wortkarten-Texte (Erklärung/Beispiel) sind die aktuellen Seed-Inhalte
> mit Status „redaktionelle Prüfung ausstehend". Für das finale Video sollten sie nach
> der redaktionellen Freigabe neu aufgenommen werden.

## Noch offen (für das fertige Video)

- **Szenen 5–7** (Speichern, Lernmodus, Fortschritt): brauchen ein **Testkonto**
  (Login). Siehe `docs/wortschatz/capture-tutorial.mjs`.
- **Usbekische Sprecherstimme** (Studio) und **lizenzierte Musik**.
- Finaler Schnitt + Untertitel (`assets/wortschatz/tutorial-de.vtt`, `-uz.vtt`) und
  Export als `assets/wortschatz/tutorial-v1.mp4` (der Player lädt diese Datei dann
  automatisch). Mux-Befehl siehe `assets/wortschatz/README.md`.
