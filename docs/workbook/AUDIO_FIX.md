# Hörübungen: Ursache und Korrektur (Sprachausgabe)

## Ursache (was ohne Korrektur passierte)

1. **Stimmen waren beim ersten Klick oft noch nicht geladen.** `speechSynthesis.getVoices()` liefert in Chrome und
   Safari beim ersten Aufruf eine leere Liste; die Stimmen kommen später mit dem Ereignis `voiceschanged`. Die alte
   Prüfung fragte sofort und meldete dann „keine deutsche Stimme“, obwohl eine installiert war.
2. **Kein Status aus den Browser-Ereignissen.** Die Ausgabe wurde gestartet, aber nie überprüft. Weder „läuft“ noch
   „fertig“ wurde angezeigt, und Fehler des Browsers blieben unsichtbar. Der Nutzer sah nur Stille.
3. **Safari kann pausiert sein.** Ohne `speechSynthesis.resume()` passiert dann nichts.
4. **Nicht unterstützte Browser** wurden nicht erkannt: `'speechSynthesis' in window` ist auch dann wahr, wenn der Wert
   `undefined` ist.

## Korrektur (nur `frontend/build/workbook.js`)

- Stimmen werden vorbereitet und bei `voiceschanged` nachgeladen. Eine deutsche Stimme (de-DE, sonst de-*) wird gewählt.
- Die Ausgabe startet **direkt im Klick**, also innerhalb der Nutzergeste. Vorher wird `resume()` aufgerufen.
- Der Status kommt nur aus den Ereignissen des Browsers: `start` → „Audio läuft…“, `end` → „Erneut abspielen“,
  `error` → Fehlermeldung mit Grund.
- Keine deutsche Stimme (bei bekannter Stimmenliste): **keine** Ausgabe, verständliche Meldung, Text wird gezeigt.
  Kein falscher Erfolg.
- Startet der Browser gar nicht: nach 3 Sekunden eine Meldung („startet nicht“), nie „läuft“.
- Nicht unterstützt (kein Wert, Ausnahme beim Aufruf): Meldung und Text.
- Der Text bleibt immer verfügbar („Text anzeigen“), auch bei Fehlern.
- Die Hörtexte sind eigene Texte (`wb_l1.js`). Keine geschützten Audios.

Wiedergabe-Taste: „▶ Audio abspielen“ → „Audio läuft…“ (deaktiviert) → „↻ Erneut abspielen“. Bei Fehlern: „▶ Erneut versuchen“.

## Tests

| Prüfung | Ergebnis |
|---|---|
| Sprachausgabe, 6 Szenarien × 2 Profile (Desktop, Touch-Android-Profil) | **32 von 32** bestanden |
| A: deutsche Stimme vorhanden: spricht mit de-DE, Start innerhalb des Klicks, läuft, fertig, erneut abspielen | bestanden |
| B: Stimmen laden später (`voiceschanged`): erster Klick nutzt die deutsche Stimme | bestanden |
| C: Stimmen geladen, keine deutsche: klare Meldung, kein „läuft“/„fertig“, kein Sprechversuch, Text sichtbar | bestanden |
| D: Browser meldet Fehler (`not-allowed`): Meldung mit Grund, Taste „Erneut versuchen“ | bestanden |
| E: Browser startet nicht: nach 3 s Meldung, nie „läuft“ | bestanden |
| F: keine Sprachausgabe im Browser: Meldung „unterstützt keine Sprachausgabe“ | bestanden |
| Lektionsdurchlauf (34), Lernen-Seite (32), Unit-Tests (24), MVP-Module | unverändert bestanden |

Die Szenarien nutzen eine Nachbildung der Sprachausgabe mit derselben Schnittstelle (Chromium-Test ohne Stimmen).

## Nicht geprüft (bitte auf Ihren Geräten testen)

- **iPhone Safari:** echte Stimmen, Stumm-Schalter und Lautstärke, Wiedergabe nach dem Tippen. Die Stimme
  „Deutsch“ muss in den iOS-Einstellungen (Bedienungshilfen → Gesprochene Inhalte → Stimmen) installiert sein.
- **Desktop Safari und Chrome:** echte Stimmen des Betriebssystems.
- Ob Android-WebView (Capacitor) die Stimmen liefert: zurückgestellt, siehe Android-Dokument.

Ohne deutsche Stimme auf dem Gerät gibt es bewusst **keine** Ausgabe mit englischer Stimme: Das wäre eine falsche Aussprache.
