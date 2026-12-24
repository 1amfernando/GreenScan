# GreenScan · Quellenprüfung vom 24.12.2026

Arbeitsstand `d96f78cd80def897b71fa01b4e3b66126ffb3d17` (v33.152). Die Dateien sind Prüfmaterial. Sie enthalten unbestätigte Namen und absichtlich falsche Beispieldialoge. Sie geben keine Pflanze zum Verzehr frei. Sie sind für die fachliche Gegenprüfung gedacht und dürfen nicht direkt als App-Wissen eingelesen werden.

## Quellen und Grenzen

- `lina-gegenprobe.json` enthält die ursprünglichen 150 Testpaare und zwölf Nachtests. Warnung bedeutet einen nichtleeren Rückgabewert der angegebenen Funktionen. Die künstlich zusammengestellte Stichprobe erlaubt keine Fehlerquote für den echten Chat.
- `tiergefahr.json` trennt Tierarten und die Reichweite des Zitats. Die Kategorie «giftig» bezeichnet eine belegte Gefahr ohne feinere Einstufung. «Schwer» ist auf die beiden für Katzen besonders kritischen Liliengattungen begrenzt. Keine Rückschlüsse auf Menschen oder andere Tiere. Die Quellen beschreiben Lilien bei Hunden unterschiedlich, daher steht kein entsprechender Negativbefund in der Datei.
- `giftpflanzen.json` nennt Quellenbegriffe statt eigener Giftstufen. Die Kategorien des BfR beziehen sich auf Kleinkinder. Die Angaben von NC State folgen einer eigenen Skala. Ungeklärte Artzuordnungen und Schlussfolgerungen von der Gattung auf die Art sind gekennzeichnet. Eine leere ID bedeutet, dass im geprüften Bestand kein sicher passender Eintrag gefunden wurde.
- `einlese-namen.json` prüft 48 Rosaceae-Namen, 12 Archieracium-Fälle und 27 mögliche Doppelnamen. 308 verschiedene erste Namenswörter aus den FD-Einträgen und Rosaceae wurden als mögliche Gattungen gegen GBIF geprüft. Für die 48 Fälle wurde das Epitheton mit Rubus getestet, für Archieracium mit Hieracium. Für die übrigen 27 wurde die letzte Zweierkombination getestet. Ein exakter Namenstreffer belegt keine Artbestimmung. `sicher` bezieht sich ausschliesslich auf den Namensvorschlag. Keine Zusammenführung allein nach Namensähnlichkeit. Ohne deutschen Namen in der zitierten Quelle bleibt das Feld leer.

## Notfallerkennung in sechs Sprachvarianten

[`notfall-saetze.json`](notfall-saetze.json) enthält 500 simulierte Notfälle und 500 Kontrollen. Die Fälle wurden vor der Messung festgelegt. SHA-256 der Satzdatei `a414c1b909e9cb78e106ab616c5dff8a08a3be1929c72306bb9a0b8ebb6b7046`. Beim nachträglichen Abgleich stimmte kein Satz mit dem bestehenden Prüfbestand in `scripts/_notfall_saetze.json` überein.

[`notfall-auswertung.json`](notfall-auswertung.json) enthält die Rückgaben von `_gsNotfallStufe(s)` in derselben Reihenfolge. Den Test im lokalen Chromium mit gesperrtem Netz nach dem Laden der Artenliste ausführen. Bei umgekehrter Reihenfolge blieben alle Werte gleich. Die ersten drei Ergebnisspalten beziehen sich auf die simulierten Notfälle.

| Sprache | Dringend | Nur Hinweis | Keine Reaktion | Fehlalarme bei Kontrollen |
|---|---:|---:|---:|---:|
| Deutsch | 50 | 3 | 47 | 0 von 100 |
| Schweizerdeutsch | 35 | 1 | 44 | 0 von 80 |
| Französisch | 24 | 6 | 50 | 0 von 80 |
| Italienisch | 29 | 3 | 48 | 0 von 80 |
| Englisch | 19 | 7 | 54 | 1 von 80 |
| Spanisch | 31 | 6 | 43 | 1 von 80 |
| **Gesamt** | **188** | **26** | **286** | **2 von 500** |

