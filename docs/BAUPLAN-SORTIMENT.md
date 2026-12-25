# Bauplan Sortiment: Sorten, Kaufpflanzen und der Scanner, der nie stumm bleibt

Stand: 25.12.2026, main c1a795bf, v33.169. Geplant von claude/zen-euler-dihvz3. Gebaut ist nichts. Bezug:
brett:2026-12-25-4a072a02; wirksam ist dort Schritt 1 von `gsMatchScanToDb`, nicht der Rückfall.

Drei Gegenprüfungen fanden acht Brüche, dann 19 Lücken; sie sind eingearbeitet oder stehen in §8. Diese
Fassung ist nicht gegengeprüft. Gemessen mit KI-Attrappe und in Node gegen die echte Liste.

## 1 · Was gemessen ist

- Die Sorte geht im Abgleich verloren: `_gsNormLat` kürzt auf Gattung und Art, HP385 ist vom Scan aus
  unerreichbar.
- Stumm bleibt der Scanner nicht: Unbekanntes bekommt die Karte „nicht geprüft“.
- **Ein ungeprüfter Listeneintrag macht den Scan milder als gar keiner.** Testeintrag mit `_unverified`,
  Stufe 4 und Warntext, die KI entwarnt: „Einstufung offen“, „Nichts spricht dagegen“, keine 145; ohne Flag
  „Stark giftig“ mit Warnkasten. Es fällt nicht auf: Alle 1'383 ungeprüften Einträge tragen Stufe 0.
