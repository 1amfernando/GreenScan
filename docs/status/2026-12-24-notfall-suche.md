### 2026-12-24 - v33.162: Im Notfall die richtige Nummer zuerst, auch in der Arten-Suche

**Anlass:** Seit v33.151 nennt der Satz in den Chats bei einem Stich die 144. Das Fenster aus der Menü-Suche nannte weiter bei jedem Notfall zuerst die 145 und fragte
nach Pflanze oder Pilz. Und wer „Tollkirsche gegessen“ in die Arten-Suche tippte, las „Keine Einträge gefunden“.

**Geändert:**
- Eintrag und Fenster richten sich nach dem Treffer: Vergiftung 145, Stich oder Biss 144, beim gestochenen Tier zuerst die Tierarztpraxis und darunter die Nummern,
  falls ein Mensch betroffen ist. Eine Funktion entscheidet das für Satz, Fenster und Eintrag (`_gsNotfallWen`). Alle Nummern kommen aus `GS_NOTFALL_NUMMERN`.
- Über der Artenliste steht bei einem Notfall dieselbe Zeile wie in der Menü-Suche: rot bei „dringend“, ruhig bei einem Hinweis. Ganze Sätze liest sie erst in der
  Pause beim Tippen, und wer weitertippt, behält sie.

**Geprüft:** `nutzersicht_check` E24, ohne diese Änderung rot (23 Klagen); sechs Sätze in beiden Suchen, jedes Fenster angetippt. Keiner der 6'765 Artnamen und keiner ihrer
60'028 Anfänge bringt die Zeile. 18 Gegenproben rot. Hell und dunkel angesehen.

Dazu ein Prüfstand, der wackelte: NM1 bis NM9 (`scan_check`) stellten ein Konto nur halb her, und der Abgleich, der alle zwei Minuten läuft, hielt es für einen Kontowechsel.
Mit einem Abgleich alle 0,3 Sekunden vorher 2 von 2 Läufen rot, jetzt 12 von 12 grün, sechs davon unter Volllast.

**Offen:** brett:2026-12-24-47247830 — andere Prüfstände stellen ein Konto weiter nur halb her
**Nicht geprüft:** ein echtes Telefon (Antippen von `tel:`), ein Vorleseprogramm, echte Eingaben von Nutzern.
