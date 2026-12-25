# GreenScan · 10’000 Gärten im Planertest

**Auftrag 35 · 25. Dezember 2026 · OpenAI Codex**

Auf dem Ausgangsstand verletzten **1’098 von 10’000 Grundplänen** mindestens eine geprüfte Einzelregel. Mit dem Korrekturvorschlag waren es **0** bei denselben Eingaben. Zwei Fragen bleiben bei der Neuplanung offen. Wie lässt sich der Ertrag beim Vergrössern sichern und wie bleiben erfüllte Wünsche erhalten, wenn ein anderer wegfällt?

Die Messung gehört zu v33.169 auf `7ad55bc5ec761ecdaf469ea00caf0580d96b03a5`. Der Vorschlag liegt als separate Patchdatei vor. Dieser Ergebniszweig ändert weder die App noch einen laufenden Pull Request.

## Messwerte

| Prüfung | Ausgangsstand | Entwurf |
|---|---:|---:|
| Grundpläne | 10’000 | 10’000 |
| Hauptfelder | 40’747 | 40’080 |
| Vorkulturen | 6’084 | 5’827 |
| Nachkulturen | 32’443 | 32’099 |
| Leere Pläne | 27 | 27 |
| Pflanzfläche ausserhalb des Gartenumrisses | 230 | 0 |
| Pflanzfläche ausserhalb des Beets | 226 | 0 |
| Gleichzeitig belegte Rechtecke überschneiden sich | 8 | 0 |
| Weniger als 50 cm Abstand zwischen Gegenspielern | 379 | 0 |
| Abstandskonflikt mit Vor- oder Nachkultur | 56 | 0 |
| Mehr Pflanzen als Rasterplätze | 308 | 0 |
| Abweichende Kilogramm pro Feld | 183 | 0 |
| Abweichende Summe des Ertrags | 183 | 0 |
| Hauptpflanzung ausserhalb des Saisonfensters | 19 | 0 |

Die Zahlen in den Fehlerzeilen zählen Gärten. Ein Überstand kann zum Beispiel sowohl das Beet als auch den Gartenumriss verletzen. Auf dem Ausgangsstand waren 1’891 verschiedene Gärten von mindestens einem Regelverstoss oder Vergleichsverlust betroffen. 134 davon zeigten beides.

| Neuplanung | Ausgangsstand, alle 10’000 | Ausgangsstand, erste 200 | Entwurf, dieselben 200 |
|---|---:|---:|---:|
| Gleiche Eingabe ergibt anderen Plan | 0 | 0 | 0 |
| 40 cm länger, geschätzter Ertrag sinkt | 764 | 13 | 18 |
| Ein Wunsch fällt weg, ein weiterer geht verloren | 175 | 3 | 4 |

Die erste Spalte beruht auf 40’000 Planberechnungen. Die mittlere Spalte ist ein Ausschnitt daraus. Für den Entwurf wurden 10’000 Grundpläne und zusätzlich die ersten 200 Gärten mit jeweils vier Berechnungen geprüft. Die Vergleichszahlen des Entwurfs gelten nur für diese Stichprobe. Die Grundpläne der beiden Läufe des Entwurfs stimmten in den erfassten Feldern für alle 200 Gärten überein. `vergleich.json` enthält ihre Vergleichstreffer.

### Die fünf zusätzlichen Fälle im Entwurf

In der Stichprobe verlieren 21 statt 16 Gärten bei mindestens einer Änderung. Für die fünf zusätzlichen Gärten habe ich beide Varianten und den Grundplan auf beiden Ständen einzeln nachgerechnet. In jedem dieser fünf Fälle verletzte bereits der alte vergrösserte Plan eine Einzelregel. Ein höherer alter Ertragswert ist damit kein verlässlicher Vergleich für eine zulässige Bepflanzung. Beim Entwurf bleiben dennoch echte Rückgänge gegenüber seinem eigenen Grundplan.

