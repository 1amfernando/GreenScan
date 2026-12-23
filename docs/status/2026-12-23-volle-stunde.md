### 2026-12-23 - Prüfstand: `einstellungen_check` war kurz vor jeder vollen Stunde rot (keine App-Änderung)

**Anlass:** Fernando: „Alles rote noch fixen“. #380 war seit dem 08.12. rot an „EINE Aufgaben-Meldung je Tag …“
(CI-Lauf 48117305425); derselbe Kopf ist hier zweimal grün.

**Ursache:** der Fall setzte das Ende der Stille-Zeit auf `h + 1` und verlangte eine Verzögerung über 1'000 ms. Der CI-Lauf
fuhr ihn um 17:59:59 — gemessen 430 ms. Die App rechnet richtig (`gsNotif.stille`).

**Behoben:** das Ende liegt an allen drei Stellen bei `h + 2`, also immer mindestens eine Stunde weg, auch wenn die Stunde
mitten im Fall wechselt.

**Gegenprobe (Uhr gestellt):** 600 ms vor der vollen Stunde alt rot (`stilleDelays: [600]`), neu grün; Stundenwechsel
mitten im Fall alt zwei Fälle rot, neu grün; ohne gestellte Uhr 39/0.

**Offen:** nichts
**Nicht geprüft:** nichts — nur ein Prüfstand geändert, keine Datei der App.