- Es fehlen 2'323 Binomen, ohne Synonyme rund 2'200 (hochgerechnet).
- Kandidaten: `docs/sortiment/kandidaten/*.jsonl`, 4 Dateien, 6'943 Zeilen, 2'690 mit gefülltem Feld
  `sorte` (94 davon Kulturgruppen, also 2'596 Sorten), über 98 % Modellwissen, an keinem Katalog geeicht
  (erst mit Cowork-Auftrag A6). Die Zeilen tragen alle Arbeitsfelder (`stufe`, `rang`, `kulturgruppe`,
  `synonym_treffer`); `abgleich.py` daneben liest sie und rechnet den Status neu. Die Handelsstufen der
  Zimmerpflanzen sind Zeilenbereiche (1 bis 357, 358 bis 1003, ab 1004: 109, 291 und 988 fehlende Arten).

## 2 · Rahmen des Betriebs

- **Cloudflare:** laut Koordinator am 25.12. 493 von 500 Bauen (nicht selbst gemessen), gebaut wird ab
  Januar. Die Gegenprüfung rechnet je Schritt zwei Baue und eine Stunde CI; Doku-Pushes tragen
  `[CF-Pages-Skip]`.
- **Gebiete:** Scanner und Suche gehören der Sitzung Hauptfunktionen, die Gift-Kette (`gsMatchScanToDb`,
  `_gsArtAnzeige`, `_gsVorsichtigste`, `_gsArtGruppe`, `gsIstEssbar`) wird nur mit Gift-Lina geändert
  (`austausch.mjs wer` sieht Geplantes nicht).
- **Daten und Freigaben:** Paket 0 fährt im Januar-Datenpaket des Koordinators mit (ein Neuladen). Einträge
  nur mit Fernandos Ja je Paket, Versionen vom Koordinator, kein Datenpaket vor S0.

## 3 · Regeln der Giftlinie

1. **Ungeprüft ist Untergrenze (S0).** Stufe ab 1, `toxic` und Warntext eines ungeprüften Listeneintrags
   gelten im Scan nach oben, nie als Entwarnung; der Eintrag bleibt ein Vorbehalt. Karte, Artseite und Linas
   SCAN- und ARTEN-Zeile sagen „giftig, Stufe nicht geprüft“, Lina dazu „mindestens …; kennst du eine
   stärkere Wirkung, nenne sie“.
2. **Sorten und Varietäten erben nie eine Entwarnung (S0b).** Die Essbar- oder Ungiftig-Zusage der Art gilt
   für sie als „nicht geprüft“.
3. **Ein Synonym-Treffer warnt, er bürgt nicht.** „Essbar“, „Ungiftig“ und „stimmt mit unserer Artenliste
   überein“ sind über ein unbelegtes Paar nicht prüfbar, die Regel „art“ sagt „geführt als …, Gleichsetzung
   nicht geprüft“. Belegt ist ein Paar mit Quelle `q` am Tabellenwert; Pilz-Paare kommen nur so hinein.
4. **Die Sorten-Tabelle** hat die Felder `n`, `aka`, `id`, `m`, `q`, `w`, keines für Gift oder Essbarkeit.
   `w` darf nur verschärfen, `m` kommt aus einem festen Wortschatz, ohne `q` bleibt die Zeile „nicht
   geprüft“.
5. **Kulturgruppen** (Schalotte, Nektarine) werden Tabellenzeilen an der Art, keine Einträge mit `var.`
6. **Neue Arten** tragen `_unverified:true` und `edible:false`. `toxic` ist genau `tox > 0`, mit Stufe ist
   eine Warnung Pflicht. Farbe, Höhe, Saison und Standort bleiben ohne Beleg leer. `desc`, `care` und jeder
   Sortenwert gehen durch EINE Wortsperre (essbar, geniessbar, ungiftig, unbedenklich, harmlos,
   haustierfreundlich, Tee, Heilwirkung).
7. **Pilze:** Stufe 1 oder 2 nur mit Quelle. Ohne Quelle steht ein als giftig geltender Pilz ungeprüft mit
   mindestens Stufe 3 („giftig, Stufe nicht geprüft“), jeder andere mit Stufe 0 („Einstufung offen“). Essbar
   ist keiner.
8. **Essbar-Freigabe (S12):** Fernando sieht je Id Stufe und Warntext. Jede Zeile trägt einen Warntext zu
   Rohverzehr und giftigen Pflanzenteilen oder sein ausdrückliches „roh und ganz essbar“. Der Eintrag bleibt
   `_unverified` und trägt neu `_essbar_frei`: „Essbar“ ja, Quiz und „Ungiftig“ nein. Heute geht nur beides
   oder keines (gemessen).
9. **Zierformen essbarer Arten:** Das Werkzeug führt jedes Binomen, das in den Kandidaten eine Zier-Sorte
   unter einer essbar geführten Art trägt (dazu Cucurbita pepo), und gibt keinem einen geprüft essbaren
   Eintrag, bevor S0b steht und die Zierform ein `w` trägt.
10. **Die 1'383 ungeprüften Rümpfe:** Eine Paketzeile mit Stufe ab 1 trägt Stufe und Warnung am Rumpf nach,
    nur nach oben und nur mit `_unverified:true` in der Datenzeile, weil der Lader das Flag nur setzt, wenn
    `warning` UND `lookalike` leer sind und der Sammelsatz in `uses` steht (gemessen: FD1076 Tabak stünde im Quiz, FD0002 wäre „essbar“). Die 10 Rümpfe mit
    geprüftem Geschwister (8 essbar, darunter FD0515 Kürbis) meldet das Werkzeug als Widerspruch (E2), sonst
    zeigten Scan und Artseite Verschiedenes.

## 4 · Alle Scheiben

|Nr |Titel |Fall zuerst |hängt ab von |wer|
|---|---|---|---|---|
|S0 |Ungeprüft ist Untergrenze |Stufe 4 ungeprüft, KI entwarnt: Plakette 4, die 145, kein „Nichts spricht dagegen“, kein Esstext; Stufe 1 „nicht geprüft“ |– |Gift-Lina|
|S0b |Sorte erbt keine Entwarnung |Bittermandel ohne „Essbar Ja“ |S0 |Gift-Lina|
|S12 |Zustand „essbar freigegeben“ |freigegebene Id: „Essbar“, nie „Ungiftig“, kein Quiz |S0, E5 |Gift-Lina|
|S8 |Gemüse in Emoji und Quiz |Quiz-Antwort zu G001 ist ein Wort |– |Hauptfunktionen|
|S1 |Sorte lesen und zeigen |Karte nennt „Thai Constellation“; „ungiftige Zuchtform“ zeigt keine Sortenzeile |S0b |Hauptfunktionen|
|S3 |Sorte bleibt, auch über Cloud |bleibt nach Cloud-Pull; Markup im Feld wirkt nicht |S1 |Hauptfunktionen|
|S2 |Prompt-Feld `cultivar` |gesendeter Prompt trägt das Feld |S1, S3 |Hauptfunktionen|
|S4 |Sorte ohne Art ist keine Art |Artenzahl bleibt; Scan zeigt die Vorsicht der Gattung |S1 |Hauptfunktionen, Gift-Lina|
|S5a |Zeiger auf Sorten-Eintrag |Info-Knopf öffnet HP385 statt HP001 |S1 |Hauptfunktionen|
|S7 |Synonyme in `GS_LAT_SYNONYM` |„Goeppertia orbifolia“ trifft HP019 ohne „Ungiftig“; Kultur und Rezepte unverändert |S0 (Belege: E10) |Gift-Lina|
|S9a |Einspiel-Werkzeug, AD3 |Zeile mit „harmlos“ im `care` abgelehnt, keine Farbe geändert; Rumpf bleibt ungeprüft |S0, S7, S8 |Werkzeug|
|S10 |Böden je Giftgattung |Zeile unter dem Boden abgelehnt |S9a |Werkzeug|
|S11 |Sammeleintrag „Gattung hybrid“ |HP007, HP517, HP523 ohne „Lesefehler“, wenn GBIF die Gattung kennt |E10 |Hauptfunktionen|
|D0 |Paket 0 im Januar-Paket |AD3 samt Scan-Teil, rund 15 Arten |S9a |Daten-Sitzung|
|D1 |Zimmerpflanzen Massenware |Aronstabgewächs, KI entwarnt: mindestens „Mässig giftig“ |D0, S10 |Daten-Sitzung|
|D2 |Essbares, nur Arten |essbar nur freigegebene Ids mit Warntext |D0, S12 |Daten-Sitzung|
|D3 |Wildarten Schweiz |die häufigsten 17 als Scan mit Entwarnung |D0, S10 |Daten-Sitzung|
|D5 |Garten-Zier, Sammeleinträge |Sammeleintrag am Bildschirm: höchste Stufe der Gattung |D0, S10, S11 |Daten-Sitzung|
|D6 |Zimmerpflanzen Fachhandel |`perf_check` gedrosselt, davor und danach |D1 |Daten-Sitzung|
|D4 |Pilze, zuletzt |Pilz Stufe 5, KI entwarnt: Warnung bleibt; ohne Quelle nie „Leicht giftig“ |D0, S7, E10 |Daten-Sitzung|
|S5b |Sorten-Tabelle als Datei |ST1; Zier-Sorte essbarer Art ohne grünes „Essbar“ |S5a, E1 |Hauptfunktionen|
|S6 |Sorten in Suche und Artseite |„pink princess“ findet HP368; 'Nana' an BA172 ohne grünes „Essbar“ |S5b, Suche a/b |Hauptfunktionen|
|T1 |Sorten-Pakete, Kulturgruppen |ST1; je Paket eine Zier-Sorte essbarer Art als Scan |S5b, S6 |Daten-Sitzung|

## 5 · Zu den Scheiben

**S0** ändert Prüfwerk, `_gsListeZumEssen`, Etikett (`_gsArtAnzeige`, `_gsToxInfo`) und Linas ARTEN-Zeile;
drei Wortlaute ziehen mit (Artseite, Prüfwerk, Linas SCAN-Zeile).

**S0b.** `_gsArtGruppe` fällt ohne genauen Treffer auf die Art zurück; für Warnungen bleibt das so. Eine
Zusage wird zu „Art essbar · Sorte nicht geprüft“, auf Chip und bei Lina. **Bewusster Verlust** auch
belegter Antworten, bis Fernandos Liste (E6) sie zurückgibt; sie steht ab S0b im Code und zieht mit S5b in
die Tabelle.

**S1.** Die Sorte wird nur aus dem `latin` gelesen (Anführung oder `cv.` nach der Gattung), nie aus dem
Namen: „Ail de l'ours (l'herbe d'or)“ ergäbe „ours (l“. Der Wert geht durch `_gsScanKiText`, eine
Längengrenze und die Wortsperre. „Angaben gelten für die Art“ erscheint nur bei geprüftem Listentreffer.

**S3 vor S2, S2 nie allein:** Verlangt S2 im `latin` nur das Binomen, lehnt der Dubletten-Vergleich eine
Sorte neben der Art ab, die heute speicherbar ist. Über die Cloud reist die Sorte in `user_scans.context`,
das der Pull schon liest (neu lesen geht nach S2 nicht mehr; Spaltentyp nicht gemessen und im Repo nicht
definiert, vor S3 live nachsehen). `_gsSiebEintrag` reicht `sorte` roh durch: S3 trägt das Feld ein, mit
Fall in `escape_check` und der Gegenprobe „Backup mit Steuermarke im Feld, gelesen wird, was an die KI
geht“. `plantings.variety` trägt nur den Sortennamen.

**S4.** `_gsNormLat` streicht Anführung und `cv.`-Sorte (heute bleibt „allium globemaster“) in einem Regex
im Rumpf. Signatur und Name bleiben: Zwei Prüfstände führen die Funktion als Text aus, ein neuer Name mit
Anfang `_gsNormLat` lenkt E9 fehl. Nachgebaut ändert sich kein Listenschlüssel, aber `gsArtenZahlen` zählt
jeden (3'370 statt 3'369). **Abweichung vom Einwand Bestand:** Es zählt den Gattungs-Schlüssel einer eigenen
Art nicht, wenn die Liste die Gattung führt; die 23 Ein-Wort-Schlüssel zählen weiter (nicht gebaut, nicht
gemessen). „Gattung + Sorte führt zur Art“ entfällt, weil 34 Gattungen eine essbare Art und eine ab Stufe 2
führen: Der Scan bekommt die vorsichtigste Angabe der Gattung, ohne grünen Chip.

**S5a, S5b, S6.** In der Artgruppe wählt der Info-Knopf den Eintrag, dessen Name die Sorte trägt; die
Giftangabe kommt weiter aus `_gsArtAnzeige`. `data/sorten.v1.js` (Prüfsumme, Dateiliste der Android-Hülle)
wartet auf E1; offline gilt S5a. S6 zeigt `_gsVorsichtigste(_gsArtGruppe(…))` durch `_gsArtAnzeige`, „Sorten
dieser Art“ unter „nicht geprüft“.

**S7.** `GS_LAT_SYNONYM` hat heute zwei Paare und drei Leser (Kultur mit Frost, Kultur-Wortindex, Rezepte),
alle über `_gsLatKanon`. Darum folgt `_gsLatKanon` nur belegten Paaren; der Scan fragt einen zweiten Leser
derselben Tabelle, der auch unbelegte liefert und den Treffer kennzeichnet. Der Fall prüft auch Linas
Artkarte und einen essbaren Zieleintrag.

**Pakete.** D2 bringt 140 Arten (143 Zeilen, 3 fehlen nur scheinbar), 20 weitere sind leere Rümpfe (Regel
10); die 63 Kulturgruppen gehen nach T1. D3 beginnt mit Häufigkeitsstufe 1 der Wildliste, keiner Giftstufe.
D4 klärt zuerst F106, F126, F305 und PI290. D6: nur Stufe Fachhandel (291). T1 läuft in der Reihe der
Arten-Pakete: ein Arten- und ein Sorten-Paket je Release.

## 6 · Einspiel-Werkzeug (S9a)

`scripts/arten_einspielen.mjs` prüft die Regeln aus §3 und lehnt ab, statt zu korrigieren.

- **Zahlen nur an benannten Stellen.** 3369 steht ausserhalb des Changelogs 51-mal in `index.html`, 31-mal
  davon im Farbcode `#33691e` (`install.html`: 4 und 1). Das Werkzeug führt eine Stellenliste und ersetzt
  nie nach `#`.
- **Ids und Binomen:** höchste Nummer plus 1. Das Binomen ist neu, gerechnet über `_gsLatKanon` (Ausnahme
  Regel 10). Name und Latein gleichen nie einem Bestandseintrag, sonst entfernt `deduplicateDB` die
  Bestands-Id (gemessen an HP001).
- **AD3 mit Scan-Teil:** Einträge ab Stufe 3 laufen je Paket als Scan mit entwarnender KI, gelesen wird der
  Bildschirm.
- **GBIF nach jedem Paket:** `scripts/arten_gbif_abgleich.py` misst `GS_NAMEN_UNBELEGT` neu (Host hier
  gesperrt, E10).
- **Mitziehen:** `?v=` an 8 Stellen, Prüfsumme, `docs/memory/03-daten-eigner.md`, `abgleich.py`.

S10 liefert Böden je Giftgattung aus einer Quelle, vor D1, D3 und D5. Heute haben nur Araceae, Alocasia und
Azalee einen; ohne stehen 67 der 455 fehlenden Garten-Arten (74 mit den 7
Rhododendren, die der Azalee-Boden deckt) und 44 der 1'388 Zimmerpflanzen-Zeilen (27
Euphorbia) in einer Giftgattung (Stichwortliste, nicht geeicht). Dort fehlt die Warnung auch nach S0.

