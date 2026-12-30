# Deutsch Kompass Design-System (v2.0)

Grundlage: die Marke, wie vom Auftraggeber festgelegt. Die Tokens stehen in `frontend/build/v2.css` (Abschnitt „DESIGN SYSTEM FOUNDATION“ und die Theme-Blöcke). Keine zweite CSS-Welt.

## 1. Farben und ihre Rollen
| Rolle | Hell | Dunkel | Verwendung |
|---|---|---|---|
| Navy (dominant) | #0B1E3D | #0A1830 Hintergrund, #06122A Seitenleiste | Marke, Seitenleiste, Hero, Überschriften |
| Rot (Aktion) | #D72631 | #E5333F | Primäre Aktionen, aktiver Menüpunkt, Hinweispunkt |
| Gelb (Hervorhebung) | #FFC107 | #FFC107 | Wichtige Details, Fokus-Ring im Dunkeln |
| Lila (Premium) | #7C3AED | #A78BFA | Premium-Funktionen |
| Grün (Fortschritt) | #16A34A | #4ADE80 | Fortschritt, abgeschlossen, Erfolg |
| Blau (Information) | #2563EB | #60A5FA | Hinweise, Kurs-Stufe B1 |
| Warnung / Fehler | #F59E0B / #DC2626 | #FBBF24 / #F87171 | Zustände |

Regeln: Navy bleibt die dominierende Farbe. Rot nur für eine Aktion pro Bereich. Grün nur für Fortschritt, nie für Schaltflächen.

## 2. Typografie
- Schrift: Fira Sans (bestehende Markenschrift), Gewichte 400, 600, 700, 800.
- Skala (rem-basiert, 16 px Grundgröße): Überschrift 1: 40 px · Überschrift 2: 26 px · Überschrift 3: 18 px · Text: 16 px · Sekundärtext: 14 px · Kleintext: 13 px. Mindestgröße für Lesetext: 14 px.
- Zeilenhöhe: 1,5 für Text, 1,1 bis 1,2 für Überschriften.
- Zeilenlänge: höchstens 75 Zeichen.
- Keine Großbuchstaben-Beschriftungen als Gestaltungsmittel, außer kurze Kategoriezeilen.

## 3. Abstände
Basis 4 px. Verwendete Stufen: 4, 8, 12, 16, 20, 24, 32, 40. Abstand zwischen Karten: 14 bis 18 px. Innenabstand Karte: 20 bis 22 px.

## 4. Radius (vier Stufen)
| Token | Wert | Verwendung |
|---|---|---|
| `--ds-radius-sm` | 10 px | Eingaben, Chips, kleine Bedienelemente |
| `--ds-radius-md` | 14 px | Schaltflächen, Listenzeilen |
| `--ds-radius-lg` | 18 px | Karten, Panels |
| `--ds-radius-xl` | 24 px | Hero, große Flächen |
Pillenform (999 px) nur für Abzeichen und Umschalter.

## 5. Schatten (drei Stufen)
`--ds-shadow-1` (Ruhezustand), `--ds-shadow-2` (Karte im Hover oder erhöht), `--ds-shadow-3` (Overlay, Dialog). Keine Schatten in Grau auf Grau.

## 6. Schaltflächen
- Primär: rot, weiße Schrift. Eine pro Bereich.
- Sekundär (Standard `.b`): Rahmen in Navy-Grau, Hintergrund Karte.
- Alt (`.b.alt`): Sekundär ohne Hervorhebung.
- Ghost: nur Text und Rahmen, für Zurück-Links und Hilfe.
- Deaktiviert: flach, gedämpft, `cursor: not-allowed`. Nie rot mit Verlauf.
- Mindesthöhe 44 px, Fokusring nach `--ds-focus`.

## 7. Eingaben und Formulare
Höhe 44 px, Radius 10 px, Rahmen `--line-2`. Beschriftung immer sichtbar, Fehlermeldung direkt am Feld. Platzhalter ersetzen keine Beschriftung.

## 8. Fokus und Tastatur
`:focus-visible` ist global mit `--ds-focus` gesetzt. Der Ring wird nie entfernt.

## 9. Bewegung
- Dauer 180 ms, Kurve `cubic-bezier(.2,.7,.2,1)`.
- Bewegung nur als Antwort auf eine Handlung (öffnen, bestätigen, wechseln).
- Bei `prefers-reduced-motion: reduce` werden alle Animationen und Übergänge auf nahezu null gesetzt.

## 10. Icons
- Linien-Icons, 2 px Strichstärke, `currentColor`, Größen 18, 20, 22 oder 24 px.
- Quelle: die gemeinsame Icon-Sammlung in `dash.js` (`IC`). Dort ergänzen, nicht als Emoji oder Textzeichen einfügen.
- Emojis sind als Oberflächen-Icons nicht erlaubt.

## 11. Breakpoints
| Bereich | Breite | Layout |
|---|---|---|
| Telefon | bis 760 px | Eine Spalte, untere Navigation, dekorative Elemente aus |
| Tablet | 761 bis 1100 px | Zwei Spalten, Seitenleiste |
| Desktop | ab 1101 px | Seitenleiste fest, bis 1280 px Inhaltsbreite |

## 12. Karten und Listen
Ein Radius je Ebene (Karte 18 px). Listenzeilen mit 1 px Trennlinie, kein Schatten pro Zeile. Hover nur, wo die Zeile anklickbar ist.

## 13. Leer- und Ladezustände
Eine ruhige Karte mit kurzem Satz und einer klaren Handlung. Keine erfundenen Zahlen.

## Entscheidungen zu Vorschlägen des Design-Tools
- **Verworfen:** Indigo als Hauptfarbe, Claymorphism (verspielt, für Kinder), Comic-Schrift. Begründung: Marke und Zielgruppe.
- **Übernommen:** Kontrast 4,5:1, sichtbarer Fokus, 44 px Touch-Ziele, keine Emojis als Icons, reduzierte Bewegung, Prüfung bei 375, 768, 1024 und 1440 px.
