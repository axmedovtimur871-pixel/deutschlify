# Design-Audit Deutsch Kompass (Stand: Branch claude/design-overhaul)

Methode: Quellcode gemessen (Zählung über `frontend/build`), Seiten im Browser geprüft (Desktop 1440, Telefon 390, Hell und Dunkel). Gäste sehen die meisten Lernseiten nur mit Anmeldehinweis. Diese Bereiche sind nur am Quellcode geprüft.

## Messbare Befunde

| # | Befund | Messung | Maßnahme | Status |
|---|---|---|---|---|
| 1 | Emojis als Oberflächen-Icons | 51 Emoji-Zeichen in 12+ Dateien. Am sichtbarsten: Preis-Funktionsliste (8), Kurs-Lautsprecher (2), Startseiten-Kacheln (4 Unicode-Glyphen) | Auf die gemeinsame Linien-Icon-Sammlung umgestellt (Preis, Kacheln, Lautsprecher) | Teilweise: Statusmeldungen wie „✓ Yakunlangan“ bleiben als Text, 40+ weitere Stellen offen |
| 2 | Fokusring nur punktuell | `focus-visible` in 4 Regeln (v2) und 1 Regel (a.css) | Globale Fokusregel (Ring, nie entfernt) | Erledigt |
| 3 | Reduzierte Bewegung nur in einzelnen Dateien | 8 Dateien mit `prefers-reduced-motion`, keine globale Regel | Globale Regel in der Designgrundlage | Erledigt |
| 4 | Kleine Bedienelemente | `.ab-login` 38 px Höhe, Sidebar-Einträge und Tabs unter 44 px | Mindesthöhe 44 px für Schaltflächen, Navigation, Filter | Erledigt |
| 5 | Viele Radien ohne Stufe | Im v2-Stil 12, 14, 16, 18, 20, 24 px und 999 px nebeneinander | Vier Stufen (10, 14, 18, 24 px) als Tokens, Komponenten bei Bedarf umstellen | Tokens angelegt, Umstellung der Altkomponenten offen |
| 6 | Harte Farben in Komponenten | v2.css 166, sd.css 50, home.css 15, lms.css 5 Hex-Werte (v2 enthält die Token-Definitionen) | Neue Komponenten nutzen Tokens. Altbestand offen | Teilweise |
| 7 | Schriftgrößen ohne Skala | 14 px (9×), 13 px (8×), 16 px (6×), 18 px (5×), 15 px (5×), 12 px (4×) | Skala in der Systemdokumentation festgelegt | Dokumentiert, Umstellung offen |
| 8 | Ausgeblendete Module | AI Lehrer und Speaking bleiben im MVP ausgeblendet (Entscheidung) | Nicht verändert, nicht gelöscht | Erledigt (per Vorgabe) |
| 9 | Mock-Test zeigte Speaking mit KI-Feedback | Im Mock-Hub | Vorher entfernt (MVP-Entscheidung) | Erledigt |
| 10 | Startseite: uneinheitliche Icons | Kacheln mit Textzeichen (▤ ✎ ✓ ▥) | Linien-Icons | Erledigt |

## Gefundene Probleme ohne Code-Änderung (Bericht)
- **Gastseiten der Lernbereiche** (Grammatik, Lesen, Hören, Schreiben, Sprechen, Mock) sind nur mit Anmeldung nutzbar. Ihre Oberfläche kann ich ohne Konto nicht sehen. Sie nutzen teils noch die ältere Gestaltung.
- **Preisseite (Premium)** ist für Gäste gesperrt. Die Feature-Liste ist deshalb nur am Quellcode geprüft.
- **Tool-Empfehlung verworfen:** Das Design-Tool schlug Indigo, Claymorphism und Comic-Schrift vor. Das passt nicht zur Marke (Navy, Rot, Gelb, Lila) und nicht zur Zielgruppe (Erwachsene, Prüfungsvorbereitung). Übernommen wurden nur die allgemeinen Prüfpunkte.
- **Dunkles Theme:** Eigenständig und geprüft, aber nicht jede Altkomponente ist angepasst.

## Positiv
- Markenfarben sind konsistent (Navy dominiert, Rot für Aktionen, Gelb für Hervorhebung, Lila für Premium).
- Das Logo ist offiziell und in allen Positionen korrekt (Kopfzeile, Seitenleiste, Telefon, Fußzeile).
- Startseite und Lernbereich haben eine klare Hierarchie.
