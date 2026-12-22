# Routine-Einträge: ein Eintrag, eine Datei

Seit dem 22.12.2026 ist jeder **neue** Eintrag eine eigene Datei in diesem Ordner. Vorher stand er zuoberst in
`STATUS.md` §0; die älteren stehen weiter dort.

**Warum.** Jede Sitzung schrieb an dieselbe Zeile derselben Datei. Gemessen mit `git merge-tree` über jedes Mal, das ein
Branch seit dem 16.11.2026 `main` hereingeholt hat (Geschichte von `main` und den laufenden Branches, 67 rechenbar):
39-mal gab es einen Konflikt, 37-mal in `STATUS.md`, und 20-mal war der neue Eintrag der einzige Grund. Jeder kostet
Handarbeit und einen neuen Kopf, an einem offenen PR auch eine CI-Stunde. Zwei Dateien nebeneinander kollidieren
nicht — so macht es das Brett seit dem 11.11.

## Schreiben

1. `node scripts/austausch.mjs naechste` nennt das freie Kürzel und den Dateinamen: `docs/status/<JJJJ-MM-TT>-<kürzel>.md`.
   Ohne Kürzel geht ein sprechender Name mit mehr als drei Zeichen (`2026-12-23-v33-121.md`): Kleinbuchstaben, Ziffern,
   Bindestrich.
2. Die erste Überschrift wie bisher, mit Datum und Kürzel des Dateinamens: `### 2026-12-23 (lo) - v33.121: <ein Satz>`.
3. Die zwei festen Zeilen:

   ```
   **Offen:** brett:<id>, brett:<id> — ein Halbsatz dazu      (oder: **Offen:** nichts)
   **Nicht geprüft:** was von hier aus nicht messbar war
   ```

Zwei Einträge sind zwei Dateien, und ein Kürzel meint **einen** Eintrag. Wer einen Eintrag berichtigt, ändert seine
Datei. Der Stand (§1, dort misst der Prüfstand die Zahlen nach) und die offenen Punkte (§2) bleiben in `STATUS.md`.

`austausch_check` A4 prüft **jede** Datei hier: Name, Datum, Kürzel, ein Eintrag, die zwei Zeilen, jede genannte
`brett:<id>`. **Dasselbe Kürzel zweimal ist rot:** in §0 stiessen zwei solche Einträge beim Zusammenführen aneinander,
zwei Dateien mit verschiedenem Datum gehen still zusammen. Wer noch nicht auf `main` ist, nimmt das nächste freie.

## Lesen

`ls docs/status/2* | tail -5` — die neuesten stehen zuletzt. Ohne Klon: der Ordner auf GitHub; jede Datei ist klein genug
für einen Webabruf (`STATUS.md` mit 1,1 MB ist es nicht).

Ein Branch, der seinen Eintrag noch oben in `STATUS.md` §0 trägt, muss nichts ändern: Prüfstand und `naechste` lesen
beide Formen.
