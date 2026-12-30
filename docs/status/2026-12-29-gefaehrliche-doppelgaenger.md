### 2026-12-29 (gefaehrliche-doppelgaenger) - v33.176: Gefährliche Doppelgänger: 163 Einträge der Artenliste, 226 Paare, eine Tabelle, die es festhält

**Anlass:** brett:2026-12-22-6f1a0b07. Essbare Arten nannten ihren giftigen Doppelgänger nicht. Bei „Keine bekannten Risiken“ zeigt die Artenseite oben gar keinen Warnkasten,
und die Saison-Karte nannte solche Arten „sicher zu sammeln“ (`_gsSammelSicher` liest `warning` und `lookalike`).

**Gemessen in der geladenen Liste, gegen den Stand direkt vor dieser Änderung:** 35 giftige Arten gegen alle essbaren oder heilkundlichen Einträge gehalten, mit denen man sie verwechselt.

| | vorher | jetzt |
|---|---|---|
| Einträge ohne ihren Doppelgänger in der Warnung | 118 von 168 | 0 |
| Einträge ohne echte Warnung | 47 | 0 |
| davon „sicher zu sammeln“ | 66 | 0 |
| ein Merkmal gilt als Freigabe („innen weiss = essbar“) | 5 | 0 |
| Einträge der Nebelkappe, die als essbar gelten | 2 | 0 |
| essbare, nicht geschützte Einträge mit „sicher zu sammeln“ | 567 von 1'054 | 510 von 1'053 |
| Arten unter „Jetzt sammeln“, Januar bis Dezember | 6 9 31 80 125 220 227 205 172 50 23 9 | 5 6 26 62 100 194 204 186 159 43 22 8 |

**Texte:** `data/plants.v1.js`, 163 Einträge. Beinwell, Borretsch und Königskerze ↔ Fingerhut · Spitzwegerich ↔ Wolliger Fingerhut · Rucola und Nüsslisalat ↔ Greiskraut · Sauerampfer, Bärlauch
und Guter Heinrich ↔ Aronstab · Lauch ↔ Herbstzeitlose, Narzisse, Milchstern · Engelwurz, Wiesenbärenklau, Kälberkropf ↔ Schierling · Meerrettich ↔ Eisenhut · Rohrkolben ↔ Wasserschierling ·
Spargel ↔ Grüne Nieswurz · Holunder ↔ Zwergholunder · Vogelkirsche ↔ Tollkirsche · Preiselbeere und Rauschbeere ↔ Rosmarinheide · Kastanie ↔ Rosskastanie · Streiflinge und Täublinge ↔
Knollenblätterpilz · Boviste und Hexenei ↔ junger Knollenblätterpilz · Trompetenpfifferling ↔ Raukopf · Riesenschirmlinge ↔ kleine Giftschirmlinge · Seitlinge ↔ Ohrförmiger Seitling und
Muschelkrempling. Alle 163 Zeilen alt → neu mit Quelle stehen im PR.

**Kein Merkmal gibt eine Art frei.** „Innen weiss = essbar“ stand bei fünf Bovisten. Auch der junge Kartoffelbovist ist innen weiss (VAPKO). Merkmale stehen nur noch als Warnzeichen da.

**Sechs Einträge, drei Arten: Stufe berichtigt, alle nach oben.** Die Nebelkappe (F047, F277) ist nicht mehr essbar und trägt Stufe 3 wie derselbe Pilz unter PI202; die VAPKO rät von ihr ab.
Huflattich (K222, W472) und Weisse wie Alpen-Pestwurz (W474, W475) tragen Stufe 1 statt 0 wie ihre Geschwister P016, H033, P017 und H020: sie enthalten Pyrrolizidinalkaloide.
Keine Stufe wurde gesenkt, keine Warnung gekürzt oder entfernt, kein Eintrag neu als essbar gesetzt — Eintrag für Eintrag gegen den alten Stand gemessen.

**Warum Einzeltexte und nicht eine Regel nach Gattung, wie der Befund vorschlug:** Der Doppelgänger hängt an der Art, nicht an der Gattung. Beim Perlpilz ist es der Pantherpilz, beim Streifling
der Knollenblätterpilz, beim Maipilz ein anderer. Eine Gattungsregel warnte entweder falsch oder gar nicht. Die Regel steht dafür im Prüfstand: `robust_check` „Gefährliche Doppelgänger“ hält eine
Tabelle aus 35 giftigen Arten gegen die Liste. Ein künftiger Eintrag, der nach Art oder Gattung passt und den Doppelgänger nicht nennt, macht den Fall rot. Gegen den Stand vor dieser Änderung
ist der Fall rot (38 Befunde).

