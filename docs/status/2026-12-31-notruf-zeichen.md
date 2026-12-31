### 2026-12-31 - v33.186: Der Notruf kommt auch bei „spuckt Blut“, „wird blau“ und „wacht nicht auf“

**Anlass:** Brett 0c6051e7. Beim Mehrzahl-Notruf fiel auf, dass viele Zeichen schon bei EINEM Betroffenen keine Nummer brachten: „Mein Kind spuckt Blut“, „wird blau“, „wacht nicht auf“, „bewegt sich nicht“.

**Gemessen gegen v33.183:**

| | v33.183 | v33.186 |
|---|---|---|
| 15 Wer × 41 Zeichen ohne 145 | 511 von 615 | 1 |
| 28 Alltagszeichen „seit den Beeren“, „nach der Eibe“ in sechs Stellungen ohne 145 | 164 von 168 | 0 |
| 38 Notfälle mit einem Wort, das sonst harmlos ist („Handy“, „Sonne“, „in der Nacht“), mit 145 | 5 | 33 |
| 15 Wer × 79 Alltagssätze mit denselben Wörtern, neu laut | – | 0 von 1'185 |
| 153 frische Notfallsätze (erst nach dem Bau geschrieben) mit 145 | 79 | 151 |
| 200 frische harmlose Sätze laut | 5 | 7 |
| 8'044 gesammelte Sätze: leiser / lauter | – | 0 / 1 („was soll ich machen wenn sie nicht mehr aufwacht“, zu Recht) |

Beim ersten Messen fehlten in 253 der frischen Sätze noch 15 Notfälle, und acht harmlose waren neu laut. Die Lücken dahinter sind geschlossen und stehen in N1o.

**Ursache:** „Blau werden“, „sich nicht bewegen“, „aufwachen“ und „brechen“ sagt man auch von Hortensien, Pilzen, Raupen und Ästen. Darum standen diese Zeichen in keiner Liste, ausser neben etwas Gegessenem.

**Geändert:**
- `_gsNotfallAmLeib(t, arten)` fragt, von wem der Satz das Zeichen sagt. Dringend wird es nur bei einem Menschen oder Tier: „Mein Sohn hat einen Pilz gefunden, er wird blau“ bleibt eine Pilzfrage. Keine Warnung weggenommen oder leiser.
- Was man sonst jeden Tag sagt („liegt auf der Seite“, „ist ganz müde“, „frisst nichts mehr“), zählt erst „seit den Beeren“ oder „nach der Eibe“, nicht „nach dem Spaziergang“.
- Ausnahmen gelten nur in ihrer ganzen Wendung: „sitzt am Handy und bewegt sich nicht“ bleibt still, „Ich schreibe vom Handy, mein Kind bewegt sich nicht“ nicht.
- In die Wortlisten: Blut aus Mund und Magen, „hyperventiliert“, „hält sich den Hals“, „zuckt am ganzen Körper“, „weint vor Schmerzen“, „erbrach“, „ich taumle“; Blut und Erbrechen auch auf Französisch, Italienisch, Englisch und Spanisch.
- „Mein Kind isst gerade Beeren vom Strauch“ und „Mein Hund frisst Pilze“ zählen wie „hat gegessen“, ausser bei „vom Markt“, „gekocht“, „gern“.
- Vornamen: „Tim erbricht“, „Tim und Anna haben Krämpfe“.

**Bewusst still:** „verdreht die Augen“, „liegt auf der Seite“, „zieht die Hinterbeine nach“, „hat Bauchkrämpfe“, „klagt über Übelkeit“ ohne etwas Gegessenes; „Meine Mutter antwortet nicht“ ohne „mehr“ oder „liegt“; „Lena wird blau“ (kann eine Pflanze sein); „Mein Kleiner Oleander ganz blass“, „Vomito da ieri“, „Hilfe Kind blau“ (zu knapp).

**Neu auch laut, obwohl vielleicht harmlos:** „Mein Nachbar bewegt sich nicht, er will die Hecke nicht schneiden“, „Mein Mann ist im Garten eingeschlafen und wacht wohl vor dem Abend nicht auf“, „Mein Hund frisst immer Beeren vom Strauch“, „Mein Hund liegt reglos in der Sonne“, „Mein Mann schnarcht und wacht nicht auf“.

**Geprüft:** `scan_check` N1o (neu), auf v33.183 rot. Jeder Teil der Regel wurde einzeln ausgebaut; was N1o nicht merkte, wurde gestrichen oder bekam einen Satz. N1g fragt jetzt auch, ob ohne eine Liste der Falsche gerufen würde (145 statt 144). Prüfstände: siehe PR.

**Offen:** brett:2026-12-31-1e875c38 (bei „bewusstlos“ und „wird blau“ steht zuerst die 145 statt der 144, schon vorher so), brett:2026-12-29-6bdae529 (wartet auf Fernando)
**Nicht geprüft:** Safari und ein echtes Telefon; Französisch, Italienisch, Englisch und Spanisch sind Stichproben, keine Matrix.
