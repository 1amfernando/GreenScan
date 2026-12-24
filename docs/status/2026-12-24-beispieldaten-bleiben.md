### 2026-12-24 - Prüfstände: jeder Fall beginnt mit den Beispieldaten

**Anlass:** brett 27f30859. Ein Fall, der abmeldet, räumt die Beispieldaten, wie er soll. Alle Fälle danach auf derselben Seite liefen ohne Pflanzen, Gärten und Geräte: in `scan_check`
51 von 171 der Hauptliste und 43 von 47 des SL-Blocks, in `sensor_check` 35 von 99. Keiner davon war rot.

**Geändert:** `scripts/_saat.js` merkt sich die Beispieldaten beim Start und stellt sie vor jedem Fall wieder her. Fehlt danach eine der sechs Listen, ist der Lauf rot. Dazu bekommt jeder
Block von `scan_check` seinen eigenen Gerätespeicher. An der App ändert sich nichts, darum keine neue Version.

**Geprüft:** Beide Prüfstände vollständig mit den Daten: `scan_check` 271, `sensor_check` 99, 0 rot. Die Lücke hatte keinen Fehler verdeckt. Zwei Gegenproben rot: Der Helfer stellt
nichts wieder her; er merkt sich keinen Stand. Auch `planer_check` (27 von 80 Aufrufen nach einem Abmelden) lief einmal mit den Daten, 79 grün.

**Offen:** nichts
**Nicht geprüft:** `quiz_check` (16 von 22 Aufrufen nach einem Abmelden), `speicher_check` (7 von 32) und `backup_check` (4 von 6) laufen weiter ohne die Daten; ob einer
ihrer Fälle sie bräuchte, ist nicht gemessen.
