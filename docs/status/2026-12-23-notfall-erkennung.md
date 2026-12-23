### 2026-12-23 - v33.140: Die App erkennt einen Notfall an viel mehr Sätzen

**Anlass:** beim Messen der Notfallnummer (v33.139) fiel auf, dass die Erkennung selbst die meisten echten Notfälle nicht liest. Der
Koordinator hat die Reparatur als eigenen PR freigegeben, vor den ungeprüften Einträgen und dem Saison-Paket.

**Gemessen auf v33.139** mit 390 Notfall-Sätzen, die jemand schrieb, der die Regel nicht kannte: 98 bringen „SOFORT 145", 68 die ruhige
Zeile, 224 gar nichts („Mein Kind erbricht nach Beeren", „hat eine Beere im Mund", Dünger getrunken, Pflanzensaft im Auge, Mundart).
Betroffen sind Lina, der Scan-Chat, der Offline-Chat und die Menü-Suche; alle vier rufen dieselbe Funktion.

**Geändert:** `_gsNotfallStufe` bekommt eine zweite Stufe (`_gsNotfallMehr`). Sie liest ein Zeichen (gegessen, im Mund, erbricht, brennt)
und einen Grund (Mensch oder Tier, giftige Art, Garten-Chemie, Pflanze im Satz) zusammen und fügt nur hinzu: Kein Satz bringt weniger als
vorher. Die erste Stufe ist bis auf ihre letzte Zeile unverändert.

**Ehrlich gemessen:** auf den letzten 100 Notfällen und 200 harmlosen Sätzen, bevor jemand sie las: 20 → 75 dringend, Fehlalarme 5 → 5.
Danach habe ich an ihnen nachgebessert; heute sind 498 von 502 gesammelten Notfällen dringend, aber das ist abgestimmt, keine Messung.

**Fehlalarme:** der erste Entwurf hielt 100 von 210 selbst gebauten Fallen für einen Notfall („Irgendwas hat meinen Basilikum gefressen",
„Der Oleander hat mich 40 Franken gekostet"). Jetzt ist keiner von 1'142 harmlosen Sätzen in fünf Sprachen lauter als zuvor.

**Geprüft:** `scan_check` „N1b" hält die ganze Sammlung (`scripts/_notfall_saetze.json`) in beide Richtungen: auf main rot, 18 Gegenproben rot.
N1 bleibt grün. `_gsLinaGiftGenannt` und die vier anderen geschützten Funktionen sind byte-gleich mit main.

**Offen:** brett:2026-12-23-d7b0b6c7 (harmlose Sätze wie „… this season" lösen weiter die 145 aus, ebenso „Kübel", Frage bab22739 auf dem
Zweig der Foto-Brücke; eine Warnung wegzunehmen, auch eine falsche, entscheidet Fernando).
**Nicht geprüft:** Sätze echter Nutzer (die Sammlung ist erfunden); Rätoromanisch und Portugiesisch; was die KI selbst bei einem nicht
erkannten Notfall antwortet (ihr Auftrag sagt dazu nichts).
