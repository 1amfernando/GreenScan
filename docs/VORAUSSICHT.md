# Voraussicht: Tagesrechnung, Werkzeuge, Animationen, drei Sichten

Stand 22.12.2026, v33.134. Auftrag: In der Simulation Bodentemperatur, Feuchte, Klima und gegenseitige Hilfe zeigen, daraus Werkzeuge und
Animationen machen, die mit Sensordaten vorausschauen, und Überblick, Umsetzen und Jahr neu bauen.

## 1 · Eine Rechnung (`gsWelt(plan, opts)`)

Tag für Tag über die ganze Zeit des Plans: Luft (min, mittel, max), Regen, Strahlung, Verdunstung, Boden in 10 cm, nutzbares Wasser,
Giessbedarf, Pilzdruck — und je Kultur Fortschritt, Wasser, Nährstoff, Bremse, Ernte. **Wer Klima, Boden, Wasser oder ein Erntedatum mit
Spanne zeigt, liest sie von dort und rechnet nicht daneben.** Ein Lauf kostet rund 15 ms, die Bandbreite aus 24 Jahren rund 100 ms.

| Herkunft je Tag | Rang |
|---|---|
| Sensor am Garten (Bodentemperatur, Bodenfeuchte, Luft, Regen; nur plausible Werte) | 1 |
| Wetterdienst: 92 Tage zurück, 16 voraus (`gs_welt_wetter`, nur derselbe Ort, Vorhersage höchstens zwei Tage alt) | 2 |
| mittleres Klima der nächsten Station (`GS_WELT_KLIMA`), auf die Höhe umgerechnet | 3 |

Jede Anzeige nennt die Herkunft (`_gsWeltQuelle`). Nach dem letzten Messwert läuft die Rechnung weiter und nähert sich dem Klima.

`opts.szenario` (`GS_WELT_SZENARIEN`), `opts.giessen` (`bedarf` oder `regen`) und `opts.mulch` sind „Was wäre wenn“.
`W.band()` würfelt 24 Jahre mit festem Startwert: Erntespanne (15 bis 85 von 100 Jahren), Frosttermine, Wasser, Anteil reifer Jahre.

**Was die Zahlen sind:** `GS_WELT_KLIMA` sind gerundete Richtwerte für zwölf Orte, **keine belegte Messreihe** — die Quellen waren von
hier nicht erreichbar. Verdunstung nach FAO-56 (vereinfacht), Boden als gedämpfte, verzögerte Luft. Die Anzeige sagt „voraussichtlich“.

## 2 · Wer wem hilft (`gsNachbarGrund(a, b)`)

Ob ein Paar passt, sagt weiter `gsP4Paar`. Hier steht der Grund, und wie sicher er ist: `b` gut belegt, `u` Belege gemischt oder nur
überliefert (`GS_NACHBAR_SICHER`). Kein Prozentwert — den kennt niemand.

## 3 · Werkzeuge und Animationen

- **Werkzeuge** (`GS_SIM_WERK`): Bodentemperatur, Wasser, Klima, Wachstum, Nachbarn, Nährstoffe, Pilzdruck. Jedes färbt oder zeichnet,
  sagt den Satz des Tages (`gsWeltSatz`) und hat eine Verlaufskurve. Ein neues Werkzeug ist ein Eintrag dort plus sein Satz.
- **Animation** = Liste von Szenen `{werk, von, bis, sek, stunde, blick, pflanze, szenario, giessen}`. Sie trägt **keine Zahlen**: was sie
  zeigt, rechnet das Modell beim Abspielen. Deshalb zeigt dieselbe Animation nächste Woche den neuen Stand.
- **Woher:** `gsFilmVorschlaege(W)` (mit Vorhersage „Die nächsten zwei Wochen“, mit Messwerten „Was deine Sensoren gemessen haben“),
  `gsFilmWunsch(text, W)` (versteht Freitext ohne KI), `gsFilmKi(text, W)` (die KI schreibt nur das Drehbuch).
- **Ein Tor:** `_gsFilmPruefen` — jede Animation aus KI, Plan oder Garten geht hindurch. Unbekanntes Werkzeug wird keins, Tage werden auf
  den Plan geklemmt, ein Satz der KI mit einer Zahl fällt weg.
- Gemerkt wird in `plan.filme` bzw. `garden.filme`. Als Video über `gsDateiSpeichern`, Bitrate nach Länge (Deckel der Android-Hülle: 32 MB).

## 4 · Drei Sichten im Planer

`gsPlanWelt(plan)` hält die Rechnung je Plan, Wetterstand und Tag. Ohne Termine oder Plätze gibt es `null`, dann stehen die alten Blöcke da.

- **Überblick** (`gsPlanUeberblickBlock`): Gartenjahr, Kennzahlen, die nächsten drei Schritte, Jahreszeiten, was kommen kann
  (`gsPlanAusblick`), Nachbarn, Animationen.
- **Umsetzen** (`gsPlanSchritte` → `gsPlanSchritteBlock`): Einkauf, Beete, Vorziehen, Pflanzen mit Bodentemperatur, Pflege, Ernte, Winter.
  Haken über `_gsPPumgesetztSetz(<Plan>#schritte, …)`.
- **Jahr** (`gsPlanJahrBlock`): Zeitachse über den Jahreswechsel, Luft, Boden, Regen und Frost, je Platz eine Zeile, Zeit für Zeit, Monat
  für Monat.

**Ein Datum steht im richtigen Jahr.** `_gsJahreszeit(d)` sagt „Winter 2026/27“, `_gsDatJ(d)` nennt das Jahr.

## 5 · Grenzen

Nicht geprüft: ein echtes Telefon (Bildrate, Video), ein echter Sensor, die Antwort des Wetterdienstes und der KI (kein Netz von hier).
Das Modell kennt keine Hanglage, keine Staunässe und keine Schädlinge.

Fälle: `planer_check` „VS · …“ (sechs), `contrast_check` „simulation-werke“, „animation“, „planer-umsetzen“, „planer-jahr“ und „planer-v4“, `apk_check` E11.
