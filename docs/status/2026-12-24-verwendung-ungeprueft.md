### 2026-12-24 - v33.161: Was niemand geprüft hat, wird nicht zum Essen empfohlen

**Anlass:** Eilauftrag der Koordination (G-04), Beleg der Codex-Sitzung (Eintrag 19d61f6c auf ihrem Branch). Auf 1'383 Einträgen aus einer Buch-Einlese stand unter „Verwendung (Küche
& Alltag)“ derselbe Satz: „Junge Blätter, Blüten oder Samen je nach Art verwendbar. Vor Verzehr sicher bestimmen.“ Darunter sind Tabak, Gelbe Narzisse, Kaiserkrone, Aronstab und
Kronwicke. v31.89 hatte ihn nur von den 25 Einträgen genommen, die der Datensatz selbst giftig nennt.

**Geändert:**
- Beim Laden wird der Satz ersetzt: „Zur Verwendung liegt keine geprüfte Angabe vor.“ Er steht so auf der Artenseite, im Chat ohne Internet und auf der Scan-Karte und geht durch die
  Übersetzung. Keine Stufe, keine Warnung und keine Zeile in `data/plants.v1.js` ist geändert.
- Die Korrektur läuft auf beiden Ladewegen der Liste. Kam die Liste erst im zweiten Versuch, lief sie bisher nie: Dann stand der Satz auf allen 1'408 Einträgen, auch auf Eisenhut.
- Die Suche liest den neuen Satz nicht. „Samen“, „Blüten“ und „Blätter“ finden darum je rund 1'350 Arten weniger, nämlich die, die nur der Sammelsatz nannte; der erste Treffer bleibt.

**Geprüft:** `scan_check` NG2 vergleicht jeden Eintrag mit der rohen Datei: 1'383 neutral, 25 giftige unverändert, 3'162 eigene Angaben Wort für Wort gleich. Auf v33.160 ist er rot.
`offline_check` 23b misst den zweiten Ladeweg. 10 Gegenproben, jede einzeln rot. Die 44 kritischen Verwendungstexte der Codex-Sitzung sind alle dabei. Bei ihr bleiben die Artzuordnung von FD0204 und die Beschreibungen der Einlese.

**Offen:** nichts
**Nicht geprüft:** die Übersetzung des neuen Satzes (sie kommt aus der Datenbank; bis dahin steht er in allen Sprachen auf Deutsch); ob einzelne dieser Arten giftig sind.
