# Produktionsreife: Zertifikate und Einstufung (Phase 3, Audit)

**Stand:** Branch `claude/certificates-assessment`, PR #56 (offen, ungemergt).
**Nicht geschehen:** keine Produktionsmigration, kein Deployment, kein Merge, keine Änderung an echten Schülerdaten.
**Ergebnis:** Die Logik ist auf dem Staging-Stack vollständig geprüft. Der Produktionsstart ist **nicht freigegeben**, bis
die Voraussetzungen unten erfüllt und von Ihnen freigegeben sind.

## 1. Was in dieser Umgebung geprüft werden konnte, und was nicht
| Prüfbereich | Geprüft | Nicht geprüft (Grund) |
|---|---|---|
| Edge Function `level-score` | echte Ausführung mit **Deno 2**, Typprüfung, 33 HTTP-Prüfungen | echter Anthropic-Aufruf (api.anthropic.com nicht erreichbar); Deployment auf Supabase |
| Datenbank | echtes **Postgres 16**: Migration, Seed, Rollen `anon`/`authenticated`/`service_role`, RLS, Rechte, 55 Prüfungen | produktive Instanz (bewusst nicht berührt) |
| API-Schicht | Ersatz-Gateway: JWT-Prüfung, Rollenwechsel pro Anfrage, RPC, Tabellenlesen | echtes PostgREST und GoTrue (nicht ladbar) |
| Browser-Ablauf | Einstufung, Bewertung, Ausstellung, Widerruf, PDF, QR-Dekodierung, Prüfseite (49 Prüfungen) | Geräte mit echter Spracherkennung und Gerätestimme |
| Mobile QA | Browser-Emulation (iPhone-Viewport, Chromium), Reduced Motion | **echte iOS- und Android-Geräte** (kein Gerät verbunden) |

## 2. Testergebnisse (letzter Lauf dieses Stands)
| Suite | Ergebnis |
|---|---|
| Regeln der Edge Function (Node) | 3 / 3 |
| Unit (Frontend, Stufenlogik) | 35 / 35 |
| Deno-Typprüfung `index.ts`, `rubric.ts` | bestanden |
| Datenbank-Suite (echtes Postgres) | 55 Prüfungen bestanden |
| Edge Function HTTP (Deno, Ersatz-Gateway, Ersatz-Anthropic) | 33 / 33 |
| End-to-End im Browser (vollständiger Weg, sieben Typen) | **49 / 49** |
| Browser: Ablauf mit Stand-in-Server | 10 / 10 |
| Browser: Sprechen und Hören | 7 / 7 |
| Browser: Prüfseite (Gültig, Widerrufen, unbekannt, Telefon) | 16 / 16 |
| Browser: digitales Erlebnis (alle sieben Typen, Zoom, Teilen, PDF, Reduced Motion) | 29 / 29 |

### Was die End-to-End-Prüfung im Einzelnen belegt
- Schülerin führt die Einstufung im Browser vollständig durch. Die Bewertung von Schreiben und Sprechen läuft über die Edge Function. Der Browser sendet nur Versuch, Aufgabe und Text.
- Ergebnis wird auf dem Server berechnet: Niveau C1 zertifizierbar.
- Administrator bestätigt die zehn gespeicherten Schreib- und Sprechantworten und stellt A1, A2, B1, B2 und C1 über die Verwaltungsseite aus.
- Doppeltes C1 wird vom Server abgelehnt. Widerruf mit Grund ist gespeichert und im Protokoll.
- Die Schülerin sieht sechs Zertifikate in der Galerie: fünf Stufen, Kursabschluss, Leistungsnachweis. Das widerrufene A2 ist gekennzeichnet.
- Sechs gültige PDFs werden heruntergeladen, jedes ist eine einseitige PDF. Das widerrufene A2 lässt sich nicht herunterladen.
- Der QR-Code auf jedem PDF dekodiert zu seinem Prüflink. Die Prüfseite zeigt Gültigkeit und Initialen, keinen vollen Namen.
- Eine andere Schülerin sieht keine Zertifikate dieser Person. Eine Schülerin kann nicht widerrufen (403).
- Ein Prüflink, der bei geöffneter, angemeldeter App als Hash-Wechsel ankommt, zeigt die Prüfseite.

