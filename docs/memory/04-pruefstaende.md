# 04 · Die Pruefstaende — welcher fragt was

Alle liegen in `scripts/`, alle laufen ohne Netz (`file://` + Playwright aus
`scripts/package.json`, seit v33.59 per `npm ci` gegen das eingecheckte
`scripts/package-lock.json`); die mit einer SQL-Haelfte brauchen ein lokales
Postgres (`bash scripts/_pg_local.sh start`, Port 54329) und melden ohne es
„nicht pruefbar" (Exit 2), nie gruen. Alle auf einmal:

```
GS_PG_URL=postgresql://postgres@127.0.0.1:54329/postgres bash scripts/pruefstaende.sh
# Erwartung: "N Pruefstaende · rot: 0 · nicht pruefbar: 0" — dasselbe faehrt die CI an jedem PR
# (seit 22.12.2026 in drei gleichzeitigen Teilen, `GS_TEIL=1/3`; welcher wo, sagt `teil_von` in pruefstaende.sh)
```

Siebzehn der Playwright-Pruefstaende teilen die Beispieldaten in
`scripts/_seed.js` — dort aendern, nie im einzelnen Pruefstand. Wer viele Faelle auf
EINER Seite faehrt, laedt dazu `scripts/_saat.js` und ruft vor jedem Fall `__saat.zurueck()`:
Ein Fall, der abmeldet, raeumt sie sonst fuer alle folgenden (scan_check, sensor_check).
Ein gestelltes Konto sind ZWEI Schluessel, `gs_sb_uid` und `gs_last_active_uid`: Fehlt der zweite, haelt der Abgleich (alle
zwei Minuten) das Pruef-Konto fuer einen Kontowechsel und raeumt (v33.162).