**Der Preis:** „Jetzt sammeln“ schlägt in jedem Monat weniger vor, im Januar noch 5 Arten statt 6. Das ist gewollt: Wer einen giftigen Doppelgänger hat, gilt nicht mehr als sicher zu sammeln. Bei einem Gemüse aus dem Beet (Porree, Spargel) zählt sein eigener Eintrag, sonst bliebe im Januar nur die Schwarzwurzel.
Der Fall hält die Untergrenze bei 3 Arten je Monat fest, damit die Seite nie leer bleibt.

**Nicht gemacht:** Paare ohne tragfähige Quelle, zum Beispiel Beifuss ↔ Eisenhut (nur aus Japan belegt) und Topinambur ↔ Herbstzeitlose. Gemüse aus dem Garten und Zimmerpflanzen zählen in der
Tabelle nicht, niemand sammelt sie wild.

**Gartenwissen, am 30.12. dazugekommen:** Die Texte unter „Folklore“ und „Gartentechniken“ kommen aus der Datenbank. In 16 von 431 steht eine Giftpflanze, ohne dass der Text sie giftig nennt.
Darunter steht jetzt eine Zeile, zum Beispiel „Roter Fingerhut … gilt in der Artenliste als giftig“ (`_gsWissenGiftZeilen`, dieselbe Namensliste wie bei Lina). Warnt der Text selbst vor der Art,
bleibt die Zeile weg. Gemessen mit allen 224 und 207 echten Einträgen: 8 und 8 Zeilen; das Zeichnen dauert bei Folklore 49 statt 48 ms, bei den Techniken 29 statt 11 ms.
Es zählen nur Treffer der Artenliste, nicht die eigenen Pflanzen und ihre Spitznamen. `robust_check` „Gartenwissen · Folklore und Techniken“ ist auf dem alten Stand rot.
**Linas Namenssuche ist dabei schneller geworden** (`_gsLinaKann`): Ein Muster wird nur noch geprüft, wenn sein Wort im Text steht. Je Text 0,4 statt 1,5 bis 2,2 ms, der erste Treffer 3 statt
180 bis 200 ms am Stück. Über 5'001 Texte (alle Bräuche, Techniken und Artnamen) ist das Ergebnis Zeichen für Zeichen gleich.
**Zwei Pilze sagten „erst nach langer Behandlung essbar“ und „Giftig in rohem Zustand“** (PI023 Rotbrauner Milchling, PI228 Gold-Schüppling). Beide sagen jetzt „nicht essen“.
**„Nicht essbar oder nur mit Fachkenntnis“** stand auf der Artenseite unter „Verwendung (Küche & Alltag)“ bei elf Giftpilzen, auch beim Grünen Knollenblätterpilz, und bei der Frühjahrslorchel
„Nur nach mehrfachem Kochen und Wässern von Kennern genutzt“. Jetzt „Keine – TÖDLICH GIFTIG“ oder „Keine – GIFTIG“. Der Fall „Gefährliche Doppelgänger“ hält es fest.
Der „Storchschnabel“ (FD0196, *Geranium cicutarium*) trägt Stufe 3, dieselbe Pflanze heisst heute Reiherschnabel (W635) und steht dort auf 0. Nicht gesenkt, das entscheidet der Betreiber.
**Bräuche und Techniken, Nachtrag 30.12.:** Ein Satz wie „Oleander ist kaum giftig“ oder „Im Gegensatz zum Fingerhut ist der Eisenhut giftig“ gilt nicht mehr als Warnung vor der Art (`GS_WARNT_NICHT`);
„nicht mit dem giftigen Sadebaum verwechseln“ bleibt eine. Fund des Gegenlesers, im Fall „Gartenwissen · Folklore und Techniken“ rot gesehen. Gemeldet wird ab Stufe 3.
**Lina 28** prüft jeden sechsten harmlosen Namen; mit 118 neuen Giftnamen verschob sich die Auswahl auf „Schwefelkopf (Nadelholz)“. Über alle 2'453 harmlosen Namen gemessen warnt Lina bei
Wacholder, Oscillatoria und Schwefelkopf (Nadelholz), auf v33.172 zusätzlich bei „Roßkastanie“. Kein neuer Fehlalarm; die drei sind im Fall benannt.

**Brett:** brett:2026-12-29-6f1a0b17 schliesst brett:2026-12-22-6f1a0b07.
**Offen:** brett:2026-12-29-6f1a0b18 (zwölf Einträge nennen Pyrrolizidinalkaloide und tragen Stufe 0; die Stufe braucht eine Quelle), brett:2026-12-30-6f1a0b19 (Storchschnabel FD0196: Stufe 3, dieselbe Pflanze sonst 0; braucht den Betreiber)
**Nicht geprüft:** ein echtes Handy. Die 163 Sätze hat keine Fachperson gegengelesen (VAPKO, Swissfungi). Der Wächterfall und alle Fälle, die eine der
geänderten Arten nennen, sind am 29.12. im Browser nachgemessen, siehe `2026-12-29-giftstufen-belegt.md`.
