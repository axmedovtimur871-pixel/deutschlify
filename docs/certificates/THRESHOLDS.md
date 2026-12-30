# Bewertungsschwellen (Vorschlag, dk-level-v1)

**Status: Vorschlag des Plattform-Teams. Nicht validiert. Keine offizielle Anerkennung.**
Die Werte stehen konfigurierbar in `frontend/build/lvlcert_logic.js` (`LVL_CONFIG`). Jede Änderung braucht eine
Versionsnummer und eine Begründung in diesem Dokument.

| Regel | Wert | Begründung |
|---|---|---|
| Items je Stufe für Zertifizierung | mindestens 6 | Sechs Aufgaben sind das Minimum, um Zufallstreffer deutlich zu begrenzen. Kein statistischer Nachweis. |
| Genauigkeit auf der Stufe (objektiv) | mindestens 70 % | Üblicher Schwellwert für Kompetenzmessung. Muss mit echten Daten geprüft werden. |
| Genauigkeit je Fertigkeit auf der Stufe | mindestens 60 % | Verhindert, dass eine starke Fertigkeit eine schwache verdeckt. |
| Nachweis je Fertigkeit auf der Stufe | mindestens 1 Aufgabe | Jede Fertigkeit muss auf der Stufe selbst geprüft sein, nicht nur auf niedrigeren Stufen. |
| KI-Bewertung (Schreiben, Sprechen) | Durchschnitt mindestens 3,0 von 5 | Mitte der Skala. Die KI-Bewertung ist eine Schätzung, deshalb kein höherer Schwellwert. |
| Vollständigkeit | alle sechs Fertigkeiten bewertet | Fehlende oder ausstehende Teile machen die Einstufung unvollständig. Kein Zertifikat. |
| Schätzung zur Diagnose | Stufe mit mindestens 50 % | Nur Anzeige. Eine Schätzung stellt nie ein Zertifikat aus. |

## Grundsätze
1. Ein Zertifikat hängt an Nachweisen, nicht an einer Schätzung. Ein B2-Zertifikat entsteht nie allein, weil die KI B2 schätzt.
2. Unvollständig ist nicht bestanden. Fehlende Hör- und Sprechaufgaben führen zu „unvollständig“, nicht zu „nicht bestanden“.
3. Ausstehende Aufgaben (z. B. ohne Audio) werden nicht als falsche Antwort gewertet.
4. Jede Stufe wird nur geprüft, wenn alle niedrigeren Stufen bestanden sind.

## Offene Entscheidungen (geschäftlich und rechtlich, bewusst konfigurierbar)
- Ob und wie die Schwellen mit echten Lernenden validiert werden.
- Ob Zertifikate über die Plattform hinaus gültig sind (z. B. für Arbeitgeber). Dafür ist eine rechtliche Prüfung nötig.
- Wer ausstellt: derzeit ausschließlich ein Administrator (Freigabe und Protokoll).
