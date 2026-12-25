# Redesign v2.0 — Phase 2: Design-System (Stand)

## Umfang dieser Phase
- `frontend/build/v2.css` (neu, zuletzt in der CSS-Kette): Tokens des Deutsch-Kompass-v2.0-Farbkonzepts
  (Navy #0B1E3D, Rot #D72631, Gelb #FFC107, Hintergrund #F8FAFC, Fläche #FFFFFF, Lila #7C3AED, Grün #16A34A).
- Primär-Buttons (`.btn.pri`) sind rot, Navy bleibt die dominierende Markenfarbe.
- Nur das helle Theme ist geändert. Das dunkle Theme (`a.css`) bleibt unverändert.
- Keine Funktion, keine Supabase-Integration, keine Nutzerdaten geändert.

## Nicht in dieser Phase (kommt in den nächsten Phasen)
- Startseite (`landing.html`): hat eigene Farben, Verläufe und ist dunkel. Phase 3.
- Seitenleisten-Aktivzustand in Rot, Kopfzeile, Karten, Eingaben: Phase 2 Rest / Phase 3.
- Dunkles Theme an die Palette anpassen: nicht vorgesehen, bitte bestätigen.

## Tests (Phase 2)
| Prüfung | Ergebnis |
|---|---|
| Unit-Tests (`node --test`) | 24 von 24 bestanden |
| Arbeitsbuch Lektion 1 | 34 von 34 bestanden |
| Lernen-Seite | 32 von 32 bestanden |
| Hörübungs-Player | 30 von 30 bestanden |
| Horizontales Scrollen, Desktop 1440 / iPhone 13 (Startseite) | keines |

## Hinweis zur Prüfung
Die Startseite wurde mit Screenshot geprüft: sie ist dunkel und zeigt die neuen Tokens noch nicht.
Die Tokens wirken auf die angemeldeten Bereiche im hellen Theme. Eine Sichtprüfung dieser Bereiche
mit Anmeldung folgt in Phase 3, sobald die Seiten konkret umgestellt werden.
