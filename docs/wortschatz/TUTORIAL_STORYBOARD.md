# „Mein Wortschatz – So funktioniert's" · Storyboard & Skript

Tutorial-Video für den Dialog hinter der Schaltfläche **„Qanday ishlaydi?"** auf der
Wortschatz-Seite (Deutsch Kompass).

- **Länge:** ca. 90 Sekunden
- **Format:** 1920 × 1080, 16:9, ≥ 30 fps, H.264/MP4 (+ optional WebM/VP9)
- **Bild:** echte Browseraufnahme der **live** Wortschatz-Seite – nur tatsächlich
  vorhandene Funktionen, keine erfundenen Seiten, Zahlen oder Demo-Abläufe.
- **Ton:** professionelle usbekische Sprecherstimme mit korrekter deutscher Aussprache
  der deutschen Begriffe, dezente Hintergrundmusik (−26 bis −30 LUFS unter Stimme).
- **Untertitel:** `assets/wortschatz/tutorial-de.vtt` (Deutsch) und
  `assets/wortschatz/tutorial-uz.vtt` (Usbekisch), vom Player ein-/ausschaltbar.

> Der eingebaute Player (Dialog `wzv-dialog` in `index.html`) spielt die fertige Datei
> ab, sobald sie unter `assets/wortschatz/tutorial-v1.mp4` liegt. Bis dahin zeigt er
> ehrlich einen „in Produktion"-Zustand – **kein** Platzhalter als fertiges Video.

---

## Sprechertext (Usbekisch, mit deutschen Fachbegriffen)

Die Sprecherstimme spricht Usbekisch; die **deutschen** Begriffe (Artikel, Plural,
Niveaustufen, Rubriknamen wie *Mein Wortschatz*, *Lernmodus*, *Fortschritt*) werden
korrekt deutsch ausgesprochen. Die deutschen Untertitel geben den Inhalt wieder.

---

## Szenenplan

| # | Zeit | Reale Ansicht / Aktion | Deutscher Untertitel (Kernaussage) |
|---|------|------------------------|-------------------------------------|
| 1 | 0–10 s | **Mein Wortschatz** öffnen. Hero „Mein Wortschatz" + die 4 echten Statistik-Karten (Mavzu-Anzahl, Lug'at-Anzahl, Saqlangan, A1–C1-Stufen) ruhig einblenden. | Willkommen bei Mein Wortschatz von Deutsch Kompass. Hier erweiterst du deinen deutschen Wortschatz systematisch. |
| 2 | 10–22 s | Tab **„Mavzular" (Themen)**. Über die echten Themenkarten (z. B. Bildung, Beruf, Umwelt, Gesellschaft) fahren und **eine** Karte anklicken → Wortliste des Themas öffnet sich. | Wähle zunächst ein Thema: Bildung, Beruf, Umwelt oder Gesellschaft – gezielt und thematisch. |
| 3 | 22–42 s | Eine echte **Wortzeile** aufklappen. Nur vorhandene Felder zeigen: **Artikel + Wort**, **Ko'plik (Plural)**, **So'z turi (Wortart)**, **deutsche Erklärung**, **Beispielsatz + usbekische Übersetzung**, **Sinonim**, **So'z oilasi (Wortfamilie)**, **Niveau (CEFR)**. Langsam von oben nach unten schwenken. | Jeder Eintrag zeigt Artikel, Pluralform, Verwendung im Satz und verwandte Wörter – nicht nur die Übersetzung. |
| 4 | 42–52 s | In das echte **Suchfeld** ein Wort tippen (Liste filtert live), dann einen **Niveau-Chip** (z. B. B1) anklicken (Liste filtert nach Stufe). | Mit der Suche findest du Wörter schnell. Über die Niveaustufen wählst du passende Vokabeln. |
| 5 | 52–63 s | Bei einem Eintrag den **Stern (☆ → ★)** anklicken (Testkonto). Dann Tab **„Meine Wörter"** öffnen – das gerade gespeicherte Wort erscheint in der Sammlung. | Speichere wichtige Wörter in deiner persönlichen Sammlung – jederzeit griffbereit. |
| 6 | 63–76 s | Tab **„Lernmodus"**. Eine echte Lernkarte: Wort anzeigen, umdrehen, „Gewusst/Nicht gewusst" bewerten – eine kurze Lernrunde. | Im Lernmodus wiederholst du deine gespeicherten Wörter und festigst dein Wissen aktiv. |
| 7 | 76–85 s | Tab **„Fortschritt"**. Die echte Fortschrittsansicht (Statistiken/Diagramm) ruhig zeigen. | Unter Fortschritt siehst du deine Lernentwicklung und wie dein Wortschatz wächst. |
| 8 | 85–90 s | Zurück zum Hero / **Deutsch-Kompass-Branding** (Logo, Navy + Rot). Sanfter Abschluss. | Starte jetzt und erweitere deinen Wortschatz. Deutsch Kompass – Schritt für Schritt zum Erfolg. |

