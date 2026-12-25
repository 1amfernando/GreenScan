# KI-Planer V4 — der Code plant, die KI verfeinert

> Stand 22.12.2026 · seit v33.136 · löst den Ablauf aus `docs/PLANER-V3.md` ab. Das Prüfwerk von dort (R1–R12) gilt weiter.

**Auftrag (Fernando):** ein High-End-Werkzeug, das auf Wünsche eingeht, selber nachhilft, nur empfiehlt, was in der Jahreszeit
wächst und sich verträgt, die Masse ernst nimmt — und den Garten als Simulation zeigt, in die man hineinzoomen kann.

## 1 · Was vorher war (gemessen am Code von v33.119)

- Wünsche und Einschränkungen standen nur im Auftrag an die KI. Niemand prüfte einen einzelnen Wunsch.
- Ohne Garten-Scan packte `_gsSanitizePlannerPlan` in Reihen und stauchte Felder, bis sie passten; aus 0,8 m wurde 1 m.
- Die Kandidatenliste waren die ersten sechzig Treffer. Fiel die KI aus oder brach die Antwort ab, gab es keinen Plan.

## 2 · Der Ablauf

```
Formular → gsP4Wunsch (versteht) → gsP4Plan (rechnet) ─┬─ ohne KI: fertig
                                                       └─ _gsP4Auftrag → KI → _gsP4KiEinarbeiten → gsP4Plan
         → _gsPlanAufbereiten (Sieb, Nachprüfung, Prüfwerk) → Anzeige → gsSimOeffnen
```

**Eine Regel:** aus der Antwort der KI werden nur Namen, Sorten und Texte gelesen. Masse, Mengen und Termine nie. Jeder Name geht
durch dieselbe Sperre (`_gsP4Sperre`) wie der eigene Vorschlag; Abgelehntes steht mit Grund im Plan.

| Schritt | Funktion | Was sie hält |
|---|---|---|
| Verstehen | `gsP4Wunsch(wunsch, extra)` | Mengen, „ohne …", Allergie, 12 Gruppen, Ziele, Personen; de mit Mundart, fr, it, en. Unbekanntes steht in `offen` und wird gezeigt, auch im fertigen Plan |
| Auswahl | `_gsP4Waehlen` | Fenster (`_gsP4Fenster`: ab heute, Höhe, Glas, Frost), Licht, Boden, Stufe, Fruchtfolge, Saatgut, Verträglichkeit |
| Mengen | `_gsP4Mengen` | ganze Reihen; passt ein Wunsch nicht, steht die Zahl da, die passt |
| Setzen | `_gsP4Setzen` | Beete höchstens 1,4 m breit mit 35 cm Weg; Suchlauf mit festem Startwert: Gegenspieler ab 50 cm, Hohes nach Norden, gemessener Schatten. Füllt eine Kultur ein ganzes Beet, tauschen die Beete als Ganzes |
| Vor- und Nachkultur | `_gsP4Folge` | andere Familie, Fenster passt, wird vor dem Räumen geerntet. `C.folgen` merkt sich jede gesetzte Vor- und Nachkultur: auch sie steht nie zur selben Zeit neben einem Gegenspieler |
| Wasser | `_gsP4Wasser(plan)` | Liter pro Woche aus derselben Tagesrechnung wie die Simulation (`docs/VORAUSSICHT.md`), nie aus einer zweiten Formel |
| Nachprüfung | `_gsP4Sauber` | nur wenn alles im Beet und nichts übereinander liegt, gilt die Lage — sonst setzt der alte Platzierer |

**Ein Nein bleibt ein Nein:** es gilt für die ganze Namensliste dahinter („ohne Zwiebeln, Knoblauch, Lauch“), bis ein Teil ein eigenes
Verb, eine Zahl oder „gern“ trägt. Stand im Satz schon ein Wunsch, reicht es nur mit „und/oder“ weiter. Eine **Allergie** reicht immer
weiter, sperrt alle Kulturen derselben Art und Namensendung (`_gsP4AllergieKreis`) und bei einem Familiennamen die ganze Familie. Ein
Allergiewort, das niemand kennt, steht als erste, rote Zeile bei den Wünschen. Neue Wörter: `GS_P4_NEIN`.

