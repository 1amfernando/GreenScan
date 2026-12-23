# Dein Garten in 3D, Garten-Gedächtnis, Sensoren

> Stand 22.12.2026 · seit v33.134 · gehört zu `docs/PLANER-V4.md`

**Auftrag (Fernando):** In „Mein Garten“ steht immer ein aktuelles 3D-Modell mit genau dem, was der Garten wirklich hat. Der Planer
fragt nichts zweimal, und sobald es Sensoren gibt, kommen die Angaben von dort.

## 1 · Das Modell wird gerechnet, nie gespeichert

`gsGartenModell(g)` baut es bei jedem Öffnen aus `gardens`, `gs_plantings`, fälligen Aufgaben, Geräten und Wetter. Es hat die Form eines
Plans, darum zeigt dieselbe Ansicht (`gsSimOeffnen`) beides; `plan.garten` schaltet den Garten-Modus ein. Das Bild auf der Gartenkarte
(`_gsG3Malen`) liegt nur im Arbeitsspeicher und gilt, solange `_gsG3Signatur` gleich bleibt.

| Frage | Antwort |
|---|---|
| Wo steht eine Pflanze? | `x_m, y_m, w_m, h_m` an der Pflanzung (`platz_in` = Garten). Altbestand: „Position x/y m“ aus der Notiz. Sonst angeordnet und als **geschätzt** gezeigt |
| Wie gross ist sie heute? | Pflanzdatum und Kulturdaten des Planers. Unbekannte Art: angenäherte Gestalt, und die Karte sagt es |
| Ist sie reif? | „voraussichtlich“, nie bei einer giftigen oder nicht prüfbaren Art (`_gsPflanzeGiftig`). Nach der Erntezeit: welk, „Abgeräumt?“ |
| Haus, Baum, Hecke, Weg … | `garden.dinge` (`GS_GARTEN_DINGE`, höchstens 24), gelesen nur über `gsGartenDinge` |
| Wetter | nur ein Stand von höchstens vier Stunden; sonst keine Aussage |

Einrichten (✏️): Pflanzen und Dinge ziehen, drehen, vergrössern. Geschrieben wird über `_gsPflanzungSetzen` und `_gsGartenSetzen`; sagt
der Speicher Nein, kommt der alte Stand zurück. Eine Aufgabe erledigt `gsQuickDone` — derselbe Weg wie überall.

## 2 · Was der Planer vom Garten nimmt

- **Gedächtnis** (`_gsPlanMerken` → `_gsPPwissenSetzen`): Norden, Form, Umriss, Feuchte, pH am Garten; Personen, Stufe, Einschränkungen und
  letzte Wünsche in `garden.planer`. Kein neuer Speicher-Schlüssel, es reist mit `gs_gardens`. Gemerkt wird nur, was von Hand gesetzt wurde.
- **Sensoren** (`GS_PLAN_SENSOR`, `gsGartenSensorAngaben`): Bodenfeuchte (Median aus 14 Tagen, ab 12 Werten an 3 Tagen), Licht (Stunden über
  25 000 lx, Median ab 3 vollen Tagen), pH (jüngste 400 Tage). Beim Übernehmen geht der Sensor vor dem gespeicherten Wert. Jede Angabe nennt
  Gerät und Alter. Ein Sensorwert wird nicht am Garten gespeichert.
- **Schatten** (`gsGartenSchatten`): Haus, Baum und Hecke werfen gerechnete Lichtzonen aufs Beet; ohne bekannten Norden keine Aussage.
- **Bestand** (`_gsPlanAusGarten`): Was mit bekanntem Platz steht und im Zeitraum noch da ist, bleibt; der Haken im Fenster schaltet es ab.
- **Live-Entwurf** (`_gsPPliveRechnen`): rechnet beim Tippen den ganzen Plan ohne KI.

Zurück in den Garten geht ein Plan mit `gsPPalles` (alles) oder `gsPPumsetzen` (einzeln), beide über `_gsPlanPflanzung`.

## 3 · Grenzen

- Schwellen für Feuchte und Licht sind Richtwerte; die Feuchte hängt vom Boden und vom Gerät ab.
- Pflanzen aus „Meine Pflanzen“ ohne Garten stehen nicht im Modell — die App weiss nicht, wo.
- Ein echter GreenScan-Sensor und ein echtes Telefon sind nicht geprüft.

Werkzeuge, Vorhersage und Animationen aus Messwerten gelten auch hier: `docs/VORAUSSICHT.md`.

Fälle: `planer_check` G1–G7, `contrast_check` „garten-3d“.
