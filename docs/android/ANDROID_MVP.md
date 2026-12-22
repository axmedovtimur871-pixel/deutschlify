# Deutsch Kompass 1.0 – Android MVP: Prüfbericht, Build-Anleitung, Testcheckliste

Stand: Branch `claude/happy-clarke-mzmhh2`. Dieses Dokument ändert keine Produktion, keine Supabase-Rechte
und enthält keine Signaturschlüssel. Es wird **kein Release-Build** erstellt. Google Play wird nicht berührt.

## 1. Prüfbericht: Capacitor-Konfiguration und Build-Stand

| Punkt | Befund |
|---|---|
| App-ID / Name | `uz.deutschkompass.app` / „Deutsch Kompass“ (korrekt in `capacitor.config.json` und `build.gradle`) |
| Web-Quelle | `webDir: public` – die gebaute Seite `public/index.html` |
| Capacitor | 7.6.11 (`package.json`, Lockfile vorhanden) |
| Android | minSdk 23, compileSdk 35, targetSdk 35, versionCode 1, versionName 1.0 |
| Gradle | Wrapper 8.11.1, Android Gradle Plugin 8.7.2 |
| Java | Capacitor 7 verlangt **JDK 21** (`sourceCompatibility 21`) |
| Berechtigungen | nur `INTERNET`. Kein Mikrofon, keine Kamera, kein Speicher. |
| Signierung | keine `signingConfig` im Projekt (korrekt für Debug, kein Release) |
| Google Services | nicht aktiv, solange keine `google-services.json` vorhanden ist (korrekt) |
| Generierte Dateien | `android/app/src/main/assets/public/` ist per `.gitignore` ausgeschlossen |
| Web-Stand im Android-Projekt | war **veraltet**; mit `npx cap sync android` aktualisiert. Muss vor jedem Build erneut laufen. |

Ergebnis: Die Konfiguration ist vollständig und für einen Debug-Build bereit. Der Build selbst ist auf diesem
Rechner nicht möglich, weil kein Android SDK installiert ist.

## 2. Integration der drei MVP-Module (geprüft im Android-Stand)

- Navigation: nur **Bosh sahifa, Deutsch lernen, Wortschatz, Mening progressim, Profil**. AI Lehrer, AI Sprecher,
  Live, LMS und Admin sind ausgeblendet (`MVP_ONLY` in `frontend/build/shell.js`).
- Startseite: drei Karten (Deutsch lernen, Wortschatz, Mein Fortschritt).
- Untere Leiste (Handy): Bosh sahifa, Lernen, So‘zlar, Progress, Profil.
- Ergebnis im Browser-Test mit dem Android-Stand bei 390 px und 1440 px: keine Fehler, kein horizontales Scrollen.
- Nicht auf einem Gerät geprüft (siehe Checkliste).

## 3. Benötigte Werkzeuge (alle kostenlos)

| Werkzeug | Zweck | Hinweis |
|---|---|---|
| Node.js 20 oder 22 LTS | `npm install`, `npx cap` | kostenlos |
| JDK 21 | Java-Build | Android Studio bringt ein passendes JDK (JBR) mit |
| Android Studio (aktuell stabil) | SDK-Verwaltung, Build, Gerätelauf | kostenlos |
| Android SDK Platform 35 | `compileSdk 35` | im SDK Manager |
| Android SDK Build-Tools (aktuell) | Build | im SDK Manager |
| Android SDK Platform-Tools | `adb` zum Installieren | im SDK Manager |
| Git | Repo holen | kostenlos |
| USB-Kabel + Entwickleroptionen auf dem Handy | Geräteinstallation | Android 6.0 oder neuer (minSdk 23) |

Kein Play-Konto, keine Zahlung, keine Signierschlüssel nötig.

## 4. Build-Anleitung (Debug-APK auf Ihrem Computer)

1. **Repo holen**
   ```bash
   git clone https://github.com/axmedovtimur871-pixel/deutschlify.git
   cd deutschlify
   git checkout claude/happy-clarke-mzmhh2
   ```
2. **Node-Abhängigkeiten installieren** (im Projektordner)
   ```bash
   npm ci
   ```
3. **Web-Stand ins Android-Projekt kopieren** (vor jedem Build wiederholen)
   ```bash
   npx cap sync android
   ```
4. **Android Studio** installieren, starten, dann **SDK Manager** öffnen und Platform 35, Build-Tools und Platform-Tools installieren.
5. **Projekt öffnen:** Android Studio → *Open* → Ordner `deutschlify/android` wählen. Gradle-Sync abwarten
   (erster Lauf lädt Gradle 8.11.1 und die Abhängigkeiten, dauert einige Minuten).
6. **Debug-APK bauen:** *Build → Build App Bundle(s) / APK(s) → Build APK(s)*.
   Ergebnis: `android/app/build/outputs/apk/debug/app-debug.apk`.
   Alternativ im Terminal (mit gesetztem `ANDROID_HOME`):
   ```bash
   cd android && ./gradlew assembleDebug
   ```
7. **Auf das Handy installieren:**
   - Handy per USB verbinden, Entwickleroptionen und USB-Debugging aktivieren, Gerät bestätigen.
   - `adb install -r app-debug.apk` (oder die APK auf das Handy kopieren und die Installation erlauben).

Diese Anleitung erstellt nur ein Debug-Paket. Ein Release-Build mit eigenem Schlüssel gehört zu einem späteren Schritt
und erfordert Ihre Freigabe.

## 5. Checkliste für den ersten Test auf einem echten Gerät

