# Produktions-Zwischenstände (out/)

Dieser Ordner ist der Arbeitsordner der Aufnahme-Pipeline. Rohdateien (`*.webm`,
`vid_only.mp4`, `vo/`, `voice.wav`) werden hier erzeugt und sind **nicht** eingecheckt.

Das **fertige, vertonte** Ergebnis liegt bewusst nicht hier, sondern unter
`assets/wortschatz/tutorial-part1.mp4` (Teil 1, Szenen 1–4, mit deutschem Ton),
weil der Player es von dort lädt.

## Pipeline (reproduzierbar)

1. **Bild:** `node docs/wortschatz/capture-scenes-1-4.mjs` → `out/<raw>.webm`
   (echte Browseraufnahme der Live-Seite, projekteigene Seed-Daten, keine DB-Änderung).
2. **Vorlauf abschneiden:** `ffmpeg -ss <vorlauf> -i out/<raw>.webm -t 55.1 -an … out/vid_only.mp4`.
3. **Ton + Mux:** `bash docs/wortschatz/make-voiceover.sh`
   (deutsche TTS-Stimme espeak-ng/mbrola → `assets/wortschatz/tutorial-part1.mp4`).

## Noch offen fürs Gesamtvideo

- **Szenen 5–7** (Speichern, Lernmodus, Fortschritt): brauchen ein **Testkonto**
  (`docs/wortschatz/capture-tutorial.mjs`). Ohne Testzugang nicht als funktionierend
  darstellbar – daher bewusst nicht enthalten.
- Studio-/Cloud-Sprecherstimme und lizenzierte Musik (optional) für die Endfassung.
