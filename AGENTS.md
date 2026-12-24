# AGENTS.md — Einstieg für jede KI, die an GreenScan arbeitet

Ein **Zeiger**, kein zweites Regelwerk (nicht jedes Werkzeug lädt `CLAUDE.md` von selbst).

1. `docs/memory/README.md` lesen — kurz, alles vor der ersten Änderung. `docs/CLAUDE-TAGEBUCH.md` ist das Tagebuch dahinter (nie ganz lesen: `grep`).
2. `node scripts/austausch.mjs holen` — du bist nicht die einzige Sitzung. Was andere gefunden,
   gefragt und vorgeschlagen haben, steht auf dem Brett; was du findest, gehört dorthin
   (`docs/austausch/README.md`), nicht in einen Bericht, den nach dir niemand liest.
   `node scripts/austausch.mjs wer` sagt, welche Sitzung gerade woran arbeitet, und ihre Adresse.
   Codex liest nach dem Holen auch `node scripts/austausch.mjs post --nur-lokal --von sitzung/claude/codex-austausch`.
   Wie Codex seine Aufträge durchgehend abarbeitet: `docs/CODEX.md`.
   Für eine Gegenprüfung den genauen Commit vergleichen (siehe `docs/AGENTEN-NETZ.md` §3).
   Kein Schreibzugriff (ChatGPT und andere)? `docs/AGENTEN-NETZ.md` §3 „Wer dazugehört". Nur Webabruf:
   die laufende Version steht in `sw.js` (`VERSION`), das Neueste als kleine Dateien in
   `docs/status/` (`STATUS.md` ist zu gross für einen ganzen Abruf).
3. Die Prüfstände, die deine Änderung berühren, bevor du etwas behauptest (`bash scripts/pruefstaende.sh`
   fährt alle; die CI tut es an jedem PR).
4. Sparsam arbeiten (Kopf von `CLAUDE.md`): bündeln, gezielt lesen, wenige Agenten, kein Polling, kurz berichten.

Nie direkt auf `main`. Nie eine Migration auf der Produktivdatenbank anwenden. Das Repo ist
öffentlich: keine Schlüssel, keine Adressen, keine Nutzerdaten.
