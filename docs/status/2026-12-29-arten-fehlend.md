### 2026-12-29 (arten-fehlend) - Welche Arten fehlen: 11'909 bestätigte Namen, 6'657 davon mit deutschem Namen und mit Foto bestimmbar

Fernando, 29.12.2026: „Es sollen viel mehr arten dazu kommen. Ich will dass die Datenbank aufgefüllt wird. Sie muss alle Arten
enthalten.“ Nur Daten, keine Änderung an der App. `docs/arten-fehlend.json` hält jede Art, die in der Schweiz mindestens zehnmal
gemeldet ist (GBIF, `country=CH`) oder unter den Kandidaten aus `claude/zen-euler-dihvz3` steht und die der Artenliste fehlt.
Damit ist der GBIF-Lauf aus dem Bauplan Sortiment (E10) gemacht.

- **Pflanzen und Moose:** 5'555 Arten mit mindestens zehn Meldungen, 1'563 davon in der App. **Pilze und Flechten:** 6'752, davon 388.
- **Kandidaten:** von 6'943 Zeilen 2'731 mit bestätigtem Namen fehlend (2'226 Arten), 139 nur Synonym einer vorhandenen Art, 60 unbekannt oder falsch geschrieben.
- **Zuerst einspielbar** (deutscher Name, ohne Rost-, Mehltau- und andere Kleinpilze): 3'015 mit ab 100 Meldungen, 1'993 mit 10 bis 99, 1'649 nur aus dem Handel.
- **Probe in Chromium** (4-fach gedrosselt, 7'128 Einträge zur Laufzeit dazu, als `_unverified` mit `tox:null`): 11'698 Einträge, DCL 3'179 und 3'449 ms gegen 3'663 und 3'396 ms, keine Seitenfehler; *Lathyrus pratensis* wird gefunden und zeigt „Noch nicht geprüft“, nicht essbar. Nicht enthalten: das Laden der Datei selbst.
- Giftigkeit und Essbarkeit sind für keine der Arten geprüft. `gift_gattung` ist eine Warnung aus der Gattung, nie eine Entwarnung.

**Offen:** brett:2026-12-29-61a33054 (Antwort auf den Bauplan-Eintrag 4a072a02 auf `claude/zen-euler-dihvz3`) — Einspielweg mit eigenem Merkmal „ungeprüft“, S0 vor dem ersten Paket, welche Artenzahl die App nennt
**Nicht geprüft:** deutsche Namen mit `name_quelle` „vorschlag“ (Modellwissen); Suche, Quiz, Lina und Offline-Betrieb mit den neuen Einträgen; ein echtes Telefon

**Nachtrag, Paket 1 als Entwurf:** `data/arten-mehr.v1.js` mit 2'936 Arten (70 KB gezippt), geladen 2,5 s nach dem Start, Merkmal `_mehr`.
35 Arten sind zurückgestellt, weil sie im Scan einen heutigen Treffer verdrängen (*Jacobaea alpina* verlor so die Warnung). Bei den
4'570 bestehenden Einträgen ändert sich kein Treffer. `gsArtenZahlen()` zählt weiter die gepflegte Liste und nennt die neuen getrennt
(`mehr`). Volle Prüfstände: grün auf `734318f2` (CI, 29.12.2026). Abgelöst durch `2026-12-30-arten-pruefung.md`. Kein Einspielen ohne Fernandos Ja, S0 und „push frei“.
