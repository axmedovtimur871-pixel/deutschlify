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

## Bereits produziert

- **Szenen 1–4 als echte Browseraufnahme:** `docs/wortschatz/out/tutorial-raw-scenes1-4.mp4`
  (1920×1080, ~52 s, stumm). Erzeugt mit `docs/wortschatz/capture-scenes-1-4.mjs`.
- Da die Produktions-Tabelle `vocabulary` aktuell **leer** ist (0 Wörter; die 20 Themen
  existieren, sind aber für Gäste per RLS verborgen), wurden die **projekteigenen
  Seed-Daten** (`supabase/seed/data/wortschatz_700.json`) per Request-Interception in die
  echte App gespeist – ohne jede Datenbank-Änderung und ohne Veröffentlichung.

## Offene Punkte (echter Zugriff erforderlich)

- **Testkonto-Zugang** für die Szenen 5–7 (Speichern, Lernmodus, Fortschritt).
- **Redaktionelle Freigabe** der Wortinhalte (Seed-Status: „EDITORIAL_REVIEW_REQUIRED",
  Beispieltexte noch templatiert) – für ein finales Video danach neu aufnehmen.
- **Professionelle usbekische Sprecherstimme** (Studio-Aufnahme).
- **Lizenzierte Hintergrundmusik**.

Sobald diese vorliegen: mit `capture-tutorial.mjs` die Rohaufnahme erzeugen, Stimme +
Musik + Untertitel in einem Schnittprogramm (oder per ffmpeg, siehe README) mischen und
das Ergebnis als `assets/wortschatz/tutorial-v1.mp4` ablegen.