| Pruefstand | Die Frage, die er stellt |
|---|---|
| `statik_check` | was sagt ein PARSER ueber die App? (seit v33.72) ESLint nur als Parser: doppelte Funktionen, Namen, die es nirgends gibt, tote `typeof`-Schuetze, Korrektheitsregeln, Funktionen ohne Aufrufer ausser sich selbst, undefinierte CSS-Variablen, sw.js, `calc()` ohne Leerraum (S8), nicht geschlossene Tags (S9). Laeuft als ERSTER; ohne ESLint „nicht pruefbar" |
| `datum_check` | stimmt der TAG, wenn es in der Schweiz nach Mitternacht ist? (seit v33.72) Europe/Zurich mit gestellter Uhr — alle anderen laufen in UTC; T0 deckelt die UTC-Tagesschnitte, T7 haelt die Kalenderwoche gegen eine eigene ISO-Rechnung, T11 (seit v33.168) den Tag, den Lina der KI um 01:30 nennt, und „gestern gegossen" |
| `render_check` | sieht jeder der elf Tabs aus wie vorher? Vergleich zweier Staende (Radius, Schrift, Groesse, Farbe), verdaechtige Texte (`undefined`, `NaN`) muessen 0 sein |
| `render_check` | aktuellen Stand vermessen. **Seit v33.60 ein Tor:** im Lauf ueber EINEN Stand Exit 1 bei JS-Fehlern, verdaechtigen Texten, Abgeschnittenem — bis dahin endete er immer mit 0. Der Vergleich zweier Staende bleibt eine Messung |
| `a11y_check` | bedienbar ohne Augen und ohne Maus? `onclick` auf einem `div` ohne `tabindex`/`role`, Namen der Bedienelemente, Fokusrahmen; elf Tabs und Fenster (seit v32.16); der Scanner in zwei Bildern (`scanner`: der Browser fragt noch, `scanner-nein`: das Fehlerbild), hergestellt von `scripts/_tab_oeffnen.js` wie in `contrast_check` und `touch_check` (v33.163) |
| `i18n_check` | kommt in vier Sprachen an, was deutsch dasteht? `_t`-Schluessel ohne Eintrag in `GS_I18N_JS_STRINGS`, Tabelle = Aufrufort, die Schicht mit untergeschobenem Sprachpaket (seit v32.17) |
| `apk_check` | ist die Android-App dieselbe App? Rechnung (`Pfade.java`, `Export.java`, `Geteilt.java` uebersetzt und ausgefuehrt) · Paket (`build.sh` laeuft wirklich) · Rand · App mit und ohne Kennung der Huelle (seit v33.49); seit v33.60 A9: ein Foto oeffnet IN der App (`gsFotoAnsicht`) |
| `contrast_check` | WCAG-Kontrast jeder Textstelle, beide Modi; seit v33.55 mit Stapelreihenfolge (Dialoge am `<body>` werden vermessen, nicht als „von #app verdeckt" uebersprungen). **Seit v33.60 ein Tor** (Exit 1 bei einer Stelle unter AA — im CI-Lauf von v33.59 stand „1 unter AA" und darunter EXIT=0), mit dem Artendetail in beiden Enden der Giftskala und den gerechneten Farbpaaren der Statusbox; `GS_KONTRAST_NUR=<regex>` fuer einen Teil-Lauf. **Seit v33.60 auch: ganze Tabs** (in Bildschirmhoehen, Deckel 12, eine Zeile je Tab — vorher EIN Bildschirm je Tab), **alle elf** (vorher neun: `map` und `scanner` fehlten), **Oeffner ueber `_gsNlOpen(`** (15 Fenster mehr), und ein Fenster, das nicht aufgeht, heisst „ging nicht auf" statt „N Textstellen vermessen"; `GS_KONTRAST_TABS=home,map` misst nur diese Tabs. **Seit v33.119 auch der Anmeldebildschirm** (Durchgang 4, OHNE Sitzung, eigener Kontext; getippter Text und Platzhalter der Felder), Zahlungs- und Testphase-Banner und ein Waechter gegen weisse Schrift auf hellem Orange |
| `touch_check` | Antippflächen unter 24×24 px (WCAG 2.5.8) |
| `perf_check` | Kaltstart unter Telefon-Drosselung (1×/4×/6×) |
| `wiring_check` | Verdrahtung: kommt an, was angetippt wird? (seit v31.45); seit v33.60 Richtung 6 — ein Funktionsname als Zeichenkette in einem Feld (`fn` · `hol` · `html` · `tap` · `zu`, gefunden statt aufgezaehlt) muss eine Funktion sein —, die Benachrichtigungs-Ziele zaehlen im Exit-Code mit, und die Oeffner ueber `_gsNlOpen(` werden aufgerufen (59 statt 43) |
| `field_check` | Formularfelder, die niemand liest (seit v31.74) |
| `data_check` | liest der Code Felder, die es nicht gibt? (seit v31.80) |
| `save_check` | kommt an, was gespeichert wird? (seit v31.85) |
| `planer_check` | rechnet der Planer, was er behauptet? (seit v31.93) |
| `scan_check` | glaubt der Scanner der KI aufs Wort? (seit v31.99); seit v33.167 HS8: der Saison-Tipp an jedem Tag des Jahres — woher er kommt (wild · Garten · Natur), genug verschiedene Arten je Monat, nie zweimal hintereinander dieselbe; HS9: nie eine Art, die eine Giftpflanze als Doppelgänger nennt; seit v33.168 HS10: dasselbe für die Marke „sammelbar“ an deinen Funden, in „Meine Funde“ und in Linas Zeile — ein Gemüse behält sie; seit v33.59 D1j (eine Korrektur bewegt `tox`, `toxic` und `edible` EINZELN zur vorsichtigen Seite) und N1 mit Spanisch (dringend · Hinweis · harmlos, auch die harmlosen Saetze der anderen Sprachen); seit v33.140 N1b: 498 Notfall-Saetze (die meisten aus fremder Hand) bringen die 145, 1'142 harmlose in fuenf Sprachen werden nicht lauter, kein Satz leiser als auf v33.139 (`scripts/_notfall_saetze.json`); seit v33.144 N1c: die Beispiele der Gegenprobe und gemischte Saetze (Redensart UND Notfall), jede Regel einmal kaputt, lange Texte, die Menue-Suche getippt; N1e: Wer × Zeichen × Umstand in fuenf Sprachen (`scripts/_notfall_matrix.js`, 6'732 Saetze) gegen die von main aufgenommene Stufe, kein Satz leiser; dazu jede Redensart neben einem Notfall; seit v33.147 N1d: 12'852 Saetze in vier Mundarten, keiner leiser als derselbe Satz auf Hochdeutsch; 221 gesammelte Notfaelle auf Mundart und 60 weitere (Haushaltsmittel, Luecken auf Hochdeutsch) bringen die 145, 297 harmlose werden nicht lauter, keiner der 6'732 fremden Saetze wird uebersetzt, ein harmloser Satz fragt den Namen-Index nicht (gezaehlt, nicht gestoppt); N1e haelt dazu die 16'800 Saetze der Koordination gegen v33.144; seit v33.151 N1f: 78 Mundart-Saetze fremder Schreiber neben ihrem hochdeutschen Zwilling, 265 Schreibweisen mit und ohne Lautschluessel, jede neue Liste einzeln weggenommen, und rund 20'700 Woerter aus Alltag, Artenliste und Wochenfakten, von denen keines ein anderes werden darf; seit v33.152 NM1–NM9: die Marke [[NOTFALL]], mit der die KI selbst einen Notfall meldet — je Weg ein Fall (Lina, Scan-Chat, Sprachmodus, Cloud und Spiegel, geladenes Gespraech, Eingabe der Person), dazu eine KI, die sie bei jeder Frage setzt, und die Wand im Code (NM9: kein Notfall bleibt haengen, eine blosse Frage bringt nichts) (Aufbau in `scripts/_notfall_marke.js`); N1h: der Sprachmodus auf dem echten Weg (Fenster, gestellte Spracherkennung, Vorlesetext) und die Liste aller Wege zur KI, jeder eingeordnet; N1g: Stich und Biss, 257 Notfaelle und 333 harmlose Saetze, zwei Matrizen (`stiche`, `stilleStiche` in `scripts/_notfall_matrix.js`), der richtige Satz (144, Tierarztpraxis, 145), und jede Liste aus `_gsNotfallStichRegeln()` belegt; seit v33.142 NG1: kein ungepruefter Buch-Eintrag heisst irgendwo „ungiftig" oder „essbar" (Trefferliste, Artkarte, Menue-Suche, Lina, Offline-Chat, Quiz, Ueben, Sammlung), und keine gepruefte Angabe geht verloren; seit v33.154 GN1 (nach einem Scan zaehlt der Name der gescannten Art wie ein Fuerwort) und GN2 (dasselbe nach dem Scan einer GIFTIGEN Art fuer ihre Verwechslung), GN3 (die Antwort bestreitet die giftige Art aus dem Scan); seit v33.155 in N1f und N1g auch Bisse, Skorpion und Qualle, Rauch nach einem Brand und getrunkene Farbe — jede neue Schreibweise mit einem Satz, der sie braucht; seit v33.161 NG2: der Sammelsatz „… je nach Art verwendbar" steht an keinem Eintrag und auf keiner Flaeche, und jede eigene Angabe ist Wort fuer Wort die der rohen Datei; seit v33.165 der Fall „EXIF · Datum und Ort gehoeren EINEM Foto“: Galerie, Ausloeser mit laufendem Bild, zwei gesammelte Fotos, „Nochmal“ und „Trotzdem“ hintereinander, ohne dass jemand dazwischen aufraeumt; seit v33.166 der Fall „Zweites Foto · das alte Foto geht nur mit, solange der Scanner es zeigt“: jeder Weg mit laufendem Kamerabild, gezaehlt werden die Fotos, die an die KI gehen; seit v33.169 EK1/EK2: die Ergebniskarte auf 320 px (was warnt, steht vorn, offen und ganz da) und der Weg von der Analyse zum Ergebnis (dasselbe Foto an derselben Stelle, nie eine leere Flaeche); NA1: die Nahaufnahme geht als Ausschnitt benannt mit und zaehlt nicht als zweites Foto; SB9: der Ausloeser nimmt das schaerfste von hoechstens sechs Kamerabildern, ein Doppeltipp loest einmal aus; UE1: Lina → „Was ist das?“ ueber einem offenen Ergebnis; UE2: jede Karte ohne Ergebnis (offline, Tageslimit, Fehler, KI nicht erreichbar, geteiltes Foto) fuehrt zurueck zur Kamera; seit v33.169 die Kartei (KA1–KA20: je Art eine Karte mit dem eigenen Foto, als Adresse und nie als Bild; das Foto findet seinen Scan ueber dessen Kennung; ein Bild von Wikipedia nur, wenn es DIESE Art zeigt; Marken nur als Warnung; Kontowechsel, voller Speicher, Loeschen und Umbenennen, auch gegen die Kopie aus der Cloud; eine abgelehnte Zeile geht mit IHREM Foto hinaus; 200 Scans fluessig) und die Infokarte (AK1–AK4: jede Warnung im Wortlaut gleich unter dem Namen, vor Skala und Bild; keine leeren Angaben; das eigene Foto mit Tag neben der Art; Tasten ab 44 px, 320 px; VW1: „Aehnliche Arten“ sind verwandt); seit v33.179 „Geloescht heisst geloescht“ (GL1–GL21 in `scripts/_scan_weg.js`, gegen eine nachgebaute Cloud, die sich Zeilen und Fotos merkt und Bedingungen liest wie PostgREST): ein Scan ist EINE Zeile und EIN Eintrag, zwei echte in derselben Minute bleiben zwei; Loeschen nennt Person und Zeile und trifft nie eine, die nur Name und Zeit mit dem Eintrag verbinden (GL10); war nichts Eindeutiges da, sagt es der Satz (GL11); mit der gelernten Art geht ihr Favorit, ausser die Art steht weiter in der Liste (GL12); eine geteilte Fotodatei belegt nichts (GL13); „Alle loeschen“ meint den Augenblick des Tippens (GL14); der Abgleich verliert keine Berichtigung und keine Notiz (GL15); ein alter Scan mit zwei Zeilen geht ganz (GL16); von zwei Karten desselben Scans behaelt die andere Zeilen und Foto (GL17), auch wenn sie bis dahin keine Zeile kannte (GL18); falsche Uhr und langsames Hochladen (GL19), seltene Lagen und ihre Saetze (GL20), eine Datei je Foto (GL21); ein Nein des Servers ist kein Loeschen; ohne Empfang ein Auftrag je Konto; nichts kommt zurueck (Abgleich, laufendes Hochladen, Warteschlange, automatisches Backup); und „Scan-Verlauf speichern“ aus gilt auch fuer die Cloud; seit v33.181 GL22: Notiz, „Falsch erkannt“, Galerie und Liste treffen den Scan, der dasteht, und GL23: mit dem letzten Scan geht die Art aus den automatischen Sammlungen |
| `offline_check` | haelt die PWA, was sie ohne Empfang verspricht? (seit v32.13); seit v33.48 auch: faellt die Artenliste aus, holt die App sie nach (gleichwertig — derselbe Dedup) und sagt es, wenn auch der zweite Versuch danebengeht; seit v33.55 das Teilen-Ziel (25–41): echter multipart-POST aus dem share_target, Vorschau statt Scan, genau die Bytes an `gsScanDatei`, und die Gegenrichtungen (kein Bild, HEIC, fremde Seite, ohne Worker, ohne Empfang, wartender Worker, abgemeldet, fremder Einmal-Schluessel); seit v33.56 die Antipp-Sperre und der Bildpunkt-Deckel (Koepfe an echten Bildern gemessen); seit v33.161: nachgeholt heisst auch korrigiert (dieselben ungeprueften Arten markiert, 0-mal der Sammelsatz); seit v33.181 ist das Netz der Faelle zur Artenliste gestellt, und zwei neue fragen: Ist auch eine spaet geladene Liste vollstaendig, und behauptet ohne sie niemand etwas (Scan-Karte, automatische Sammlungen)? |
| `backend_check` | ruft das Frontend etwas auf, das es nicht gibt? (seit v32.18) |
| `storage_check` | was ueberlebt das Abmelden? (seit v32.21); seit v33.59 auch Schluessel, deren Name erst in einer Variablen entsteht, und Teil F: eine Familie von Tagesschluesseln hat einen Deckel |
| `sync_check` | kommt zurueck, was hochgeladen wird? (seit v32.23); seit v33.46 auch: sagt die App, wenn der Sync KLEMMT? (gsSyncStand, vier Zustaende — offline ist kein Alarm); seit v33.164 mit dem Alter der aeltesten offenen Aenderung, auf dem echten Weg und beim echten Start gegen einen Server, der antwortet; seit v33.179 H17: eine gelernte Art geht mit ihrem Scan auf beiden Geraeten; seit v33.181 H18: eine geleerte Liste bleibt leer, nach dem Neustart und auf dem zweiten Geraet, ueber die echten Tasten |
| `versprechen_check` | wer verspricht etwas, das niemand geprueft hat? (seit v32.28); seit v33.52 braucht ein PATCH mit Versprechen den Blick auf die ZEILEN (`_gsSchreibOk` + `return=representation`) — ein abgewiesenes UPDATE kommt als 0 Zeilen OHNE Fehler |
| `einstellungen_check` | haelt der Schalter, was er verspricht? (seit v32.33) |
| `tour_check` | zeigt die App-Tour auf etwas, oder erzaehlt sie nur? (seit v32.39) |
| `gps_check` | stimmt eine aufgezeichnete Tour Meter fuer Meter (Auto, Fuss, Stillstand, Tunnel, Ausreisser; gespielt ueber die echte Aufzeichnung) |
| `kamera_check` | stimmt, was der Scanner ueber seine Kamera behauptet? (seit v32.29); Teil 2 (v33.113): die Oberflaeche um das Bild — Kamera-Attrappe des Browsers, nichts selbst gesetzt; nichts verdeckt (5 Bildschirme × 5 Lagen), Ergebniskarte inert und Fokus; Teil 1c (v33.163): das ERSTE MAL, ohne `gs_cam_perm` — jedes Nein ergibt das Fehlerbild mit Grund, Rat und Weg zurueck, auf keinem der sechs Wege steht der Text des Browsers; seit v33.169: „Kamera wird gestartet…“ geht mit dem ersten Bild weg, nie davor; wer den Scanner neu oeffnet, sieht die Kamera und nicht das alte Ergebnis, mit „Zurueck“ sieht er die Karte wieder |
| `arten_quellen_vergleich` | was sagen die zwei belegten Repo-Datensaetze zur Artenliste? (seit v32.43, nur Messung) |
| `speicher_check` | was tut die App, wenn der Geraetespeicher voll ist? (seit v32.44); seit v33.59 auch das Abmelden mit einem Plan, der nur lokal liegt (die einzige Kopie bleibt, bis der Rettungsweg „geschrieben" meldet) |
| `kalender_check` | beantwortet der Kalender dieselbe Frage wie „Heute zu tun"? (seit v32.46); seit v33.60 der Pflegeverlauf: der ECHTE Knopf auf der Pflanzenkarte schreibt einen Eintrag, „Alle erledigt ✓" zaehlt als erledigt, jeder Eintrag hat seine eigene Zeit — und N5: jeder Verweis fuehrt irgendwohin, der Knopf „›" wird angetippt |
| `sensor_check` | funktioniert das Messwerte-Dashboard, bevor es ein Geraet gibt? (seit v32.48); dazu alle Lina-Faelle — seit v33.168 Lina 24c: „Mir faellt auf“ unter dem letzten Gespraech; seit v33.168 Lina 35: eine Bitte oder ein „eingetragen“ ohne Karte; seit v33.151 Lina 32: was an die KI geht, beginnt und endet mit einer Zeile der Person (die Attrappe lehnt ab wie das Modell); seit v33.168 „Lina 33" (jeder Weg, auf dem jemand frei fragt, sagt der KI genau einmal, welcher Tag heute ist) und „Lina 34" (Karten mit Datum: „Habe gestern gegossen" auf dem echten Weg bis in Faelligkeit, Verlauf und Kalender) |
| `stimme_check` | sagt die Pflanze nur, was gemessen wurde — mit Wert, Grenze, Zeit und Quelle? Reines Node: 263 Faelle gegen die echten Funktionen (ein Urteil nur aus einem Wert von heute, dessen Zeit nicht nach jetzt liegt — auch nicht spaeter am selben Tag, Toleranz 5 Minuten —, hoechstens drei Meldeabstaende alt, Geraet erreichbar, bei Wasser kein Giessen danach — ein Giess-Eintrag in der Zukunft verdeckt keines; sonst eine datierte Messung; Zeiten werden als Zeit verglichen, nie als Text; „jeder Lichtwert“, „Alle Messwerte von heute“, „keinen Feuchtewert“ und „keinen aktuellen Feuchtewert/Lichtwert/Messwert mit Regel“ gelten ueber alle Geraete der Pflanze; ein brauchbarer Wert, der keine Zahl ist, nimmt seiner Reihe „alle“ und „jeder“; keine Entwarnung („Nach deiner Regel nicht“) neben einer Untergrenze von heute, die sich nicht pruefen laesst; unter dem Licht-Kopfsatz „einzeln“ stehen die Zeilen der anderen Lichtreihen; ein Tagesurteil zum Licht braucht drei Werte ueber sechs Stunden; Leerraum oder eine Liste ist keine Grenze; derselbe Stand mit „heute“ ist am naechsten Tag ein neuer; ein gescheiterter eigener Abruf heisst weiter „noch nicht abgeholt“; kein Befehl, kein „gerade“) · jede Vorlage wird gesagt · jeder Satz im Uebersetzer-Sammler · die Ablage · 222 Gegenproben bei jedem Lauf (Mutationen des echten Quelltexts, jede macht ihren benannten Fall rot) und 5 benannt gleichwertige, die gruen bleiben UND in einem Differenzlauf ueber 1'500 Zufallswelten keine Antwort aendern · die Schutzziele als Invarianten ueber 4'000 Zufallswelten mit festem Startwert (Z0–Z4, unabhaengig nachgerechnet) — eine Liste und ein Zufallslauf, kein Beweis, dass jeder Teil eine Gegenprobe hat (gemessen 22.12.2026: zweite Liste mit 44 Mutationen 41 rot, 3 gleichwertig; dritte Liste mit 73 Mutationen nach der vierten Runde 70 rot, 3 gruen und benannt; zwei, die im Differenzlauf keine Antwort aenderten, waren trotzdem nicht gleichwertig — wie der frueher als gleichwertig Benannte gefunden von einer Handwelt, nicht vom Zufallslauf). Die Attrappe der Faellig-Liste liefert jede Aufgabenart, drei Tage weit |
| `stimme_browser_check` | dasselbe im Browser, Netz gekappt: Messzeile, keine Wiederholung ohne neue Lage (Blasen und Speicher gezaehlt), Schnellfragen, ohne Sensor ehrlich, voller Speicher (drei Blasen), Verlauf geht mit der Pflanze, Knopf im Tagebuch, ein alter Wert von Hand ohne Urteil, Zeit unter jeder Blase, feindlicher Geraetename — und ein gekoppeltes Geraet mit gestelltem Server: „noch nicht abgeholt“, dann der neue Wert in einer Blase; Kontowechsel waehrend des Abgleichs; das Lesen der Messwerte scheitert (es bleibt bei „noch nicht abgeholt“, gemerkt mit der Person); der eigene Abruf kommt gebremst zurueck (einmal nachsehen); Dialog zu und neu geoeffnet (keine zweite Blase); zweiter Tag mit gleichem Messbild (ein neuer Stand) |
| `stimme_dialog_check` | der Dialog der Pflanzen-Stimme im Browser: Oeffnen, Rolle/Name/Fokus, feindlicher Name als Text, Kontrast hell und dunkel (Blasen, Satz-Zeilen, Zeit-Zeile), Antippflaechen 412 und 320 px, eine lange Antwort auf 320 × 568 (kein Ueberlauf, Anfang im Bild), Escape und Zurueck (auch ueber history.back) |
| `ingest_check` | rechnet der Empfaenger device-ingest, was der Vertrag verspricht? (seit 05.09.2026, ohne Deno) |
| `sensor_push_check` | wird aus einem Sensor-Alarm ein Push, und nur einer? (seit 06.09.2026, ohne Deno) |
| `naht_check` | passen App, Empfaenger, Cron und Pusher zusammen? Spalten und Schluessel ueber die Naht (seit 06.09.2026). **Seit v33.41 mit einer SQL-Haelfte** (lokales Postgres, GS_PG_URL): die Sicht `v_plant_tasks_due` liest BEIDE Pflanzenlisten, und jede Sicht-Migration laesst sich WIRKLICH anwenden (DROP + CREATE; `CREATE OR REPLACE VIEW` darf Spalten nur anhaengen). Ohne Postgres „nicht pruefbar" (Exit 2), nie gruen; seit v33.52 die Freundschafts-Naht: Knopf nur fuer den Empfaenger, und die Policy erlaubt es nur ihm (Live-Stand im lokalen Postgres nachgespielt, Reproduktion, Migration zweimal, Gegenprobe) |
| `loeschung_check` | raeumt „Konto loeschen", was der Dialog verspricht? Modul + datierte Momentaufnahme der Live-DB + Rand + App (seit v33.17) |
| `nutzung_check` | liest jemand, was die Nutzungsmessung schreibt? SQL (lokales Postgres) + App mit gestelltem sbFetch (seit v33.18) |
| `backup_check` | ist das Backup da, wenn man es braucht? Aufbewahrung (lokales Postgres) + die EINE Faelligkeitsregel (seit v33.26) |
| `quiz_gen_check` | kommt nur eine Frage in die Tabelle, die man auch anzeigen kann? Regeln in Node + Vorrat in lokalem Postgres + Anzeige (seit v33.29) |
| `quiz_check` | zaehlt der Server, was der Spieler richtig hatte? SQL in lokalem Postgres + App (seit v32.65; vorher `bash scripts/_pg_local.sh start`); seit v33.27 auch: wertet das Quiz nach der ART, zaehlt die Serie Tage, stimmt die Tagesgrenze der Anzeige, gehoert der Tagesschluessel dem Konto, erreicht der Zeitablauf den Server; seit v33.179: eine geuebte Karte geht nur mit ihrer Art, gemessen an jeder Art mal jeder Frageart und im Speicher nach der naechsten Antwort; was nicht gefragt werden darf, ruht und zaehlt nicht mit; seit v33.182 „essbar?“ und „giftig?“ ueber alle Arten: keine unsichere Antwort ist richtig, keine zutreffende gilt als falsch, auf jedem Geraet dieselbe, und die Ersatzfrage auch an den Tagen von 2028; ein ungepruefter Eintrag bekommt gar keine solche Frage |
| `escape_check` | kommt Fremdtext als Text an, oder als Code? Feed, Artendetail, Mitteilungs-Links, SW, Sanitizer (seit v32.66); seit v33.60 die Foto-Ansicht und das Pflanzentagebuch (Titel und Foto-Adresse aus dem Bestand) |
| `robust_check` | kleine Versprechen: sbFetch ohne opts, Toast-Dauer, Escape nur oberstes Fenster, SW wartet (seit v32.67); seit v32.73 auch die Fehlertexte (_gsFehlerText), seit v32.74 Admin-Gate und Alt-Sensor-Assistent, seit v32.75 das Push-Helfer-Modul, seit v32.76 species-search (Quelltext), seit v32.77 der Deckel gegen Funktionen ohne Aufrufer, seit v32.79 pdf.js nur bei Bedarf, seit v32.80 console.gsRestore(), seit v32.82 die optimistischen Anzeigen (Herz, Vitrinen-Stern, Stimme) und der Deckel gegen tote .catch() auf sbFetch; seit v33.34 „ein Schluessel, ein Schreiber" (Wetter-Zwischenspeicher); seit v33.59 „Prototypkette" (kein `TABELLE[wert]` mit einem Wert aus fremder Hand), „Pruefstands-Sitzung" (jeder `gs_sb_token` unter `scripts/` haelt die Regel aus `gsSecurityInit`) und „Web-Root" (interne Verzeichnisse tragen noindex); seit v33.126 „Adressen" (keine Weiterleitung im Kreis, 404 statt App, Sitemap nur eigene Seiten) und „Navigation" (Zurueck, Kamera, haengende Uebergaenge, Breite, Scrollstand, Aufgaben-Zettel) |
| `auslieferung_check` | liegt in `dist/` genau das, was die App braucht? Baut mit `scripts/bau.py`, haelt das Ergebnis gegen die Listen des Falls „Web-Root“ (`robust_check`), sucht Internes, tote Adressen (`SHELL_URLS`, `src`/`href`, `_redirects`) und Pfade in JS, CSS und Manifest, die es nur in der Quelle gibt; Selbstprobe mit `X.md` und `X.js` · jede Datei, auf die `supabase/functions` zeigt, ist da · „schlank“: `dist/index.html` hat dieselben Zeilen und dasselbe Programm wie die Quelle (Baum gegen Baum mit dem Parser von ESLint, Stile Token fuer Token, beides samt Zeilennummer), behaelt Lizenzvermerke, ist gepackt mindestens 20 % kleiner, und jeder unveraenderte Block steht mit Grund im Bericht; Selbstprobe an einer kleinen Seite mit den heiklen Stellen aus HTML, mit elf Eingriffen und einem `schlank.py`, das nichts schreibt. Ohne Parser „nicht pruefbar“ (Exit 2) |
| `modell_check` | antwortet die KI noch, wenn Anthropic ein Modell abschaltet? Rechnung (`_shared/modelle.mjs`) + der echte Handler von `ai-proxy` in Node + Quelltext (seit v33.58) |
| `artfotos_check` | Ist jedes Artenfoto belegt (Lizenz, Urheber, Beobachtung), und zeigt die App genau das Belegte — Community-Foto zuerst, sonst Wikipedia? |
| `atelier_check` | sieht man im Atelier wirklich hinein, und stimmt, was dort steht? (seit v33.170) Vier Haelften: WARE (Dateien, Groesse, Lizenz, nichts von aussen) · TEXTE (fuenf Sprachen, Laengen, kein Wort ueber Essbarkeit, Gift oder Heilung, jede Quelle belegt) · SZENEN (je Ansicht: zeichnet, jedes Teil mit Ort und Text, jeder Regler und jeder Stoff AENDERT das Bild, Dreiecke im Budget, Reisen fuehren zum genannten Teil) · KERN und APP (Gesten, Tasten, „Zurueck“ Stufe um Stufe, Schliessen raeumt alles ab, ohne WebGL, ohne Empfang, Kontowechsel, Tempo, langsames Geraet). AT71 liest jeden Schatter: keine Textur nach einem `discard`. Gewartet wird nach der Uhr der Ansicht (`__warte`), nie nach festen Zeiten. `szenen=pilz`, `fall=AT34` fahren einen Teil |
| `modell3d_check` | zeigt das 3D-Modell einer Art nur Belegtes, und kommt an, was man antippt? (seit v33.133) |
| `rezept_link_check` | zeigt ein Rezept auf die gemeinte Art und nie auf eine giftige? Reines Node (seit v33.58); seit v33.123 hat jeder Eintrag eine Pflanze der Liste (sonst `NICHT_GEPRUEFT` mit Grund), und Detail und Gartenrezepte lesen den einen Leser |
| `schluessel_check` | verlaesst der Anthropic-Schluessel den Server? SQL (lokales Postgres) + App (seit v32.68); seit v33.57 der Weg DAVOR (Scanner, Scan-Chat) ohne Schluessel im Browser |
| `nutzersicht_check` | sagt die App, was stimmt, in der Sprache der Person? Menue-Zahlen, „Was ist neu", Lina, Jargon, Kompakt/Senioren (seit v32.70); seit v33.60 E12–E16: Saatgut-Knopf, „hast du schon" ist kein Fehler, „Abo verwalten", der Notfall in der Menue-Suche (20 Eingaben hin, 10 her) und keine Zahlungsart, die die App nicht kennt; seit v33.162 E24: Eintrag, Fenster und Chat-Satz nennen je Treffer dasselbe zuerst (145 · 144 · Tierarztpraxis), auch ueber der Arten-Suche — und bei keinem der 6'765 Artnamen und keinem ihrer Anfaenge; seit v33.165 der unbekannte Standort: was der Hinweis verdeckt, wohin sein Knopf fuehrt, wann er geht (E25), und wann die App den Browser fragt (E25b, echte Starts mit `__start`); seit v33.170 der Satz in „Mein Standort“ gegen die Anfragen, die wirklich hinausgehen (E31); seit v33.169 das Lina-Fenster auf sechs Bildschirmen (E26): Anteil des Gespraechs, kein Knopf unter einem anderen, die Notfallnummer vor und nach der Antwort, Kerbe und Home-Balken, lange Woerter, ohne `:has()` |
| `admin_check` | sagt das Admin-Panel, was stimmt? Zugang, vier Zustaende je Sektion (GS_ADM_SEKTIONEN + _gsAdmHole), Einzel-Refresh (gsAdmSektionNeu), Ueberblick (seit v33.42); seit v33.50 die SCHREIB-Seite: jeder Admin-Schreibweg durch _gsAdmTun (GS_ADM_AKTIONEN, sechs Zustaende mit Grund, 0 Zeilen = abgelehnt, kein return=minimal), ein toter Knopf SAGT es (_gsAdmGesperrt, _gsAdmAktionHinweisHtml), die Meldung kommt NACH der Antwort; seit v33.51 die SPUR: jede Aktion sagt spur · spur_ab · ohne_spur, die Deckung rechnet _gsAdmSpurDeckung, ein Ersatzweg nur bei nicht_verfuegbar, RAISE EXCEPTION = abgelehnt, und eine SQL-Haelfte spielt 20260925_admin_audit_vollstaendig.sql in einem lokalen Postgres nach (ohne: Exit 2) |
| `android_check` | haelt die App, was eine Android-App verspricht? gsZurueck (eine Regel, zwei Ausloeser), GS_VOLLBILD_OVERLAYS, ein Verlaufs-Eintrag, gsLaeuftAlsApp, assetlinks (seit v33.43) |
| `risiko_check` | was geht SPAETER schief? Jahreszahlen in jaehrlich wiederkehrenden Texten, ungedeckelte Listen-Abfragen (eingeordnet), die Zahlen in docs/RISIKEN.md gegen den Quelltext, und seit v33.45 die Fristen-Karte im Admin-Panel in BEIDE Richtungen (GS_FRISTEN, gsFristenStand); seit v33.179 zaehlt ein INSERT, der mit `select=` seine eigene Zeile zurueckgibt, nicht als Listen-Abfrage |
| `sicherheit_check` | kommt Fremdes als TEXT an, ueber ALLE Wege? (seit v33.59) Fall-Dateien in `scripts/sicherheit/` (`_`-Dateien sind Helfer), je Datei eine frisch geladene App mit einer ANGEMELDETEN Sitzung (seit v33.59 legt `_seed.js` sie fuer alle Pruefstaende an); feindliche Werte `h.BOESE` / `h.OC` / `h.OCQ` / `h.ATTR`; gemessen wird `window.__pwned` UND dass der gutartige Wert sichtbar dasteht; `98_schluss_e` + `_listen_schreiber.js`: jeder Schreiber einer eigenen Liste geht durch `_gsListeEinspielen`; `_kopfzeilen.js` liefert das Repo mit den Kopfzeilen aus `_headers` aus (die Stripe-Rueckkehr laeuft unter der ECHTEN COOP); seit 19.11.2026 `71_person` (das Tor gegen Antworten nach einem Kontowechsel: `sbFetch`, `_gsAiAnfrage`, rohe Edge- und Stripe-Wege, Warteschlangen, die KI-Wege) und in `98_schluss_e` der Bildschirm nach dem Abmelden; seit v33.166 dort auch die Foto-Leiste des Scanners |
| `stripe_check` | kommt an, was bezahlt wurde — und nur das? (seit v33.63, aus PR #329) Die ECHTEN Handler von `stripe-checkout`, `-portal`, `-webhook` gegen eine gestellte Welt (Stripe lehnt unbekannte Checkout-Parameter ab, supabase-js ohne `catch`, Sicht `v_user_entitlements` nachgebaut) + SQL-Haelfte (Teil A von `20261110_sicherheit_konto_speicher.sql`, lokales Postgres) + Quelltext; misst die Regeln von main (W1–W11, STATUS (jk)) |
| `edge_check` | halten die Edge-Functions, was sie ueber ihre Tore sagen? (seit v33.59) Rechnung der `_shared/*.mjs` in Node, Rand am Quelltext; die Zahlungs-Functions laufen als ECHTE `index.ts` in Node 22 gegen eine Attrappe, die sich wie PostgREST verhaelt (`scripts/edge/_live_schema.mjs`: Live-Spalten und -Fremdschluessel, `PGRST200` / `42703`); `40_lieferkette`: jede Abhaengigkeit mit exakter Version; `60_spalten`: jede `.from("t")`-Kette gegen die Live-Spalten, und `supabase/functions/AUSLIEFERUNG.json` gegen die Verzeichnisse; `70_reste`: der Webhook liest jeden Schreibfehler, eine abgeschnittene Plan-Antwort wird nicht gespeichert |
| `rls_check` | haelt die Datenbank, was die App ueber sie annimmt? (seit v33.59, lokales Postgres) Live-AUSSCHNITTE im Wortlaut → Angriff gelingt → Migration zweimal → Angriff scheitert, App-Weg geht weiter → Gegenprobe; `05_fixture_policies` haelt jeden Nachbau gegen `scripts/rls/live_policies.json`, `70_reihenfolge` spielt beide Reihenfolgen alter und neuer Migrationen |
| `austausch_check` | kommt an, was eine KI-Sitzung der naechsten sagt? Das Brett (docs/austausch), die zwei Uebergabe-Zeilen jedes Eintrags in docs/status/ und zuoberst in STATUS.md §0, die Zahlen in STATUS.md §1 (seit 11.11.2026; nur Node und git); seit v33.119 B4: keine zerrissene Markdown-Tabelle in den Uebergabe-Dokumenten |
| `pruefstaende` | ALLE nacheinander, ein Bericht, ein Exit-Code (seit v32.69; `schnell` laesst die vier langsamen aus) |

## Wie ein Fall gebaut wird (die Regeln, die alle teilen)

1. **Erst der Fall, dann der Code.** Gegen den alten Stand gefahren muss er
   rot sein. Erst danach wird repariert.
2. **Der Fall stellt den Zustand her**, er schaltet ihn nicht um: Uhr
   (`page.clock.setFixedTime` VOR `addInitScript`), Speicher, Attrappen fuer
   `sbFetch` / `fetch` / `gsConfirmModal`. Was er stellt, stellt er im
   `finally` zurueck.
3. **Er misst die Wirkung**: gerendertes HTML (`textContent`), gespeicherter
   Wert, gesendeter Body — nicht das Objekt im Speicher.
4. **Beide Richtungen.** Ein Fall, der nur die Verneinung kennt, ist auch dann
   gruen, wenn die Funktion nichts mehr tut. Guter Fall und schlechter Fall;
   die Daten muessen die beiden denkbaren Regeln auseinanderziehen.
5. **Mit dem EIGENEN Massstab messen**, nicht mit der Funktion, die geprueft
   wird — sonst faellt der Fall gegen einen alten Stand nur mit „is not
   defined" durch.
5a. **Was der Fall NACHBAUT, wird vorher GEMESSEN** (v33.60). Eine gestellte
   Datenbank, eine gestellte Serverantwort, ein gestellter Dienst: jede traegt
   die Form, die die echte am Messtag hatte — Spalten, eindeutige Schluessel,
   Fremdschluessel, CHECKs, der Rueckgabetyp einer Funktion — und das Datum
   steht daneben. Was sich ausfuehren laesst (eine SQL-Funktion aus einer
   Migration), wird ausgefuehrt und gegen die Nachbildung gehalten.
6. **Eine Zahl daneben.** „308 Bedienelemente im Fenster" — drei verschiedene
   Zahlen fuer drei Fenster sind der Beleg, dass drei Fenster gemessen wurden.
7. **Gegenprobe**: die Reparatur zurueckbauen, der Fall wird rot, mit der
   echten Zahl. Nachsehen, ob der Rueckbau wirklich griff.
8. **Drei Klassen, nicht zwei**, wo es sie gibt: rot · bewusst (mit Grund,
   namentlich) · offen. Sonst wird der Pruefstand dauerhaft rot und damit
   wertlos (`backend_check`, `robust_check` OHNE_EINSTIEG).
9. **Eine Liste ist die Pruefung.** Wer einen neuen Weg baut, traegt ihn in
   die Liste des zustaendigen Pruefstands ein (`WEGE`, `SERVER_WEGE`,
   `GS_NOTIF_ZIELE`, `STORES`, `BEWUSST`, `_gsAppRuhig()`).

## Die Fallen beim Messen (je ein Satz; das Tagebuch hat den Rest)

- `.screen.active > *` animiert 420 ms — erst danach messen.
- `socialPosts`, `MENU_ITEMS` sind `let` im Skript-Bereich: in `page.evaluate`
  ohne `window.` zuweisen; `window.MENU_ITEMS` ist eine Variable, die es nie gab.
- `_t` ist nicht global; `gsI18n.t` ist die Schnittstelle.
- `page.evaluate` nimmt EIN Argument.
- Unter gestellter Uhr steht `Date.now()` still: eine Frist zaehlt Versuche.
- Eine Testwelt, deren Uhr EINMAL gestellt wird (`W.jetzt` in `stripe_check`), vergleicht nicht gegen eine
  LAUFENDE (der Stand des Webhooks): auf einem langsamen Runner galt ein spaeteres Ereignis als aelter (CI zu #361).
  Was der Code als „jetzt" bekommt, kommt aus derselben Uhr, die er liest — und der Waechter stellt den langsamen
  Runner HER (Pause), statt auf ihn zu hoffen. *(stripe_check „Zahlungsausfall · langsam", Brett cb19; CLAUDE.md §7.1)*
- Zwei `evaluate`-Aufrufe lassen Zeitgeber der App dazwischen: ein Fall, der Anfragen ZAEHLT, zaehlt ab seinem
  eigenen Aufruf (`const ab = W.urls.length` im selben `evaluate`, dann `slice(ab)`) — die App wiederholt beim Start
  ihre im abgebrochenen Netz gescheiterten Wetter-Anfragen, und eine davon machte `n1` = 2 (CI zu #382). Die Luecke
  wird fuer den Beweis HERGESTELLT (Pause in einer Kopie), nicht auf Last gehofft. *(sicherheit_check 97_empfaenger, Brett 7706; CLAUDE.md §7.1)*
- Eine feste Pause nach dem Start ist eine Wette: Die App leert ihre Koerbe selbst nach 3,5 s (Scans), 4,2 s (Fotos) und 4,8 s
  (Korrekturen), dazu 0,8 bis 2 s nach „wieder online". Wer dieselbe Aufgabe im Fall ausloest, wartet vorher mit einem Zeitgeber
  der SEITE (`setTimeout` in `evaluate`): Der kommt nach allen frueheren dran. *(offline_check, v33.165)*
- Laeuft ein Pruefstand Minuten, gleicht die App dazwischen von selbst ab (alle zwei Minuten; alle fuenf dazu die Warteschlange). Und was der Fall davor
  im Hintergrund anstiess, haelt sie besetzt: `gsFlushOfflineQueue` kehrt dann sofort um. Zwei Faelle waren so im langen Lauf rot, einzeln nie. Die Zeitgeber
  ruhen im Fall, er wartet, bis der vorige fertig geraeumt hat, und der Beweis stellt den Takt HER (alle 35 ms, in einer Kopie). *(scan_check GL1–GL23)*
- Ein Fall, der nur meistens gruen ist, misst vielleicht einen echten Fehler. „Geht auch der zweite Versuch daneben …“ (`offline_check`) war ab und zu rot, je nachdem, wie schnell die echte Datenbank antwortete; dahinter lag die eine
  Art in der leeren Liste. Erst das Netz stellen, dann fragen, ob der Fehler am Fall liegt. *(offline_check, v33.181)*
- `gsLinaRender` baut das Panel neu — gemerkte Referenzen auf `#gs-lina-input`
  sind danach tot, und das Feld ist leer.
- Ein Pruefstand, der `scripts/*.js` als Korpus liest, findet SICH SELBST —
  eigene Datei ausnehmen.
- Ein Fall, der nach einer Loeschung misst, misst die Loeschung — Reihenfolge
  der Faelle in einem Lauf beachten.
- `Object.keys(localStorage)` zaehlt hier auch die eigenen Wrapper-Methoden;
  ueber `length` / `key(i)` zaehlen.
- Eine Zeichenkettensuche in einem Kontext voller Zahlen ist keine Messung —
  den Wert unverwechselbar machen (`ZZGARTENZZ`, `4711`).
- Unter gestellter Uhr tragen zwei Eintraege aus zwei Faellen dieselbe Zeit
  und damit dieselbe Id (`pd:<pflanze>:<ts>`) — neue Eintraege ueber die LAENGE
  zaehlen, nicht ueber „Ids, die es vorher nicht gab".
- Ein Fenster, das nicht rollt, hat die Hoehe 0 — „offen" nie aus einer
  Groesse ableiten.
- Die Startseite traegt einen WAAGRECHTEN Kartenstapel: was dort ausserhalb
  des Bildes liegt (x > Breite), vermisst kein Pruefstand.

- Eine Suche im Quelltext findet ZUERST den eigenen Text UEBER die Sache: der
  Kommentar „Es gibt kein `addJavascriptInterface`" zaehlt als eines. Vor dem
  Zaehlen Kommentare entfernen — und dabei Zeichenketten mitfuehren
  (`accept="image/*"` traegt ein `/*`, das nie schliesst).
- Ein Ersatz muss sich verhalten wie die Sache, die er ersetzt: ein
  `navigator.serviceWorker`-Ersatz, dessen `ready` nie aufloest, misst den
  Ersatz und nicht die App.
- Ein Bild mit `loading="lazy"` in einem verborgenen Bildschirm laedt nie — sein
  `onerror` feuert nie. Ein XSS-Fall fuer einen Tab zeigt den Tab (`switchTab`).
- „Der Dialog wurde aufgerufen" ist nicht „der Dialog ist bedienbar": unter dem
  Anmeldebildschirm existiert er, ohne dass ihn jemand sieht. `elementFromPoint`
  an seiner Stelle misst es (v33.59).
- Eine zweite Seite derselben Herkunft teilt den `localStorage` mit der ersten:
  entfernt sie den Token, ist auch die Hauptseite abgemeldet.
- Was ein Pruefstand nicht laden kann, misst er nicht — er misst den Rueckfall
  (bis v33.59 die Systemschrift statt der echten Schriften).
- Eine Attrappe, die mehr kann als das Original (jede Einbettung, jede Spalte,
  ein echtes Promise mit `catch`), prueft die Attrappe; ein Datenbank-Nachbau
  ohne eine Live-Policy prueft eine Datenbank, die es nicht gibt (v33.59).
- Ein Fall, der eine Senke UND ihre Quellen absichert, prueft oft nur die
  Quellen — den Rueckbau nur der Senke einzeln probieren.
- Ein Fall, der gegen eine Momentaufnahme misst, sieht nur, was sie kennt:
  `loeschung_check` verglich mit den Buckets, die Objekte hatten, und uebersah
  neun mit Nutzer-Ordner. Gemessen wird gegen die Liste ALLER Behaelter.
- Ein Fall, der `gsRegisterServiceWorker` auf `file://` prueft, ist aus dem
  falschen Grund gruen — die Funktion steigt dort schon in Zeile 1 aus. Wer
  einen Service-Worker-Weg misst, braucht einen eigenen HTTP-Server
  (`offline_check`, `apk_check`).

## Die vier Haelften von `apk_check` (seit v33.49)

Das Muster lohnt sich fuer jeden Pruefstand, dessen Sache ausserhalb des
Browsers liegt:

1. **RECHNUNG** — die Regeln stehen in einer Datei OHNE Umgebungs-Abhaengigkeit
   (`Pfade.java`, `_shared/ingest_regeln.mjs`) und werden wirklich AUSGEFUEHRT.
   Eine Regel, die man nicht ausfuehren kann, hat man nicht geprueft.
2. **PAKET/ARTEFAKT** — das Ding wird wirklich gebaut und aufgemacht. „Das
   Skript laeuft durch" ist keine Aussage darueber, was drin liegt.
3. **RAND** — der Quelltext, der die Rechnung umgibt (kommentarfrei gelesen).
4. **APP** — die Seite, zweimal gefahren: mit und ohne den Zustand, um den es
   geht. Ohne die zweite Fahrt ist ein Zweig, der IMMER greift, ebenfalls gruen.

Und die Grenze gehoert in den Bericht: `apk_check` prueft Bau, Rechnung und
Entscheidung — **hier laeuft kein Android**.

**Seit v33.56 faehrt `apk_check` auch das Teilen in der Huelle** — dieselbe
Bauform: `Geteilt.java` (ohne Android) wird uebersetzt und vom
`GeteiltFahrer` mit gestellter Uhr und Attrappen-Quellen gefahren (G1–G9);
der `KanalFahrer` haelt ein ECHTES `Geteilt.Fach`, Node spielt die andere App
(`TEILEN`, `LANGSAM`, `UHR`, `ANSTOSS`), und die Seite holt durch die echte
Klasse ab (T0–T13). Eine Falle aus dem Bau: die Beispieldaten meldeten bis v33.58 NICHT an —
ihr Token hatte keine drei Teile, `gsSecurityInit` raeumte ihn nach 500 ms ab,
und nach ein paar Sekunden stand der Anmeldebildschirm; jede Abholung wartete
dahinter (zu Recht). **Seit v33.59 legt `_seed.js` eine Sitzung an, die
bleibt** — `gsRequire` geht damit durch, und der erste volle Lauf fand zwei
Fehler, die abgemeldet nie messbar waren (CLAUDE.md §7.1, `backup_check`).
Wer einen ABGEMELDETEN Weg prueft, raeumt die Sitzung im Fall ausdruecklich
ab.

**Seit v33.53 eine fuenfte Regel daraus: zwei Haelften in zwei Sprachen
verbindet der Pruefstand mit der ECHTEN anderen Haelfte, nie mit einer
Nachbildung.** Der Kanal fuer Export und Drucken (`gsDateiSpeichern` /
`gsDrucken` in der Seite, `Export.java` in der Huelle) wird in `apk_check` so
gefahren: die App laeuft unter `https://green-scan.ch` (geroutet, mit der CSP
aus `_headers`), jede Anfrage an `/__huelle/datei/` geht an einen Java-Prozess
mit dem echten Sammler (`scripts/apk/KanalFahrer.java`), und nur der Dialog
ist gestellt. Eine JavaScript-Kopie des Sammlers haette eine Seite
angenommen, die das Telefon abweist. Und: **vor dem Ergebnis eines Dialogs
darf keine Zusage stehen — in keinem Wortlaut**; der Fall sucht nicht nur
den neuen Satz der Stelle (die Gegenprobe mit dem alten Backup zeigte
„heruntergeladen" vor dem Dialog, und die erste Fassung sah es nicht).
Und **zwei Fahrten bekommen dieselbe Netzlage**: CI hat Netz, diese Umgebung
nicht — ein Browser-Lauf ohne Netzsperre holte dort das Wetter, und K9 war nur
in CI rot.