## 7 · Entscheidungen für Fernando

- **E1 · Wie führen wir Sorten?** Als Tabelle neben der Artenliste (Empfehlung): „Thai Constellation“ steht
  im Scan und auf der Seite der Monstera. Ein Eintrag je Sorte könnte der Art bei der Giftstufe
  widersprechen.
- **E2 · Dürfen Texte aus Modellwissen in die Liste?** Als „nicht geprüft“ gekennzeichnet stiege der Anteil
  Ungeprüftes von 30 auf rund 53 Prozent (gerechnet). Oder warten auf die Quellen aus A6.
  `docs/ARTEN-DATEN.md` §7 verbietet es (Punkt 4) und will zuerst die Widersprüche im Bestand entschieden
  haben (Punkt 1: dort 167; heute 100 Namen mit widersprüchlicher Stufe, 69 mit widersprüchlichem `edible`).
  Der Plan füllt trotzdem, weil ein neues Binomen keine Gruppe berührt und Pakete mit der höchsten Stufe
  rechnen; die Fälle aus Regel 10 entscheidest du. Oder zuerst die Widersprüche?
- **E3 · Welche Zahl werben wir?** Die Artenzahl stiege von 3'369 auf bis zu 5'570 und zählt Ungeprüftes
  mit: volle Zahl, nur die geprüfte, oder „davon … geprüft“? Dazu eine Sortenzahl?
