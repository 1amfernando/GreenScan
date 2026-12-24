### 2026-12-24 - v33.163: Der Scanner erklärt, wenn die Kamera nicht will

**Anlass:** Beim Ansehen der App gefunden. Wer die Kamera noch nie erlaubt hatte und Nein tippte, sah im Scanner „Kamera wird gestartet…“, ohne Ende. Dasselbe geschah,
wenn keine Kamera da war oder eine andere App sie benutzte. Davor kam ein kurzer Hinweis mit dem Text des Browsers, zum Beispiel „Kamera-Zugriff: Requested device not
found“. Das Fehlerbild mit Grund und „Foto hochladen“ gab es längst. Dorthin kam nur, wer die Kamera schon einmal erlaubt hatte. So war es seit v32.33.

**Geändert:**
- Auf jedes Nein steht das Fehlerbild da: Grund, Rat, „Foto hochladen“ und, wo ein zweiter Versuch hilft, „Kamera erneut öffnen“.
- Ein Satz je Grund (`_gsKamGrund`) für alle sechs Wege zur Kamera: Scanner, Pflanzendoktor, Garten-Scan und drei Lichtmessungen.
- Der Rat passt zum Ort: in der Android-App die Telefon-Einstellungen, in einem Browser ohne Kamera (oft der eingebaute einer anderen App) Chrome und Safari.
- Oben links führt ein ✕ hinaus. Vorher gab es auf dem Fehlerbild keinen sichtbaren Weg zurück.
- Im Dunkelmodus ist der Text lesbar (vorher 1,5 : 1 und 2,1 : 1).

**Geprüft:** `kamera_check` Teil 1c geht den Weg ohne gestellte Erlaubnis, sechs Fragen; gegen den Stand davor sind fünf rot. `contrast_check`, `touch_check` und
`a11y_check` messen den Scanner jetzt in beiden Bildern. 9 Gegenproben, jede einzeln rot. Hell und dunkel bei 412 und 360 px angesehen.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon mit echter Erlaubnis-Frage, Safari und Firefox, die eingebauten Browser anderer Apps. Die neuen Sätze stehen in anderen Sprachen auf
Deutsch, bis der Übersetzer sie geholt hat.
