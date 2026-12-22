# Netzwerk Neu A1 als digitales Arbeitsbuch – Analyse und Implementierungsplan

Status: **nur Analyse und Plan**. Kein Code, keine Produktionsänderung, keine Supabase-Änderung, keine
Veröffentlichung von Buchseiten oder Audio. Die Lizenzfrage muss vor jeder Umsetzung geklärt sein.

## 1. Rechtliche Grundlage (zuerst klären)

- Das Impressum der Kursbuch-Datei nennt den Verlag Ernst Klett Sprachen und erklärt Inhalt und Audios als
  urheberrechtlich geschützt. Audio und Video werden nur über **Codes** für Käufer freigeschaltet.
- Die hochgeladenen PDFs und MP3s dürfen **nicht** als Inhalt der Website oder der App veröffentlicht werden.
  Das gilt auch für Audio-Dateien, die der Nutzer selbst besitzt, weil dadurch eine Weitergabe entstünde.
- Tragfähige Wege: (a) Lizenz beim Verlag einholen, (b) eigene Übungen und eigene Texte schreiben, die sich an
  den Themen des Lehrwerks orientieren, aber keine Seiten oder Wortlaute übernehmen, (c) Hörtexte mit der
  Gerätestimme (`speechSynthesis`) aus **eigenen** Texten erzeugen.
- Empfehlung: (b) und (c) sind ohne Lizenz möglich. Für eine Nutzung der echten Audios ist (a) nötig.

## 2. Analyse der hochgeladenen Dateien (nur lesend)

| Datei | Inhalt | Befund |
|---|---|---|
| `Kursbuch_240927_170158.pdf` | 176 Seiten, A4, 16 MB | **174 von 176 Seiten ohne Textebene** (Scan). Umschlag, Impressum, Landkarte. |
| `Netzwerk Neu A1 - Übungsbuch_240927_170138.pdf` | 180 Seiten, 110 MB | **165 von 180 Seiten ohne Textebene**. Die Textteile sind Übungsbeschriftungen (Zuordnungsübungen). |
| `audiosnetwork.zip` (verschachtelt) | 160 MP3, 224 MB, ca. 80 Minuten | Dateinamen `NWn_A1_KB_Audio_1-001…098` (98 Dateien) und `NWn_A1_KB_Audio_2-001…062` (62 Dateien). |

Folgerungen:
- **Struktur ist nur aus Bildern lesbar.** Ohne OCR gibt es keine verlässliche Liste der Übungen und keine
  Track-Zuordnung. OCR ist auf diesem Rechner nicht installiert.
- **Die Textebene reicht nicht** für eine automatische Übungsextraktion.

## 3. Einordnung in den bestehenden A1-Kurs

Vorhandene Struktur in der Produktion (nur gelesen):
- `courses` (6, alle `published`), `modules` (12, `published`, Feld `sub_no`), `lessons` (144, alle `draft`,
  Felder `lesson_no`, `content_md`, `vocab_path`, `pass_percent`), `questions` (0 Zeilen, Typen bereits definiert:
  `single_choice`, `multiple_choice`, `true_false`, `fill_blank`, `article_match`, `translation`,
  `sentence_order`), `lesson_videos`, `course_lesson_progress`, `lesson_progress`.
- Die Produktionsdaten werden nicht verändert.

Zuordnung:
- Netzwerk Neu A1 hat **12 Kapitel** (laut Impressum Codes für Kapitel 1–6 und 7–12). Das passt zu den 12
  vorhandenen Modulen.
- Vorschlag: Die Übungen werden **neben** den bestehenden Lektionen geführt, nicht darin. Eine neue Tabelle
  `workbook_exercises` mit Verweis auf `modules.id` und eine Kapitelnummer. Bestehende `lessons` bleiben unberührt.
- Wiederverwendung: Der Fragetyp-Enum in `questions` passt zu den meisten Übungstypen. Für Zuordnung und
  Reihenfolge wird der Typ erweitert (siehe Abschnitt 5).

