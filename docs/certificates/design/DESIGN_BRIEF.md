# Zertifikat-Design: Begründung (Deutsch Kompass)

**Ziel:** Ein Zertifikat, das wie ein Dokument einer ernsthaften Lernplattform wirkt, nicht wie eine Vorlage aus dem Baukasten.
Es soll sich von generischen Lernplattform-Urkunden (Goldrahmen auf Weiß, Schnörkel, Schreibschrift) unterscheiden.

## Plan (Token-System)
- **Grundfarbe:** Tiefes Marineblau `#0B1E3D` (Markenfarbe aus dem Logo), Textfarbe Elfenbein `#F7F1E3` statt reinem Weiß. Warmes Weiß wirkt auf dunklem Grund hochwertiger und druckt ruhiger.
- **Akzent:** Gold `#D4AF37` für Rahmen, Titel-Linie und Medaillon-Ring.
- **Stufenfarbe (Medaillon):** je Niveau eine eigene Metallfarbe, damit A1 bis C1 auf einen Blick unterscheidbar sind:
  - A1 Kupfer `#C68A56`
  - A2 Silber `#C9D2DE`
  - B1 Gold `#D4AF37`
  - B2 Jade `#4FB48A`
  - C1 Granat `#C7102E` (Rot aus der deutschen Flagge und dem Logo)
- **Schrift:** Playfair Display (SemiBold für Titel und Name, Italic für Begleittext; SIL OFL 1.1, Lizenz in vendor/PLAYFAIR-OFL.txt) als Anzeigeschrift. DejaVu Sans nur für kleine Angaben (Nummer, Datum, Prüfhinweis), weil die Ziffern dort klar lesbar sind. Zwei klar unterschiedliche Familien.
- **Struktur:** Doppelrahmen in Gold, vier kleine Rauten an den Ecken, feine konzentrische Linien hinter dem Titel als Sicherheitsmuster, ein dreifarbiger Akzentstrich über dem Titel (Rot und Gold, wie im Logo; Schwarz wäre auf dem Marineblau unsichtbar).
- **Medaillon:** Ring aus 48 Punkten (Sicherheitsmotiv, leicht zu erkennen), Stufenbuchstabe in der Mitte.
- **Inhalt:** Jede Stufe trägt eine kurze Aussage, was die Person damit kann (eigene Formulierung in einfachem Deutsch, keine Kopie der Referenzrahmen).

## Entscheidungen gegen Standards
- Keine Großbuchstaben-Etiketten über dem Titel (vermeidet das Muster „Zertifikat“ in Spaced Caps).
- Keine Schnörkel-Schreibschrift.
- Der QR-Code liegt rechts unten in einer weißen Fläche mit Ruhezone, damit er auch mit schlechter Kamera erkannt wird.
- Der Aussteller steht in der Mitte unten, der Hinweis „kein offizielles Zertifikat“ direkt darunter, nicht versteckt.

## Druck
- Format A4 quer (842 × 595 pt). Für den professionellen Druck mit 3 mm Beschnitt auf jeder Seite: Hintergrund reicht bis zur Kante, Inhalt bleibt 28 pt vom Rand.
- Schrift ist eingebettet (Untergruppe), Farben sind RGB. Für eine Offsetdruckerei ist eine CMYK-Umwandlung nötig (nicht enthalten).

## Was bewusst nicht gemacht wurde
- Keine Wasserzeichen mit dem Namen des Lernenden (wäre bei Weitergabe ungeeignet und ist für die Prüfung nicht nötig).
- Keine Sonderfarben oder Folienprägung, die nur die Druckerei umsetzen kann.
