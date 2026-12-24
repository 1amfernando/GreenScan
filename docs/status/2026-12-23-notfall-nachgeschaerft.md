### 2026-12-23 - v33.144: Notfall-Erkennung nachgeschärft

**Anlass:** die Koordination hat v33.140 blind gegengeprüft. An natürlichen Sätzen gab es kaum Fehlalarme (1 von 599), an gezielt gebauten
viele: „Ich könnte kotzen, so teuer ist der Dünger geworden“ zeigte „SOFORT 145“. Und von 400 fremden Notfällen blieben 127 unter „dringend“.

**Geändert** (Lina, Scan-Chat, Chat ohne Internet und Menü-Suche fragen dieselbe Funktion):
- Redensarten, Köderwörter und andere Erklärungen („mit Magen-Darm und erbricht“, „vor Kälte“) lösen keinen Alarm mehr aus. Sie nehmen nur das
  Zeichen weg, das sie erklären; neben Gift oder etwas Gegessenem halten sie nichts zurück.
- Ein starkes Zeichen genügt auch ohne Pflanze im Satz: „Er ist bewusstlos“, „Mein Kind hat Krämpfe“, „Mein Kind kann nicht atmen“ (vorher nichts).
- Mehr echte Notfälle werden erkannt: Imperfekt („ass drei rote Beeren“), Mundart, kleine Geschwister, Demenzkranke, Weidetiere, Haut, Rauch,
  Telegrammstil, „Mein Kind erstickt“. „Mein Mann ass Pilze“ bekommt die ruhige Zeile (vorher nichts).
- Übliche Namen der wichtigsten Giftarten auf Französisch, Italienisch, Englisch und Spanisch: 62 → 138 von 162 erkannt. Was fehlt, ist auf
  Deutsch auch kein Giftname (Hortensie, Alraune) oder mehrdeutig („if“, „tasso“, „lis“).
- Eine kaputte Regel oder ein endloser Text hält das Senden nicht mehr auf.
- Die Menü-Suche zeigt den Notfall-Eintrag nicht mehr für einen Augenblick, während man einen harmlosen Satz tippt.
Die erste Stufe der Erkennung ist unverändert.

**Der erste Kopf (76804a58) war an manchen Sätzen leiser als main** — gefunden von der Koordination (16'800 gemischte Sätze, 192 leiser) und unabhängig
davon hier beim Messen der Mundart: „Das Kind kotzt“, „Ich habe Atemnot und Fieber“, „Mein Sohn hat Fieber und ist bewusstlos“, „Mon enfant est
inconscient depuis ce matin“. Drei Ursachen: eine Redensart zu weit gefasst, „ich“ nur in kurzen Sätzen, eine Erklärung irgendwo im Satz hob jedes
Zeichen auf. Jetzt laufen die Regeln von v33.140 als Boden mit (`_gsNotfallBoden`): Was sie dringend nennen, bleibt dringend, ausser eine benannte
Wendung erklärt genau dieses Zeichen. Dabei gaben neun harmlose Beispiele ihre Ruhe wieder her („Mein Hund reagiert nicht mehr auf Rufen, ist er taub?“).

**Geprüft:** ihre 77 harmlosen Beispiele: „SOFORT“ 68 → 4 (zwei halbe Sätze vom Tippen, zwei könnten ein Notfall sein); ihre 50 übersehenen
Notfälle: 0 → 44, sechs mit der ruhigen Zeile. 120 neue Notfälle, gemessen vor dem Anpassen: 105 → 109; 120 neue harmlose Sätze: kein Alarm.
Ihre Matrix: 0 von 16'800 leiser, dringend 5'964 → 8'357. Fünf eigene mit anderen Wörtern (82'582 Sätze): 0 leiser. `scan_check` „N1e“ hält 6'732 davon
gegen die Stufe von main; auf dem ersten Kopf sind 1'013 leiser. „N1c“ und „N1e“ sind auf main bzw. auf dem ersten Kopf rot, 43 Gegenproben rot.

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
**Leiser als main bleibt, mit Absicht:** die benannten Redensarten und Erklärungen, zum Beispiel „Ich könnte kotzen, so teuer …“, „kaum Luft im
überfüllten Bus“ (nur bei „ich“), „hat Magen-Darm und erbricht“, „C'est inconscient de planter en janvier“ — auch wenn daneben „mon fils bave“ steht
(das allein ist auf main ebenfalls still).
**Nicht geprüft:** echte Eingaben von Nutzern (wir haben keine und sammeln keine); Sprachen ausser Deutsch, Französisch, Italienisch,
Englisch und Spanisch.