---

## Aufnahme-Hinweise

- **Viewport:** Browserfenster auf exakt 1920 × 1080 (geräteunabhängig), Zoom 100 %,
  Cursor sichtbar, weiche Maus-Bewegungen, keine Developer-Tools im Bild.
- **Daten:** ausschließlich **Testkonto / vorgesehene Testdaten** verwenden. Keine echten
  Nutzerdaten, keine Änderungen an der Production-Datenbank.
- **Tempo:** je Interaktion 1–2 s Vorlauf, damit der Schnitt zur Erzählung passt.
- **Schnitt:** saubere, harte Schnitte an den Szenengrenzen (siehe Zeiten oben); kurze
  Zoom-/Highlight-Einblendungen auf die jeweils besprochene Stelle sind erlaubt, solange
  nichts Erfundenes eingeblendet wird.
- **Lesbarkeit:** eingeblendete Beschriftungen in der Marken-Typografie (Fira Sans),
  Navy `#0B1E3D`, Rot `#D72631`, ausreichend Kontrast.

## Ton / Sprecher

- Usbekische Sprecherin/Sprecher, ruhiges Lerntempo, deutsche Begriffe sauber artikuliert.
- Text siehe `assets/wortschatz/tutorial-uz.vtt` (Timing) bzw. die Tabelle oben.
- Musik dezent, ohne Gesang, unter die Stimme gemischt; am Ende sanft ausblenden.

## Bereits produziert (Stand jetzt)

**`assets/wortschatz/tutorial-part1.mp4` – Teil 1, Szenen 1–4 (0–55 s), MIT TON.**

- 1920×1080, 16:9, H.264 **+ AAC-Tonspur** (nicht stumm). Dauer ~55 s.
- **Deutsche Sprecher-Narration** per natürlicher Sprachsynthese (gTTS / Google TTS, `de`),
  Wort-für-Wort nach dem Skript oben; erzeugt mit `docs/wortschatz/make-voiceover.sh`
  (benötigt Netzzugang zu `translate.google.com`).
- **Synchrone Untertitel** (echte Dateien): `assets/wortschatz/tutorial-part1-de.vtt/.srt`
  und `tutorial-part1-uz.vtt/.srt`; im Player per CC-Menü ein-/ausschaltbar (DE/UZ/Aus).
- **Bild:** echte Aufnahme der Live-UI mit den projekteigenen Seed-Daten
  (`supabase/seed/data/wortschatz_700.json`), da die Produktions-Tabelle `vocabulary`
  leer ist und die 20 Themen für Gäste per RLS verborgen sind. **Keine** DB-Änderung,
  **keine** Veröffentlichung.
- Aufnahme: `docs/wortschatz/capture-scenes-1-4.mjs`.
- Der Player zeigt gut sichtbar den Status **„Teil 1 · Szenen 1–4"**.

## Offene Punkte (echter Zugriff erforderlich)

- **Testkonto-Zugang** für die Szenen 5–7 (Speichern, Lernmodus, Fortschritt) – ohne
  dokumentiertes Testkonto werden diese Szenen **nicht** als funktionierend dargestellt.
- **Höhere Stimmqualität (optional):** Studio- oder Cloud-TTS. Die Projekt-Edge-Functions
  `/functions/v1/tts` (NeuronAI) und `/functions/v1/voice` (OpenAI) waren zum
  Produktionszeitpunkt nicht nutzbar (NeuronAI-Key nicht konfiguriert → 503; OpenAI →
  dauerhaft HTTP 429/Quota). Die aktuelle Stimme ist daher gTTS (Google TTS) – natürlich
  und hörbar; für Studio-Qualität dieselbe Pipeline mit einem Cloud-Key/Secret.
- **Redaktionelle Freigabe** der Wortinhalte (Seed-Status „EDITORIAL_REVIEW_REQUIRED").
- **Lizenzierte Hintergrundmusik** (optional).

Sobald diese vorliegen: mit `capture-tutorial.mjs` die Rohaufnahme erzeugen, Stimme +
Musik + Untertitel in einem Schnittprogramm (oder per ffmpeg, siehe README) mischen und
das Ergebnis als `assets/wortschatz/tutorial-v1.mp4` ablegen.
