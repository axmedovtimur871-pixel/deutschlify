# Staging-Validierung (nur lokal, nur synthetische Daten)

Dieser Ordner prüft den vollständigen Zertifikatsweg: Einstufung, serverseitige Bewertung, Ausstellung, Widerruf,
PDF, QR-Code und öffentliche Prüfung. Er läuft gegen eine **isolierte lokale Datenbank `dk_staging`**. Er spricht
nie mit dem Produktionsprojekt. `setup-db.sh` verweigert jede andere Verbindung.

## Was hier läuft und was ersetzt ist
| Teil | Hier | Warum |
|---|---|---|
| Edge Function `level-score` | **echtes Deno 2** (npm-Installation) | Ausführung und Typprüfung mit dem echten Laufzeitsystem |
| Datenbank | **echtes Postgres 16** mit Migration und Seed | Rollen, RLS, Funktionen, Rechte |
| API-Gateway (PostgREST, GoTrue) | **Ersatz** (`gateway.mjs`) | PostgREST und GoTrue lassen sich hier nicht laden |
| Anthropic API | **Ersatz** (`mock-anthropic.mjs`) | api.anthropic.com ist aus dieser Umgebung nicht erreichbar |
| Browser | Chromium mit App-Build | Oberfläche, PDF-Download, QR-Dekodierung |
| Geräte iOS und Android | **nicht verfügbar** | kein Gerät angeschlossen |

Die Ersatzteile prüfen die Logik der Anwendung. Sie ersetzen aber nicht die echten Dienste. Für den Produktionsstart
ist deshalb eine Prüfung gegen die echten Dienste nötig (siehe `docs/certificates/PRODUCTION_READINESS.md`).

## Ablauf
```bash
cd tests/staging
npm install                 # pg, jsqr, playwright (nur lokal, nicht im Repository)
# Testcluster starten (lokal, Port 55433) und Staging-Datenbank anlegen:
STAGING_ADMIN_URL=postgres://postgres@127.0.0.1:55433/postgres bash setup-db.sh
node run-edge.mjs           # 33 Prüfungen: Edge Function gegen Datenbank und Ersatz-Anthropic
node run-e2e.mjs            # Browser: Einstufung, Bewertung, Ausstellung, Widerruf, PDF, QR, Prüfseite
```
Voraussetzungen: lokales Postgres 16 mit `psql`, Deno (`DENO_BIN`), Chromium (`/opt/pw-browsers/...`), `pdftoppm`.
Die Suite legt Testkonten an, die nur in `dk_staging` existieren. Es werden keine Schlüssel gespeichert.
Der Anbieter-Schlüssel `test-key-not-real` gilt nur für den Ersatz.

## Sicherheitsregeln dieses Ordners
- Verbindungen nur an `127.0.0.1:55433`. Setup und Tests verweigern alles andere.
- Der App-Schlüssel `sb_publishable_…` wird in der Weiterleitung durch den Staging-Anon-Schlüssel ersetzt. Der App-Code bleibt unverändert.
- Die Geheimnisse (JWT-Schlüssel) werden pro Lauf zufällig erzeugt und nicht gespeichert.
- `.build/`, `.edge/` und `node_modules/` sind per `.gitignore` ausgeschlossen.
