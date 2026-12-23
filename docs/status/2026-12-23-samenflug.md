### 2026-12-23 (samenflug) - Samenflug ersetzt den BlattFänger (Versionsnummer folgt)

**Auftrag:** Fernando: das Spiel darf ins Menü und soll neu erfunden werden; das Blätterfangen war ihm zu naheliegend. Er hat unter drei
Vorschlägen den Samenflug gewählt und am 23.12.2026 Ja dazu gesagt, ihn live zu stellen. Neu gebaut auf main fb07652 (v33.129).

**Gebaut:** Ein Samen im Wind, ein Daumen; wo er landet, wächst ein Baum, und der eigene Wald ist Bestweite und Sprungbrett zugleich.
Entwurf: `docs/superpowers/specs/2026-12-22-samenflug-design.md`. Code in `assets/game/samenflug.v1.js`, erst beim Betreten geladen
(auch in `sw.js` und `android/build.sh`). Im Menü, unter „Mehr“ und in der Menü-Suche. Wald, Bestweiten, Aufträge und der laufende Flug
speichern sich selbst (`gs_samenflug`, je Konto, bleibt beim Abmelden). Der alte Spielstand `gs_farm` wird nicht angefasst.

**Prüfstand:** `robust_check`, zwei Fälle „Samenflug“ anstelle der zwei Fälle „BlattFänger“; Prüfsumme der Spieldatei nachgezogen,
`statik_check` kennt `GSSamen`.

**Gemessen (lokaler Testbrowser, 375×812):** 60 Testflüge landen ohne Fehler, Start aus dem Menü, Spielfenster liegt über der ganzen
Seite ohne eigene Ebenen-Angabe, „Zurück“ schliesst, der Flug ist gespeichert und lässt sich fortsetzen, Überschrift lesbar.

**Offen:** nichts aus dem Brett. Wald und Bestweiten liegen nur auf dem Gerät. Die Schwierigkeit ist mit einem Testpiloten eingestellt.

**Nicht geprüft:** echtes Telefon, Ton und Vibration, Spielgefühl durch Menschen, Prüfstände in der CI, fr/it/en/es.
