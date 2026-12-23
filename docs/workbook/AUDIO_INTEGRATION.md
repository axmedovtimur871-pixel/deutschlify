# Hörübungen: technische Integration der Originalaufnahmen (vorbereitet, nicht freigegeben)

Status: Integration fertig, **keine Audiodatei ausgeliefert**. Nicht deployt. Lizenz: siehe `AUDIO_LIZENZ.md`.

## 1. Was jetzt gilt

- **Keine Sprachausgabe** mehr im Arbeitsbuch (kein SpeechSynthesis, keine KI-Stimme). Die Hörübungen nutzen nur
  den Player mit einer Originaldatei. Der Text bleibt als Text-Fallback verfügbar.
- **Player** (`frontend/build/wb_player.js`): natives `<audio>` mit Abspielen/Pause, Wiederholen (↺),
  Fortschrittsleiste mit Sprung, Zeitanzeige, Endstatus und Fehlermeldung. Keine Autoplay-Wiedergabe.
- **Dateiliste** (`frontend/build/wb_audio_manifest.js`): je Übung ein Eintrag mit `file` und `status`.
  Solange `file` leer ist, wird **keine** Datei angefragt. Die Lektion-1-Hörübungen sind eigene Übungen und
  haben daher `status: no_match` (keine Originalaufnahme zugeordnet).
- Der Test-Ton für die Prüfung liegt nur im Test-Ordner außerhalb des Repos und ist nicht aus dem Archiv.

## 2. Zuordnung Track → Übung

- Die 160 Tracks (Sets `Audio_1` mit 98 und `Audio_2` mit 62 Dateien) haben nur Dateinamen mit Nummern. Eine
  Zuordnung braucht die Track-Angaben auf den Buchseiten. Diese sind Scans; OCR ist nicht installiert.
- Die Lektion-1-Übungen sind eigene Übungen. Eine Zuordnung zu Originaltracks würde voraussetzen, die Übungen
  nach dem Lehrwerk zu gestalten. Das ist ausgeschlossen (keine Nachbildung).
- **Ergebnis: keine verlässliche Zuordnung.** Keine Datei wurde zugeordnet, nichts umbenannt.

## 3. Aktivierung nach schriftlicher Freigabe (noch nicht ausführen)

1. Freigabe des Verlags liegt schriftlich vor.
2. Die Originaldateien werden unverändert nach `audio/workbook/` kopiert (Dateinamen wie im Archiv).
3. In `wb_audio_manifest.js` wird `file` für die zugeordneten Übungen gesetzt und `status` auf `licensed` gestellt.
4. Zuordnung wird vorher schriftlich dokumentiert (Übung → Track → Seite).
5. Test: Player mit echter Datei auf Desktop und Touch-Profil.

## 4. Tests (Stand heute)

| Prüfung | Ergebnis |
|---|---|
| Player und Hinweis ohne Freigabe (2 Profile) | **30 von 30** bestanden |
| – ohne Datei: „Keine Aufnahme“, kein Play-Knopf, keine MP3-Anfrage, Text sichtbar | bestanden |
| – mit Test-Ton: Abspielen, Pause, Sprung in die Mitte, Zeitanzeige, Wiederholen, Endstatus | bestanden |
| – keine Sprachausgabe aufgerufen, keine Fehler, kein horizontales Scrollen | bestanden |
| Arbeitsbuch-Lektion 1 (34), Lernen-Seite (32), Unit-Tests (24), MVP-Module | unverändert bestanden |

## 5. Dateien (diese Änderung)

- `frontend/build/wb_player.js` (neu), `frontend/build/wb_audio_manifest.js` (neu)
- `frontend/build/workbook.js`: Sprachausgabe entfernt, Hörübung nutzt den Player
- `frontend/build/workbook.css`: Player-Styles
- `frontend/build/build.py`: Einbindung von Manifest und Player
- `public/index.html`, `index.html`: neu gebaut

Keine MP3-Datei im Repo, keine Produktion, keine Supabase-Änderung, kein Deployment.
