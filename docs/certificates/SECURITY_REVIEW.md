# Sicherheits- und Qualitätsprüfung von PR #56 (Selbstprüfung)

Prüfer: Entwicklungsteam (Selbstprüfung, nicht unabhängig). Eine externe Prüfung vor dem öffentlichen Start bleibt nötig.
Geprüft: Migration `20261231000001_level_certificates.sql`, `frontend/build/certs.js`, `cert_pdf.js`, `lvlcert_logic.js`, `lvl_items.js`.

## Kritische und hohe Befunde (behoben)
| # | Befund | Risiko | Status |
|---|---|---|---|
| 1 | Der Browser schrieb Versuche und Ergebnisse direkt in die Tabellen. Ein Lernender konnte selbst „C1 abgeschlossen“ eintragen. | Zertifikatsfälschung | **Behoben.** Schreibrechte für `authenticated` auf Versuche, Antworten, Zertifikate und Protokoll entzogen. Alle Schreibvorgänge laufen über Funktionen auf dem Server. Test: „student cannot insert a finished attempt“, „cannot rewrite a stored result“, „cannot insert a certificate“. |
| 2 | Die Antwortschlüssel standen im ausgelieferten Browser-Code (`LVL_BANK` mit `a`). | Jeder konnte die Lösungen lesen. | **Behoben.** Die Schlüssel liegen nur in `level_assessment_items` (Zugriff gesperrt). `lvl_items.js` wird ohne Antworten erzeugt. Browser-Test prüft, dass kein Antwortfeld ausgeliefert wird. |
| 3 | Das Ergebnis wurde vom Client gespeichert. Die Ausstellung prüfte ein Feld (`aiUnverified`) im Ergebnis, das der Client setzen konnte. | Ausstellung auf Basis gefälschter Daten | **Behoben.** Ergebnis wird nur auf dem Server berechnet (`level_finalize_attempt`). Die Ausstellung liest die Prüfung aus den Antworten, nicht aus dem Ergebnis. |
| 4 | Die Auswertungsfunktion brach bei jeder Einstufung mit einem Namenskonflikt ab (`status`). | Keine Ergebnisse, keine Zertifikate | **Behoben.** Gefunden durch die Datenbankprüfung, umbenannt. |
| 5 | Schreib- und Sprechbewertungen kamen vom Client. Ein Client konnte 5 von 5 eintragen, ohne die KI aufzurufen. | Gefälschte KI-Punkte | **Teilweise behoben.** Gespeichert werden Text und Punkte, markiert als ungeprüft. Ausstellung ist blockiert, bis ein Administrator den Text geprüft und bestätigt hat (`admin_confirm_ai_review`, protokolliert). Restrisiko siehe unten. |
| 6 | Doppeltippen konnte dieselbe Antwort doppelt senden. | Falsche Auswertung | **Behoben.** Antworten sind während eines laufenden Aufrufs gesperrt. |
| 7 | Startknopf blieb für echte Nutzer deaktiviert (Attribut `disabled="false"`). | Einstufung nicht startbar | **Behoben.** Zustand wird als Eigenschaft gesetzt. Browser-Test läuft jetzt durch. |
| 8 | Auswahl von Antworten ohne Grenze (0 bis 9), obwohl jede Aufgabe vier Optionen hat. | Ungültige Eingaben | **Behoben.** Nur 0 bis 3 zulässig. Test „choice outside the four options refused“. |
| 9 | Zu kurze oder überlange Texte, Punkte außerhalb 0 bis 5. | Ungültige Eingaben | **Behoben.** Serverprüfung. Tests bestehen. |

## Mittlere und niedrige Befunde
| # | Befund | Status |
|---|---|---|
| 10 | `is_admin()` wird von bestehenden Migrationen genutzt, ist aber im Repository nicht definiert. Die lokale Prüfung verwendet eine Ersatzdefinition. | **Offen, vor Anwendung prüfen.** Die echte Definition in der Produktion muss gelesen und bestätigt werden. Die Migration darf nur angewendet werden, wenn `is_admin()` die Rolle `admin` / `super_admin` aus `profiles.role` liest. |
| 11 | Die Stufenlogik ist doppelt implementiert (JavaScript und SQL). Abweichungen wären unbemerkt. | **Teilweise geprüft.** Ein gemeinsames Szenario (korrekte Antworten, schwache KI-Punkte) ergibt in beiden Welten „kein Niveau“. Weitere Szenarien sind offen (siehe unten). |
| 12 | `level_submit_answer` gibt `correct` zurück. Wer viele Versuche macht, kann die Lösungen herausfinden. | **Restrisiko.** Versuche sind nur nacheinander möglich und werden protokolliert. Vorschlag: Serverantwort ohne `correct`, Stufenwechsel auf dem Server. |
| 13 | Die Prüfseite nennt keinen Namen. Ein gefälschtes PDF mit anderem Namen, aber gültiger Nummer, würde als gültig erscheinen. | **Produktentscheidung offen.** Vorschlag: Initialen des Namens auf der Prüfseite anzeigen (Datenschutzabwägung). |
| 14 | `verify_certificate` ist öffentlich und ohne Begrenzung. Die Codes haben 64 Bit Entropie, Aufzählung ist praktisch ausgeschlossen, Missbrauch durch viele Anfragen aber möglich. | **Offen.** Begrenzung am API-Gateway einrichten. |
| 15 | Hörtexte müssen zum Vorlesen im Browser liegen. Sie sind im Quelltext lesbar. | **Restrisiko.** Akzeptiert für den Start. Vorschlag: Vorlesen auf dem Server oder Aufgabenrotation. |
| 16 | PDF: Ein sehr langer Name oder Kurstitel wird abgeschnitten (Namensgröße bis 20 pt, Text max. drei Zeilen). | **Offen.** Vor Ausgabe Länge begrenzen oder Eingabe prüfen. |
| 17 | Die Migration legt Schema `extensions` an und ändert keine bestehenden Tabellen. | Geprüft. Additiv. |