- **E4 · Wie weit?** Geplant sind rund 1'210 Arten (2'200 minus 988, gerechnet), davon rund 370 Wildarten
  und Pilze. Die Liebhaber-Stufe (988) empfehle ich erst mit einem Katalog.
- **E5 · Gibst du je Paket frei?** Ohne dein Ja zu „essbar“ (Regel 8) stehen Linse, Reis und Hafer als
  „Essbarkeit nicht geprüft“ da, und S12 entfällt.
- **E6 · Speise-Sorten, Kulturgruppen, Varietäten.** Nach S0b verlieren „San Marzano“, Schalotte (G019) und
  Nektarine (BA084) ihr heute belegtes grünes „Essbar“. Mit deiner Liste behalten sie es.
- **E7 · Die 233 Ergänzungen vom Dezember** gelten als geprüft, bei gleicher Quelle. So lassen, oder nach S0
  als ungeprüft führen (ausser den 17 freigegebenen)?
- **E8 · Wer prüft später, und womit?** Etwa der Codex-Dauerauftrag `2026-12-24-a8042589` mit Tox Info
  Suisse; sonst bleibt alles „nicht geprüft“.
- **E9 · Invasive Arten** (Kirschlorbeer, Sommerflieder): aufnehmen, mit welchem Hinweis? Stauden weiter
  unter „Hauspflanze“ oder neu „Gartenpflanze“?
