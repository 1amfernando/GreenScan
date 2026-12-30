### 2026-12-30 (nj) - v33.NNN: Jahreswechsel, das alte Jahr bleibt als Rückblick und die Ernte lässt sich wieder eintragen

**Auftrag (Fernando):** „Behebe jeden Bug/ Fehler oder ähnliches wo jetzt auftaucht oder noch entsteht.“ Gefragt war: Was geht am 1. Januar 2027 kaputt? Dafür hat die Live-App alle 90 Ansichten mit gestellter Uhr geöffnet
(1.1.2027, 09:30), verglichen mit dem 30.12.2026.

**Gefunden und behoben:**
- **Ernte:** Wer je ein Jahr angetippt hatte, blieb am 1. Januar auf 2026 stehen, und beim alten Jahr fehlt das Eingabefeld. Die Wahl gilt jetzt nur in dem Jahr, in dem sie getroffen wurde (`gs_ernte_year` = „2026@2027“; ältere
  Fassungen lesen davon weiter die Jahreszahl).
- **Mein Naturjahr** kannte nur das laufende Jahr. Am 1. Januar stand „Noch keine Aktivität“, und es gab keinen Weg zurück. Jetzt stehen die Jahre mit Einträgen oder
  Quiz-Punkten zur Wahl (höchstens vier zurück), und solange das neue leer ist, öffnet das alte.
- **Quiz-Punkte im Naturjahr** gehören zu ihrem Jahr: Bis zur ersten Frage im Januar standen die alten als neue da, danach waren sie weg. Sie kommen jetzt aus `gs_dq_archive`. „Erfolge“ tragen kein Datum und stehen nur im laufenden Jahr.
- **Vergleich bei der Ernte:** Das laufende Jahr stand gegen das ganze Vorjahr und damit bis in den Herbst auf „▼“. Verglichen wird jetzt bis zum selben Tag, und so steht es auch da.
- **Gegenlese (ein Leser), vier Funde behoben:** Ein alter gemerkter Wert „2025“ hätte die Eingabe weiter gesperrt. Wer nur Quiz spielt, hätte sein altes Jahr nicht mehr gefunden. Nach dem Tippen auf ein Jahr war der Tastaturfokus weg. Der
  neue Fall wäre an einem 31. Dezember zu Unrecht rot geworden.
- Nebenbei: Der höchste Balken im Naturjahr ragte über seinen Rand; die rote Vergleichszeile hatte im Dunkelmodus 2,5:1.

**Ohne Befund:** Quiz-Jahreswechsel (Punkte ins Archiv, Serie bleibt), Woche 53, Kalender, Giess-Zettel, Blüh- und Säkalender, Tagebuch. „Dein Gartenplan ist von 2026“ auf der Startseite ist so gewollt.

**Geprüft:** neuer Fall „Naturjahr M3“ in `kalender_check` (auf v33.175 rot mit allen Gründen, jetzt grün, auch mit Uhr 31.12.2026, 1.1. und 2.1.2027), M1, M2, `datum_check` T4 und T5, „Changelog“. Bilder hell und dunkel angesehen. Öffnen des Naturjahrs mit
600 Scans und 400 Ernten aus fünf Jahren: 3 → 7 ms. Damit die CI am 1. Januar nicht
rot wird: 371 Fälle, die das echte Datum lesen (`scan_check`, `robust_check`, `nutzersicht_check`, `save_check`, `quiz_check`), liefen auf der Live-Fassung mit Uhr 2.1.2027; keiner ist wegen des Datums rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon, das über Mitternacht offen bleibt; Chromium (nur WebKit am Mac, das übernimmt die CI).
