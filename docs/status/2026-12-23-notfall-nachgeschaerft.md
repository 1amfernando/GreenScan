### 2026-12-23 - v33.144: Notfall-Erkennung nachgeschärft

**Anlass:** die Koordination hat v33.140 blind gegengeprüft. An natürlichen Sätzen gab es kaum Fehlalarme (1 von 599), an gezielt gebauten
viele: „Ich könnte kotzen, so teuer ist der Dünger geworden“ zeigte „SOFORT 145“. Und von 400 fremden Notfällen blieben 127 unter „dringend“.

**Geändert** (Lina, Scan-Chat, Chat ohne Internet und Menü-Suche fragen dieselbe Funktion):
- Redensarten, Köderwörter und andere Erklärungen („Grippe“, „vor Kälte“) lösen keinen Alarm mehr aus. Neben Gift oder etwas Gegessenem
  halten sie nichts zurück.
- Mehr echte Notfälle werden erkannt: Imperfekt („ass drei rote Beeren“), Mundart, kleine Geschwister, Demenzkranke, Weidetiere, Haut, Rauch,
  Telegrammstil, „Mein Kind erstickt“. „Mein Mann ass Pilze“ bekommt die ruhige Zeile (vorher nichts).
- Übliche Namen der wichtigsten Giftarten auf Französisch, Italienisch, Englisch und Spanisch: 62 → 138 von 162 erkannt. Was fehlt, ist auf
  Deutsch auch kein Giftname (Hortensie, Alraune) oder mehrdeutig („if“, „tasso“, „lis“).
- Eine kaputte Regel oder ein endloser Text hält das Senden nicht mehr auf.
- Die Menü-Suche zeigt den Notfall-Eintrag nicht mehr für einen Augenblick, während man einen harmlosen Satz tippt.
Die erste Stufe der Erkennung ist unverändert.

**Geprüft:** ihre 77 harmlosen Beispiele: „SOFORT“ 68 → 2 (zwei halbe Sätze, die nur beim Tippen vorkommen); ihre 50 übersehenen Notfälle:
0 → 44, sechs mit der ruhigen Zeile. 120 neue Notfälle, gemessen vor dem Anpassen: 105 → 109; 120 neue harmlose Sätze: kein Alarm. Jede
unterdrückende Wendung neben 40 echten Notfällen: 0 von 217'680 Sätzen leiser als main. `scan_check` „N1c“ ist auf main rot, 33 Gegenproben rot.

**Zweite blinde Runde der Koordination** (Zahlen von ihr): 400 Notfälle, dringend 273 → 311, keiner leiser; 599 harmlose Sätze, dringend 7 → 10.
Zwei Lücken daraus sind geschlossen:
- „Vergiftet“ ohne Gift („je suis intoxiqué par les vidéos de jardinage“, „il clima in ufficio è avvelenato“) bringt keinen Alarm mehr. Wurde etwas
  gegessen oder steht ein Mensch oder Tier als Opfer da, bleibt er.
- „hät dr Kaninchestall mit Efeu gfüetteret, jetz hockt es nume no apathisch ume“ war leiser als auf main. Mundart-„no“ (noch) galt als spanisches „nicht“.
  Dazu zählt jetzt, wer gefüttert wurde: „Den Kuhstall mit Eibe gefüttert, zwei zittern“ ist dringend (vorher nichts).
48 Notfälle und 30 harmlose Sätze stehen neu in der Sammlung.

**Fragen an Fernando** (über die Koordination): „Mein Mann hat Pilze gegessen“ zeigt seit v33.140 „SOFORT 145“. Soll das so bleiben, oder reicht
die ruhige Zeile, auch wenn es ein Restaurantbesuch war?
Soll jeder Satz mit „Tox Info“ die 145 bringen? Darf „Kübel“ aufhören, sie zu bringen?

**Offen:** brett:2026-12-23-d7b0b6c7 — „season“, „person“ und „vom Gartenfieber vergiftet“ stehen in der ersten Stufe; die Warnung dort nimmt nur Fernando weg.
**Noch still:** viele Sätze in Mundart („S Chind het nach de Beeri no Durchfall“) und „Im Hühnerstall lag Eibe, jetzt zittern zwei“; das ist die nächste Scheibe.
**Nicht geprüft:** echte Eingaben von Nutzern (wir haben keine und sammeln keine); Sprachen ausser Deutsch, Französisch, Italienisch,
Englisch und Spanisch.