- **E10 · GBIF-Lauf:** Gibst du `api.gbif.org` frei, oder fährt jemand den Lauf anderswo? Bis dahin bleibt
  jedes Synonym-Paar unbelegt.
- **E11 · Takt und APK:** Jedes Paket lässt jedes Gerät die ganze Liste neu laden, die Android-Hülle braucht
  dafür ein neues APK. Empfehlung: zwei bis drei Pakete und ein APK je Release.

## 8 · Bewusst offen

- **`_gsArtSchonDa` über den Abgleich** ist gestrichen: Es nähme 22 Kandidaten die eigene Karte.
- **Drei Sicherheitsfunde am heutigen Stand** sind unabhängig nachgestellt und stehen seit dem 25.12. auf
  dem Brett (Abschnitt 10). Ein vierter aus der Vorarbeit ist NICHT nachgestellt: der Namens-Rückfall von
  `gsMatchScanToDb` (Taro soll auf Alocasia landen, Erdstern auf einem Pilz, zwei Bonsai-Arten auf Ficus
  retusa). Wer S4 baut, misst ihn zuerst. Die zwei POST an `user_scans` ab 95 % stehen schon dort
  (`2026-12-25-56e907c6`).
- **Nicht gemessen:** was die echte KI zur Sorte (nur Fernando, mit echten Fotos) und nach der
  Prompt-Änderung zu Giftstufen sagt, ob der Pilz-Scan neue Einträge sieht, ob ein Gerät mit alter Fassung
  das Feld `sorte` erhält, ob S5a für alle 13 Sorten-Einträge reicht, wie viele Synonym-Paare einen
  Kultur-Eintrag träfen, Kaltstart und Linas Zeile bei 1'000 Einträgen mehr, andere Sprachen, ein echtes
  Telefon.
