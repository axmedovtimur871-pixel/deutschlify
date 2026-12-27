# Wortschatz-Tutorial – Video- und Untertiteldateien

Assets für den Dialog **„Mein Wortschatz – So funktioniert's"** (Schaltfläche
„Qanday ishlaydi?" auf der Wortschatz-Seite).

## Dateien

| Datei | Zweck | Status |
|-------|-------|--------|
| `tutorial-de.vtt` | Deutsche Untertitel (WebVTT), synchron zum Skript | ✅ fertig |
| `tutorial-uz.vtt` | Usbekische Untertitel (WebVTT) | ✅ fertig |
| `tutorial-v1.mp4` | Fertiges Tutorial (Bild + Stimme + Musik) | ⏳ in Produktion |
| `tutorial-poster.*` | optionales Standbild/Thumbnail | optional (Player hat ein gebrandetes Poster) |

Der Player (in `index.html`, Dialog `wzv-dialog`) lädt `tutorial-v1.mp4` automatisch,
sobald die Datei hier liegt. Fehlt sie, zeigt er einen ehrlichen „in Produktion"-Zustand
statt eines Platzhaltervideos. Quelle/Ziel lässt sich über `WZV_CFG.src` bzw.
`window.WZV_SRC` überschreiben.

## Produktionsschritte

1. **Rohaufnahme (Bild):** echte Browseraufnahme der live Seite erzeugen:
   ```bash
   BASE_URL=https://<live-url> TEST_EMAIL=… TEST_PASSWORD=… \
     node docs/wortschatz/capture-tutorial.mjs
   # → docs/wortschatz/out/tutorial-raw.webm (1920x1080)
   ```
   Nur Testkonto/Testdaten verwenden, keine Production-Datenbank ändern.

2. **Stimme + Musik mischen:** professionelle usbekische Sprecheraufnahme (Timing siehe
   `tutorial-uz.vtt`) und dezente Musik in einem Schnittprogramm zusammenführen, oder mit
   ffmpeg, z. B.:
   ```bash
   # Bild (webm) → mp4, Stimme + Musik (voice lauter als Musik) dazu
   ffmpeg -i out/tutorial-raw.webm -i voice-uz.wav -i music.mp3 \
     -filter_complex "[2:a]volume=0.12[m];[1:a][m]amix=inputs=2:duration=first[a]" \
     -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 20 -preset slow \
     -c:a aac -b:a 160k -movflags +faststart -r 30 tutorial-v1.mp4
   ```

3. **Ablegen:** `tutorial-v1.mp4` in diesen Ordner (`assets/wortschatz/`) legen.
   Der Player nutzt sie dann automatisch; die Untertitel sind bereits verknüpft.

4. **Optional WebM** für kleinere Dateigröße zusätzlich erzeugen.

## Untertitel-Timing (Übersicht)

| Zeit | Szene |
|------|-------|
| 0–10 s | Einführung / Mein Wortschatz |
| 10–22 s | Themen |
| 22–42 s | Wortkarte |
| 42–52 s | Suche & Niveau (CEFR) |
| 52–63 s | Speichern / Meine Wörter |
| 63–76 s | Lernmodus |
| 76–85 s | Fortschritt |
| 85–90 s | Deutsch-Kompass-Branding |

Vollständiges Skript: `docs/wortschatz/TUTORIAL_STORYBOARD.md`.
