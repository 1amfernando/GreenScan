### 2026-12-31 - v33.183: Der Notruf kommt auch, wenn es mehrere trifft

**Anlass:** Brett ab250df8. „Mein Mann und ich erbrechen seit dem Bärlauchpesto“ brachte keine Nummer. Beim Nachmessen war es grösser: Auch „Meine Kinder erbrechen“ blieb still.

**Gemessen auf v33.182** (derselbe Satz, einmal mit einem Betroffenen, einmal mit mehreren; 8 Wer × 42 Zeichen × 5 Umstände und 11 Essverben × 3 Giftpflanzen):

| | v33.182 | v33.183 |
|---|---|---|
| Mehrzahl leiser als Einzahl | 1'578 von 1'944 | 0 |
| Notfallsätze, wie jemand sie schreibt, ohne 145 | 285 von 294 | 0 |
| harmlose Sätze mit denselben Wörtern laut | 0 von 192 | 0 |
| 8'044 gesammelte Sätze: leiser / lauter | – | 0 / 1 („Mini Mueter reded nüm rächt, si het d Pille verwächslet“, zu Recht) |

**Ursache:** Die Regeln kennen ihre Verben so, wie man sie von einem sagt („erbricht“, „taumelt“, „frisst“).

**Geändert:**
- `_gsNotfallErForm(t)` setzt den Satz in die Er-Form, dieselben Regeln lesen ihn ein zweites Mal, und nur ein „dringend“ zählt. Keine neue Notfall-Regel daneben, keine Warnung weggenommen.
- Auf Deutsch sieht die Mehrzahl aus wie die Grundform. Ein Verb zählt darum nur mit einem Subjekt im selben Teilsatz, nicht nach „können/sollen/würden“ und nicht als Hauptwort („Tee gegen Erbrechen“); „übergeben“ nur ohne eine Sache dabei („übergeben uns einen Strauss“).
- Dieselben Sätze auf Mundart („D Chind essed Tollchirsche“, „D Hünd frässe Eibe“) und die Formen, die in Französisch, Italienisch, Englisch und Spanisch still waren.
- Nebenbei auch für einen Betroffenen: „weil er sich übergibt“, „dass er erbrechen muss“, „jetzt muss mein Kind erbrechen“, „hat Erbrechen“, „ist am Würgen“, „bekommt kaum noch Luft“, „hat Krampfanfälle“.

**Neu auch laut, wie bisher schon in der Einzahl:** „Meine Katzen reagieren nicht auf Baldrian“, „Die Kinder kauen auf Minzblättern“. Leiser machen darf das nur Fernando.

**Geprüft:** `scan_check` N1n (neu), auf v33.182 rot. Jeder Teil der Regel wurde einzeln ausgebaut, bis N1n, N1i oder N1j rot wurde; ohne Wirkung blieben nur Wortgrenzen und einzelne Wörter gemeinsamer Listen. Ganze Prüfstände auf dem Endstand: `scan_check` 359/0, `sensor_check` 107/0, `robust_check` 72/0, `nutzersicht_check` 27/0, `austausch_check` 59/0, `statik_check` 10/0. `auslieferung_check` ist ohne Rot; der Baumvergleich geht hier nicht (Parser fehlt), dafür sind N1n, N1i und N1j auch auf der schlanken Fassung grün.

**Offen:** brett:2026-12-31-0c6051e7 — was schon bei einem Betroffenen still ist, bleibt es auch bei mehreren („spuckt Blut“, „wird blau“, „wacht nicht auf“); brett:2026-12-31-7523ff57 (fünf Beschreibungen aus der Einlese); brett:2026-12-29-6bdae529 (wartet auf Fernando)
**Nicht geprüft:** Safari und ein echtes Telefon; Sätze in anderen Sprachen sind Stichproben, keine Matrix.