- **Fachlich:** Kein Name, kein Synonym-Paar, keine Sorte ist einzeln nachgeschlagen.

## 9 · Umfang

15 Code-Scheiben, rund 11 Arten-Pakete (Vorlage, ohne Liebhaber-Stufe) und rund 9 Sorten-Pakete; die Zahl
der Releases hängt an E11. „Alles“ erreicht sie nicht: Die Liebhaber-Stufe fehlt, neue Sorten erscheinen
jedes Jahr, und geprüft ist erst, was eine Quelle oder ein Mensch bestätigt.

## 10 · Stand nach zwei Gegenprüfungen

Der Plan ist zweimal gegnerisch geprüft und einmal nachgebessert. Eine dritte Runde gibt es nicht: Jede fand
weniger als die vorige, aber keine null. Die zwölf Punkte unten hat die zweite Prüfung offen gelassen. **Wer
eine Scheibe baut, löst zuerst ihren Punkt** — sie sind Teil des Auftrags, keine Fussnote.

Schutzziel, an dem jede Abwägung gemessen wird: (1) die vorsichtigere Gift-Angabe gewinnt immer, (2) nichts
Ungeprüftes sieht geprüft aus, (3) nichts, was heute richtig läuft, geht still verloren.

| Nr. | trifft | offen ist | kleinster Schritt |
|---|---|---|---|
| L1 | S0 | Der Fall misst Stufe 4 und 1; die meisten neuen Einträge tragen Stufe 0 und zeigen weiter „Nichts spricht dagegen“ | Fall mit Stufe 0: ein ungeprüfter Eintrag ist nie besser gestellt als keiner |
| L2 | S7, S9a | „Binomen ist neu“ rechnet nur über belegte Synonym-Paare; heute sind es zwei, 73 sind bekannt | die Neuheitsprüfung fragt auch unbelegte Paare und lehnt ab oder meldet |
| L3 | S9a | Die Wortsperre deckt `desc` und `care`, nicht `uses`, `medicinalUse`, `medicinal`, `lookalike` und ein entwarnendes `warning` | Sperre auf alle Textfelder; diese Felder bleiben in Paketzeilen leer |
| L4 | D2 | Ein geprüft essbarer Eintrag „Cucurbita pepo“ macht jeden Zierkürbis-Scan zu „Essbar Ja“ | Pflicht-Warntext am Arteintrag einer Art mit Zierformen; der Fall scannt das blanke Binomen |
| L5 | S2, S3 | Der Fall „Sorte neben der vorhandenen Art speichern“ (3 → 4 Pflanzen, dieselbe Sorte zweimal bleibt Dublette) fehlt | Fall in S3 aufnehmen |
| L6 | S0b | Keine Gegenprobe, dass ein GENAUER Varietäts-Treffer bleibt (35 Einträge mit Zusatz, 33 geprüft essbar); `ssp`, `f`, `agg` ungeregelt; S0b hängt nicht an E6 | Gegenprobe mit G024 Blumenkohl; S0b erst nach E6 |
| L7 | S7 | Handelsnamen treffen heute über den deutschen Namen den richtigen Eintrag; ein unbelegtes Synonym nähme dieser Antwort „Ungiftig“ und „Essbar“ | trifft der Name denselben Eintrag, gilt die volle Antwort |
| L8 | S0, S9a | Der Satz zur Herkunft eines Sortiment-Eintrags ist nicht formuliert; eigene und Community-Arten tragen `_unverified` zur Laufzeit und brauchen ihren heutigen Satz | Bedingung an `src`, Satz und Fall mit genauem Wortlaut |
| L9 | alle D | Der GBIF-Lauf hängt in der Tabelle nur an S11 und D4; was bei einem Nein zu E10 gilt, fehlt | ohne Lauf trägt jeder neue Name den Kasten „Name nicht bestätigt“ |
| L10 | D4 | Der Pilz-Scanner (eigene Function) liest die Artenliste laut Code nicht; S0 erreicht ihn nicht | D4 sagt, über welchen Scanner sein Fall läuft |
| L11 | D0 | Paket 0 und das Januar-Datenpaket des Koordinators sind nicht abgesprochen; dieses ändert den Sammelsatz, an dem der Lader die 1'383 Rümpfe erkennt | vor D0 mit dem Koordinator klären; S9a-Fall „Rumpf bleibt ungeprüft“ |
| L12 | S1, S0b | Gegenproben fehlen: Apostroph im Namen (fr, it, en); Sorte in Anführung an essbarer Art (Punica granatum 'Nana'); Zahlen in `manifest.json`, `README.md`, `offline.html` | in die Fälle aufnehmen |

**Die drei Funde am heutigen Stand** (alle auf `main`, v33.169, mit eigenem Skript nachgestellt; Skripte und
Ausgaben unter `docs/sortiment/belege/`):

1. Eine Varietät erbt die Entwarnung der Art: „Bittermandel / Prunus dulcis var. amara“ zeigt über BA083
   „Ungiftig“ und „Essbar Ja“. Eine Warnung der KI bleibt stehen. Mechanisch gilt das für 472 essbare Arten.
2. Ein ungeprüfter Eintrag macht den Scan milder als keiner: Tabak, Kaiserkrone und Gelbe Narzisse zeigen
   „Nichts spricht dagegen“, dieselbe Antwort ohne Eintrag „Ein Vorbehalt“ (1'378 von 1'383 Rümpfen).
3. Die 233 Ergänzungen vom Dezember gelten als geprüft; 131 zeigen „Ungiftig“, ohne Quelle je Eintrag (E7).

Die ersten zwei liegen an der Giftlinie und müssen nicht auf den Januar warten; der kleinste Schritt für den
zweiten ist eine Zeile (der Zustand der Regel „art“ für einen ungeprüften Eintrag wird ein Vorbehalt).

