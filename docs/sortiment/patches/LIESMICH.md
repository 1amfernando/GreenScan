# Patches zur Giftanzeige — Eingabe für die Gift-Sitzung, kein Auftrag

Stand 25.12.2026, gebaut von zwei Unteragenten der Sitzung `claude/zen-euler-dihvz3` gegen `main` v33.169.
**Nicht ausgeliefert, nicht gegnerisch geprüft, volle Suite nicht gefahren.** Der Workflow wurde nach dem Bauen
angehalten, weil die Gift-Sitzung beide Befunde selbst baut (Auskunft des Koordinators, 25.12.). Die Dateien sind
Beleg und Eingabe: Fälle, Messungen und eine mögliche Bauform.

- `varietaet-s0b.patch` — zu brett:2026-12-25-f23b3237. `git apply --check` gegen `main` passt (25.12.).
  `varietaet-gegenproben.txt`: zwölf Teile, je einzeln ausgebaut. `varietaet-vergleich.txt`: vorher/nachher.
- `ungeprueft-s0.patch` — zu brett:2026-12-25-d75c9e08. Die Gift-Sitzung hat diese Zeile schon selbst gebaut; hier
  zählt nur der Fall UG1 (30 Lagen, mit Giftstufe 0 und einer Community-Art) als Vergleich.

## Varietät (S0b)

Die Reparatur für Brett 2026-12-25-f23b3237 liegt als Patch vor (nur index.html, 68 Zeilen, und scripts/scan_check.js, 144 Zeilen; kein Commit, kein Bump, nichts unter docs/). `git apply --check` gegen main v33.169 passt.

Regel: Trägt der lateinische Name der KI-Antwort einen Rang-Zusatz (var., subsp./ssp., f./forma, convar.) und führt kein Eintrag der Art genau diesen Zusatz, gilt die Liste nur als Hinweis. Die Karte zeigt dann kein „Ungiftig“, kein „Essbar Ja“ und kein „stimmt überein (0 von 5)“. Stattdessen steht offen: „Unsere Artenliste führt die Art, aber nicht „var. amara“. Ihre Angaben gelten für die Art — für „var. amara“ sind sie nicht geprüft.“ Jede Warnung der Art bleibt: die höhere Stufe der Liste, „nicht essbar“, „essbar, aber leicht giftig“, die Pilzkontrolle und eine bestätigte Stufe ab 1.

Gebaut ist es nur im Scan-Abgleich:
- neu: `_gsScanNurArt` und `_gsRangZusaetze`
- geändert: `_gsListeZumEssen` (neuer Grund `varietaet`, Feld `nurArt`), `_gsScanPruefwerk` (Regeln art und gift), `showScanResult` (Plakette, Chip), `_gsScanChatGift`, `_gsGegenprobeVerzehr`, `_gsScanLinaListe`, `_gsScanLinaZeile`
- unberührt: `gsMatchScanToDb`, `_gsArtGruppe`, `_gsVorsichtigste`, `_gsNormLat`, `_gsArtAnzeige`, `_gsScanArtFinden`

Andere Wege (Punkt 5):
- Linas Gift-Gegenprobe für freien Text, Verlauf, Kartei und Speichern rufen nur die unberührten Funktionen. Die Reparatur schreibt nirgends in das Ergebnis; `r.toxicity`, `r.edible` und `r.toxic` sind in allen 19'178 gemessenen Karten gleich wie auf main.
- Der Pilz-Scan hat einen eigenen Zeichner. `_gsListeZumEssen` hat fünf Aufrufer, alle im Scan-Ergebnis oder in Linas SCAN-Zeile.
- Mit Absicht ändern sich für eine nicht gelistete Varietät Linas SCAN-Zeile, der Scan-Chat-Kontext, die Verzehr-Zeile der Gegenprobe und die Marke an einer Alternative.

Abweichungen vom Auftragstext:
- „agg.“ ist bewusst nicht Teil der Regel (Sammelart, keine Form unter der Art).
- G019 und BA084 tragen keinen Zusatz. Sie sind die Art-Einträge „Zwiebeln / Allium cepa“ und „Pfirsich / Prunus persica“; die Folge steht unter Entscheidungen.
- „Essbar, aber leicht giftig“ bleibt als Zustand `bedingt` stehen, weil es eine Warnung trägt. Nur der grüne Chip fällt dort weg.

