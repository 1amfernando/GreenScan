### 2026-12-24 - v33.158: Beim Kontowechsel bleibt nichts vom vorigen Konto

**Anlass:** Fernando gab am 24.12. das Ja zum Umbau (brett e4cb, 3dee). Nachgestellt: Wies der Server das Refresh-Token von Konto A ab und meldete
sich danach Konto B am selben Gerät an, gingen Pflanzen und Ernten von A im Namen von B hinaus, und Linas Gespräch, Scan-Foto, XP-Puffer und
Schlüssel von A lagen noch im Arbeitsspeicher.

**Geändert:**
- Meldet sich ein anderes Konto an, wird zuerst geräumt wie beim Abmelden, bevor dessen Kennung im Speicher steht (`_gsKontoWechselRaeumen`, `sbSaveSession`).
- Anders als am Brett vorgeschlagen wird beim Token-Ablauf selbst nichts geräumt: Dasselbe Konto findet nach dem Wiederanmelden alles Ungesendete vor.
- Abmelden mit einem vorgemerkten Garten-Plan, den diese Sitzung nie abgleichen konnte: Es wird vorher einmal abgeglichen, dann geht der Plan hinaus
  (höchstens 2,5 s zusätzlich). Bleibt die Cloud unlesbar, wird sie nicht überschrieben.
- Ungesendete Rückmeldungen: Wechselt die Person, während sie hinausgehen, hört der Versand auf (Fund der Gegenprüfung).

**Basis:** v33.157 (#432), das dieselben Funktionen ändert. Die Liste aller Schlüssel, die gehen und bleiben, steht im Text von #466.

**Prüfstände:** `sicherheit_check` 71_person „Sitzung a“ und „Sitzung b“, vorher beide rot; vier Gegenproben, je Teil eine, rot an der erwarteten Stelle.

**Offen:** nichts

**Nicht geprüft:** auf echten Geräten und gegen die lebende Datenbank. Was A nach einem Token-Ablauf nicht senden konnte, geht verloren, wenn sich
danach ein anderes Konto anmeldet; das war vorher auch so.