Testen Sie in dieser Reihenfolge und notieren Sie Gerätemodell, Android-Version und das Ergebnis jedes Punkts.

**Start und Darstellung**
- [ ] App startet, Name „Deutsch Kompass“, Startbildschirm erscheint ohne weiße Fläche.
- [ ] Startseite zeigt die drei Karten. Untere Leiste hat fünf Einträge. Keine AI Lehrer/AI Sprecher sichtbar.
- [ ] Keine Texte werden durch Statusleiste, Notch oder Navigationsleiste verdeckt.
- [ ] Hoch- und Querformat funktionieren, Inhalte bleiben lesbar.
- [ ] Hell/Dunkel umschalten funktioniert.

**Anmeldung (E-Mail und Passwort)**
- [ ] Anmeldung mit einem bestehenden Testkonto klappt.
- [ ] Nach App-Neustart bleibt man angemeldet.
- [ ] Abmelden funktioniert, danach ist der Inhalt wieder gesperrt.
- [ ] Google-Anmeldung: **erwartet fehlgeschlagen** (siehe Risiko 1). Nur festhalten.

**Deutsch lernen**
- [ ] Niveauliste öffnet sich, A1-Lektion öffnet sich.
- [ ] Eine Übung beantworten, Ergebnis wird angezeigt.
- [ ] Lektion abschließen, Fortschritt bleibt nach Neustart erhalten.

**Wortschatz**
- [ ] Sammlung anlegen, Karte hinzufügen, Karte bearbeiten.
- [ ] Karte löschen: Bestätigungsdialog erscheint und die Karte verschwindet (Risiko 2).
- [ ] Änderungen erscheinen nach dem Neustart der App auf dem Gerät.
- [ ] Mit einem zweiten Gerät oder im Browser prüfen: Änderungen sind dort nach dem Synchronisieren sichtbar.

**Mein Fortschritt**
- [ ] Statistikseite öffnet sich und zeigt Werte.
- [ ] Ziel hinzufügen und löschen.

**Synchronisierung und Offline**
- [ ] Flugmodus einschalten, Karte ändern, Flugmodus ausschalten: Änderung erscheint auf dem Server.
- [ ] App in den Hintergrund legen, zurückholen: keine Datenverluste.
- [ ] Offline starten: die App öffnet sich, Online-Inhalte zeigen einen verständlichen Hinweis.

**Navigation**
- [ ] Zurück-Taste des Handys: kein unerwartetes Verlassen der App mitten in einem Ablauf.
- [ ] Alle Einträge der unteren Leiste führen zur richtigen Seite.

**Sprachausgabe**
- [ ] Aussprache in einer Lektion: spielt ab, oder zeigt einen Hinweis, wenn keine deutsche Stimme installiert ist. Kein Absturz.

## 6. Android-spezifische Risiken

1. **Google-Anmeldung in der WebView.** Google blockiert OAuth in eingebetteten WebViews oft. Außerdem ist die
   Weiterleitungsadresse `https://localhost` nicht in der Supabase-Liste erlaubt. Sie haben entschieden, dies zu
   verschieben. Für 1.0 sollte nur E-Mail und Passwort angeboten werden, oder Google später über einen nativen Ablauf.
2. **Bestätigungsdialoge (`confirm()`).** Die Wortschatz-Löschung nutzt `confirm()`. In einer Android-WebView
   erscheinen solche Dialoge nicht immer. Dann wird die Löschung still abgebrochen. **Prioritär auf dem Gerät prüfen.**
3. **Sprachausgabe.** Hängt von der Android System WebView, der TTS-Engine und einer installierten deutschen Stimme ab.
4. **Hash-Navigation und Zurück-Taste.** Die App nutzt `location.hash` (z. B. für Admin). Die Zurück-Taste kann
   deshalb unerwartet in die Verlaufshistorie oder aus der App führen.
5. **Offline-Start.** Die Oberfläche lädt aus den Assets und startet offline. Lektionsdaten kommen aus Supabase und
   fehlen dann. Die Anzeige muss verständlich bleiben.
6. **Lokaler Speicher.** Daten in `localStorage` bleiben erhalten, werden aber beim Löschen der App-Daten oder bei
   Deinstallation entfernt. Nicht angemeldete Nutzer haben keine Synchronisierung. Das ist ein Datenverlustrisiko
   für Gäste.
7. **`allowBackup="true"`.** Android kann die App-Daten inklusive Speicher in die Cloud-Sicherung aufnehmen.
   Das ist eine Entscheidung für später (Datenschutz und Konsistenz).
8. **Netzwerk und CORS.** Anfragen kommen vom Ursprung `https://localhost`. Ob Supabase sie ohne Einschränkung
   annimmt, muss auf dem Gerät bestätigt werden.
9. **Tastatur und Eingabefelder.** Die Tastatur kann Eingabefelder verdecken (Wortschatz-Formular). Auf dem Gerät prüfen.
10. **Schriften.** Google Fonts werden online geladen. Offline greift die Ersatzschrift.
11. **Debug-Build.** Nur für Tests. Kein Release-Schlüssel, kein Play-Upload.
12. **Synchronisierung.** Nach einem Wechsel zwischen Geräten gilt weiter: gleichzeitige Löschung und Bearbeitung
    auf zwei Geräten gewinnt die Löschung (siehe Sync-Bericht).

## 7. Nicht Teil dieses Schritts

- Keine Produktionsänderung, keine Änderung der Supabase-Rechte (`anon` auf `user_data`, siehe offener Punkt).
- Kein Release-Build, kein Google-Play-Upload, keine kostenpflichtigen Dienste.