### Fälle

- **S0b-1 · Varietät · eine giftige Form einer essbaren Art erbt die Entwarnung nicht (Bittermandel „Prunus dulcis var. amara“ und Wilde Gurke „Cucumis sativus var. hardwickii“, je vier KI-Lagen; dazu: Warnung der KI bleibt, Herbstzeitlose var. album bleibt 5, Holunder f. laciniata, Edelweiss subsp. nivale) — 14 Lagen**
  Gegenprobe: Gegen main rot mit 24 Befunden. Einzeln zurückgebaut wird der Fall rot ohne P1 (Erkennung des Zusatzes), ohne P3 (Plakette: Edelweiss subsp. nivale zeigt wieder „Ungiftig“), ohne P4 (Vorbehalt-Satz der Regel art), ohne P5 (Regel gift: „stimmt überein“ kehrt zurück) und ohne P10 (Chip: Holunder f. laciniata zeigt wieder „Essbar Ja“).
- **S0b-2 · Varietät · was heute stimmt, bleibt: Art ohne Zusatz, genauer Treffer (alle 35 Einträge mit Zusatz bei ihrem eigenen Namen, G024 Blumenkohl, PI427 Stufe 4), Sorte in Anführung, „cv.“ und „agg.“ wie die Art (Punica granatum 'Nana', 'San Marzano', 'Thai Constellation')**
  Gegenprobe: Das ist der Gut-Fall; er ist gegen main mit Absicht grün (32 von 32 geprüft essbaren Einträgen mit voller Karte). Rot wird er ohne P12 (die Frage, ob ein Eintrag den Zusatz trägt): T074, H057 und weitere tragen dann den Vorbehalt und verlieren „Essbar Ja“.
- **S0b-3 · Varietät · Schreibweisen: 13 Formen von „amara“ (var/var./VAR./Var., ohne Leerzeichen, subsp./ssp./ssp, f./forma, convar., mit Autoren, in Klammern) tragen den Vorbehalt; 9 Schreibweisen gelisteter Zusätze tragen ihn nicht (ssp. gegen subsp., Grossbuchstaben, forma gegen f.); ein Zusatz ohne Namen und der Autor „(L. f.)“ sind keine Varietät**
  Gegenprobe: Gegen main rot (damals alle 12 Schreibweisen mit „Ungiftig“, „Essbar Ja“, „stimmt überein“; die Klammer-Form kam danach dazu). Einzeln zurückgebaut rot ohne P1, P4, P5, ohne P7 (ssp≡subsp, forma≡f: „Prunus domestica subsp. insititia“, „Daucus carota ssp. sativus“ und „forma annulosulphurea“ tragen dann fälschlich den Vorbehalt) und ohne P12.
- **S0b-4 · Varietät · die anderen Leser derselben Antwort: Linas SCAN-Zeile, Scan-Chat, Verzehr-Zeile der Gegenprobe, Marke einer Alternative — keine Zusage für die Varietät, jede Warnung der Liste kommt an (Herbstzeitlose, Holunder, Edelweiss), Mandelbaum ohne Zusatz wie heute**
  Gegenprobe: Gegen main rot (Lina „Liste: nicht giftig, essbar“, Chat „Toxizität: 0/5, Essbar: ja“, Gegenprobe „Zustimmung“, Alternative mit „essbar“). Einzeln zurückgebaut rot ohne P1, ohne P2 (`_gsListeZumEssen`: Chat „Essbar: ja“, Gegenprobe Zustimmung, Marke), ohne P5, ohne P6 (Linas Zeile), ohne P8 (Chat „Toxizität: 0/5“ bei Edelweiss), ohne P9 (Satz der Gegenprobe nennt den Zusatz nicht), ohne P11 (Chat „nur bedingt“ bei Holunder f. laciniata).

### Gemessene Wirkung

Gemessen sind 19'178 gezeichnete Karten vor (main v33.169) und nach dem Patch, in Chromium, im Dezember. Verglichen sind Plakette, Chips, Stufe, Warnkasten, Prüf-Zeilen, Alternativen, `r.toxicity`/`edible`/`toxic`, Linas Zeile (mit und ohne Tierfrage), Scan-Chat, Gegenprobe und eine Prüfsumme des ganzen Kartentexts.