| Fall | Grundplan des Entwurfs | 40 cm länger | Befund im alten vergrösserten Plan |
|---|---:|---:|---|
| 18 | 6,9 kg | 5,9 kg | Kapuzinerkresse ragt 1 cm über den Rand |
| 32 | 2,9 kg | 2,8 kg | Tomate mit nur 50 statt 60 cm Breite |
| 194 | 7,7 kg | 5,7 kg | Zucchini und Gurke berühren sich |
| 196 | 8,0 kg | 5,3 kg | Gurke und Tomate berühren sich |
| 199 | 5,2 kg | 4,9 kg | Tomate mit nur 50 statt 60 cm Breite |

Bei Fall 194 fallen nach dem Streichen der Zucchini auch die Radieschen weg. Im alten gekürzten Plan stehen Radieschen und Gurke nur 40 cm auseinander. Der Entwurf hält die 50-cm-Regel ein, verliert aber einen weiteren Wunsch. Die nächste Verbesserung sollte eine andere zulässige Anordnung versuchen, bevor sie eine Kultur streicht. Für die Übernahme des Entwurfs bleibt diese Abwägung offen.


## Was sich im Garten ändert

Die Korrektur rundet gemeinsame Beetkanten nur einmal, berechnet echte Rasterplätze und berücksichtigt die Breite grosser Wunschkulturen bei frei einteilbaren Rechteckbeeten. Sie prüft Abstände auch zwischen zwei ausdrücklich gewünschten Kulturen und bei Folgekulturen. Die Staffelung respektiert das Pflanzfenster. Der Ertrag wird aus den belegten Plätzen mit einheitlicher Rundung berechnet.

Bei 547 Gärten erfüllt der Entwurf weniger Einzelwünsche, bei 21 mehr. Unter den 8’902 Grundplänen ohne vorherigen Regelverstoss sinkt die Zahl bei 3 Gärten. Bei 3 dieser bisher regelkonformen Pläne fällt mindestens eine zuvor erfüllte Kultur weg, auch wenn eine andere hinzukommt. Der geschätzte Ertrag sinkt in dieser Gruppe in 41 Fällen und steigt in 36. Die Summe über die gesamte synthetische Stichprobe ändert sich von 43’103,8 auf 42’163,0 kg. Das sind Rechenwerte des Planers. Ein regelwidrig belegter Platz kann den alten Wert erhöhen.

Die drei bisher gültigen Gärten mit weniger erfüllten Wünschen sind 6800 (Zucchini und Kohlrabi), 7827 (Basilikum) und 8607 (Knoblauch). Fall 6800 teilt die beiden Beete nun in 1,20 und 0,85 m Breite auf. Dort lohnt es sich, die gleichmässige Aufteilung parallel zu bewerten. Bei 7827 und 8607 bleiben die Beetmasse gleich. In beiden Läufen sind dieselben 27 Grundpläne leer.

Die Vergleiche in der Tabelle betreffen einen anderen Vorgang. Dabei werden Eingaben geändert und die Planung beginnt von vorn. Für eine Bearbeitung eines bestehenden Gartens sollte der vorherige zulässige Plan als Vergleich dienen. Erst prüfen, ob er noch in den neuen Umriss passt und die geänderten Wünsche respektiert. Dann eine schlechtere Alternative kenntlich machen. Bei einer Neuberechnung ohne Vorplan bleibt die Wahl des besten Plans eine eigene Aufgabe.

## Prüfumfang und Stände

Die Stichprobe enthält 2’500 Balkonkästen mit 40 cm Breite, 1’762 L-Formen, 1’406 Gärten auf 2’000 m, 2’521 Schattenlagen, je 250 Fälle mit neun Bestandsbeeten oder 30 Wünschen, 500 mit Allergie und Gericht sowie 1’666 mit Planung im Dezember für das Folgejahr. Die Profile überschneiden sich. Die Texte decken Deutsch, Französisch, Italienisch, Englisch und Spanisch ab.

**83 von 85 Fällen** im gesamten `planer_check.js` bestanden mit dem Entwurf auf der Messbasis. Es gab keine gemeldeten JavaScript-Fehler. Der Videoexport auf einem simulierten langsamen Gerät war nach 25 Sekunden nicht fertig. Im schmalen Beetplan scheiterten Zoom und vollständige Ansicht. Beide Prüfungen scheiterten auch einzeln auf der unveränderten Messbasis und einzeln mit Entwurf in dieser Umgebung. Beim Zoom variierten die Teilbefunde. Die Ursache ist offen.

