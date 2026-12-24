### 2026-12-24 - v33.159: Planer, zweite Runde — Beetplan zum Heranzoomen, ehrlichere Wege, 3D mit halber Last

**Auftrag:** Fernando, 24.12.2026: die fünf Teile aus v33.143 verstärken, jede Funktion lückenlos.

**Vorgehen:** zwölf Testgärten (0,8 × 1,2 m bis 14 × 9 m, L-Form, Schatten, Berg, Herbst, Winter) gemessen, dann behoben.

**Beetplan:** Zoom, Schieben, Tipp knapp daneben; lange Beete quer; Massstab, Platz-Streifen durchs Jahr, Karte mit Boden, Wasser und Abstand.
**Wege:** absoluter Mindestgewinn, Verluste zusammen höchstens so gross wie der Gewinn, Beetbild je Weg, alle sechs mit Grund.
**3D:** Horizont im Hochformat, Schilder weichen aus, kurze Karte mit „Mehr dazu“, die Pflanze steht darüber frei.
**Überblick:** Kopf und „Als Nächstes“ nennen denselben ersten Schritt; die Pillen führen zu ihrem Abschnitt.

**Behoben:** „Mehr Ernte +0 kg“; „Weniger Arbeit“ für 40 % weniger Ernte; „mögliche Sonnenstunden“ im Schattengarten; „5.3“ statt „5,3“.

**Gemessen:** 14 × 9 m 2,66 → 1,16 Millionen Dreiecke am 12. Juli, 5 × 4 m 0,84 → 0,77. Kulturen im 9 × 1,2-m-Beet beginnen mit 152 statt 44 px Höhe.

**Geprüft:** `planer_check` 84 Fälle, davon fünf neue „V6“; vierzehn Gegenproben, alle rot. In „V4 · Simulation“ misst der Anflug jetzt gegen
den Überblick und prüft, dass die ganze Pflanze frei steht (vorher eine feste Zahl).

`sicherheit_check` fand in der CI eine Stelle, die ich lokal nicht gefahren hatte: das Sprungziel der Pillen im Überblick stand ohne `_gsOcStr`
im Klick (feste Ids, keine Lücke). Behoben, danach 231 von 231.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon (Bildrate, Fingergesten).