**Eigenabfragen**
Alle 4'570 Einträge mit eigenem Namen und Latein, je mit „KI sagt essbar, Stufe 0“ und „KI schweigt“: 9'140 Karten, 9'140 gleich, 0 Abweichungen.

**„<Binomen> var. erfunden“**
3'346 Binomen in drei KI-Lagen, zusammen 10'038 Karten.
- Je Lage sind 1'371 Karten unverändert: die Liste hat dort keinen geprüften Eintrag.
- Je Lage sind 1'975 geändert. Alle tragen jetzt den Vorbehalt-Satz (5'925 Karten); keine hat weniger Vorbehalte als vorher.

| KI sagt essbar, Stufe 0 | vorher | nachher |
|---|---|---|
| Chip „Essbar Ja“ | 517 | 0 |
| Plakette „Ungiftig“ | 1'421 | 0 |
| „stimmt mit unserer Artenliste überein“ | 475 | 0 |
| Linas Zeile „Liste: nicht giftig“ bzw. „essbar“ | 1'463 | 0 |
| Chat „Essbar: ja“ | 475 | 0 |
| Chat „Toxizität: 0/5“ | 1'421 | 0 |
| Gegenprobe „Zustimmung“ | 316 | 0 |

- Die 517 „Essbar Ja“ waren 475 essbare Arten (davon 159 Pilze) und 42 „essbar, leicht giftig“. Sie zeigen jetzt „Essbar · nicht geprüft“.
- Die 1'421 „Ungiftig“ waren 475 essbare und 946 nicht essbare Arten mit Stufe 0. Sie zeigen jetzt „Einstufung offen“.
- Bei den 159 Pilzen wechselt die Gegenprobe von „Pilzkontrolle“ auf „nicht gegengeprüft“; der Pilzkontroll-Text bleibt.
- Schweigt die KI, sind die Chips gleich; die Plakette wechselt in denselben 1'421 Fällen.
- Warnt die KI (Stufe 4, nicht essbar), sind Plakette und Chip in allen 3'346 gleich. „Stimmt überein (4 von 5)“ bleibt in 42 von 42.

**Milder geworden: 0**
In allen 10'038 Karten ist keine Stufe gesunken, kein `edible` neu wahr, kein `toxic` weg, kein Warnkasten weg, keine Warn-Zeile weg. Treffer, Stufe, `edible`, `toxic`, Warnkasten und Alternativen sind in jeder Karte gleich. Kein Warnwort („TÖDLICH“, „giftig“, „nicht als essbar geführt“, „Nicht verzehren“, „Essbar: nein“, Fachperson, Pilzkontrolle) fehlt in Linas Zeile, im Chat oder in der Gegenprobe.

