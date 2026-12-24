### 2026-12-23 - v33.146: Lina warnt auch beim Sammeln und bei „nicht giftig“

**Anlass:** drei Befunde vom Brett (36ab, 9601, 5c97), auf v33.141 nachgemessen. Linas Gift-Gegenprobe las nur Zusagen zum Essen.

**Geändert:** `_gsLinaZusageMehr` und `_gsLinaZusageScan` neben der Gegenprobe, aufgerufen in `gsLinaSend`, im Scan-Chat und beim Kartentext, nur
wenn sonst nichts warnt. Gleicher Warnsatz wie bisher. `_gsLinaSicherheit`, `_gsLinaGiftGenannt`, `_gsArtenTreffer` sind byte-gleich mit main.

**Zweite Fassung (blinde Probe des Koordinators):** 192 falsche Entwarnungen in frischen Sätzen, die erste Fassung warnte bei 47, auf Französisch bei
keiner: die Artenliste kennt nur deutsche und lateinische Namen. Dazu kamen die fremden Namen der Notfall-Erkennung (EINE Liste, `namen2` ergänzt),
Zusammensetzungen („Eibenbeeren“), Tee und Trinken und eine umgekehrte Regel: fragt jemand, ob eine giftige Art giftig, essbar oder für Kind und Tier
in Ordnung ist, und die Antwort warnt nirgends, warnt die App. Offene Fragen („Wie giesse ich …“) sind ausgenommen.

**Gemessen von der Koordination**, 600 frische Paare von 25 Schreibern, die den Code nicht kannten (`main` v33.144 gegen diesen Stand vor dem letzten Fund):

| | vorher | jetzt |
|---|---|---|
| falsche Entwarnungen mit Warnung (von 200) | 13 | 97 |
| harmlose Antworten mit Warnung (von 200) | 0 | 1 |
| selbst warnende Antworten mit zweiter Warnung (von 200) | 0 | 4 |

Je Sprache (von 40): de 24, en 24, fr 17, it 17, es 15. Alle 62 bisherigen Warnungen kommen wortgleich, kein Notfall wird leiser. Der eine Fehlalarm
(„champignon de Paris“ als Karbol-Champignon) ist danach behoben. **Jede zweite falsche Entwarnung bleibt still**, der Hinweis ersetzt keine Bestimmung.

**Offen:** brett:2026-12-24-aac3959c (giftige Teile essbarer Nutzpflanzen), brett:2026-12-08-dc96, brett:2026-12-08-60ab — Regel F nach einem Scan und der Name „Wandelröschen“, beide nicht angefasst.
**Nicht geprüft:** echte Antworten eines Modells (von hier antwortet keines). Still bleiben Tabellen und eine
verharmlosende Antwort, wenn die Frage weder nach Gift noch nach Essen, Sammeln, Kind oder Tier fragt.
