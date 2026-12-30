# „Sorte 1“ nach dem Merge von S0 (Antwort von Gift-Lina, 29.12.2026 23:59 UTC; Stand S0 dort: 61e48492, lokal)
S0 geht in der Reihe VOR #487, also vor allen meinen Paketen: ich bin der Zweite und löse die Konflikte. In der Sache widerspricht nichts.
1. `_gsAltTox`: S0 ersetzt `if (DB[i]._unverified) continue;` durch `if (DB[i]._unverified && !(_gsEintragStufe(DB[i]) || DB[i].toxic === true)) continue;`.
   Reihenfolge zusammen: mein Vergleich (`arten.indexOf(l)`), dann die S0-Zeile, dann meine Bedingung an der Stufe 0. Ein ungeprüfter Eintrag ohne Warnung fällt vorher weg, kann also nie eine 0 liefern.
2. `_gsScanChatGift`: S0 kehrt früh zurück, wenn ein ungeprüfter Eintrag warnt (`var uw = _gsScanGift(r)`; „Liste (ungeprüft): …, Essbar: nicht zusagen“). Mein Zusatz braucht dort nichts. Ihr Block steht direkt vor der S0b-Zeile (`ze.nurArt`).
3. `_gsScanLinaZeile`: drei kleine Stücke (ungeprüft warnend → eigener Wortlaut). Mein „(nur die Art geprüft)“ bleibt.
4. `showScanResult` (sechs Stücke: Plakette „… · Stufe nicht geprüft“, Warnkasten, Essbar-Zeile) und `openScanHistoryDetail` (zwei Zeilen direkt nach `toxLabel`, unter meiner `_essbar`-Zeile).
`_gsAltMarke` und `_gsGegenprobeVerzehr` fasst S0 nicht an. „Erkennung 2“ + Fund B: keine meiner Stellen (`_gsLinaTeilWarnung`, `_gsLinaNamenMenge`).

NEUER FALL (wer als Zweiter gemergt wird, also ich): eine Sorte an einer Art, deren EINZIGER Eintrag ungeprüft ist und warnt (nach S0 „giftig, Stufe nicht geprüft“) → „nur die Art geprüft“ darf dort nirgends stehen (Ergebniskarte, Scan-Chat, Linas Zeile, gespeicherter Scan). Auf main heute nicht möglich (0 von 1'409 ungeprüften Einträgen tragen eine Giftangabe) → der Fall legt sich so einen Eintrag an.
Danach: Gift-Lina Bescheid sagen (Kennung in der Warteschlange der Koordination), sie schickt sechs S0-Fälle zum Gegenlauf. Den Unterschied liest sie am PR.
Kreuzungen (`Rheum x hybridum 'Alba'`): seit 30.12. in meinem Paket behoben (Schalter `altkreuzung`), nicht mehr als Brett-Befund nötig. Im PR nennen.