**Abweichungen im Wortlaut**
- Regel art: „In unserer Artenliste vorhanden (Buch …)“ wird durch den Vorbehalt-Satz ersetzt. Der Buchverweis steht auf diesen Karten nicht mehr.
- Regel gift bei Stufe 0: neu „Unsere Artenliste führt die Art mit Giftstufe 0 von 5. Für „…“ ist das nicht geprüft.“ (1'896 Karten).
- Chat, 1'892-mal: „Toxizität: 0/5, Essbar: nein“ wird „Giftstufe für „…“ nicht geprüft, Essbar: nein“.
- Chat, 950-mal: „Toxizität: 0/5, Essbar: ja“ wird „Giftstufe und Essbarkeit nicht geprüft“.
- Chat, 475-mal (KI warnt, Liste essbar): „Essbar: nicht zusagen (Liste: essbar; KI-Scan: …)“ wird „Toxizität: 4/5 (Angabe der KI, nicht geprüft), Essbar: nein (Angabe der KI)“. Das ist strenger und der bestehende Satz für Ungeprüftes.
- Chat, 84-mal: „Essbar: nur bedingt (leicht giftig)“ wird „Essbar: nicht zusagen (die Liste führt nur die Art: leicht giftig, nur bedingt essbar; „…“ ist nicht geprüft)“.

**Stichprobe echter Küchenformen (26 Namen, KI sagt essbar)**
13 ändern sich. 12 davon wechseln von „Ungiftig / Essbar Ja“ auf „Einstufung offen / Essbar · nicht geprüft“:
- Nektarine (Prunus persica var. nucipersica)
- Schalotte (Allium cepa var. aggregatum)
- Cherrytomate (Solanum lycopersicum var. cerasiforme)
- Zuckererbse (Pisum sativum var. saccharatum)
- Rande (Beta vulgaris subsp. vulgaris var. conditiva)
- Chicorée (Cichorium intybus var. foliosum)
- Speiserübe (Brassica rapa subsp. rapa)
- Rotkohl (Brassica oleracea var. capitata f. rubra)
- Peperoni (Capsicum annuum var. grossum)
- Wilde Möhre (Daucus carota subsp. carota)
- Prunus avium subsp. juliana
- Mentha × piperita f. citrata

Die Wurzelpetersilie (var. tuberosum) behält „Leicht giftig“ und verliert nur „Essbar Ja“.

Gleich bleiben unter anderem Kohlrabi, Kopfsalat, Knollensellerie, Zuckermais, Buschbohne, Radieschen, Knollenfenchel, Lauch, Wirz und Krause Petersilie: die Liste führt ihren Zusatz.

### Grenzen

**Nicht gemessen**
- Ob die KI einen Rang-Zusatz überhaupt schreibt, und wie oft. Alle Antworten sind nachgestellt.
- Safari, Firefox und die Android-Hülle; gemessen ist Chromium.
- Die Karte in fr/it/en/es. Die neuen Sätze laufen über `_gsSatzZwei`/`_gsSatz` und stehen dort deutsch, bis die Übersetzung in der Datenbank liegt. Die Sätze in Linas Zeile und im Scan-Chat sind wie ihre Nachbarn fest deutsch.
- Die Saison-Zeile hängt am Monat; gemessen ist Dezember.
- Die volle Suite; siehe Prüfstände.

**Nicht abgedeckt, verhält sich wie auf main**
- Sorte in Anführung und „cv.“ (E6).
- „agg.“.
- Ein Trinomen ohne Rang-Wort („Prunus dulcis amara“).
- Ein Zusatz, der nur im deutschen Namen steht.
- Eine Bestimmung ohne lateinischen Namen.

**Bewusst streng**
- Ein Autonym („Prunus dulcis var. dulcis“) gilt als nicht gelistet.
- Ein feinerer Rang unter einem gelisteten zählt als nicht gelistet (Rotkohl „var. capitata f. rubra“).
- Ein Autorenkürzel wie „F. Muell“ oder „L. f. Suppl.“ kann als Form gelesen werden. Der Fehler geht dann zur vorsichtigen Seite. „(L. f.) Aiton“ ist ausgenommen und gemessen.

**Bleibt, wie es war**
- Das gespeicherte Ergebnis behält das `edible` der KI. Das Prüfwerk berichtigt es wie bisher nur, wenn die Liste widerspricht.
- Ungeprüfte Einträge und eigene Arten gehen den bisherigen Weg.
- `_gsArtGruppe` wählt die Karte der Art unverändert; nur die Zusage daraus fällt weg.

**Verloren auf den betroffenen Karten**
- Der Buchverweis in der Zeile „In unserer Artenliste vorhanden (Buch …)“.

### Berührte Entscheidungen

**E6 ist berührt**, obwohl Sorten in Anführung und „cv.“ unverändert bleiben (gemessen: 'Nana', 'San Marzano', 'Thai Constellation' und „cv. Nana“ zeigen dieselbe Karte wie die Art).

Der Grund: die Liste führt viele Kulturformen nur als Art. Jede Antwort mit einem Rang-Zusatz, den kein Eintrag trägt, verliert deshalb ihr grünes „Essbar Ja“ und „Ungiftig“. In der Stichprobe von 26 Küchenformen sind das 13, darunter Nektarine, Schalotte, Cherrytomate, Zuckererbse, Rande, Chicorée, Speiserübe, Rotkohl, Peperoni und Wilde Möhre. Das ist der Verlust, den BAUPLAN §5 und §7 für S0b ankündigen („bis Fernandos Liste sie zurückgibt“).

Die Angabe im Auftrag, G019 Schalotte und BA084 Nektarine seien genaue Treffer mit Zusatz, stimmt mit den Daten nicht überein. Beide sind Art-Einträge, und gerade Schalotte und Nektarine verlieren die Zusage.

BAUPLAN §10 L6 sagt „S0b erst nach E6“. Der Patch ist die enge Fassung davor. Ob er ohne die Liste aus E6 ausgeliefert wird, entscheidet Fernando.

Weitere Punkte für ihn:
1. Der Wortlaut der vier neuen Sätze: zwei auf der Karte, einer in der Gegenprobe, dazu die Zeilen an Lina und den Scan-Chat.
2. Ob „agg.“, Autonyme und Trinomen ohne Rang-Wort unter die Regel fallen sollen; im Patch tun „agg.“ und Trinomen es nicht, Autonyme schon.
3. Ob eine feinere Form unter einer gelisteten Varietät (Rotkohl „f. rubra“ unter „var. capitata“) als gelistet gelten soll; im Patch nicht.
4. Ob „essbar, leicht giftig“ bei einer nicht gelisteten Form weiter als „bedingt“ mit Fachprüfung läuft (so gebaut) oder ganz als „nicht geprüft“.

L12 (Punica granatum 'Nana') ist nicht berührt. L4 (Cucurbita pepo) auch nicht: „var. giromontiina“ war schon auf main „nicht geprüft“.

### Prüfstände

- scan_check (ganz, gepatchter Stand): 317 Fälle, 0 kaputt, Exit 0. Ein JS-Fehler „gsAutoEnrichNewSpecies is not a function“, derselbe wie im Basislauf. Basislauf auf unverändertem main: 313 Fälle, 1 kaputt (SL37 (f)), während parallel die Messung lief; im Lauf danach ist SL37 grün. Die Ursache habe ich nicht untersucht.
- scan_check, nur S0b-1 bis S0b-4 gegen main-index.html: 3 von 4 rot (S0b-1, S0b-3, S0b-4); S0b-2 als Gut-Fall grün.
- Gegenproben P1 bis P12 (je ein Teil der Reparatur ausgebaut, nur die S0b-Fälle): Jeder der 12 Teile macht mindestens einen Fall rot. Protokoll: `varietaet-gegenproben.txt`
- sensor_check: 103 Fälle, 0 kaputt, keine JS-Fehler. Den Exit-Code habe ich nicht festgehalten; die Schlusszeile ist gelesen.
- robust_check: 68 Fälle, 0 kaputt, Exit 0.
- nutzersicht_check: 24 Fälle, 0 kaputt, Exit 0.
- i18n_check (wegen der neuen Sätze): Exit 0, keine JS-Fehler.
- Nicht gefahren: Die übrige Suite (pruefstaende.sh) lief nicht; sie fährt die CI am PR.

## Ungeprüfter Eintrag (S0)

Die Reparatur ist eine Zeile in index.html (41445, in `_gsScanPruefwerk`): Die Regel „art“ meldet einen nur ungeprüften Eintrag jetzt als Vorbehalt (`'warn'` statt `'unbekannt'`), wie eine Art ohne Eintrag. Der Satz bleibt Wort für Wort gleich, die Zeilenzahl von index.html auch (120'025).

Dazu kommt ein neuer Fall UG1 in scripts/scan_check.js (86 Zeilen, nach V7). Er liest die Karte: die Stufe über der Prüftafel und die Zeile der Regel, so wie sie ohne Antippen dasteht. Gegen den alten Stand ist er rot (60 Klagen in 30 Lagen), mit der Zeile grün.

Wirkung am Bildschirm: Tabak, Kaiserkrone und Gelbe Narzisse zeigen „Ein Vorbehalt“ statt „Nichts spricht dagegen“, bei Giftstufe 4, 1 und 0 der KI. Der Satz „Nur als ungeprüfter Einlese-Eintrag vorhanden — als Beleg zählt er nicht.“ steht offen mit Warnzeichen da, vorher war er zugeklappt.

Kein Commit, kein Push, kein Bump, nichts unter docs/. Geändert sind nur index.html und scripts/scan_check.js.

### Gemessene Wirkung

Gemessen in Chromium am alten Stand (HEAD, v33.169) und am neuen: alle 1'385 Einträge mit `_unverified` zur Laufzeit (1'383 Rümpfe, dazu je eine von mir gelegte Community-Art und eigene Art), je KI-Stufe 0, 1 und 4, mit und ohne Bildmessung. Das sind 8'310 Karten je Stand.

**Überschrift der Karte**
- Mit Bildmessung (der normale Scan): 1'378 Rümpfe und die Community-Art wechseln von „Nichts spricht dagegen“ auf „Ein Vorbehalt“, bei allen drei Stufen.
- 5 Rümpfe bleiben gleich, weil sie einen geprüften Eintrag treffen (bei Stufe 0 dreimal „2 Vorbehalte“, zweimal „Ein Vorbehalt“).
- Die eigene Art bleibt „Ein Vorbehalt“ mit „Steht in keiner unserer … Arten“: Der Abgleich kennt sie nicht (`_gsListenEintrag`).
- Ohne Bildmessung: dieselben 1'379 wechseln von „⚠ Nicht geprüft“ (Kopf „Nicht gegengeprüft“, 7 Zeilen offen) auf „– Ein Vorbehalt“ (Kopf „Gegengeprüft mit unserer Artenliste“, 2 Zeilen offen).
- Weniger Vorbehalte als vorher: 0 von 8'310.

**Was sich auf diesen Karten sonst ändert**
- Der Text unter der Stufe heisst „Eine Prüfung widerspricht. Sieh sie dir an, bevor du dich darauf verlässt.“
- Die Zeile der Regel steht offen mit ⚠ statt zugeklappt mit –.
- Der Knopf „📷 Zweites Foto — das klärt den Vorbehalt am schnellsten“ erscheint neu.
- Der Schritt der Analyse heisst „7 Regeln · 1 Vorbehalt“ statt „kein Vorbehalt“.

**Was in allen 8'310 Paaren gleich bleibt**
- Plakette und Fakten-Chips („Essbar · nicht geprüft“)
- der ganze Kartentext ausserhalb der Prüftafel
- Linas Hinweise in beiden Formen und Linas SCAN-Zeile
- das Ergebnisobjekt Feld für Feld (nur die zufällige `_scanId` unterscheidet sich)

**Der echte Weg** (`gsScanDatei` mit KI-Attrappe, 8 Lagen je Stand): Tabak bei Stufe 0 und 4, Kaiserkrone, Gelbe Narzisse bei Stufe 1 und die Community-Art wechseln auf „Ein Vorbehalt“. Eigene Art, Art ohne Eintrag und Bärlauch sind unverändert.

**Wer den Zustand der Regel liest** (grep nach `.regeln`, `.warn`, `.stufe`): nur `showScanResult` (Schritt, Tafel, Knopf) und `_gsScanLinaHinweise`. Lina nimmt die Regel „art“ unabhängig vom Zustand mit, darum ändert sich ihr Text nicht. Gespeichert wird der Zustand nirgends; Verlauf und Speichern lesen das Ergebnisobjekt.

### Grenzen

**Am Verhalten**
- **Ohne Bildmessung** sieht die Karte für 1'379 Einträge anders aus als vorher: „Ein Vorbehalt“ unter „Gegengeprüft mit unserer Artenliste“ statt „Nicht geprüft“ unter „Nicht gegengeprüft“. Gezählt ist das kein Vorbehalt weniger, und es ist dieselbe Karte wie bei einer Art ohne Eintrag. Warnfarbe und der Kopf „Nicht gegengeprüft“ entfallen aber. Der Weg braucht eine gescheiterte Bildmessung UND keine Alternative mit Sicherheitswert; wie oft das vorkommt, ist nicht gemessen.
- **Der Knopf „Zweites Foto — das klärt den Vorbehalt“** steht jetzt auch bei einem ungeprüften Eintrag. Ein zweites Foto räumt diesen Vorbehalt nicht aus. Bei einer Art ohne Eintrag ist das heute schon so.
- **Der Wortlaut ist unverändert**, also auch seine Schwächen: „Einlese-Eintrag“ steht bei einer Community-Art (L8), und „Eine Prüfung widerspricht“ steht über einem Eintrag, der nur ungeprüft ist.
- Der Pilz-Scanner (eigene Function, L10) ist nicht berührt.

**Nicht gemessen**
- ob der Satz in fr, it, en und es eine Übersetzung in der Datenbank hat. Gemessen ist: Er ist ein Literal für den Sammler und läuft durch `_gsSatzZwei`.
- die echte KI, ein echtes Telefon, Safari und Firefox
- der volle sicherheit_check, contrast_check, a11y_check und der Rest der Suite
- der Knopf „Weiteres Foto aufnehmen“ bei unter 85 % Sicherheit: Er entfällt laut Code, sobald ein Vorbehalt da ist. Gemessen wurde mit 92 %.
