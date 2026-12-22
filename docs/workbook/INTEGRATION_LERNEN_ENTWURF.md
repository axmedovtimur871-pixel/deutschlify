# Arbeitsbuch-Integration in „Deutsch lernen“ – Entwurf (noch nicht umgesetzt)

Status: **Entwurf**. Kein Code geändert. Keine Produktion, keine Supabase-Migration, nichts deployt.
Freigabe nötig, bevor eine Zeile in `frontend/build` geändert wird.

## 1. Ort auf der Lernen-Seite

- Seite: `#p-lessons` (in `frontend/build/b.html`), Titel „My lessons“, Auswahl der Niveaus in `#levels`
  (gerendert von `stuLevels()` in `stu.js`), darüber der Block `#lessons-continue` (`cont()` in `shell.js`).
- Vorschlag: Ein neuer Block **„Arbeitsbuch A1“** unterhalb der Niveau-Auswahl, eigene Überschrift, eigenes
  Raster mit 12 Kapiteln. Keine Verschiebung der bestehenden Niveau-Karten.
- Der Block wird nur auf der Lernen-Seite gerendert. Keine neue Navigationsebene.

## 2. Designregeln (aus dem Design-Entwurf)

- Hintergrund warm-weiß (`#F6F5F1`), Karten weiß mit 1 px Rand `#E7E4DC`.
- Akzent Smaragdgrün `#16A05F`, Navy `#0F2A44` für Fortschritt und aktive Elemente.
- Überschriften in der Schrift des Designs (Space Grotesk), Fließtext in Inter. Beide sind bereits per Google Fonts eingebunden.
- Kapitelkarten: Lektion 1 mit Rand und Schatten als **Verfügbar (Prototyp)**. Lektionen 2 bis 12 gedämpft,
  Status **Geplant**, ohne Schaltfläche.
- Mobil: Kapitel als einspaltige Liste, Fortschritt oben als Karte. Untere Leiste bleibt unverändert.
- Desktop: Fortschritt rechts neben dem Einleitungstext, Kapitel im 4er-Raster.

## 3. Datenquelle

- Kapitelliste als Datei (`wb_chapters.js`): Nummer, Titel, Lernziel, Status (`available` oder `planned`).
  Lektion 1 verweist auf das vorhandene `WB_LESSONS` (`wb_l1.js`).
- Fortschritt: nur lokal unter `dl_wb` (wie bisher). Anzeige „x von y Übungen“ aus `wbLoad()`.
- **Keine** Synchronisierung in diesem Schritt: `dl_wb` steht nicht in `SYNC.keys`.
- **Keine** neue Supabase-Tabelle, keine Migration.

## 4. Geänderte Dateien (nach Freigabe, geplant)

| Datei | Änderung | Begründung |
|---|---|---|
| `frontend/build/b.html` | ein Container `#wb-levels` in `#p-lessons` | Anker für den Block |
| `frontend/build/stu.js` | `stuLevels()` ruft am Ende `wbRenderLessonsBlock()` auf | nur Anhang, bestehende Karten unverändert |
| `frontend/build/workbook.js` | Funktion `wbRenderLessonsBlock()` | Kapitelraster und Fortschritt |
| `frontend/build/wb_chapters.js` (neu) | Liste der 12 Kapitel | Datenquelle |
| `frontend/build/workbook.css` | Kapitelkarten und Fortschrittsblock | Design |
| `frontend/build/build.py` | Einbindung von `wb_chapters.js` | Build |

Unverändert bleiben: `shell.js` (Navigation), die Module Wortschatz, Mein Fortschritt und Profil,
die Synchronisierung (`sync.js`, `syncmerge.js`), alle Lektionsdaten und alle Nutzerdaten.

## 5. Tests vor jeder Freigabe zur Übernahme

- Bestehende Tests: `node --test frontend/build/*.test.js` (Synchronisierung und Arbeitsbuch-Regeln).
- Browser: Lernen-Seite bei 390 px und 1440 px ohne Fehler und ohne horizontales Scrollen.
- Die drei MVP-Module: Navigation, Startseite und Ansichten wie vor der Änderung (bestehende Prüfskripte).
- Arbeitsbuch-Lektion 1 Ende-zu-Ende (34 Prüfungen, bereits vorhanden).
- Neu: Kapitel 2 bis 12 zeigen „Geplant“ und lassen sich nicht öffnen.

## 6. Risiken

1. `#p-lessons` gehört zum MVP-Modul „Deutsch lernen“. Die Änderung ist klein, berührt aber dessen Seite. Deshalb nur mit Freigabe.
2. Die Lernen-Seite wird im Android-Stand erneut gebaut (`npx cap sync`), das bleibt zurückgestellt.
3. Die Kapitelkarten 2 bis 12 zeigen Themen, aber keine Inhalte. Das ist gewollt, darf aber nicht wie eine Zusage wirken.
