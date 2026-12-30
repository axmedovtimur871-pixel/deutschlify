# Sprechen und Hören: Architektur (Phase 2)

## Grundsatz
Nichts wird ohne Berechtigung gewertet. Was auf einem Gerät fehlt, bleibt unbewertet und macht die Einstufung unvollständig.
Kein Zertifikat entsteht aus einer Schätzung.

## Hören (umgesetzt, Browser-Stimme)
- Fünf Hörverständnis-Aufgaben (A1 bis C1) in `supabase/seed/data/level_items.json`. Die Antwortschlüssel bleiben auf dem Server.
- Der Text wird mit der Sprachausgabe des Geräts vorgelesen (`speechSynthesis`, Sprache `de-DE`). Keine Audiodatei, daher keine Lizenzfrage.
- Fehlt eine deutsche Stimme, wird die Aufgabe nicht gewertet. Der Hörtext wird nie angezeigt.
- Nicht geprüft: Klang und Verständlichkeit auf realen Geräten. Die Stimmen unterscheiden sich je nach Gerät stark.

## Sprechen (umgesetzt, Gerätespracherkennung)
- Aufnahme über die Spracherkennung des Browsers (`SpeechRecognition` / `webkitSpeechRecognition`, `de-DE`).
- Das Transkript wird über den bestehenden Modus `exam_speak` der KI-Funktion bewertet (kein neuer Dienst).
- Der Text wird mit den Punkten gespeichert und bleibt bis zur Prüfung durch einen Administrator ungeprüft.
- Ohne Spracherkennung (z. B. manche Browser) wird die Aufgabe nicht gewertet, sondern als nicht verfügbar gekennzeichnet.
- Nicht geprüft: Erkennung auf iPhone und Android, Berechtigungsdialog, Genauigkeit bei Akzenten.

## Zugangsdaten und Dienste
- Keine neuen Schlüssel nötig für Hören (Gerätestimme) und Sprechen (Gerätespracherkennung).
- Bewertung der Texte nutzt die bestehende KI-Funktion und braucht `ANTHROPIC_API_KEY` in Supabase. Ob der Schlüssel in der Produktion gesetzt ist, ist nicht geprüft.
- Ein Dienst mit eigener Aussprachebewertung (z. B. Sprachanalyse) würde einen neuen Schlüssel brauchen. Nicht gebaut.

## Offen
1. Serverseitige Bewertung für Schreiben und Sprechen (Befund 5 im Sicherheitsreview).
2. Geräte-Test auf iPhone und Android mit echter Aufnahme.
3. Entscheidung über Hörtexte auf dem Server (Befund 15).