## 3. Fehler, die diese Prüfung gefunden und behoben hat
| Schwere | Fehler | Behebung | Nachweis |
|---|---|---|---|
| hoch | Verwaltungsseite konnte Zertifikate nicht anzeigen, also auch nicht widerrufen. Ursache: Funktion `certStatusLabel` beim Aufräumen entfernt. | Funktion wieder definiert, Fehler wird jetzt in der Konsole protokolliert statt verschluckt. | E2E: Widerruf gespeichert, im Protokoll |
| hoch | Prüflink in einer bereits geöffneten App (Hash-Wechsel) öffnete nichts. | Hash-Listener in `shell.js`, Start-Navigation lässt den Prüflink unangetastet. | E2E: Hash-Wechsel zeigt „Gültig“ |
| hoch | Die Edge Function speicherte bei einem Fehler still nichts und meldete nur „not_stored“. | Datenbankgrund wird nur serverseitig protokolliert, nie an den Browser. | Protokoll |
| mittel | Timeout des KI-Aufrufs wurde als allgemeiner Fehler gemeldet (502). | Typprüfung des SDK-Fehlers, Antwort 504 `ai_timeout`. | Edge: 504 |
| mittel | Kursübung A1-g2 stand mit Lösung im Kursmaterial. | Ersetzt. | Überschneidungsprüfung |
| mittel | Versuche mit einem Fehler im Schreibfeld wurden nicht sauber abgefangen. | Fehlerklassen 429, 502, 422 getrennt. | Edge HTTP-Suite |
| gering | Bestätigung der KI-Antworten erfasste alle 45 Antworten, nicht nur die zehn. | Standardwert der Markierung auf „ungeprüft = falsch“ gesetzt. | DB-Suite |
| Testfehler | Testdaten ohne E-Mail-Adresse ließen den Start abbrechen. | Testfixture korrigiert. Im echten Betrieb liefert die Anmeldung immer eine E-Mail. | — |

## 4. Sicherheitsprüfung (Phase 3)
- **RLS:** Schülerinnen sehen nur eigene Versuche, Antworten, Zertifikate. Antwortschlüssel sind über die Schnittstelle nicht erreichbar (404 bzw. keine Rechte). Protokoll nur für Administratoren.
- **Administratoren:** Nicht-Administratoren können nicht ausstellen, widerrufen oder Prüfungen bestätigen (Datenbank und Schnittstelle). Die Produktionsdefinition von `is_admin()` ist gelesen und dokumentiert (`IS_ADMIN_REVIEW.md`).
- **Widerruf:** Grund ist Pflicht, Widerruf ist protokolliert, widerrufene Zertifikate sind bei der Prüfung als widerrufen erkennbar und lassen sich nicht herunterladen. Neuausstellung nach Widerruf ist möglich (nur ein gültiges Zertifikat je Niveau).
- **Manipulationsschutz:** Ein Client kann weder Antworten, Punkte, Ergebnisse noch Zertifikate schreiben (Datenbank verweigert). Punkte werden auf 0 bis 5 begrenzt. Der Browser sendet nie einen Punktwert.
- **Rate Limits:** 24 Stunden nach einer abgeschlossenen Einstufung, höchstens drei Einstufungen in 30 Tagen, 60 KI-Bewertungen pro Nutzer und Tag (Datenbank und Funktion geprüft).
- **KI-Bewertung:** Anbieter-Schlüssel nur auf dem Server (Browser-Bundle geprüft: kein Schlüssel, kein Dienstschlüssel). Zeitlimit 25 Sekunden, ein Wiederholungsversuch. Rate-Limit, Serverfehler, ungültiges JSON und Ablehnung werden jeweils getrennt beantwortet.
- **Öffentliche Prüfung:** ohne Anmeldung, zeigt nur Status, Nummer, Art, Niveau, Datum, Aussteller und Initialen. Unbekannter Code liefert „nicht gefunden“. Anonyme Nutzer haben keinen Tabellenzugriff.

