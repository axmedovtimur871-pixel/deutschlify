# Redesign v2.0 — Phase 3: öffentliche Seiten und Dark Theme (Stand, teilweise)

## Erledigt (frontend/build/v2.css)
- Startseite (hell und dunkel): Palette v2.0, rote Primär-Buttons, Kopfzeile folgt dem Theme.
- Dark Theme als eigenständige Palette (tiefes Navy, dunkle Flächen, rote und gelbe Akzente), umschaltbar.
- Login-Bereich: dunkles Theme mit eigener Palette, Seitenleiste folgt dem Theme.
- Keine Funktion, keine Supabase-Integration, keine Nutzerdaten geändert.

## Offen
- Seitenleisten-Menütexte im dunklen Theme sind noch zu dunkel. Die Farbe kommt aus einer spezifischeren
  Regel in `sd.css`, die noch nicht gefunden ist.
- Login-Primär-Button ist grün statt rot (Stelle in `auth.js` noch nicht gefunden).
- Kursübersicht, Pricing, Registrierung: noch nicht geprüft und nicht umgestellt.
- Screenshots der Kursübersicht und Pricing fehlen.

## Tests
| Prüfung | Ergebnis |
|---|---|
| Unit-Tests | 24 von 24 bestanden |
| Arbeitsbuch Lektion 1 | 34 von 34 bestanden |
| Lernen-Seite | 32 von 32 bestanden |
| Hörübungs-Player | 30 von 30 bestanden |
| Seitenfehler im Login (hell und dunkel) | keine |
| Horizontales Scrollen (Startseite) | keines |
