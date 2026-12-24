### 2026-12-23 - ohne Nummer: Lina warnt auch beim Sammeln und bei „nicht giftig“

**Anlass:** drei Befunde vom Brett (36ab, 9601, 5c97), auf v33.141 nachgemessen. Linas Gift-Gegenprobe las nur Zusagen zum Essen.

**Geändert:** `_gsLinaZusageMehr` und `_gsLinaZusageScan` neben der Gegenprobe, aufgerufen in `gsLinaSend`, im Scan-Chat und beim Kartentext, nur
wenn sonst nichts warnt. Gleicher Warnsatz wie bisher. `_gsLinaSicherheit`, `_gsLinaGiftGenannt`, `_gsArtenTreffer` sind byte-gleich mit main.

**Zweite Fassung (blinde Probe des Koordinators):** 192 falsche Entwarnungen in frischen Sätzen, die erste Fassung warnte bei 47, auf Französisch bei
keiner: die Artenliste kennt nur deutsche und lateinische Namen. Dazu kamen die fremden Namen der Notfall-Erkennung (EINE Liste, `namen2` ergänzt),
Zusammensetzungen („Eibenbeeren“), Tee und Trinken und eine umgekehrte Regel: fragt jemand, ob eine giftige Art giftig, essbar oder für Kind und Tier
in Ordnung ist, und die Antwort warnt nirgends, warnt die App. Offene Fragen („Wie giesse ich …“) sind ausgenommen.

**Gemessen:** 60 selbst geschriebene falsche Entwarnungen, je 12 in de/fr/it/en/es: 4 warnten vorher, jetzt 59. Der Code wurde mit ihnen nachgebessert,
die Zahl gilt also nicht für neue Sätze. Von 150 harmlosen oder selbst warnenden Antworten warnen 2, beide aus der alten Prüfung.
Vorlagen-Test über alle Namen: 766 von 766 giftigen, 4 von 2'499 übrigen; eine Vorlage, keine Abdeckung.

**Offen:** brett:2026-12-08-dc96, brett:2026-12-08-60ab — Regel F nach einem Scan und der Name „Wandelröschen“, beide nicht angefasst.
**Nicht geprüft:** echte Antworten eines Modells (von hier antwortet keines). Still bleiben Tabellen und eine
verharmlosende Antwort, wenn die Frage weder nach Gift noch nach Essen, Sammeln, Kind oder Tier fragt.
