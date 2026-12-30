# Wortschatz: Qualitätsbericht

Werkzeug: `python3 tests/vocab-quality/validate.py` (nur lesend). Mit `--json pfad` wird ein Bericht geschrieben.

## Geprüft
| Prüfung | Typ | Ergebnis |
|---|---|---|
| Fehlende Übersetzung, Erklärung, Beispiel, Beispiel-Übersetzung, Wortart, CEFR, Thema | Fehler | 0 |
| Ungültige CEFR-Stufe (erlaubt: A1–C1) | Fehler | 0 |
| Doppelte IDs | Fehler | 0 |
| Doppelte Lemma+Thema ohne Unterschied | Fehler | 0 |
| Substantiv ohne der/die/das | Fehler | 0 |
| Nicht-Substantiv mit Artikel | Fehler | 0 |
| Lemma beginnt nicht mit dem Artikel | Fehler | 0 |
| Unbekannte Thema-Referenz | Fehler | 0 |
| Ungültige Zeichen (nach Ergänzung von ₂ und typografischen Anführungszeichen) | Fehler | 0 |
| Schablonentext in Erklärung oder Beispiel | Warnung | 571 |
| Substantiv ohne Plural (zu prüfen) | Warnung | siehe Summe |
| Verb ohne Stammformen | Warnung | 65 |
| Beispiel enthält das Stichwort nicht | Warnung | 3 |
| Lemma in einem Thema mehrfach (dokumentiert) | Warnung | 1 (die Unterkunft) |

**Gesamt: 0 Fehler, 1049 Warnungen.**

## Fehler, die der Test gefunden und behoben hat
- Erklärung und Beispielsatz waren bei den 35 kuratierten Einträgen **vertauscht**. Behoben, der Test prüft das über den Inhalt.
- Zeichen `₂` (CO₂) und typografische Anführungszeichen fehlten in der Zeichenliste. Ergänzt, weil sie korrekt sind.

## Dublette „die Unterkunft“ (reisen)
- Zeilen `reisen-003` und `reisen-024`.
- Unterschied: Synonym („die Übernachtungsmöglichkeit“ gegenüber „die Bleibe“) und Wortfamilie („unterkommen“ gegenüber leer).
- **Entscheidung:** beide behalten, wie in `DATA_NOTES.md`. Die Redaktion soll entscheiden, ob eine Zeile entfällt.

## Was der Test nicht leisten kann
- Er prüft Form und Konsistenz, nicht die Richtigkeit der Bedeutung oder des Deutschen. Das bleibt Aufgabe eines muttersprachlichen Redakteurs.
- Plurale können nur als „zu prüfen“ markiert werden, weil die Daten sie nicht enthalten.

## Stand der kuratierten Einträge
- 35 Einträge (Gesellschaft): Form geprüft, Bedeutung von mir geprüft, **nicht** von einem Muttersprachler.