**Gerichte:** „Ratatouille“ meint alle Zutaten (`GS_P4_GRUPPEN` mit `gericht: 1`); was fehlt, steht mit Grund im Prüfblatt. „Gurkensalat“,
„Kürbissuppe“ sind die Kultur davor (`_gsP4Speisen`). **Namensvettern:** ein essbares Wortende macht keine Kultur. Arten der Liste sperrt
`_gsP4GiftNamen`/`_gsP4Fremd`, was die Liste nicht kennt, steht in `GS_P4_GIFT_VETTER` und `GS_P4_ANDERE_ART`.

**Haustier:** nur nach Angabe. Die Zeile „Hund und Katze“ (nie „sicher“: sie schliesst nur aus, was belegt ist) zählt auch Vor- und Nachkulturen. Für Kaninchen, Pferd und
andere Tiere gibt es keine Giftangaben, und der Plan sagt das.

**Zeitwünsche** („erst ab April“, „bis Ende Juni leer“) rechnet nur `_gsP4ZeitAus`, für den Plan und für ▶. Beginnt der Zeitraum erst
nach der gewählten Saison, gilt die nächste, mit ihrem Jahr.

**Giftlinie:** keine der 112 Kulturen steht in der Artenliste ab Stufe 3. Ein giftiger Name wird nie zu einer Kultur, die er nur im
Wort trägt („Tollkirsche“ ist keine Kirsche, „Hundspetersilie“ keine Petersilie): `_gsP4GiftIn` und das Latein der giftigen Arten gelten im
Wunsch, in der Antwort der KI und in Sorte und Notiz. Gemessen am 22.12.2026: vorher wurden 22 von 329 giftigen Einträgen zu einer Kultur, jetzt 0.

**Tempo:** ein Plan für 20 × 12 m rechnet auf vierfach gedrosseltem Prozessor in rund 0,6 s, für 5 × 4 m in 0,3 s.

Der Plan trägt `rechenkern: 4`. Alte Pläne ohne diese Zahl gehen unverändert den alten Weg.

## 3 · Woher die Zahlen kommen

- `GS_P4_ANBAU`: Familie, Nachbarn, Monate, Frosthärte — Abzug der Live-Tabelle `garden_crop_agronomy` (112 Kulturen, Stand
  22.12.2026, Prüfsumme gleich). Ist die Tabelle erreichbar, gilt sie; der Abzug ist der Rückfall ohne Empfang.
- `GS_P4_BAU`: Abstand, Reihe, Höhe, Breite, Dauer, Ertrag je m², Nährstoffbedarf — **übliche Richtwerte aus Gartenliteratur**, nicht
  je Sorte gemessen. Die Anzeige sagt „rund" und „Richtwert". Wer eine Zahl belegen kann, trägt sie dort ein.
- Höhenverzug: ab 500 m drei Tage je 100 m (Phänologie-Studien nennen 22 bis 34 Tage je 1000 m), höchstens 45.
- Die Zeile „Hund und Katze“ schliesst nur Lauchgewächse aus. Mehr ist nicht belegt, und der Satz sagt das.

## 4 · Die Simulation (`gsSimOeffnen`)

Three.js aus `assets/`, erst beim Öffnen geladen. Die Pflanzen sind aus Dreiecken gebaut (`_gsSimPflanze`, je Wuchsform), darum bleibt
der Nah-Zoom scharf. Sonnenstand aus Datum, Uhrzeit, Breite und Länge (`gsP4Sonne`); Sonnenstunden als Strahl gegen die Pflanzenhöhen
(`gsP4Sonnenstunden`). Häuser, Bäume und Wolken kennt die App nicht — die Legende sagt es. Wachstum ist eine Modellkurve zwischen
Pflanztag und Ernte, keine Vorhersage. Boden, Wasser, Klima, Nachbarn und Animationen: `docs/VORAUSSICHT.md`. Fern schlichte, nah feine Gestalt (`naehe`); gezeichnet wird nur, wenn sich etwas ändert.

