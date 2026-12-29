# 2026-12-29 — Gefährliche Doppelgänger: 163 Einträge der Artenliste, 226 Paare, eine Tabelle, die es festhält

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
| Arten unter „Jetzt sammeln“, Januar bis Dezember | 6 9 33 82 128 224 233 211 176 51 23 9 | 4 5 27 63 102 197 210 192 162 43 21 7 |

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

**Der Preis:** „Jetzt sammeln“ schlägt in jedem Monat weniger vor, im Januar noch 4 Arten statt 6. Das ist gewollt: Wer einen giftigen Doppelgänger hat, gilt nicht mehr als sicher zu sammeln.
Der Fall hält die Untergrenze bei 3 Arten je Monat fest, damit die Seite nie leer bleibt.

**Nicht gemacht:** Paare ohne tragfähige Quelle, zum Beispiel Beifuss ↔ Eisenhut (nur aus Japan belegt) und Topinambur ↔ Herbstzeitlose. Gemüse aus dem Garten und Zimmerpflanzen zählen in der
Tabelle nicht, niemand sammelt sie wild.

**Brett:** brett:2026-12-29-6f1a0b17 schliesst brett:2026-12-22-6f1a0b07.
**Offen:** brett:2026-12-29-6f1a0b18 (zwölf Einträge nennen Pyrrolizidinalkaloide und tragen Stufe 0; die Stufe braucht eine Quelle)
**Nicht geprüft:** die Prüfstände `scan_check`, `offline_check`, `nutzersicht_check` und `data_check` liefen hier nicht — der Browser-Fahrer braucht eine Freigabe am Rechner, die niemand erteilt
hat. Der Wächterfall selbst wurde ohne Browser gefahren, mit der echten Liste und den echten App-Funktionen aus `index.html`. Kein echtes Handy. Die 163 Sätze hat keine Fachperson gegengelesen
(VAPKO, Swissfungi).
