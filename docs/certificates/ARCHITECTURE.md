# Zertifikate und Einstufung: Architektur

## Bausteine
| Baustein | Ort | Zweck |
|---|---|---|
| Bewertungslogik | `frontend/build/lvlcert_logic.js` | Eine einzige Quelle für Stufen, Nachweise und Schwellen. Ohne DOM, testbar. |
| Einstufung (Oberfläche) | `frontend/build/certs.js` | Startseite, adaptiver Ablauf, Fortschritt, Ergebnis, Speicherung |
| PDF und QR | `frontend/build/cert_pdf.js` | Premium-Zertifikat im Browser, lädt die Bibliotheken nur beim Download |
| Bibliotheken | `frontend/build/vendor/` | pdf-lib, fontkit, qrcode-generator, DejaVu Sans (Lizenzen liegen bei) |
| Datenbank | `supabase/migrations/20261231000001_level_certificates.sql` | Versuche, Antworten, Zertifikate, Vorlagen, Protokoll, Funktionen, RLS |
| KI-Bewertung | bestehende Funktion `ai`, Modus `exam_write` (`examFeedback`) | Schreiben. Sprechen ist noch nicht angebunden (siehe AI_INFRA.md) |
| Prüfung | Funktion `verify_certificate` (öffentlich) | Gültig, widerrufen, nicht gefunden. Ohne Name. |

## Datenfluss einer Einstufung
1. Startniveau wählen (nur ein Ausgangspunkt).
2. Adaptive Aufgaben: richtige Antwort eine Stufe höher, falsche eine tiefer.
3. Schreiben wird von der KI bewertet (Kriterien 0 bis 5). Ohne Anmeldung nicht bewertet.
4. Hören und Sprechen sind noch nicht aktiv und werden nicht gewertet. Dadurch bleibt die Einstufung unvollständig.
5. `lvlScore` ermittelt Status, Diagnose und zertifizierbares Niveau.
6. Versuch und Antworten werden gespeichert (nur der eigene Nutzer, per RLS).

## Ausstellung
- Nur durch Administratoren über `admin_issue_level_certificate`.
- Die Funktion prüft: Versuch vorhanden, Status vollständig, Niveau nicht höher als das zertifizierbare Niveau, Name vorhanden, keine doppelte gültige Urkunde.
- Jede Entscheidung (auch Ablehnung) landet im Protokoll. Die Funktion wirft deshalb keinen Fehler für Ablehnungen, damit der Eintrag nicht zurückgerollt wird.

## Widerruf
- `admin_revoke_certificate` setzt den Status auf „widerrufen“ mit Grund. Die Zeile bleibt erhalten. Protokollierung.

## Prüfung und Verteilung
- Jedes Zertifikat hat eine zufällige Prüfnummer (16 Zeichen) und einen QR-Code, der auf `#verify/<Code>` zeigt.
- Die Prüfseite ruft `verify_certificate` auf. Anonyme Nutzer haben keinen Tabellenzugriff.
- Teilen: Der Prüflink wird in „Meine Zertifikate“ kopiert.

## Sicherheit
- Clients können `certificates` nicht direkt schreiben (kein Insert-, Update- oder Delete-Recht über RLS).
- Doppelte gültige Urkunden verhindern eindeutige Indizes je Nutzer und Stufe.
- Der Admin-Schutz liegt in der Datenbank (`is_admin()`), nicht im Browser.