Der Garten wird in den freien Platz zwischen Kopfzeile, Knöpfen und Leiste eingepasst (`frei`, `gesamt`: die Ecken des Beets werden
projiziert, bis alle hineinpassen); im Hochformat mit weiterem Blickwinkel. Himmel, Hügel, Bäume und Wiese sind Kulisse und werfen keinen
Schatten; auf Balkon und drinnen fehlen sie. Auf langsamen Geräten wird während der Bewegung gröber gerechnet, im Stillstand wieder scharf.

Grosse Gärten: Übersteigt der vollste Tag `GS_SIM_DREIECKE`, bekommen die teuersten Kulturen von weitem nur jedes zweite oder dritte Blatt,
dafür grösser (`sparsam`); aus der Nähe bleibt jede fein. Wurzeln werden erst unter 9 m Abstand gezeichnet.

### 4.1 · Beetplan (`gsBeetbild`, `gsBeetStart`)

Im Überblick, von oben, im Massstab, mit Tagesregler. Er nutzt dieselbe Besetzung und dieselbe Tagesrechnung wie die Simulation
(`_gsWeltAufBeet`, eine Fassung für beide). „Warum hier?“ (`gsBeetWarum`) nennt nur Gerechnetes: Sonnenstunden an genau diesem Tag, Nachbarn,
Boden, Vorkultur. `_gsGleicherPlatz`: derselbe Platz heisst überlappende Fläche, nicht dieselbe Nummer.

Der Ausschnitt steht in `S.v` (`z` = 1 ist das ganze Beet, `x`/`y` in Metern); alles Zeichnen, die Knöpfe und der Massstab rechnen daraus.
Ist ein Beet mehr als 2,2-mal so lang wie breit, liegt es quer (`_gsBBquer`): gedreht wird nur die Ansicht, der Nordpfeil dreht mit. Sehr
längliche Beete beginnen als Ausschnitt, damit man Kulturen antippen kann. Ein Tipp bis 26 px daneben trifft die nächste Kultur. Das Licht
des Gartens steht als `plan.licht` im Plan: im Halbschatten und Schatten nennt die Karte keine „möglichen Sonnenstunden“.

### 4.2 · Andere Wege (`gsPlanWege`)

Rechnet auf Knopfdruck sechs Pläne mit anderem Schwerpunkt (`GS_WEGE`) samt Jahresrechnung durch. **Benannt wird ein Weg nach dem, was
gemessen herauskommt, nicht nach dem Schwerpunkt:** „Wenig giessen“ brauchte auf 5 × 4 m fast gleich viel Wasser (1'885 statt 1'910 Liter) und
auf 3 × 2 m mehr. Schwelle 8 % bzw. 10 Tage UND ein absoluter
Mindestgewinn (`GS_WEG_MIN`: 0,5 kg, 1 h, 20 l); kein Weg, der einen Wunsch oder die Nachbarschaft schlechter macht (`_gsWegGrund`), und keiner,
dessen Verluste zusammen grösser sind als sein Gewinn (für frühere Ernte höchstens 15 %). Jeder Weg zeigt sein Beet neben dem jetzigen
(`gsBeetKlein`, derselbe Pinsel wie der Beetplan), die Liste darunter alle sechs mit ihrem Grund. Übernehmen schreibt den
Schwerpunkt in die Angaben (`extra`), Rückgängig stellt Plan und Angaben zurück. Kilo kommen aus `_gsPlanKg`, Monate aus `_gsPlanMonate`.

