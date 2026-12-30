# KI-Infrastruktur: was schon da ist, was Zugangsdaten braucht

## Vorhanden und wiederverwendet
- **Schreiben:** Funktion `ai`, Modus `exam_write`. Liefert Punkte 0 bis 5 für Aufgabe, Grammatik, Wortschatz, Satzbau und Zusammenhang, dazu Kommentare und Korrekturen. Die App ruft sie über `examFeedback` auf.
- Die Funktion braucht die Geheimvariable `ANTHROPIC_API_KEY` in Supabase. **Ob sie in der Produktion gesetzt ist, habe ich nicht geprüft.** Das braucht eine Bestätigung von Ihnen.
- Tägliches Limit je Nutzer (`AI_DAILY_MESSAGES`, Standard 30).

## Sprechen: noch nicht umgesetzt
- Der Modus `exam_speak` existiert. Er erwartet ein Transkript (Spracherkennung im Browser).
- Die Spracherkennung (Mikrofon) ist im Browser nicht getestet. In dieser Umgebung gibt es kein Mikrofon. Ich behaupte deshalb keine Funktion.
- Ausstehend: Aufnahmefreigabe, Test auf iPhone und Android, Prüfung der Berechtigungsabfrage.

## Hören: noch nicht umgesetzt (Inhalte fehlen)
- Die Aufgaben brauchen eigene oder lizenzierte Audioaufnahmen. Die Netzwerk-Neu-Aufnahmen dürfen nicht genutzt werden (Lizenz ungeklärt).
- Die Funktion `tts` existiert, erzeugt aber synthetische Stimmen. Für Hörverstehen ist das nicht ausreichend belegt. Entscheidung nötig.

## Ohne Zugangsdaten nicht möglich
- Eine Bewertung von Sprechen und Hören mit einem anderen Dienst bräuchte einen neuen Schlüssel. Ich habe keinen und frage nicht nach Schlüsseln im Chat.