## 5. Offene Risiken (nicht behoben)
1. **Echter Anthropic-Aufruf ungeprüft.** Der Vertrag (Modellname, Schema-Format, Antwortstruktur) ist nur gegen den Ersatz geprüft. Ein echter Lauf mit gültigem Schlüssel ist nötig.
2. **Edge Function nie auf Supabase deployt.** Umgebungsvariablen, Laufzeitversion und Gateway-Verhalten können abweichen.
3. **Echte Dienste nicht geprüft.** PostgREST und GoTrue sind ersetzt. Insbesondere Filtersyntax, Fehlerformate und JWT-Details können abweichen.
4. **Geräte nicht geprüft.** Kein iOS- oder Android-Gerät. Animationen, Zoom, Teilen, Spracherkennung und Gerätestimme sind nur emuliert.
5. **Prüfseite zeigt nur Initialen.** Ein gefälschtes PDF mit anderem Namen, aber gültiger Nummer, würde als gültig erscheinen. Entscheidung nötig: Namen zeigen oder nicht.
6. **Öffentliche Prüfseite ohne Begrenzung.** Keine Rate-Begrenzung in dieser Umgebung. Muss am API-Gateway eingerichtet werden.
7. **KI-Punkte können manipuliert werden.** Ein Lernender kann im Text Anweisungen an die Bewertung schreiben (Prompt-Injection). Begrenzt durch die Bestätigung eines Administrators, nicht technisch verhindert.
8. **Fehlgeschlagene KI-Aufrufe verbrauchen Tageskontingent.** Die Zählung erfolgt vor dem Aufruf. Der Lernende verliert so bei einem Anbieterfehler eine von 60 Bewertungen.
9. **Kursabschluss und Leistungsnachweis können nicht ausgestellt werden.** Es gibt keine Funktion dafür. In der Prüfung wurden sie als Datenfixtur eingefügt. Das ist ein Produktlücke.
10. **Hörverständnis über Gerätestimme.** Klang und Verständlichkeit variieren stark. Die Aufgaben sind nicht für eine Prüfung mit Gewicht validiert.
11. **Schwellen nicht validiert.** Siehe `THRESHOLDS.md`. Keine offizielle Anerkennung.
12. **Restrisiko Schlüsselableitung.** Über viele Versuche (ein Versuch pro 24 Stunden, drei pro 30 Tage) lassen sich die Lösungen nicht direkt ablesen, aber über Wochen einschränken. Begrenzt, nicht ausgeschlossen.
13. **Designfreiflächen bei Kurs und Leistungsnachweis** wurden durch einen Trennstrich ergänzt. Eine echte Designabnahme durch Ihr Team steht noch aus.

## 6. Voraussetzungen für einen sicheren Produktionsstart
Alle Punkte sind erforderlich. Jeder braucht Ihre ausdrückliche Freigabe.

1. **Echter Anthropic-Lauf** auf einer Testkopie des Supabase-Projekts (Branch oder eigenes Testprojekt), mit einem eigenen Schlüssel, der nur als Supabase-Geheimnis gespeichert wird. Ergebnis dokumentieren.
2. **Migration auf einer Testkopie anwenden**, nicht auf der Produktion. Danach die Datenbank-Suite gegen die Testkopie laufen lassen.
3. **`is_admin()` auf der Testkopie prüfen**, nicht nur die Definition lesen. Der Test muss mit echtem Administrator-Konto laufen.
4. **Edge Function deployen** (auf Testkopie zuerst) und die 33 HTTP-Prüfungen gegen die echte Umgebung wiederholen.
5. **Entscheidung zur Namensanzeige** auf der Prüfseite (Risiko 5).
6. **Rate-Begrenzung für die öffentliche Prüfung** am Gateway einrichten (Risiko 6).
7. **Echte Geräte prüfen:** mindestens ein iPhone (Safari) und ein Android-Gerät (Chrome) mit Animationen, Zoom, QR-Scan, PDF-Download, Teilen, Spracherkennung und Gerätestimme.
8. **Designabnahme** der sieben Zertifikate durch Ihr Team, einschließlich Kurs- und Leistungsnachweis.
9. **Entscheidung zu Kurs- und Leistungsnachweis**: ausstellen (dafür fehlt die Funktion) oder aus dem Produktstart streichen.
10. **Rechtsprüfung** (siehe `LEGAL_AND_TRUST.md`) und Festlegung der Schwellen (siehe `THRESHOLDS.md`).
11. **Backup-Plan** nach `RUNBOOK.md` vor jeder Produktionsänderung, mit Ihrer Freigabe.
12. **Externe Sicherheitsprüfung** der Migration und der Funktionen.

## 7. Reproduzierbarkeit
Alles unter `tests/staging/` (siehe `README.md` dort). Die Staging-Datenbank ist lokal, nur synthetische Konten, keine
Verbindung zum Produktionsprojekt.

## 8. Belege
- Screenshots: `docs/certificates/staging/` (Galerie, Detailansicht, Telefon, Prüfseite gültig und widerrufen, alle sieben PDFs).
- PDF-Beispiele: Kontaktblatt `all_seven_pdfs_final.png`. Die PDFs selbst liegen in `tests/staging/.build/` (nicht im Repository).