Auf v33.170 schlug die Auswahl mit 49 Gärten ohne den Entwurf an. Mit Entwurf bestand sie in 27,9 Sekunden und meldete separat sieben Ertragsverluste und zwei Wunschverluste. Auf v33.170 wurde der grosse Zufallslauf nicht wiederholt.

Beide Patches bestanden `git apply --check` auf der Messbasis, auf v33.170 (`09adabf194fe066b485f4dae815175cb27440b94`) und auf dem Kopf von PR #477 (`436af614e02fcba1062056d860349bcecf22ec68`). Der Anwendbarkeitstest auf #477 prüft keine Funktionen dieses PRs. Auf der Messbasis erzeugen die Patches bytegenau die getesteten fünf Dateien.

## Was der Test prüft

Der Test lädt die echte `index.html` in Playwright mit Chromium. Netzwerkzugriffe sind gesperrt. Der Browser arbeitet in der Zeitzone Europe/Zurich mit leeren persönlichen Beständen, der Offline-Anbautabelle und sechs festgelegten Planungstagen im Jahr 2027. Das sind synthetische Grenzfälle. Die Häufigkeiten lassen sich nicht auf reale Gärten hochrechnen.

Pro Garten liefert der Planer zunächst eine Grundplanung. Der vollständige Lauf vergleicht den sichtbaren Plan ohne die internen Felder `_C` und `_W` mit einer Wiederholung. Anschliessend berechnet er zwei neue Pläne. Für den ersten verlängert er den Garten um 40 cm, bei neun Beeten auch die letzte Reihe. Beim zweiten entfällt der letzte Einzelwunsch, die übrigen Angaben bleiben gleich. Als Verlust gilt ein geringerer Gesamtertrag beziehungsweise eine andere gewünschte Kultur, die vorher als Haupt-, Vor- oder Nachkultur vorkam und nun fehlt.

Die unabhängige Rechnung in `planer_regeln.js` verwendet die Eingaben, die Rohdaten der App und die Ausgabe des Planers. Sie ruft keine Planer-Hilfsfunktion auf. Sie vergleicht Rechtecke in Zentimetern, prüft bei gleichzeitiger Belegung den kürzesten Randabstand und rechnet Pflanzplätze sowie Ertrag auf Zehntelkilo nach. Ein Gegenspielerpaar in 49 cm Abstand fällt durch, genau 50 cm sind zulässig. Eine gültige Kontrollplanung und 19 absichtliche Fehler prüfen die Regeln selbst.

Das Saisonfenster gilt für die Hauptpflanzung mit der Ausnahme für mehrjährige Kulturen. Die Rechnung prüft ausserdem das kultur- und höhenabhängige Pflanzfenster, die Reihenfolge von Aussaat, Pflanzung und Ernte sowie die Trennung der Vor- und Nachkulturen. Die Ernte darf nach dem Pflanzfenster liegen. Die Prüfung nutzt die hinterlegten Ausschlüsse und Giftstufen der App. Sie validiert weder deren fachliche Vollständigkeit noch die gesamte Spracherkennung. Leere Pläne werden getrennt gezählt.

Die vollständigen Platz-, Mengen- und Terminkontrollen beziehen sich auf den Grundplan. Die Varianten dienen den jeweiligen Vergleichen. Der Test bewertet frei geplante Gärten und vorgegebene leere Beete. Bereits besetzte Beete und beliebige Polygone benötigen eigene Prüfungen.

## So lässt sich die Messung wiederholen

Die folgenden Befehle laufen in einer frischen, entbehrlichen Arbeitskopie auf dem Messstand. Node.js 24.22.3, Playwright 1.56.1 und das dazugehörige Chromium waren installiert. `GS_PW` kann auf ein vorhandenes Playwright-Modul zeigen. `P` bezeichnet den absoluten Pfad zu diesem Ergebnispaket und `T` einen neuen, leeren Ausgabeordner. Der vollständige Lauf meldet auch bei einem Vergleichsverlust den Status 1. Status 2 bezeichnet einen abgebrochenen Lauf.

