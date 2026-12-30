# Wortschatz: Inhalts-Audit

Stand: Branch `claude/wortschatz-library`. Alle Zahlen sind aus dem Repo gemessen (`tests/vocab-quality/validate.py`).

## Ausgangslage
- **Produktion (Projekt deutschlify):** 0 Zeilen in `vocabulary`, 0 in `user_vocabulary`, 20 Themen in `vocabulary_topics`.
- **60 Pilot-Einträge:** im Repo, in den Uploads und in der Produktion **nicht vorhanden**. Ich habe sie nicht erfunden.
- **Vorhandener Bestand:** die 700-Zeilen-Starterdatei `supabase/seed/data/wortschatz_700.json`.

## Befund zur Starterdatei
| Merkmal | Anzahl von 700 | Bewertung |
|---|---|---|
| Erklärung ist Schablonentext („Der Ausdruck … bezeichnet einen wichtigen Begriff aus dem Bereich …“) | 602 (86 %) | Nicht veröffentlichbar |
| Beispielsatz ist Schablone („Im Bereich … spielt … eine wichtige Rolle.“) | 602 (86 %) | Nicht veröffentlichbar |
| Übersetzung des Beispiels ist generisch („… sohasida bu tushuncha muhim o‘rin tutadi.“) | 33 Wiederholungen allein dieser Form | Falsche Aussage zum Wort |
| Beispiel enthält das Stichwort | 700 von 700 (aber nur durch die Schablone) | Kein Nachweis der Bedeutung |
| Substantive ohne Plural (vermutlich fehlend) | viele, siehe Qualitätsbericht | Zu prüfen |
| Synonyme leer oder „—“ | 58 | Teilweise bewusst leer |
| Wortfamilie leer oder „—“ | 148 | Teilweise bewusst leer |
| Verben mit Stammformen | 0 vorher | Ergänzt für kuratierte Verben |

**Schluss:** Die Starterdatei erfüllt den Qualitätsstandard nicht. Sie bleibt Entwurf und wird nicht veröffentlicht.

## Umgesetzt
- **35 kuratierte Einträge** für das Thema „Gesellschaft“ (IDs `gesellschaft-001` bis `-035`, unverändert). Sie überschreiben die Schablonenzeilen beim Seed. Die Zeilen tragen `review: curated-v1`.
- Verbstammformen und Rektion für 3 Verben (`sich engagieren`, `benachteiligen`, `fördern`).
- Korrigierte Plurale und Artikel für die 35 Einträge.

## Nicht erledigt (ehrlich)
- **665 Einträge** bleiben Schablonen-Entwürfe, in 19 Themen.
- Die 35 kuratierten Einträge sind von mir sprachlich geprüft, aber **nicht von einem muttersprachlichen Redakteur**. Vor der Veröffentlichung ist eine Gegenprüfung nötig.
- Die 60 Pilot-Einträge: Quelle fehlt. Bitte die Datei oder die Liste schicken.
- Die Zielzahl „ca. 700 hochwertige Einträge“ ist mit diesem Stand **nicht** erreicht. Erreicht sind 35 kuratierte Einträge von 700.
