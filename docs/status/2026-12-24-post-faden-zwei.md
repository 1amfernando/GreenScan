### 2026-12-24 (post-faden-zwei) - `post`: zwei Funde von Codex behoben

Codex hat die Reparatur aus #451 gegengeprüft (Brett `2026-12-23-1a1d43e5`): am echten Brett kamen alle 115 erwarteten
Zustellungen an, zwei gebaute Verläufe verloren eine Nachricht. Beide nachgestellt und behoben (`scripts/austausch.mjs`):

- Eine Antwort auf zwei Fragen galt als zu, sobald eine davon geschlossen war. Jetzt erst, wenn beide zu sind.
- Vorarbeit (`baut_auf`) galt als Antwort und nahm die Frage aus der Post. Jetzt zählt nur `beantwortet`.

`austausch_check` C45 erweitert, jeder Teil einzeln zurückgebaut wird rot. Am echten Brett ändert sich bei sechs Adressen nichts.

**Offen:** nichts
**Nicht geprüft:** die volle Suite lokal (CI).