```sh
git apply --check "$P/tests.patch" "$P/korrektur.patch"
git apply "$P/tests.patch"
node scripts/planer_zufall.js "$T/original" 10000 351226
node scripts/planer_klein.js "$T/original/fehler.json" "$T/klein.json" .
git apply "$P/korrektur.patch"
node scripts/planer_check.js 'Zufallsgärten'
node scripts/planer_zufall.js "$T/neu" 10000 351226 --einzeln
node scripts/planer_zufall.js "$T/vergleich-neu" 200 351226
node "$P/klein-neu.cjs" "$T/klein.json" "$T/gegenprobe.json"
node "$P/bilanz.cjs" "$T/original" "$T/neu" "$T"
node scripts/planer_check.js
```

Der kurze Test prüft 40 generierte Gärten und neun festgehaltene kleine Gegenbeispiele. Regelverstösse und fehlende Wiederholbarkeit lassen ihn scheitern. Die beiden offenen Qualitätsvergleiche erscheinen darin als eigene Zähler. Für die strenge Auswertung mit allen Vergleichen dient `planer_zufall.js` ohne `--einzeln`.

`planer_klein.js` beginnt je Regel mit dem kleinsten beobachteten Garten nach Fläche und Wunschzahl. Es entfernt Angaben, Wünsche und Sonderformen und verkürzt die Seiten in 10-cm-Schritten bis mindestens 40 cm. Ein Schritt gilt erst, wenn dieselbe Regel erneut verletzt ist. Beete mit Bestandsmassen bleiben fest. Das ergibt einen lokal verkleinerten Beleg pro Regel. Ein globales Minimum über alle möglichen Eingaben ist damit nicht bewiesen. Mit einer Fallnummer lässt sich jeder Treffer einzeln untersuchen. Für eine unterbrechbare Reduktion aller Treffer dient `--alle` anstelle der Nummer. Je Datensatz und Stand einen eigenen Zielordner verwenden und die unveränderte App als dritten Parameter angeben.

```sh
node scripts/planer_klein.js "$P/fehler.json" "$T/einzel.json" "$ORIGINAL" 997
node scripts/planer_klein.js "$P/fehler.json" "$T/alle" "$ORIGINAL" --alle
```

Die Fallnummern beginnen bei 0. Der Startwert 351226 erzeugte für 2400 und 5640 dieselbe Eingabe. Auch die gemessenen Ausgaben stimmten überein. Die Stichprobe zählt die erste einmal und nimmt die nächste unterschiedliche Eingabe 10000 dazu. Der Generator reproduziert diese Auswahl automatisch.

## Dateien

- `tests.patch` ergänzt die unabhängigen Prüfungen, die Fallverkleinerung und die Kurzprüfung in `planer_check.js`. `korrektur.patch` enthält ausschliesslich den Entwurf für `index.html`. Beide lassen sich getrennt anwenden.
- `ergebnisse.json` enthält die Zähler der Läufe. `fehler.json` enthält pro verletzter Regel und Garten die Nummer und den ersten Beleg. Ein Garten kann in mehreren Listen erscheinen.
- `gaerten.csv` ordnet jedem der 10’000 Gärten die Erträge, erfüllten Einzelwünsche, Hauptfelder und Regelverstösse zu. `weg` und `neu` nennen veränderte Kulturen. `bilanz.json` trennt die bisher gültigen Pläne von den übrigen. Hier zählen die namentlich gewünschten, zulässigen Kulturen einschliesslich der Folgekulturen.
- `klein.json` und `gegenprobe.json` enthalten die verkleinerten Eingaben und ihre erneute Prüfung am Entwurf. `klein-neu.cjs` und `bilanz.cjs` erzeugen die Gegenprobe und die Bilanz aus dem Projektordner.
- `fall-997.json` dokumentiert ein weiteres Beispiel aus der Kurzprüfung. Auf 40 × 40 cm verschwindet der gewünschte Knoblauch, wenn die Karotte aus den Wünschen entfernt wird.
- `varianten.json` stellt für die fünf zusätzlichen Vergleichsfälle alle drei Planungen auf beiden Ständen gegenüber. `node "$P/varianten.cjs" "$ORIGINAL" "$T/vorher.json"` und derselbe Aufruf mit dem Entwurfsordner und einer anderen Ausgabedatei reproduzieren die beiden Hälften.