## Tests (Stand dieses Commits)
- Unit (Node): 35 von 35 bestanden.
- Server (lokales Postgres 16, echte Rolle `authenticated` und `anon`): 45 Einzelprüfungen bestanden. Abgedeckt: Fälschung, Zugriffsrechte, Ausstellungsregeln, Duplikate, Widerruf und Neuausstellung, anonyme Prüfung, Protokoll, Paritätsfall.
- Browser (Chromium, simulierte Sitzung, Serverantworten mit denselben Schlüsseln): Ablauf 11 von 11, Sprechen und Hören 7 von 7, Prüfseite und Zugriffsschutz 15 von 15.

## Nicht getestet
- Echte Mikrofon-Aufnahme und Spracherkennung auf iPhone und Android (in dieser Umgebung nicht möglich).
- Sprachausgabe mit echter deutscher Stimme (nur über Stellvertreter getestet).
- Angemeldeter Ablauf mit echten Konten in der Produktion (bewusst nicht durchgeführt).
- Druck mit CMYK-Umwandlung.
- Externe Sicherheitsprüfung.

## Empfehlung vor Anwendung in der Produktion
1. `is_admin()` in der Produktion lesen und bestätigen (Befund 10).
2. Serverfunktion für Schreib- und Sprechbewertung (ersetzt Client-Punkte, Befund 5).
3. Entscheidung zu Namensanzeige auf der Prüfseite (Befund 13).
4. Externe Prüfung der Migration und der Funktionen.

## Stand nach Priorität 1 (Finalisierung)
| Befund | Status |
|---|---|
| Schreib- und Sprechpunkte vom Client (5) | **Behoben.** Bewertung über die Edge Function `supabase/functions/level-score` (nicht deployt). Sie liest den Nutzer aus dem JWT, lässt die Aufgabe vom Server bestätigen (`level_describe_ai_task`) und speichert nur über `level_store_ai_scores`, das ausschließlich der Service-Role offensteht. Der Client sendet nur Versuch, Aufgabe und Text. Test: Browser-Prüfung „sends only attempt, item and text“, Datenbank-Prüfung „student cannot call the service-only score store“. |
| Antwortschlüssel durch wiederholte Versuche oder API-Antworten (12) | **Behoben.** Der Server wählt jede Aufgabe; der Browser erhält nur die aktuelle Aufgabe ohne Lösung. `level_submit_answer` liefert nur `{ok}`. Die Staircase läuft auf dem Server. Der Hörtext erscheint nur bei der aktuellen Hörstufe. Die Antwortoptionen sind 0 bis 3. Versuchsgrenzen: 24 Stunden Abstand nach einer Einstufung, höchstens drei Einstufungen in 30 Tagen. Tageslimit für KI-Bewertungen: 60. Tests: Cooldown, Versuchsgrenze, Quota, „payload never carries an answer key“. |
| Kursübung A1-g2 im Kursmaterial mit Lösung | **Neu gefunden und behoben.** Die Aufgabe „Er ___ aus Berlin“ mit denselben Optionen stand im bestehenden Kurs. Ersetzt durch „Wir ___ aus Deutschland“. Prüfung: keine Überschneidung zwischen Bank und ausgeliefertem Code. |
| `is_admin()` (10) | **Geprüft, lesend.** Produktionsdefinition dokumentiert in `IS_ADMIN_REVIEW.md`. Kompatibel. Keine Namenskollisionen. Keine Produktionsänderung. |
| `ai_unverified` Standard „true“ (neu) | **Behoben.** Die Bestätigung hätte alle 45 Antworten erfasst. Standard ist jetzt „false“, nur Schreib- und Sprechantworten werden markiert. |
| Namenskonflikt `status` in der Auswertung (neu) | **Behoben** (Datenbank-Prüfung). |

## Offen nach Priorität 1
- Edge Function ist nicht ausgeführt: Deno ist hier nicht verfügbar. Nur die reinen Regeln (`rubric.ts`) sind geprüft. Ein Lauf mit echtem Anthropic-Schlüssel und Deployment braucht Ihre Freigabe.
- Die Datenbank-Migration ist nicht in der Produktion angewendet.
- Namensanzeige auf der Prüfseite (Befund 13): Auf der öffentlichen Seite stehen jetzt Initialen. Der vollständige Name bleibt auf dem PDF, und ein gefälschtes PDF kann weiterhin einen anderen Namen zeigen. Das ist eine Produktentscheidung.
- Sprechen und Hören auf echten Geräten (iPhone, Android) sind nicht geprüft.
- Ein Restrisiko bleibt: Ein Lernender kann sich mit vielen Versuchen über mehrere Tage an die Lösungen herantasten, auch wenn keine Antwort einzeln bestätigt wird. Die Grenzen bremsen das, beseitigen es aber nicht.
