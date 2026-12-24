### 2026-12-24 - v33.147: Notfall auf Mundart

**Anlass:** „S Maitli het Goldregeschote im Mul gha“ zeigte keine 145. Von 10'074 Notfällen in vier Mundarten (Bern, Zürich, Wallis, Basel) waren 3'402 dringend;
auf Hochdeutsch sind es alle.

**Geändert** (Lina, Scan-Chat, Chat ohne Internet und Menü-Suche fragen dieselbe Funktion):
- Ein Satz mit Mundart-Wörtern wird einmal Wort für Wort auf Hochdeutsch gelesen, dieselben Regeln laufen ein zweites Mal. Es gilt die höhere Stufe, nie die tiefere.
- Haushaltsmittel: „Mein Kind hat Putzmittel getrunken“, „Spülmittel in die Augen bekommen“, „zu viele Tabletten genommen“, in fünf Sprachen. „Blattläuse mit
  Spülmittel besprühen“ bleibt still.
- Lücken auf Hochdeutsch, die beim Übersetzen auffielen: „hat am Oleander genagt“, „es geht mir schlecht nach den Pilzen“, „hat einen Schluck Dünger genommen“,
  „kann nicht mehr richtig atmen“, „Schaum aus dem Maul“, „am Bärenklau verbrannt“, „Schneckengift“, „Gift in die Augen gespritzt“.
- Kein Alarm mehr für „Dä Chrampf mit em Umgrabe isch verbii, jetzt chömed d'Setzlig i d'Erde“ (Schufterei), „Die Pflanze kann nicht atmen“ und „hält sich den Bauch vor Lachen“.
- Der erste Aufruf kostet rund 20 statt 113 ms (von der Koordination gemessen und gemeldet): Den Namen-Index fragt eine Regel erst, wenn sie ihn braucht.

**Geprüft:** `scan_check` „N1d“: Kein Satz der vier Mundarten ist leiser als sein hochdeutsches Gegenstück (12'852 Paare). Zwei Blöcke mit 55 neuen Notfällen, vor dem Messen
geschrieben: 28 auf v33.144, 42 mit dieser Fassung; das ist die Zahl, die für neue Sätze gilt. Nach dem Nachtragen der fehlenden Wörter 55. 224 harmlose Mundart-Sätze ohne
zusätzlichen Alarm gegenüber dem Hochdeutschen; 2'500 zufällige Paare davon lösen 179-mal aus, dieselben Paare auf Hochdeutsch 176-mal. Gegen v33.144 und v33.146 ist kein Satz leiser: 117'442 Sätze aus sieben Listen, darunter die 16'800 der Koordination, die in „N1e“ jetzt immer mitlaufen.
35 Gegenproben rot.

**Offen:** nichts
**Noch still:** „I ha Gülle trunke“ und „Dr Hund het Komposttee gsoffe“ (auch auf Hochdeutsch); jede Schreibweise, die nicht in der Liste steht. „S Büsi het Chatzegras gfrässe“
zeigt die 145, weil „Die Katze hat Katzengras gefressen“ sie auch zeigt.
**Nicht geprüft:** echte Eingaben von Nutzern (wir haben keine und sammeln keine); Walliserdeutsch und Baseldytsch hat niemand gegengelesen, der so spricht.
