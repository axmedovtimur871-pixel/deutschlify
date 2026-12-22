# Arbeitsbuch-Integration: Änderungen und Tests (Lernen-Seite)

Status: in den Website-Code integriert, **nicht deployt**. Keine Supabase-Migration, keine Produktionsänderung.
Fortschritt bleibt lokal unter `dl_wb`. Nur Lektion 1 ist aktiv, Lektionen 2 bis 12 sind als geplant markiert.

## 1. Was geändert wurde

| Punkt | Umsetzung |
|---|---|
| Gesamter A1-Fortschritt | Block „A1-Gesamtfortschritt“: „x von 12 Lektionen“ und „y von 10 verfügbaren Übungen“ mit Fortschrittsleiste (`wbSummary`). |
| Fortschritt je Kapitel | Jede Kapitelkarte zeigt Übungsanzahl und „z erledigt“ mit eigener Leiste. Lektionen 2 bis 12: „Übungen folgen“. |
| Haupt-Einstieg Lektion 1 | Dunkle Hervorhebungskarte mit großem Button. Text wechselt: „Lektion starten“, „Weiter üben“, „Noch einmal üben“. |
| Integration | Block auf der Lernen-Seite (`#p-level`, unter der Niveauliste `#lv`). Route `lessons` rendert den Block nach den Niveaus. |
| Rücklink | Lektionsübersicht: „← Deutsch lernen“ führt zur Lernen-Seite. |

## 2. Geänderte Dateien

| Datei | Art | Änderung |
|---|---|---|
| `frontend/build/wb_chapters.js` | neu | 12 Kapitel mit Titel, Lernziel, Status (nur Lektion 1 `available`) |
| `frontend/build/workbook.js` | geändert | `wbSummary` (rein, vor `wbLoad`), `wbRenderLessonsBlock`, Rücklink in der Lektionsübersicht |
| `frontend/build/workbook.css` | geändert | Styles für Block, Hervorhebung, Kapitelkarten, Gesamtfortschritt |
| `frontend/build/workbook.test.js` | geändert | 4 neue Tests für die Zusammenfassung |
| `frontend/build/b.html` | geändert | ein Container `#wb-block` innerhalb `#p-level` |
| `frontend/build/shell.js` | geändert | Route `lessons` ruft zusätzlich `wbRenderLessonsBlock()` auf (eine Zeile) |
| `frontend/build/build.py` | geändert | Einbindung von `wb_chapters.js` |
| `public/index.html`, `index.html` | neu gebaut | Build-Ergebnis |

**Nicht verändert:** die MVP-Module Deutsch lernen (Niveauliste `#lv`/`stuLevels`), Wortschatz, Mein Fortschritt
und Profil; Navigation und Startseite; Synchronisierung (`sync.js`, `syncmerge.js`); Lektionsdaten; Nutzerdaten.

## 3. Tests

| Prüfung | Ergebnis |
|---|---|
| Unit-Tests gesamt (`node --test frontend/build/*.test.js`) | **24 von 24** bestanden (Synchronisierung, Arbeitsbuch-Regeln, Zusammenfassung) |
| Zusammenfassung: 0 erledigt, Teilfortschritt, komplette Lektion, geplante Kapitel | bestanden |
| Lernen-Seite im Browser (Android-Profil und Desktop 1440 px) | **32 von 32** bestanden |
| – Block vorhanden, 12 Kapitelkarten, nur Lektion 1 offen, 2 bis 12 geplant | bestanden |
| – Hauptbutton öffnet Lektion 1, Rücklink zur Lernen-Seite | bestanden |
| – abgeschlossene Zuordnung wird gezählt (1 von 10, Karte „1 erledigt“) | bestanden |
| – MVP-Navigation, bestehende Niveauliste, kein horizontales Scrollen, keine Fehler, keine Schreibanfragen | bestanden |
| Arbeitsbuch-Lektion 1 Ende-zu-Ende (Android-Profil und Desktop) | **34 von 34** bestanden |
| MVP-Navigation, Startseite und Ansichten (390 und 1440 px) | unverändert, keine Fehler |
| Landing-Seite | unverändert, keine KI-Hinweise zu Lehrer und Sprecher |

Durch Prüfung gefundener Fehler: Der Block war zunächst im Container `#p-lessons` eingebaut, die Route `lessons`
zeigt aber `#p-level`. Der Block ist jetzt in `#p-level`. Zwei Prüfungen waren zunächst Platzhalter ohne Aussage;
sie wurden durch echte Prüfungen ersetzt (abgeschlossene Zuordnung, Zählung auf der Lernen-Seite).

## 4. Risiken

1. **Modul Deutsch lernen:** die Seite `#p-level` gehört zum MVP-Modul. Die Änderung ist additiv (ein Container,
   ein Aufruf). Vor dem Deployment bitte die Lernen-Seite im Browser ansehen.
2. **Wortlaut des Hauptbuttons:** nach Beginn lautet er „Weiter üben“. Das ist als Verlauf gedacht, nicht als Fehler.
3. **Nur lokal:** Fortschritt geht bei Löschen der Browserdaten verloren. Synchronisierung folgt später.
4. **Screenshots:** Bei Vollbild-Aufnahmen erscheint die Seitenleiste über dem Inhalt. Das ist ein Aufnahmefehler,
   im Viewport korrekt (geprüft).
