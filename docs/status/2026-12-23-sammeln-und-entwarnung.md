### 2026-12-23 - ohne Nummer: Lina warnt auch beim Sammeln und bei „nicht giftig“

**Anlass:** drei Befunde vom Brett (36ab, 9601, 5c97), auf v33.141 nachgemessen. Linas Gift-Gegenprobe las nur Zusagen zum Essen.

**Geändert:** `_gsLinaZusageMehr` und `_gsLinaZusageScan` neben der Gegenprobe, aufgerufen in `gsLinaSend`, im Scan-Chat und beim Kartentext, nur
wenn sonst nichts warnt. Gleicher Warnsatz wie bisher. `_gsLinaSicherheit`, `_gsLinaGiftGenannt`, `_gsArtenTreffer` sind byte-gleich mit main.

**Gemessen:** acht Behauptungsformen (de/fr/it/en/es) über alle Namen: 766 von 766 giftigen (Stufe ≥ 3 oder `toxic`) warnen, 4 von 2'499 übrigen
auch (Wacholder und Schwefelkopf mit giftigem Namensvetter, Rosskastanie zu Recht, Oscillatoria). Freie Sätze einer blinden Gegenprüfung: 80 von 85
falschen Entwarnungen warnen (vorher 52), von 66 harmlosen Sätzen 2 (Holunderblüten sammeln; Holunder steht in der Liste als giftig).
Diese Sätze kennt der Code jetzt, die Zahl gilt also nicht für neue.

**Offen:** brett:2026-12-08-dc96, brett:2026-12-08-60ab — Regel F nach einem Scan und der Name „Wandelröschen“, beide nicht angefasst.
**Nicht geprüft:** echte Antworten eines Modells (von hier antwortet keines). Still bleiben Tabellen und Umschreibungen wie „wegen Gift musst du
dir keine Sorgen machen“.
