### 2026-12-24 - v33.149: Das Scan-Ergebnis spricht die Sprache der Person

**Anlass:** beim Durchsehen des Scanners auf Französisch standen rund die Hälfte der Texte auf Deutsch, auch „☠️ Tödlich giftig“ und „Bei
Giftverdacht: Tox Info Suisse 145“. Es waren feste Sätze, die nie durch die Sprachschicht gingen; kein Prüfstand hat sie gesehen.

**Geändert:**
- Ergebniskarte, Gegenprobe, Seite „KI-Antwort“ und Scan-Verlauf: rund 150 feste Stellen gehen jetzt durch die Sprachschicht. Linas Scan-Zeile
  bleibt deutsch (vorher bekam sie auf 7 von 13 Karten ein Gemisch).
- Eine Übersetzung, der ein Platzhalter fehlt, gilt nicht: Eine Warnung ohne ihre Stufe gibt es nicht.
- Auf Deutsch bleibt der Wortlaut, wie er war (93 Ansichten alt neben neu: 76 gleich, 17 nur in den zwei Ausnahmen verschieden). Die
  Ausnahmen, ohne Bezug zu Gift: „🌸 Wildpflanze“ statt „🌿 wildpflanze“ auf der Seite „KI-Antwort“, und „Dieses Bild wurde am Ort …“ bekommt
  sein fehlendes „aufgenommen“.

**Geprüft:** `scan_check` „SP1“ (fremde Schrift statt Übersetzung, 14 Lagen der Karte, jeder der 175 Sätze kommt beim Übersetzer an): auf main
rot, 15 Gegenproben rot. Mit 35 % längeren Texten ragt auf 320 und 390 px nichts hinaus.

**Für Fernando:** im Admin-Panel unter „Übersetzungen“ einmal bestellen. Es sind rund 200 neue Sätze; bis dahin stehen sie deutsch da wie bisher.

**Offen:** brett:2026-12-12-852d — der Verlauf nennt Stufe 3 „Stark giftig“, die Karte „Giftig“; das ist eine Umbenennung, keine Übersetzung, und
bleibt deshalb stehen · brett:2026-11-19-b7d9 — Sätze ab 120 Zeichen übersetzt die App bis heute nicht; die Sammelscheibe behebt es. Kein Satz der Karte ist so lang.
**Nicht geprüft:** die Übersetzungen selbst (es gibt sie noch nicht) und die Texte, die die KI zum Fund schreibt.
