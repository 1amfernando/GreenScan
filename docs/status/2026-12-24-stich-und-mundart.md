### 2026-12-24 - v33.151: Stich und Biss, Mundart in jeder Schreibweise

**Anlass:** Gift-Lina fand „Wespenstich, der Hals schwillt zu“ ohne Nummer; die Koordination mass 240 fremde Stich-Sätze (87 dringend). Und 18 Schreiber, die den
Code nicht kannten, schrieben 312 Notfälle auf Mundart: 78 blieben auf v33.147 still.

**Geändert** (Lina, Scan-Chat, Chat ohne Internet und Menü-Suche fragen dieselbe Funktion):
- Ein Stich oder Biss mit einem Zeichen fern vom Stich ist dringend: Schwellung an Hals, Gesicht oder Zunge, Luftnot, Schwindel, Erbrechen, Quaddeln am Körper,
  ein Stich im Mund, viele Stiche, ein Schlangenbiss. Ein Stich, der juckt oder am Arm dick wird, bleibt ohne Nummer.
- Dazu passt der Satz: Notruf 144 statt der 145 für Vergiftungen, beim Tier die Tierarztpraxis. Wurde auch etwas gegessen, stehen beide Nummern da wie bisher.
- Mundart wird auch in Schreibweisen verstanden, die in keiner Liste stehen: Ein Lautschlüssel vergleicht den Klang mit einem geschlossenen Wortschatz.
- **Der Sprachmodus „Hey GreenScan“ kennt den Notfall.** Er war der letzte Weg zur KI ohne Nummer und ohne Gift-Gegenprobe: Auf „Mein Kind hat eine Pflanze gegessen
  und jetzt ist ihm schlecht“ las er die Gartenaufgaben des Monats vor. Jetzt kommt sofort der Satz mit der Nummer, zum Antippen, und eine falsche Zusage trägt die Warnung.
- Auch auf Hochdeutsch neu: Rauch und Gas, Medikamente, Knopfbatterien, Putzmittel auf der Haut, „nach dem Pilzrisotto“ und „Schwester hat Bleichmittel getrunken“.
- **Nach der Nummer kommt wieder eine Antwort.** Unter jeder Notfallnummer stand bisher „Die KI antwortet gerade nicht“: Die Anfrage endete mit dem Nummern-Block, also
  mit einer Zeile der KI, und Claude 4.6 und neuer lehnen das ab (Fehler 400). Seit v33.58. `_gsKiVerlauf` ist jetzt die eine Rechnung für Lina und den Scan-Chat.

**Geprüft:** `sensor_check` „Lina 32“ (auf dem Stand davor rot, mit einer Attrappe, die so ablehnt wie das Modell); `scan_check` „N1h“ für den Sprachmodus (142 Notfälle,
davor bei allen 142 falsch; 15 Gegenproben rot). `scan_check` „N1f“ und „N1g“. 780 Zellen Stich × Anzeichen in sechs Sprachen, alle dringend (auf v33.147: 202), jede mit dem richtigen Satz. 3'680 Gartensätze
mit Insekt und 333 harmlose Sätze bleiben still. Neue Sätze, vor dem Messen geschrieben: 86 von 131 Notfällen dringend, auf v33.147 waren es 25; der letzte Block 18 von 24.
Die fremden 78 Mundart-Sätze sind alle dringend. Gegen v33.147 ist kein Satz leiser (117'442 aus sieben Listen). 46 Gegenproben rot.

**Offen:** nichts
**Noch still:** etwa ein Drittel neuer, frei formulierter Stich-Sätze. „Das Pferd liegt am Boden und schwitzt, auf der Weide wächst Jakobskreuzkraut“ und „Nach dem
Holundersirup zittert meine Tochter“ bleiben absichtlich still. Das Notfall-Fenster aus der Menü-Suche nennt weiter die 145 zuerst, darunter die 144.
**Nicht geprüft:** echte Eingaben von Nutzern (wir haben keine und sammeln keine); eine Fachperson hat die Anzeichen nicht gegengelesen; das Vorlesen auf einem echten Telefon;
eine Anfrage an die echte KI (dass sie eine Anfrage mit einer KI-Zeile am Ende ablehnt, sagt die Dokumentation von Anthropic, gelesen am 24.12.2026).
