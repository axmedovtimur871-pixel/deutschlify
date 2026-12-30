# Zertifikate und Einstufung: Stand

## Fertig und geprüft
- [x] Bewertungslogik mit konfigurierbarer, versionierter Schwelle. 11 Unit-Tests bestanden.
- [x] Datenbank-Migration (additiv, RLS, Duplikatschutz, Audit, Admin-Funktionen, öffentliche Prüfung). Lokale Prüfung bestanden: Ausstellung, Ablehnungen, Duplikat, Widerruf, Prüfung, RLS.
- [x] PDF-Zertifikat im Premium-Design mit Logo, Nummer, Name, Niveau, Datum, Aussteller, Hinweis und QR-Code. Sichtgeprüft.
- [x] Öffentliche Prüfseite (`#verify/<Code>`): gültig, widerrufen, nicht gefunden, ohne Name. Browser-geprüft.
- [x] Einstufung mit adaptivem Ablauf, Fortschritt, Antwortkarten und Ergebnis. Browser-geprüft (26 Prüfungen).
- [x] Admin-Bereich für Ausstellung, Widerruf, Protokoll und Zahlen. Ohne Anmeldung nur Zugriffsmeldung geprüft.

## Nicht fertig
- [ ] Sprechen: Mikrofon und Transkription nicht getestet. Ohne Freigabe bleibt die Einstufung unvollständig.
- [ ] Hören: keine lizenzierten oder eigenen Audioinhalte. Ohne Audio kein vollständiges Ergebnis.
- [ ] Angemeldeter Ablauf mit echten Daten: Schreiben mit der KI-Bewertung, Speichern, Meine Zertifikate, Admin-Ausstellung. Nur mit Testkonto möglich.
- [ ] Kursabschluss- und Leistungszertifikate: Vorlagen liegen in der Datenbank, Auslösung fehlt.
- [ ] Produktion: unverändert. Migration nicht angewendet.
- [ ] Rechtsprüfung und Festlegung der Schwellen (siehe LEGAL_AND_TRUST.md, THRESHOLDS.md).

## Entscheidungen, die ich getroffen habe
- Ausstellung nur durch Administratoren, mit Protokoll. Die automatische Ausstellung nach einer Einstufung wäre erst mit serverseitiger Bewertung sicher.
- Die öffentliche Prüfung zeigt keinen Namen.
- Ablehnungen werden protokolliert und werfen keinen Fehler (sonst würde der Protokolleintrag zurückgerollt).
- Lizenzfreie, eingebettete Bibliotheken statt externer CDN-Abhängigkeit.
- Schreiben nutzt die bestehende KI-Funktion, keine neue.
