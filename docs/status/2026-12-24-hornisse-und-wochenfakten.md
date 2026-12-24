### 2026-12-24 - v33.148: Die Hornisse ist als Tier geführt, und die Wochenfakten passen zur Jahreszeit

**Anlass:** drei Befunde vom Brett (9c55fa63, bf2f, 6f1a0b06), auf v33.146 nachgemessen.

**Hornisse:** Die Artenliste führt die Asiatische Hornisse als Wildpflanze. Sie stand damit im Blühkalender, hatte einen Lichtbedarf und kam als
Quizfrage vor, mit Pflanzen als „ähnlichen Arten“. Beim Laden bekommt sie jetzt die Kategorie `tier`. Der Eintrag bleibt, mit Stichwarnung und Meldepflicht im selben Wortlaut.
`data/plants.v1.js` ist unberührt: eine neue Adresse hiesse 2,3 MB neu laden für ein Wort.

**Wochenfakten:** 180 von 521 Zeilen waren Kopien der Vorwoche, und die Texte von Mai bis September standen in den Wochen 11 bis 17. Jetzt steht
jeder der 341 Texte einmal, 14 Blöcke sind in die passende Woche verschoben, kein Text ist geändert. Eine Woche ohne eigene Einträge zeigt
die letzte davor (`_gsWochenFakten`), nie die danach.

**Bleibt so:** Es gibt nicht mehr Texte als vorher. Von Mitte März bis Ende April stehen dieselben zehn Fakten drei bzw. vier Wochen lang.

**Geprüft:** `risiko_check` R1b (vorher rot, 202 Fehler) · `nutzersicht_check` E23 (vorher rot, fünf Punkte) · `datum_check` · `robust_check` · `statik_check`.

**Offen:** brett:2026-12-24-a091df1e — 48 Einträge mit einem Gruppennamen als Gattung
**Nicht geprüft:** ob jeder Text fachlich stimmt; gemessen ist nur, ob ein genannter Monat zur Woche passt. „Tier“ in fr/it/en/es.
