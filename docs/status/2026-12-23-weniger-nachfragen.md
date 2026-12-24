### 2026-12-23 - Weniger Nachfragen: Stufe 2 und 3 des Agenten-Netzes, Erlaubnisliste im Repo (keine App-Änderung)

**Auftrag (Fernando):** „Ich will nicht mehr immer bei jedem Agenten etwas akzeptieren müssen. Deshalb schau das alles
selbstständig läuft."

**Gemessen (23.12.2026, die jüngsten Ereignisse von fünf Cloud-Sitzungen, alle im Modus Auto oder ohne Angabe):**
- Eine Sitzung bekam in 22 Minuten sieben „Approve"-Fragen, alle zu Supabase (sechsmal `execute_sql`, einmal
  `apply_migration`), Grund jedes Mal `mcpServerPolicy`: die Einstellung des Connectors, nicht das Repo.
- Eine weitere fragte einmal nach einem Schlüssel (das bleibt so). Bash fragte in den Cloud-Sitzungen in diesem Ausschnitt nie.
- Eine Sitzung auf dem Mac wartete auf „Approve Bash". Ihr Modus ist von hier nicht lesbar.
- Dazu Fragen der Agenten selbst: mehrere Sitzungen warteten zugleich auf eine Antwort von Fernando; §4 stand noch auf Stufe 1.

**Geändert:**
- `docs/AGENTEN-NETZ.md` §4: Stufe 2 und 3 gelten; eine Liste, was Fernandos Ja braucht; Fragen gebündelt über den Koordinator.
  CLAUDE.md §5, `docs/memory/08-arbeitsweise.md`, `docs/austausch/README.md` und `holen` sagen dasselbe.
- `.claude/settings.json` (neu): Brett, Prüfstände, `git add/commit`, `git fetch` ohne Rückfrage. Bewusst nicht darin: `git push`,
  freies `node`, `gh api`, `execute_sql` (kann auch schreiben).

**Nur Fernando kann:** im Supabase-Connector `execute_sql` umstellen; auf dem Mac den Modus Auto wählen.

**Offen:** nichts
**Nicht geprüft:** ob die Regeln auf dem Mac greifen (erst nach dem Merge und in einer neuen Sitzung); der Modus der Mac-Sitzungen.