## 4. Übungstypen und Antwortformate (aus der Struktur abgeleitet)

Aus Sichtung der Übungsbuch-Seiten (nur Layout und Beschriftung, keine Inhalte übernommen):
- **Zuordnung** (Wörter zu Bildern oder Begriffen, z. B. Wortschatz-Blöcke mit Nummern).
- **Lückentext** (Eingabe eines Wortes, Verbformen, Artikel).
- **Auswahl** (ein oder mehrere Antworten).
- **Hörübung** (Audio abspielen, dann Auswahl oder Eingabe).
- **Reihenfolge** (Sätze oder Dialogzeilen ordnen).
- **Freie Schreibaufgabe** (nicht automatisch prüfbar).

Automatische Prüfung ist möglich bei Auswahl, Zuordnung, Reihenfolge, Lückentext (mit Normalisierung).
Freie Texte werden nicht automatisch bewertet; sie bekommen Selbstkontrolle mit Musterlösung oder Lehrerfeedback.

## 5. Übungs-Engine (Architektur)

Eine einzige Engine mit typisierten Übungen. Jede Übung ist Daten, kein Code:

```
exercise {
  id, chapter (1–12), section, number,
  type: single_choice | multiple_choice | fill_blank | matching | ordering | listen_choice | listen_fill | free_text,
  prompt, items[], options[], answer (Schlüssel), audio_ref (optional), explanation,
  normalise: { case, umlaut, punctuation, accept[] }   // Regeln für Lückentexte
}
```

- **Prüfung:** deterministisch in der Engine. Lückentexte vergleichen normalisierte Eingaben (Umlaute, ß/ss,
  Groß-/Kleinschreibung, Satzzeichen) gegen eine Liste zulässiger Antworten.
- **Zuordnung und Reihenfolge:** Eingabe per Tippen (Mobil) oder Ziehen (Desktop); Pointer-Events statt
  reinem HTML5-Drag, weil Touch-Geräte und die Android-WebView dafür sonst unzuverlässig sind.
- **Hören:** `<audio>` mit Abspielen nach Nutzeraktion (Autoplay-Richtlinie), Wiederholen und Tempo.
- **Ablage:** Übungsdaten als JSON-Dateien im Repo (`content/workbook/ch01.json` …), ausgeliefert mit der Website.
  Dadurch keine Datenbank-Änderung für Inhalte.

## 6. Lernnavigation

- Struktur wie im Buch: **Kapitel → Abschnitte → Übungsnummern**.
- Mobil: Liste der Kapitel, darin Abschnitte, Übungen nacheinander, unten Fortschrittsleiste.
- Desktop: Seitenleiste mit Kapitelbaum, Übung rechts, Fortschritt je Kapitel oben.
- Sperren: Kapitel werden freigeschaltet, wenn das vorige mindestens so bestanden ist, wie es die bestehende
  `pass_percent`-Regel vorsieht. Diese Regel wird übernommen, nicht neu erfunden.

## 7. Fortschrittsspeicherung

- **Serverseitig (Quelle der Wahrheit):** neue Tabelle `workbook_attempts` (user_id, exercise_id, answer jsonb,
  correct, score, created_at), Zeile je Versuch. RLS: nur eigene Zeilen lesen und schreiben. Keine Löschrechte
  für Nutzer. Zusammenfassung je Kapitel über `course_lesson_progress` (bestehende Tabelle) fortschreiben.
- **Lokal und Synchronisierung:** Entwürfe und Offline-Antworten über `user_data`, wie bei Wortschatz. Ein
  eigener Schlüssel (`workbook`) mit Tombstones für gelöschte Entwürfe. Die bestehende Merge-Logik gilt.
- **Keine Änderung** an vorhandenen `lessons`, `course_lesson_progress`, `lesson_progress` oder Nutzerdaten.
- **Migration:** rein additiv (neue Tabellen, neue Policies). Vor Produktion: Freigabe und lokaler Test wie bei
  der Synchronisierung (`tests/sync-local`).

