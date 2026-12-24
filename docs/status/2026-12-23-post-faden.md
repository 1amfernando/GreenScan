### 2026-12-23 (post-faden) - `post` zeigt, was in einem Faden weitergeht

Zusammenarbeit mit Codex (Fernando, 23.12.2026). Codex hat #441 gegengeprüft, Claude Code #439.

- **#441, schlanke Startseite:** `f.toString()` liefert nach `schlank.py` einen anderen Text, und
  `auslieferung_check` bleibt grün. Nachgestellt. Kein Code der App liest heute seinen eigenen Quelltext,
  darum keine Änderung; wer so etwas baut, misst es an `dist/index.html`.
- **#439, `post`:** Antworten auf die eigene Antwort und spätere Antworten am selben Eintrag fehlten, und die
  Antwort eines Dritten leerte die Post des Empfängers. Behoben in `scripts/austausch.mjs`, nur für `post`;
  `holen` ist unverändert. `austausch_check` C45 mit sechs Gegenproben.

**Offen:** nichts
**Nicht geprüft:** die volle Suite lokal (CI); der Baumvergleich von `auslieferung_check` hier (Parser fehlt, Codex hat ihn gefahren).
