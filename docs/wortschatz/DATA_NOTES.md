# Mein Wortschatz: Datenhinweise

## Umfang
- 20 Themen, 700 Einträge (JSON: `supabase/seed/data/wortschatz_700.json`).
- Alle Einträge sind `EDITORIAL_REVIEW_REQUIRED` und `draft`. Lernende sehen sie erst nach der Veröffentlichung durch einen Redakteur.
- Dieser Datensatz ist Starter-Inhalt. Deutsche Erklärungen, Beispiele, Pluralformen und Synonym-Äquivalenz brauchen eine redaktionelle Prüfung, bevor etwas veröffentlicht wird.

## Doppelter Eintrag „die Unterkunft“ (Thema „reisen“)
- Zeilen `reisen-003` und `reisen-024`.
- Gleich: Übersetzung, Erklärung, Beispiele, Plural, Audiotext.
- Verschieden: Synonym (`die Übernachtungsmöglichkeit` gegenüber `die Bleibe`) und Wortfamilie (`unterkommen` gegenüber leer).
- Entscheidung: **beide behalten**, weil sich Werte unterscheiden. Sie haben getrennte stabile Schlüssel und getrennte UUIDs.
- Offen für die Redaktion: ob die Wortfamilie für Zeile 024 ergänzt werden soll oder ob eine Zeile entfallen kann.

## Stabile Identität
- Jede Zeile hat den Schlüssel aus der Datei (z. B. `reisen-003`) in `vocabulary.source_key`.
- Die UUID ist `uuid5(Namespace, source_key)` mit festem Namespace (siehe Generator). Der Namespace darf nie geändert werden.
- Wiederholtes Einspielen aktualisiert dieselben Zeilen und erzeugt keine Dubletten.
- Der Status (`draft` oder `published`) wird beim erneuten Einspielen nie überschrieben.

## CEFR
- Die Einträge decken A1 bis C1 ab (A1 96, A2 183, B1 243, B2 160, C1 18). Die Stufen sind vor der endgültigen Veröffentlichung gegen den tatsächlichen Gebrauch zu prüfen.