## 8. Plattformen

- **Desktop-Browser:** Seitenleiste, Drag per Maus, Tastatur-Bedienung (Pfeil, Enter, Leertaste bei Audio).
- **Mobile Browser:** Tippen statt Ziehen, große Schaltflächen, untere Navigation, Sicherer Bereich am Rand.
- **Android (Capacitor):** gleiche Web-Oberfläche. Zu prüfen: Audio-Wiedergabe in der WebView, Tastatur bei
  Lückentexten, Touch-Ziehen, Zurück-Taste. Keine zusätzlichen Berechtigungen nötig (kein Mikrofon bei Hörübungen).

## 9. Leistung und Speicher

| Posten | Größe | Folgerung |
|---|---|---|
| Kursbuch-PDF | 16 MB | Nicht in die Website oder App. |
| Übungsbuch-PDF | 110 MB | Nicht in die Website oder App. |
| Audio gesamt | 224 MB, ca. 80 Min | Nicht in die APK bauen (Play-Grenze für die Basisdatei). Streaming vom Server, je Track laden, Range-Requests unterstützen. |
| Übungsdaten (JSON) | geschätzt wenige MB | Mit der App ausliefern, gecacht. |

- Speicher in Supabase Storage: nur mit Lizenz oder für eigene Audios. Kosten vor Upload prüfen (kostenloser Tarif
  hat begrenzten Speicher und Traffic). Keine Käufe oder Tarifänderungen ohne Freigabe.
- Audio-Dateien mit Lazy Loading, kein Vorladen aller Tracks.

## 10. Offene Punkte für die Freigabe

1. **Lizenz:** Verlag anfragen oder eigene Inhalte und Gerätestimme verwenden? (Empfehlung: zunächst eigene Inhalte.)
2. **OCR:** Für die Zuordnung der 160 Tracks zu Kursbuch oder Übungsbuch wird OCR der Seiten benötigt. Das ist
   nur mit Lizenzklärung sinnvoll und braucht ein Werkzeug (z. B. Tesseract), das hier erst installiert werden müsste.
3. **Datenbank:** Neue Tabelle `workbook_attempts` und RLS-Policies. Nur nach Freigabe.
4. **Gehosteter Test:** Die Synchronisierung braucht weiterhin einen Test auf einem separaten Projekt.

## 11. Entwicklungsphasen

- **Phase 0 – Lizenz und Inhalt (ohne Code):** Entscheidung zu Punkt 10.1. Liste der Kapitel und Übungsarten aus
  eigener Planung, ohne Buchtext zu übernehmen.
- **Phase 1 – Datenmodell (lokal):** Migration und RLS in der lokalen Postgres/PostgREST-Umgebung testen
  (`tests/sync-local` als Vorlage). Keine Produktion.
- **Phase 2 – Engine (Web):** Übungsarten, Prüfung, Navigation, Fortschritt. Mit eigenen Beispielübungen testen,
  auf Desktop und Handy-Breite.
- **Phase 3 – Inhalte:** Übungen für Kapitel 1–12 nach Lizenz- und Inhaltsentscheidung. Pro Kapitel prüfen.
- **Phase 4 – Audio:** eigene Hörtexte (Gerätestimme oder eigene Aufnahme) oder lizenzierte Audios streamen.
- **Phase 5 – Android:** Test auf dem Gerät (Checkliste in `docs/android/ANDROID_MVP.md`), Anpassungen.
- **Phase 6 – Produktion:** erst nach Freigabe. Gehosteter Synchronisierungstest vorher.

## 12. Schutz der bestehenden MVP-Module

- Deutsch lernen, Wortschatz und Mein Fortschritt bleiben unverändert. Das Arbeitsbuch wird als Teil von
  „Deutsch lernen“ eingebunden, nicht als neues Hauptmodul.
- Keine Änderung an vorhandenen Lektionen, Nutzerdaten oder Fortschrittswerten.
