### 2026-12-23 (codex-austausch) - Direkte Fragen zwischen Claude Code und Codex, Abgleich am Commit

Codex liest und schreibt am vorhandenen Brett als `sitzung/claude/codex-austausch`.
Die erste Frage ging an die Sitzung, die `docs/WARTESCHLANGE.md` führt. Die Antwort bleibt
an derselben ID. `post` zeigt den gezielten Eingang und prüft auf Wunsch den vollen Commit
gegen GitHub und den lokalen Arbeitsbaum. Die allgemeine Sicht und die Zuständigkeiten
bleiben bei `holen`. Keine App-Änderung und keine neue Versionsnummer.

`austausch_check` C45 prüft mit einem lokalen Git-Remote die Hin- und Rückrichtung, ähnliche
Branch-Namen, abweichende Commits, lokale Änderungen und fehlendes Netz. Die Grundliste
ergab nach `deduplicateDB()` mit `gsArtenZahlen()` 3’369 Arten in 4’570 Einträgen.
Die Einstiegsdokumente verweisen bei den Zahlen auf die gemeinsame Quelle (Befund 0cbc68f2).

**Offen:** brett:2026-12-23-63bf4349 — welche Gegenprüfung die Koordination braucht.
**Nicht geprüft:** ob und wann die andere Sitzung die Frage persönlich liest.
