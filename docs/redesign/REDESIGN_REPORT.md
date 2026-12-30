# Redesign-Bericht (Branch claude/design-overhaul)

## Was ist fertig (verifiziert)
1. **Designgrundlage in `v2.css`:** Radius-Stufen, Schatten-Stufen, Fokusring, 44-px-Touch-Ziele, globale reduzierte Bewegung, Icon-Größen. Alles als benannte Tokens.
2. **Emojis als Oberflächen-Icons ersetzt:** Preisliste (8 Funktionen), Startseiten-Kacheln (4), Lautsprecher-Knöpfe in den Kursen (2). Die neuen Linien-Icons liegen in der gemeinsamen Sammlung.
3. **Fokus, Bewegung, Touch-Ziele** global geregelt statt punktuell.
4. **Dokumentation:** `DESIGN_AUDIT.md` (gemessene Befunde), `DESIGN_SYSTEM.md` (Regeln und Tokens).

## Prüfungen
- Unit-Tests: 24 von 24.
- Lektion 1: 34 von 34. Lernen: 32 von 32. Player: 30 von 30. MVP-Check: bestanden.
- Wortschatz-Oberfläche (27 Prüfungen): bestanden.
- Startseite Desktop und Telefon, Hell: kein horizontales Scrollen, keine Fehler, keine Emojis mehr sichtbar.
- Preisseite Desktop Hell und Dunkel, Telefon Hell: kein horizontales Scrollen, keine Fehler. Die Feature-Liste selbst nur am Quellcode geprüft (Gäste sehen die Preisseite nicht).

## Was NICHT fertig ist (ehrlich)
Dies ist ein Fundament mit den sichtbaren Korrekturen, kein vollständiger Umbau der Plattform.
- **Lernbereiche** (Grammatik, Lesen, Hören, Schreiben, Sprechen): nur mit Anmeldung sichtbar. Ihre Oberfläche ist nicht neu gestaltet und nicht am echten Inhalt geprüft.
- **Arbeitsbuch, Einstellungen, Lehrer- und Admin-Bereich:** nicht neu gestaltet.
- **40+ weitere Emoji-Stellen** in Statusmeldungen und Verwaltungsoberflächen. Textzeichen wie „✓“ in Meldungen bleiben vorerst.
- **Altkomponenten** mit festen Radien und Farben (sd.css, home.css, lms.css) sind noch nicht auf die Tokens umgestellt.
- **Dunkles Theme:** eigenständig, aber nicht jede Altkomponente angepasst.
- **Angemeldete Ansichten** mit echten Daten: nicht geprüft (kein Testkonto).
- **Kein Deployment.** Die Produktion ist unverändert.

## Nächste Schritte (Priorität)
1. Lernbereiche auf dieselbe Kartensprache umstellen (eine Seite nach der anderen, mit angemeldeter Prüfung).
2. Emoji-Rest in Verwaltungs- und Kursmeldungen durch Icons oder Textmarken ersetzen.
3. Altkomponenten auf die Radius- und Farbtokens umstellen.
4. Angemeldete Prüfung mit einem Testkonto (Ihr Konto oder ein Testzugang).
