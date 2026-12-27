# Wortschatz-Tutorial – Video- und Untertiteldateien

Assets für den Dialog **„Mein Wortschatz – So funktioniert's"** (Schaltfläche
„Qanday ishlaydi?" auf der Wortschatz-Seite).

## Dateien

| Datei | Inhalt | Ton | Status |
|-------|--------|-----|--------|
| `tutorial-part1.mp4` | **Teil 1, Szenen 1–4 (0–55 s)**: echte Browseraufnahme der Wortschatz-Seite | **Ja** – deutsche Sprecherstimme (TTS) | ✅ fertig, wird vom Player geladen |
| `tutorial-part1-de.vtt` / `.srt` | deutsche Untertitel, synchron zu Teil 1 | – | ✅ |
| `tutorial-part1-uz.vtt` / `.srt` | usbekische Untertitel, synchron zu Teil 1 | – | ✅ |
| `tutorial-de.vtt`, `tutorial-uz.vtt` | vollständiges 8-Szenen-Skript (Referenz für das Gesamtvideo) | – | ✅ Skript |
| `tutorial-v1.mp4` | **vollständiges** Tutorial (alle 8 Szenen) | Ja | ⏳ offen (Szenen 5–7 brauchen Testkonto) |

Der Player (`index.html`, Dialog `wzv-dialog`) lädt aktuell `tutorial-part1.mp4` und
zeigt gut sichtbar den Status **„Teil 1 · Szenen 1–4"**. Fehlt die Datei, zeigt er einen
ehrlichen „in Produktion"-Zustand – kein stummer/falscher Platzhalter. Quelle per
`WZV_CFG.src` / `window.WZV_SRC` überschreibbar.

## Fakten zu `tutorial-part1.mp4`

- **Auflösung/Format:** 1920×1080, 16:9, H.264 + AAC-Audio.
- **Dauer:** ~55 s.
- **Tonspur:** natürliche deutsche Stimme über **gTTS (Google TTS, `de`)** – reale,
  hörbare Narration – siehe `docs/wortschatz/make-voiceover.sh`. Für Studio-Qualität
  dieselbe Pipeline mit Cloud-TTS (OpenAI/NeuronAI/Google Cloud), sobald ein Key/Secret
  vorliegt. (Offline-Fallback ohne Netz: espeak-ng + mbrola, klingt robotisch.)
- **Bild:** echte Aufnahme der Live-UI mit den projekteigenen Seed-Daten
  (`supabase/seed/data/wortschatz_700.json`) – keine DB-Änderung, keine Veröffentlichung.
- **Szenengrenzen (s):** 0 · 14,6 · 28,2 · 44,1 · 55,1 (passend zu den Untertiteln).

## Wie das Gesamtvideo (Szenen 5–8) ergänzt wird

1. Mit **Testkonto** die Szenen 5–7 (Speichern, Lernmodus, Fortschritt) aufnehmen
   (`docs/wortschatz/capture-tutorial.mjs`), Szene 8 Branding.
2. Deutsche Sprecherclips für Szenen 5–8 erzeugen (`make-voiceover.sh` erweitern) oder
   per Studio-/Cloud-Stimme.
3. Alles zu `tutorial-v1.mp4` schneiden; dann `WZV_CFG.src` auf `tutorial-v1.mp4` setzen
   und den Teil-1-Status entfernen.

Vollständiges Skript/Storyboard: `docs/wortschatz/TUTORIAL_STORYBOARD.md`.