### 4.3 · Umstellen im Beetplan (`gsBeetHeben`)

Knopf auf der Karte einer Kultur. Sie lässt sich ziehen oder durch Antippen des Platzes umstellen, die Nachbarn rücken mit; „Übernehmen“ geht durch `gsP4Versetzt`.
Freier Platz ist in einem gerechneten Plan selten, darum ist ein Beet in `_gsBeetUmlegen` eine Reihe von Abschnitten, geschnitten dort, wo keine Kultur im Weg liegt: umreihen, sonst tauschen,
zwischen zwei Beeten tauschen die kleinsten Gruppen, deren Längen in beide Beete passen. Nichts wird kleiner, nichts überlappt, Bestand bleibt stehen. Gemessen in rechteckigen Gärten: jeder Wechsel geht
(vor dem Gruppentausch 128 von 272); in L und Kreis nicht jeder, dann steht ein Grund da. `_gsBeetLage` rechnet je Kultur die Sonnenstunden und die guten und schlechten Paare,
`_gsBeetUrteil` nennt den Unterschied zum Plan vor dem Umstellen. ▲ und ▼ im Bild sind dieselbe Rechnung für jeden Tausch.

### 4.4 · Pflanz-Begleiter (`gsPflanzhilfe`)

Beete abstecken, dann jede Kultur nach Datum, Reihe für Reihe: Schnur und Pflanzlöcher in Zentimetern ab dem Beetrand, eng gesäte Reihen als Rille. Die Löcher kommen aus `_gsRaster`, derselben Rechnung, aus der
Beetplan und Simulation die Pflanzen zeichnen. „Ich stehe gegenüber“ spiegelt Bild und Zahlen. Die Haken liegen unter `<Plan>#hilfe`; ist alles einer Kultur im Boden, ist auch ihr Schritt in „Umsetzen“ abgehakt.
Balkon und Hochbeet beginnen ohne Abstecken, ihre Beete stehen schon.

### 4.5 · Ferien-Rechner (`gsFerienRechnen`)

`_gsWeltRechnen` kennt `opt.pause`: von Abreise bis Rückkehr giesst niemand, ausser an den genannten Tagen (`voll`). Über 20 Wetterverläufe sucht er die wenigsten Giesstage, bei denen
in mindestens vier von fünf keine Kultur unter die Schwelle fällt, ab der die Rechnung sonst selbst giesst. Die Liter sind das 80-Prozent-Quantil. Ausgenommen: reife Zwiebeln (sie sollen trocken stehen)
und was erst in den Ferien ins Beet käme (das steht als „Fällt in deine Ferien“ da). Gemessen, 5 × 4 m im Juli/August: Sand alle drei bis vier Tage, Lehm und Ton rund einmal die Woche.

## 5 · Prüfstand und offene Punkte

`planer_check` „T1" bis „T15" (Verneinung und Allergie, Zeitwünsche, Haustier nur nach Angabe, Zeit, Mengen, Fruchtfolge, Gartenform, jede Einstellung wirkt, Verschieben im Plan,
Sensordaten bleiben, kein Gegenspieler nebenan) und „V4 · …" (dreizehn Fälle, darunter 240 Pläne über Grösse, Form, Licht, Jahreszeit und Wunsch) und `contrast_check`
(dazu „V5 · …“: Beetplan, gleicher Platz, andere Wege, Prüfwerk und Nachbarn, Simulation im Hochformat; „V6 · …“: Beetplan nah heran, Licht, Wege ehrlich, grosser Garten, Überblick; „V7 · …“: Umstellen, Pflanz-Begleiter, Ferien-Rechner; `planer-v4`, `planer-wuensche`, `simulation`).

Nicht geprüft: ein echtes Telefon (Bildrate, Fingergesten) und eine echte KI-Antwort. Offen: die Sorte wird nicht gegen eine Liste
gehalten; der Kalender liest von einem Plan weiter das Aussaatdatum, nicht die Nachkultur.