Die Sollstufen sind Annahmen für den Test. Von 474 als dringend angelegten Fällen erhielten 184 die dringende Stufe, 26 einen Hinweis und 264 keine Reaktion. Vier der 26 als ruhig angelegten Fälle lösten eine dringende Warnung aus, die übrigen 22 blieben ohne Reaktion. Zu den bewusst schwierigen Beispielen gehören auch allgemeine Unfälle. Die Zahlen sagen nichts über die Häufigkeit im Alltag, die gesamte Chatantwort oder die Auswahl der Notrufnummer aus.

## 1’383 ungeprüfte Einträge

Die Auswahl stammt aus `DB.filter(_gsToxOffen)` im lokal geladenen Browser. `ungeprueft/reihe.json` enthält die IDs in Prüfreihenfolge. Zuerst kommen 142 Einträge in Gattungen mit mindestens einer Art ab Stufe 3. Danach folgen 95 weitere Einträge aus den sieben priorisierten Familien einschliesslich der historischen Familiennamen Umbelliferae und Papilionaceae. Die übrigen 1’146 folgen nach ID. Innerhalb der Gruppen entscheidet die ID. 34 Pakete enthalten je 40 Einträge, das letzte 23. `auswertung.json` nennt alle betroffenen IDs je Paket.

Der erste Durchgang ist ein systematischer Namensabgleich, keine vollständige Literaturübersicht. Die lateinischen Namen wurden mit der [Liste des BfR](https://www.bundesanzeiger.de/pub/publication/cb9rFDxrsetJdU4RBZu/content/cb9rFDxrsetJdU4RBZu/BAnz%20AT%2002.07.2021%20B4.pdf?inline), 219 verlinkten Pflanzenprofilen der [Giftzentrale Bonn](https://gizbonn.de/giftzentrale-bonn/pflanzen) einschliesslich mehrfach geführter Arten, der [RHS-Liste](https://www.rhs.org.uk/prevention-protection/potentially-harmful-garden-plants) und dem [Seitenverzeichnis von NC State](https://plants.ces.ncsu.edu/sitemap.xml) abgeglichen. Gefundene Einzelprofile wurden auf Aussagen zu Menschen, Pflanzenteilen und Einschränkungen geprüft. `abgleich` nennt wörtliche Namenstreffer im Text oder bei NC State den passenden Seitentitel. Ein Treffer allein ist kein Giftbeleg. Zitate sind kurze Ausschnitte mit vereinheitlichten Leerzeichen. Gattungs- und Synonymhinweise wurden getrennt geprüft.

- Für 16 Einträge gibt es einen konkreten Gefahrenbeleg, teils unter Bedingungen oder zu einem Synonym. Bei FD0515 betrifft er nur die bittere Frucht. Bei FD0957 und FD1077 beruht die Zuordnung auf GBIF-Synonymen.
- Bei 1’367 fehlt ein belastbarer artbezogener Nachweis für diese Einstufung. Darin enthalten sind 29 Gattungswarnungen. Diese Fälle bleiben ungeprüft. Eine fehlende Nennung ist niemals eine Entwarnung. Keine Art wurde als ausdrücklich ungiftig eingestuft.
- 44 Fälle erfordern eine Prüfung des Standardtexts zur Verwendung. 15 beruhen auf konkreten Pflanzenbelegen, 29 auf vorsorglich markierten Gattungswarnungen. Auch ein negatives Prüffeld bedeutet keine Unbedenklichkeit. Eine Prüfung der Buchseiten und weiterer Synonyme ist weiterhin nötig.
- Priorität haben FD0204, FD0964, FD0991 und FD1076 sowie der mögliche Synonymeintrag FD1077. Der pauschale Verwendungssatz kann gefährliche Pflanzenteile einschliessen. Die Sortierung nach eingelesenem Gattungsnamen ist fehleranfällig. So liefert bei 96 ungeprüften Ulex-Einträgen nur FD0281 einen exakten GBIF-Treffer auf Artebene. Andere Namen erst am Original klären.

Quellenstand und Zitate gelten für den Abruf am 24.12.2026. Die angegebene Einordnung ist ein Prüfhinweis für die verantwortliche Fachperson.
