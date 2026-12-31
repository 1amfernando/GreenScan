# 05 · Die Fallen — woran die Vorgaenger gescheitert sind

Jede in vier Zeilen: was passierte, warum es niemand sah, was seither gilt.
Nach Klassen, nicht nach Datum. Die Versionsnummer fuehrt zum Tagebuch in
`CLAUDE.md`, wo die ganze Geschichte steht.

## A · Zwei Rechnungen fuer eine Frage

- **v32.87** „HEUTE FAELLIG" zeigte 3 Tage (`d <= 2`), der Notizzettel daneben
  heute — zwei Zahlen, gleichzeitig sichtbar. Regel: `gsGetDueTasks`, und die
  Zahl gehoert zum Titel.
- **v32.65** Der Server wertete Quiz-Antworten nach EINEM Format, der Client
  kannte drei — fuenf Tage lang galt jede Antwort als falsch, waehrend der
  Bildschirm „Richtig!" sagte. Regel: wer den Server entscheiden laesst, liest
  die Entscheidung (`return=representation`).
- **v33.26** Zwei Regeln fuer „Backup faellig" (Kalendertag UTC vs. > 3 h)
  liefen auseinander; keine fragte, ob sich etwas geaendert hat. Regel: eine
  Funktion mit immer einem GRUND (`_gsSnapshotAutoFaellig`).
- **v33.33** Drei Zeitfelder in der Scan-Historie, ein Leser verlangte genau
  eines — nach dem Cloud-Abgleich sah Lina null Scans. Regel: `_gsScanZeit(h)`.
- **v33.38** „Mein Naturjahr“ rechnete seine Kacheln selbst: „Funde“ las ein
  Feld, das niemand schreibt (immer 0), „Arten“ hatte als einzige keinen
  Jahresfilter. Regel: eine Anzeige, die dieselbe Frage stellt wie eine
  vorhandene Rechnung, RUFT sie (`gsKalenderEreignisse`).
- **v33.39** Die Sicherheit eines Scans hatte DREI Antworten fuer denselben
  Eintrag (`0.94` → Liste „0.94%“, Lina „1 % sicher“, `gsNormConfidence` 94).
  Die eine Funktion gab es seit v31.79 — mit sechs Aufrufern, keiner davon
  eine Anzeige. Regel: `_gsScanKonfidenz(h)`, und die ERZEUGER umstellen
  (fuenf Stellen, eine Reparatur), nicht die Anzeigen einzeln flicken.
- **v33.60** Abgehakt wird auf drei Wegen. Der Knopf AUF der Pflanzenkarte
  rief eine eigene Fassung (`doneTask`): `lastDone` ja, Verlaufseintrag nein
  (mit dem echten Knopf gemessen: Tagebuch 5 → 5, Woche „erledigt" 3 → 3).
  Und „Alle erledigt ✓" setzt einen anderen Merker (`done_all_due`) als das
  Einzel-Abhaken (`quick_done`) — der Leser kannte nur einen, die Woche
  zaehlte solche Eintraege als Notizen. Regel: abhaken heisst `gsQuickDone`,
  „wurde abgehakt" fragt `_gsTbAbgehakt(e)`, den Titel liest `_gsTbTitel(e)`.
- **v33.76 · Suche 11** Die Vorschlagsliste „Pflanze hinzufuegen" suchte selbst (ohne
  Umlaute und Vertipper) und las „giftig" am Eintrag: 58 Eintraege giftiger
  Arten ohne Warnung. Die Suche 1:1 zu nehmen waere falsch gewesen — im
  Fliesstext nennen sich Verwechsler („maigl" → Baerlauch). Regel: ein
  Namensfeld nimmt `_gsSucheRang` bis `info.vorschlaege`, giftig ist `gsIstGiftig`.
- **v33.80 · Suche 12** Mehrere Woerter wurden je Wort UEBERALL in Name und
  Binomen gesucht: „gruener tae" (wer den Gruenen Taeubling anlegt) schlug den
  Gruenen Knollenblaetterpilz vor — „ta" stand mitten in „Amanita". Regel: ein
  Stueck unter `GS_SUCHE_STUECK_MIN` (4) Zeichen zaehlt nur am Wortanfang.
  Gemessen als Tipp-Simulation ueber alle 4'307 Mehrwort-Eingaben der Liste:
  kein Eintrag verliert sich selbst (CLAUDE.md, Kasten Suche 11/12).

- **v33.113** Fünf Stellen verbergen die Ergebniskarte des Scanners; `inert` an jeder
  einzeln wäre fünfmal dieselbe Pflicht. EIN Beobachter auf ihrem style-Attribut
  (`_gsScanKarteBeobachten`) rechnet aus dem jetzigen Zustand — umschalten statt
  rechnen liess die Kamera schon beim Start gesperrt.

## B · Eine Ansicht, die nie etwas zeigen konnte

- **v31.78** Der Bluehkalender fragte `s.bloom` — ein Feld, das keine Art hat.
  Zaehler brav 0. Regel: `data_check` fragt „gibt es, was gelesen wird?".
- **v32.51** Der Regen-Hinweis las `p.location`, das keine Speicherstelle
  schreibt — 66 Versionen lang fuer keine Pflanze. Regel: eine Frage, die nur
  die Verneinung kennt, ist auch dann gruen, wenn die Funktion nichts tut.
- **v33.33** Die Garten-Timeline las `'scan_history'` (ohne `gs_`) — null
  Scans seit v23.57, obwohl das Repo den toten Schluessel an zwei Stellen
  kannte. Regel: ein Schluessel steht als Konstante (`SCAN_HISTORY_KEY`).
- **v32.38** `gsGetLocationFor('weather')` funktionierte seit v28.03 — es rief
  nur niemand. Der Schalter setzte einen Haken und zeigte einen Toast. Regel:
  eine Wahl, die bestaetigt und nicht umgesetzt wird, ist schlimmer als keine.
- **v33.60** Der Knopf „›" an JEDER Scan-Zeile des Kalenders nannte eine
  Funktion, die es nie gab; `gsKalHin` prueft `typeof` und tat dann nichts.
  Der Fall dazu fragte, ob der Verweis GESETZT ist — eine Zeichenkette ist
  immer gesetzt. Regel: ein Funktionsname in einem Feld (`fn`, `zu`, `tap`,
  `hol`, `html`) wird gesucht (`wiring_check` Richtung 6), und der Knopf wird
  im Fall ANGETIPPT (`kalender_check` N5).
- **v33.60** Die Menue-Suche fand zu „Notfall", „145", „Tox Info" nichts;
  „gegessen" fuehrte zu den Rezepten. Regel: `gsNotfallOeffnen` ist der eine
  Ort der Nummern (`GS_NOTFALL_NUMMERN`, mit Quelle und Pruefdatum), der
  Eintrag hat seine eigene Trefferregel (`_gsMenuNotfallTrifft`) — und kein
  Satz Erste Hilfe ohne Quelle.

## C · Beispieldaten, die gruen luegen

- **v31.46** Seed schrieb `myPlants`, die App liest `ps_myplants` — 15
  Versionen lang vermassen alle Pruefstaende eine leere Pflanzenliste.
- **v32.46** Richtiger Schluessel, falsche Felder (`lastWatered` statt
  `tasks[key].lastDone`) — keine einzige Aufgabe in allen Pruefstaenden.
- **v33.02** Der Zeitanker stand fest auf 2025 — ein Jahr spaeter waren alle
  Aufgaben ueberfaellig, keine heute, kein Messwert der letzten Woche.
- **v33.33** Ernte-Log mit `{plant, amount}` statt `{pflanze, menge}` —
  Naturjahr NaN, Timeline „? · 0 g". Regel: `robust_check` „Beispieldaten“ misst die
  WIRKUNG der Beispieldaten (neun Listen muessen ankommen); wer Seed aendert,
  prueft Schluessel, Felder UND Zeitanker gegen die Lesestellen.
- **24.12.2026** Richtig gesaet und trotzdem weg: Ein Fall, der abmeldet, raeumt die Beispieldaten, wie er soll. Danach liefen in
  `scan_check` 51 von 171 Faellen der Hauptliste und 43 von 47 des SL-Blocks, in `sensor_check` 35 von 99 ohne Pflanzen, Gaerten und
  Geraete, alle gruen (brett 27f30859). Regel: `scripts/_saat.js` stellt sie vor jedem Fall wieder her, und fehlt eine der sechs Listen,
  ist der Lauf rot, bevor der Fall misst.

## D · Ein Deckel, eine Liste, ein Praefix — Annahmen ueber Zustaendigkeit

- **v32.13** `gsFlushOfflineQueue` lief ueber ALLE fuenf IndexedDB-Ablagen und
  loeschte, was es nicht einordnen konnte — Fotos und Archiv weg, bei jedem
  Start. Regel: eine Schleife ueber „alles" ist eine Annahme; `STORES` vs.
  `SYNC_STORES`.
- **v32.37** „Alle Daten loeschen" raeumte nach Praefix `gs_`/`ps_` — die
  Fundorte (`greenscan_markers`) blieben. Regel: eine Loeschung nach Praefix
  ist eine Wette.
- **v33.27** `gs_dq_<datum>` stand in keiner Speicherliste, ueberlebte das
  Abmelden, entstand je Tag, wurde nie geraeumt. Regel: ein Schluessel, den
  kein Pruefstand SETZT, hat niemand gemessen; Familien brauchen Listen.
- **v33.01** Aus 12 Inline-Changelog-Eintraegen waren 100 geworden — jede
  Sitzung haengte brav oben an. Regel: eine Regel ohne Ausloeser ist eine
  Bitte (`robust_check` deckelt bei 20).

## E · Der Pruefstand, der nichts mass

- **v32.35** Eine Frage mass im ZUGEKLAPPTEN Zustand (9 statt 31 Elemente) und
  meldete „alle benannt" — aufgefallen, weil die Gegenprobe gruen blieb.
- **v33.00** E4 renderte eine EIGENE Attrappe von `GS_RELEASES` — vierzehn
  Auslieferungen lang stand `function bold() { [native code] }` auf dem
  Bildschirm. Regel: echte Daten in den Fall.
- **v32.96** Ein Pruefstand, der `scripts/*.js` liest, fand seine eigene
  Deklarationsliste als zweite Nennung — „0 ohne Aufrufer".
- **v33.34** Eine neue Gegenprobe wollte den Wetter-Zwischenspeicher aus
  `sichern.wc` wiederherstellen — der war `null`, weil ein FRUEHERER Fall
  ihn geraeumt und nicht zurueckgelegt hatte. Die Frage lief nie und meldete
  gruen. Regel: **eine Gegenprobe, deren Aufbau still fehlschlaegt, sieht aus
  wie eine bestandene** — jeder Fall stellt seinen Zustand SELBST her.
- **v33.34** Das Kalender-Fenster in `contrast_check` mass nichts (es suchte
  `plant_seed_1`, und dieser Pruefstand hat seinen EIGENEN, winzigen Seed) —
  und meldete das als „Fenster uebersprungen". Seither wirft es. Regel: ein
  Fenster ohne Messung sieht sonst aus wie ein Fenster ohne Funde.
- **v33.32** Die Sicherung suchte ganze Woerter; der Fall enthielt genau
  diese. End-to-end gemessen: 8 von 9 echten Saetzen ohne Warnung. Regel: mit
  den GEMESSENEN Saetzen pruefen, nicht mit ausgewaehlten.
- **v33.39** Der Fall zur Treffsicherheit eines Scans setzte `confidence: 88`
  ein — eine Zahl, die schon in der Zielform ist; er konnte den Bruchwert
  (`0.94`), den die App selbst schreibt, nie sehen. Regel: wer eine
  Normalisierung prueft, fuettert BEIDE Formen.
- **v33.39** Der Hinweis-Fall war gruen, weil die Beispieldaten in sieben
  Tagen keine verletzte Regel haben; und seine Gegenprobe blieb gruen, weil
  nur verletzte Hinweise einen `text` tragen — die Zustandspruefung war
  durch `h.text` verdeckt. Regel: den Zustand SELBST herstellen, und den
  naheliegenden Fehlgriff messen (hier `h.text || h.grund`).
- **v32.23** `gsCloudSync.flushNow()` ging an `sbFetch` vorbei — die Attrappe
  sah nichts, „0 Tabellen gepusht" haette 47 Fehler gemeldet. Regel: erst
  pruefen, ob der Pruefstand ueberhaupt etwas sieht.
- **v33.56** Der Bildpunkt-Deckel las beim GIF nur den logischen Bildschirm
  (Chromium nimmt den groesseren ersten Rahmen) und gab beim JPEG am ersten
  Fremdbyte auf (libjpeg ueberspringt es). Regel: wer einen Dateikopf als
  Schutz liest, liest so nachsichtig wie der Dekoder danach — sonst ist
  „unlesbar" der Weg vorbei.
- **v33.56** Die Nummer eines geteilten Fotos vergab der Hintergrund-Faden —
  die Reihenfolge der Faeden entschied, welches Foto „neuer" war. Regel: wer
  eine Reihenfolge verspricht, vergibt die Nummer dort, wo die Reihenfolge
  entsteht (hier der UI-Faden, Absicht fuer Absicht).
- **v33.56** Die gegnerische Pruefung fand vier Pruefstands-Luecken, alle
  „gruen fuer nichts": die Antwort-Kopfzeilen baute der Pruefstand SELBST
  (der Rand lief nie), ein `dispatchEvent('keydown')` loest keinen Knopf aus,
  die Dauer der Antipp-Sperre war ungebunden, und der „Kanal antwortet
  nicht"-Zweig lief nie. Regel: eine Haelfte, die der Pruefstand nachbaut,
  hat er nicht geprueft — Kopfzeilen kommen aus derselben Java-Methode wie im
  Rand (`Geteilt.Antwort.kopfzeilen`).
- **v33.56** Fuenf Teilen-Faelle in `apk_check` waren rot, und keiner wegen
  des Teilens: `_seed.js` setzt einen Token ohne drei Teile, `gsSecurityInit`
  raeumt ihn 500 ms nach dem Start ab, und der Anmeldebildschirm kam — die
  Abholung wartete dahinter, wie sie soll. Regel: ein Fall, der eine Anmeldung
  braucht, stellt sie her (Init-Skript NACH dem Seed) und schreibt den
  Zustand in sein Ergebnis (`anmeldung`), sonst misst er die Sperre.
- **v33.56** „Keine zweite Vorschau" zaehlte die Elemente — eine zweite
  ersetzt die erste, also stand auch beim Flackern genau eine da. Regel:
  zaehlen, wie oft etwas ENTSTEHT (MutationObserver), nicht, wie viel dasteht.
- **v33.56** Der erste Fall zur Frist im Fach wartete die Frist ab — und waere
  mit dem Fehler (kein neues `seit` beim Wechsel nach `fehler`) ebenso gruen
  gewesen. Regel: ein Fall muss die Reparatur vom Fehler UNTERSCHEIDEN koennen
  (hier: sofort ein zweites Mal fragen).
- **v33.55** `contrast_check` mass in der Teilen-Vorschau 0 Textstellen: `#app`
  ist ein fester, deckender Kasten ueber allem, und `verdeckt()` fragte nicht,
  wer OBEN liegt — kein Dialog am `<body>` war je vermessen. Regel: ein Deckel
  verdeckt nur, was unter ihm liegt (z-index, dann Dokument-Reihenfolge).
- **v33.55** „Nichts gescannt" pruefte `typeof _gsLastScanB64 !== 'undefined'`
  — die App legt die Marke beim Start mit `null` an, der Fuehler war immer
  wahr. Regel: einen Fuehler zuerst gegen den Ruhezustand halten.
- **v33.55** Zwei Gegenproben liessen den Pruefstand ABSTUERZEN (`null.click`,
  `caches` auf einer Fehlerseite) statt rot zu melden. Regel: jede Frage meldet
  auch dann, wenn die Funktion dahinter kaputt ist.
- **v33.60** `contrast_check` und `render_check` endeten IMMER mit 0. Im
  CI-Lauf von v33.59 stand „DUNKELMODUS — 1 Textstellen unter AA · 1.51:1"
  und darunter „EXIT=0" — gruen, in jedem Lauf. Regel: **ein Pruefstand, der
  nicht rot werden kann, ist ein Bericht** — und einen Bericht liest niemand.
  Wer „muss 0 sein" schreibt, haengt den Exit-Code daran.
- **v33.60** `contrast_check` mass je Tab EINEN Bildschirm (`scrollTo(0,0)`),
  NEUN von elf Tabs und nur Fenster, deren Oeffner `openModal(` selbst ruft.
  Im Handbuch stand „jede Textstelle". Darunter lagen: der Tagesquiz-Knopf
  der Startseite mit 2,19:1 im Dunkelmodus, die Karte („Bitte kurz warten"
  2,61:1), 14 Stellen in fuenf Fenstern hinter dem Helfer `_gsNlOpen`. Regel:
  **ein Pruefstand nennt, WIE VIEL er vermessen hat** (Zeile je Tab und je
  Fenster) — und wer „alle" schreibt, zaehlt nach. Was er weiter nicht sieht,
  steht in STATUS §2 (waagrecht verschobene Karten, Rezepte ueber dem Deckel).
- **v33.60** Ein Fenster, das nicht aufging, meldete „29 Textstellen
  vermessen" — vermessen war die Seite dahinter. Und der erste Anlauf der
  Reparatur (`if (!hoch)`) hielt 21 OFFENE Fenster fuer geschlossen: ein
  Fenster, das nicht rollt, hat die Hoehe 0. Regel: „offen" ist eine eigene
  Antwort des Oeffners (−1), nie aus einer Groesse abgeleitet.
- **v33.60** `_gsNotfallStufe` sagt Nein mit dem WORT `'keiner'`. `!!…` darauf
  ist immer wahr — der Notfall-Eintrag stand bei „tomate" und „pilz" oben.
  Gefunden hat es die Gegenrichtung im Fall. Regel: bei einer Funktion mit
  mehreren Zustaenden vergleicht man den Zustand, nicht die Wahrheit (dieselbe
  Klasse wie `fn_achievements_showcase_set`, das mit `false` ablehnt).
- **v33.60** Die Gegenprobe „eigene Trefferregel ausgebaut" blieb GRUEN: die
  gewoehnliche Punktzahl stellte den Notfall bei allen 17 Einzelwoertern
  zufaellig auch nach vorn. Erst drei ganze Saetze und vier schwache
  Teiltreffer („giftig", „a") trennten die zwei Regeln (v33.28: zwei Regeln,
  die bei den gewaehlten Daten dasselbe liefern, prueft keine).
- **v33.60** „Jeder Eintrag bekommt seine eigene Zeit — eine Millisekunde
  SPAETER": der Kalender liest alles nach jetzt als Erinnerung, die Woche
  zaehlte die eben abgehakten Aufgaben als kommende. Gefunden nur, weil
  `kalender_check` die Uhr stellt. Regel: eine eigene Zeit liegt in der
  Vergangenheit, und wer Zeiten vergibt, laesst den Fall unter gestellter Uhr
  laufen.
- **v33.72** `_gsSichtbar` stand zweimal als Funktion in derselben Datei — die
  spaetere gewinnt still, fuer ALLE Aufrufer. Regel: kein Lauf zeigt das, ein
  Parser in einer Sekunde (`statik_check` S1).
- **v33.72** `if (typeof markDirty === 'function') markDirty('state')` — die
  Funktion heisst `gsCloudSync.markDirty`. Ein `typeof`-Schutz vor einem Namen,
  den es nicht gibt, ist ein toter Zweig, der wie Sorgfalt aussieht
  (`statik_check` S3). Vier weitere lagen so da.
- **v33.72** Ein Fall rief `gsAddScanToMyPlants`, das zuerst „Wohnung oder
  Garten?" fragt und auf einen Tipp WARTET — zehn Minuten Stille. Regel: wer
  einen Weg faehrt, der eine Rueckfrage stellt, stellt die Antwort.
- **v33.72** Der Deckel in `datum_check` stand zuerst auf 27 (geschaetzt);
  gezaehlt waren es 32. Regel: „gemessen" steht nur vor einer Zahl, hinter der
  eine Rechnung steht (wie v33.52).
- **v33.72** Sieben `calc()`-Ausdruecke ohne Leerraum um das Plus: ungueltig,
  ohne Meldung. Gefunden hat es ein Agent mit einem Skript ueber die
  Stylesheets; gemessen wurde die Wirkung erst danach im Browser
  (`getComputedStyle`) — die Kopfleiste war seit jeher 17 px zu niedrig.
- **v33.72** Der Titel eines Wochen-Fakts kommt in mehreren Wochen vor; ein
  Fall, der die Woche am ERSTEN Treffer des Titels ablas, meldete KW 49 statt
  52. Gefragt wird die Zugehoerigkeit, nicht der erste Treffer.
- **v33.72** Ein Brett-Abschluss nannte „13 Verzeichnisse" — geschaetzt; der
  Fall daneben mass 12. Der Eintrag war noch nicht veroeffentlicht und wurde
  neu geschrieben. Eine Zahl kommt aus der Messung, nie aus dem Kopf.
- **v33.72** Acht lose Agenten rissen zweimal am Nutzungslimit, bevor einer
  berichtet hatte. Regel: ein Workflow mit Zwischenspeicher je Agent, und jeder
  Auditor schreibt seine Funde ZUERST in eine Datei.
- **v33.113** `kamera_check` stellte `display:flex` am Kamerabereich selbst her und
  sah nie, dass er nach einem ✕ auf `block` fiel (Bildrahmen 859 → 309 px). Teil 2
  setzt nichts davon: eine Kamera-Attrappe des Browsers, der echte Weg der App.
- **v33.163** Jeder Kamera-Fall stellte `gs_cam_perm = granted` hin. Den Schluessel
  hat nur, wer schon einmal Ja gesagt hat. Fuer alle anderen endete ein Nein seit
  v32.33 in einem kurzen Hinweis, und im Scanner stand weiter „Kamera wird
  gestartet…“. Regel (v33.57, zum zweiten Mal): wer eine Sperre im Pruefstand
  stellt, braucht EINEN Fall, der sie nicht stellt.
- **v33.163** Nach der Reparatur wurde ein ALTER Fall rot: er hatte seine
  Geometrie auf genau dem haengenden Wartebild gemessen. Und `contrast_check` mass
  den Scanner je nach Millisekunde in einem von zwei Bildern. Regel: hat ein
  Bildschirm zwei Bilder, stellt der Fall beide her (`_tab_oeffnen.js`).
- **v33.113** Eine Messung, die vor jeder Lage aufräumte, war in 30 Kombinationen
  grün; der Fall, der den langen Statustext stehen liess, als Fotos dazukamen, fand
  zwei Überdeckungen. Und `elementFromPoint` sieht durch `pointer-events:none`
  hindurch und überspringt `inert`.

## F · Die richtige Ursache, die falsche Abhilfe

- **v32.30** Der Sucher zeigte 31 % des Bildwinkels; v32.29 verlangte der
  Kamera ein hochkantes Format ab — dieselben 31 %, jetzt auch im Foto. Regel:
  ein Zuschnitt in der ANZEIGE ist umkehrbar, einer in der QUELLE nicht.
- **v31.76** Zwoelf Farben wegen einer Falschmeldung geaendert: 6,87:1 vorher,
  1,83:1 nachher. Regel: eine Farbe erst aendern, wenn der Messwert
  reproduzierbar ist.
- **v32.25** Ein globales Suchen-und-Ersetzen ueber die 5-MB-Datei nahm 21 nie
  gemessene Stellen mit; die Ruecknahme traf 122. Regel: jede Ersetzung mit
  erwarteter Trefferzahl.
- **v32.34** Fuenf Fassungen der Kameravorschau in zwei Tagen, jede mit mehr
  Technik — drei Zeilen CSS taten es. Regel: was ohne Zutun richtig ist,
  braucht kein Zutun.

## G · Versprechen ohne Pruefung

- **v32.28** „gespeichert!" stand VOR dem POST; „Inserat geloescht" vor dem
  DELETE; „🌱 Bio" auch nach abgelehntem PATCH. Regel: die Meldung kommt NACH
  der Antwort, `_gsSchreibOk(r)`.
- **v31.65** `gsTwinSave` meldete Erfolg bei vollem Speicher — der ganze
  Garten-Zwilling war weg. Regel: `setItem` gibt `false` zurueck, ein
  `catch` faengt nichts.
- **v32.33** „Push aktiv!" ohne Serverzeile, „GPS aktiv" bei entzogener
  Freigabe, „jede Anfrage bestaetigen" fuer genau eine. Regel: ein Schalter
  behauptet nichts, was niemand nachgesehen hat (`einstellungen_check`).
- **v33.33** Eine Aufgaben-Zusammenfassung nannte drei Dinge als geliefert,
  die in keinem Commit stehen. Regel: eine Zusammenfassung ist kein Diff.

## H · Sicherheit im Kleinen

- **v32.66** `escHtml` allein in `onclick="…"`: ein `'` beendet den String —
  der Wert durchlaeuft ZWEI Parser (`_gsOcStr`).
- **v32.68** Der globale Anthropic-Schluessel lag im `localStorage` — jetzt
  nur im Proxy. Ein Umschalter, den niemand je umgelegt hat, ist kein
  Sicherheitsnetz (`ai_usage` hatte null Zeilen).
- **v32.72** Ein Service-Key wurde mit `includes` verglichen — nahm „Bearer
  <key>" und den Key irgendwo im Header an. Regel: `constantTimeEquals`.
- **v33.17** „Konto loeschen" versprach „alle Scans & Bilder" und loeschte
  kein einziges Storage-Objekt (169). Regel: gegen die Datenbank messen,
  nicht gegen die Liste im Code.
- **v33.55** Das Teilen-Ziel wies fremde `Origin` ab und liess `null` durch —
  eine fremde Seite mit `no-referrer` schickt genau `null` (gemessen). Regel:
  erst messen, ob die Gegenseite einen Riegel abschalten kann; der Schutz ist
  dann das Antippen, ein ehrlicher Satz und ein Einmal-Schluessel je Navigation.
- **v33.55** Die Aufraeum-Funktion der Teilen-Vorschau loeschte das Foto — und
  sie laeuft auch, wenn `switchTab` alle Dialoge abraeumt. Regel: wer eine
  Folge (Loeschen, Senden) an ein Schliessen haengt, fragt, WER geschlossen hat.
- **v33.59** Ein Feld, das „nur ein Emoji" ist, kam aus KI, Fremd-Cache, Lina
  und Backups an rund zwei Dutzend Senken an — keine hat es escaped. Regel:
  `_gsEmoji`; und ein geteilter, von jedem beschreibbarer Scan-Cache ist eine
  Bestimmung durch Fremde, kein Sparhebel.
- **v33.59** `escHtml` hielt einen Wert in `style="…"`, aber
  `red;background-image:url(…)` lud trotzdem eine fremde Adresse. Regel: ein
  CSS-Wert braucht eine Erlaubnisliste (`_gsKbFarbe`), keine Escape-Funktion.
- **v33.59** Jeder Link mit `type=recovery` schrieb seinen Token als Sitzung —
  ein untergeschobener Link meldete in ein FREMDES Konto an. Regel: eine
  Adresse ist kein Beleg; Token, `?billing=success` und `?screen=` brauchen den
  Server bzw. eine Liste (`_gsAuthRecovery`, `_gsBillingPruefen`).
- **v33.59** Die Reparatur escapte rohe Zahlen mit `escHtml` — `escHtml(0)` ist
  `''`, im Ops-Cockpit verschwand jede 0. Regel: eine Zahl braucht `String(n)`.
- **v33.59** Der ueberarbeitete Webhook bettete `stripe_products(tier)` ein;
  live gibt es dafuer keinen Fremdschluessel — er haette jede Zahlung mit 500
  beantwortet, und der Pruefstand war gruen, weil die Attrappe jede Einbettung
  beantwortete. Regel: Attrappen tragen den Live-Stand und scheitern wie das
  Original; ein Blick auf den ZUSAMMENGEFUEHRTEN Diff findet, was keine Gruppe
  allein sah.
- **v33.63** `stripe-checkout` schickte seit v8 `automatic_payment_methods` an
  Checkout — den Parameter gibt es dort nicht, Stripe lehnt ihn mit 400 ab
  (gefolgert, nicht gegen Stripe gemessen). `edge_check` war gruen, weil die
  Stripe-Attrappe JEDEN Parameter annahm. Regel: eine Attrappe lehnt ab, was
  das Original ablehnt (`_zahlung_stripe.mjs`: `parameter_unknown`), und ihre
  Liste ist eine eigene Abschrift, nie die Liste des Prueflings. Und: zwei
  Module fuer dieselbe Frage (#329 `stripe_regeln.mjs` neben `zahlung_regeln.mjs`)
  sind zwei Wahrheiten — vereint wird in das EINE, die Widersprueche einzeln
  entschieden (W1–W11).
- **v33.59** Das KI-Tor setzte zahlenden Kunden Tageslimits unter den
  bisherigen Stand, waehrend die App „unbegrenzt" verspricht. Regel: ein
  Kontingent wird gegen das gemessen, was der Kunde bekam und zugesagt
  bekommt (`BREMSE` = alte Stundenbremse × 24).
- **v33.59** Eine aeltere, nicht angewandte Migration ersetzte dieselbe
  Funktion wie eine neue — danach eingespielt, stand wieder der alte Rumpf.
  Regel: Waechter auf eine Marke im Rumpf, und beide Reihenfolgen nachspielen
  (`rls_check` 70_reihenfolge).
- **v33.59** `.gitignore` schloss `scripts/package-lock.json` aus; `npm ci`
  verlangte sie, `git add -A` uebersprang sie still. Regel: eine Pflichtdatei
  mit `git ls-files` nachsehen.
- **v33.59** Zwei Sitzungen arbeiteten auf demselben Stand an denselben
  KI-Functions, eine lieferte live aus. Erst `git fetch` vor dem Bump zeigte
  Konflikte in neun Function-Dateien. Regel: vor dem Bump holen; vereinen,
  nicht ersetzen.
- **v33.59** Die Beispieldaten der Pruefstaende meldeten nie an (Token ohne
  JWT-Form, nach 500 ms abgeraeumt) — jeder Pruefstand vermass eine
  abgemeldete App. Der erste Lauf mit bleibender Sitzung fand: ein Flush ohne
  Aenderung stempelte „zuletzt gesichert" (`gs_sync_last_push`), das Backup
  hielt jeden Stand fuer geaendert. Regel: ein Stempel gehoert hinter einen
  wirklichen Schreibvorgang; und ein Pruefstand stellt den Zustand her, in dem
  die App im Betrieb ist.
- **v33.59** Ein Upsert (`resolution=merge-duplicates`) ohne `?on_conflict=`
  loest auf dem Primaerschluessel auf — an `feedback_votes` und
  `push_subscriptions` (eigener UNIQUE-Schluessel) scheiterte der zweite
  Schreibversuch mit 23505. Regel: ein Upsert nennt seinen Schluessel selbst.
- **v33.59** Ein Nachschlag `EMOJI[zeile.kategorie]` mit dem Wert „constructor“
  zeigte den Quelltext einer Funktion. Regel:
  `_gsNachschlag(tabelle, schluessel, rueckfall)` — nur eigene Eintraege.
- **v33.80 · (kl)** Der Waechter „Prototypkette" (`robust_check`) suchte nur
  Tabellen mit Grossbuchstaben vorn; zwoelf Nachschlaege in `_GS_…`-Tabellen
  sah er nicht. In Linas Kontext stand fuer einen Garten mit Licht
  „constructor" Funktions-Quelltext. Regel: ein Suchmuster wird an JEDER
  Schreibweise der Bauform geprueft; die verbliebene Luecke (`TAB[k]` mit
  einfacher Variable) steht beim Waechter.
- **v33.59** COOP `same-origin-allow-popups` macht `window.opener` auf der
  Rueckkehrseite aus Stripe zu `null` — der Handler wartete darauf, das
  Fenster schloss sich nie. Regel: wer eine Kopfzeile setzt, sucht die Stellen
  im Code, die von ihr abhaengen; die Meldung geht ueber einen
  `BroadcastChannel` (`_gsBillingMeldung`).
- **v33.59** Der Login-Abgleich schrieb Gaerten aus der Cloud in den Speicher,
  setzte aber die Variable nicht — das naechste Rendern sah eine leere Liste,
  legte „Mein Garten“ an und speicherte darueber (Datenverlust; dieselbe Form
  in der Snapshot-Wiederherstellung). Und zwei von vier Rueckspiel-Wegen
  siebten nicht. Regel: EIN Eingang, `_gsListeEinspielen` — Sieb, Speicher und
  Variable zusammen; die Variable nur nach gelungenem Schreiben.
- **v33.59** `gsPlans.parken` legte beim Abmelden eine zweite Kopie an und sah
  den Schreibversuch nicht an — bei vollem Speicher war der Plan still weg.
  Regel: die erste Kopie erst wegwerfen, wenn der Rettungsweg „geschrieben“
  meldet; vorher den Platz freiraeumen, den man ohnehin raeumen wollte.
- **v33.59** `_gsArtAnzeige` uebernahm die ganze Fassung der vorsichtigsten
  Dublette — 14 Eintraege wurden dadurch ESSBARER, als sie selbst sagen.
  Regel: jede Angabe einzeln nur zur vorsichtigen Seite (Maximum, ODER, UND).
- **v33.59** Spanisch war App-Sprache, die Notfall-Erkennung kannte kein
  spanisches Wort; die erste Reparatur machte dafuer italienische Pflegefragen
  zum Notfall („come“). Regel: ein neues Vokabular gegen die harmlosen Saetze
  der ANDEREN Sprachen messen.
- **v33.59** `contrast_check`, `touch_check`, `perf_check` hatten einen eigenen
  Seed und massen eine abgemeldete App; mit Sitzung und Daten kamen zehn
  Stellen unter AA zum Vorschein. Regel: erst die Sitzung, dann ein Exit-Code.
- **v33.59** `plant-doctor-diagnose` las live vier Spalten, die es nicht gibt —
  der Kontext war still leer. Regel: jede Spalte einer Edge-Function gegen
  die Live-Spalten (`edge_check` 60_spalten), und EINE Liste, was ausgeliefert
  wird (`supabase/functions/AUSLIEFERUNG.json`).
- **v33.59 (Gesamtpruefung)** Das Abmelden leerte den Speicher, nicht die
  Variablen: `gardens`, `plantings`, `deadPlants` und sieben Spiegel (`favs`,
  `myVotes`, `socialUserName` …) trugen weiter die Daten von A. Ein Render-Weg
  beim Abmelden speicherte die Gaerten von A zurueck und markierte sie als
  ungepusht — der Login-Abgleich des NAECHSTEN Kontos behielt sie dann. Regel:
  Abmelden heisst derselbe Stand wie nach einem Neuladen, Speicher UND
  Variable; `gsClearUserDataKeys` leert alles aus `GS_LISTEN_EINGANG`.
- **v33.59 (Gesamtpruefung)** Der 20er-Rueckfall von `writeLS` kuerzte still
  auch nur lokale Plaene, und der Deckel des Wartebereichs verdraengte
  Plaene ohne Meldung. Ein „geschrieben“ reicht nicht, auch der Inhalt muss
  stimmen. Der Fall dafuer braucht eine Quote, bei der VERKLEINERN gelingt —
  ein Fall, der jeden Schreibversuch scheitern laesst, sieht es nie.
- **v33.59 (Gesamtpruefung)** Die Edge-Attrappe kannte keine Fremdschluessel;
  der Webhook antwortete live auf jedes Abo-Ereignis eines geloeschten Kontos
  mit 500, die Attrappe nahm die Zeile an. Regel: eine Attrappe muss auch
  scheitern, wo das Original scheitert — jetzt `23503` aus `AUTH_FK`.
- **v33.59 (Gesamtpruefung)** Ein Fehlersatz, der eine Ursache nennt, darf
  keinen Ausweg nahelegen, den es nicht gibt („Wunsch kuerzer fassen“, „in
  einem Schritt“) — und die App kuerzt jeden Satz ueber 120 Zeichen
  (`_gsFehlerText`). Der Fall misst den Satz so, wie die App ihn ZEIGT.
- **v33.60** Das Pflanzentagebuch setzte den Titel eines Eintrags roh ins
  `innerHTML` und die Foto-Adresse roh ins `src` — beides kommt aus dem
  gesyncten Blob oder einem eingespielten Backup. Regel: eigene Daten, die
  gereist sind, sind Fremdtext (`escHtml`, `_gsSafeUrl`, `gsFotoAnsicht`).
- **v33.60** Im Menue stand unter „Premium freischalten" „TWINT · Karte ·
  IBAN". Welche Zahlungsarten erscheinen, entscheidet das Stripe-Dashboard.
  Regel: die App nennt nichts, was nur ein fremdes System weiss.
- **v33.60** Ein Zweig holte `main` nur am Anfang; zwoelf Stunden spaeter hatte
  ein anderer denselben Zahlungsweg unabhaengig neu geschrieben (neun Dateien
  mit Konflikt). Regel: `git fetch` und `node scripts/austausch.mjs holen` vor
  JEDER Scheibe, frueh pushen — und zwei Fassungen fuehrt EINE Sitzung zusammen,
  bis beide Pruefstaende gruen sind.
- **v33.60** Der neue Notfall-Eintrag der Menue-Suche kannte vier Sprachen —
  das Brett fuehrte seit dem Morgen den Befund „Spanisch ist die fuenfte".
  Regel: vor dem Bauen auf dem Brett nach der Klasse suchen, zu der das Neue
  gehoert.
- **19.11.2026 (Tor, Brett 89ee)** Ein Tor, das aus einem Erfolg einen Fehler macht,
  schiebt jeden Aufrufer in seinen `catch` — dort zeigte B danach Fehlerkarten zur
  Anfrage von A, und wer im Fehlerfall EINREIHTE, reihte die Arbeit von A für B ein.
  Regel: `catch` fragt zuerst `_gsPersonGewechselt(e)`; wer einreiht, fragt vorher.
- **19.11.2026 (Tor)** Das Tor sieht nur Antworten, nicht Anfragen, die erst NACH dem
  Wechsel losgehen: eine Schleife, die die uid je Runde neu liest, lud die Funde von A
  mit genauen Koordinaten unter dem Konto von B hoch. Regel: uid EINMAL merken, vor
  jeder Runde fragen.
- **19.11.2026 (Abmelden)** Ein Satz beim Abmelden als Toast war nie sichtbar: der
  Anmeldebildschirm liegt darüber. Regel: was beim Abmelden gesagt werden muss, steht
  im Meldefeld des Anmeldebildschirms (`_gsAbmeldenSagen`).
- **19.11.2026 (Prüfstand)** Ein Fall, dessen Grün davon abhing, dass NICHTS geschah
  (der Deckel-Teil in 98_schluss_b: „0 ≤ 20“, weil gar nicht geparkt wurde), bleibt
  grün, wenn die Regel umgestellt wird. Wer eine Regel ändert, sucht diese Fälle.
- **24.11.2026 (Abgleich)** Wer eine Liste von „lokal gewinnt ganz“ auf „je Eintrag
  zusammenführen“ umstellt, holt ohne Löschmarke alles zurück, was offline gelöscht
  wurde — die Reparatur gegen Datenverlust wurde zur Wiederauferstehung (`sync_check`
  H10). Regel: jede Zusammenführung je Eintrag braucht eine Antwort auf „wie überlebt
  ein Löschen?“ (`_gsLoeschmarke`, `GS_GELOESCHT_LISTEN`).
- **24.11.2026 (Speicher)** Eine Liste mit zwei Schreibern hat keine „Reihenfolge“:
  einer setzt vorn an, einer hängt hinten an — ein Deckel mit „Anfang behalten“ oder
  „Ende behalten“ wirft die NEUESTEN Einträge des anderen hinaus (`kalender_check`
  „Pflegeverlauf · der Deckel“). Gedeckelt wird nach Zeit.
- **24.11.2026 (Speicher)** Eine Warteschlange, die nach N Anläufen aufgibt, ist ein
  Löschweg. Wer etwas dorthin verlegt, liest zuerst das Aufgeben — und zählt ein
  Funkloch nicht als Anlauf (`offline_check` 9b; gefunden von der Gegenprüfung, nicht
  vom Fall: der mass den Erfolg, nicht das Scheitern).
- **24.11.2026 (Abgleich)** Eine Sperre „erst lesen, dann schreiben“ hilft nichts,
  wenn beim Lesen nichts zusammengeführt wird: der Verlust wandert nur hinter das
  Lesen (`sync_check` H11). Und ein Ersatzwert ist kein Messwert: xp 0 aus dem
  ungelesenen Profil galt als Cloud-Stand, die lokale XP wurde doppelt gebucht (H12).
- **08.12.2026 (Artenliste)** Ein Zwischenspeicher, der nur die LAENGE der Liste fragt,
  sieht einen Wechsel bei gleicher Laenge nicht: nimmt der Lader beim Kontowechsel vier
  eigene Arten heraus und legt vier andere hinein, zeigen Suche, Zaehler und Linas Namen
  die Arten des vorigen Kontos. `_gsArtenListeNeu` leert jeden davon; `scan_check` S2-11
  sucht sie im Quelltext und fand einen, den das Lesen uebersehen hatte (`_gsSchutzIndex`).
- **08.12.2026 (Artenliste)** Ein Lader, der bei jedem Lauf alles Eigene herausnimmt und
  aus dem Speicher neu liest, verliert, was NICHT gespeichert werden konnte — der Satz
  „steht bis zum Neuladen in der Liste" waere beim naechsten Scan falsch geworden. Was nur
  im Arbeitsspeicher liegt, braucht eine eigene Liste, die der Lader mitliest
  (`_gsEigeneArtMerken`, `scan_check` S2-8).
- **08.12.2026 (Artenliste)** Was in der Liste STEHT, ist nicht unbedingt ein EINTRAG der
  Liste. Bei 95 % legt `gsSaveConfirmedScan` die Art eine Zeile vor dem Speichern des Scans
  hinein, und der Abgleich fand sie als Treffer: kein Art-Vorschlag, „in DB“ im Verlauf, ein
  Foto-Beitrag zu einer Kennung, die der Server nicht kennt. Wer etwas in die Liste legt, das
  keine Angabe der Liste ist, sucht jeden Leser, der „steht drin“ als „ist belegt“ liest
  (`_gsListenEintrag`, `scan_check` S2-13).
- **08.12.2026 (Pruefstand)** `currentFilter = 'all'` ist eine KATEGORIE — „alle“ ist `''`.
  Ein Filter-Fall mit `'all'` mass nichts (`_gsPassCat` gab fuer jede Art false) und war gruen;
  gefunden, weil die Gegenprobe gruen blieb. Wer „der Filter nimmt X nicht“ prueft, prueft im
  selben Fall „der Filter nimmt Y“.
- **08.12.2026 (Wikipedia, S1, v33.100)** Ein zweiter Speicher fuer dieselbe Antwort neben dem ersten
  gibt nach dem Leeren des ersten eine ALTE Auskunft weiter. Die erste Fassung merkte den
  Kurztext in `_wInfo`, das Bild weiter in `_wCache`; die Bild-Faelle leeren `_wCache` und
  stellen danach eine andere Antwort. Die Auskunft liegt jetzt in `_wMeta[lat].info` und gilt
  nur, solange `_wCache[lat]` steht (`scan_check` S1-5, Gegenprobe G10). Gefunden beim Lesen
  der bestehenden Faelle — wer einen Zwischenspeicher teilt, sucht zuerst, wer ihn leert.
- **08.12.2026 (Artenliste, S1, v33.100)** Ein KI-Steckbrief „aus dem Wissen des Modells“ ist keine
  Angabe der Art, auch wenn er wie eine aussieht: er stand in Detail, Volltextsuche und
  „Heilpflanzen“. Gespeichert wird, was der Scan BELEGT (`_gsBelegAusScan`); was eine KI
  schrieb, steht in `ki_alt` und nur zugeklappt da (`scan_check` S1-1, S1-3).
- **08.12.2026 (Lesefunde zu S1, v33.100)** Ein Praefix ist keine Entwarnung, und eine Zaehlung
  ist keine Abwesenheit. `_gsEigeneArt` klappte jede Warnung zu, die mit „Kein…“ beginnt
  („Keinesfalls essen — tödlich giftig“); jetzt nur die EXAKTE Liste `gsWarnungLeer`. Und
  „keine davon als giftig geführt“ stimmte fuer 18 Gattungen nicht, weil `gsIstGiftig` erst ab
  Stufe 2 zaehlt — der Satz nennt Stufe 1, sonst nur die Zahl. Der Fall dazu rechnet mit einem
  EIGENEN Mass (Stufe ab 1 oder toxic) ueber jede Gattung; der alte prüfte nur Allium, also nur
  den Ja-Zweig (`scan_check` S1-3, S1-4).
- **08.12.2026 (Scanner ↔ Lina, Scheibe A)** Ein gespeicherter Bezug ist nicht der wirksame.
  `window._gsLinaScan` bleibt nach dem Schliessen liegen; er gilt nur ueber `_gsLinaScanBezug()`
  (dieselbe Person, dasselbe Gespraech). Der erste Fall las das Feld und war rot, ohne dass die
  App etwas falsch machte — wer einen Zustand mit Gueltigkeit prueft, fragt den Leser, nicht
  den Speicher (`scan_check` SL4).
- **08.12.2026 (Scanner ↔ Lina, Scheibe A)** Wer ein Fenster oeffnet und danach auf ein Feld
  darin WARTET, fragt danach noch einmal, wer angemeldet ist: oeffnet die naechste Person Lina
  innerhalb der Wartezeit, ist das gefundene Feld IHRES (`gsScanZuLina`, `scan_check` SL5). Die
  Zeile stand im Code, aber kein Fall mass sie — gefunden beim Lesen der eigenen Warteschleife.
- **08.12.2026 (Lese-Pruefung #384)** Eine Art MEHR im Treffer kann eine Warnung WEGNEHMEN. Der
  Ort-Rueckfall der Gift-Gegenprobe gilt nur, wenn die Frage keine Art nennt (`treffer.zahl`); mit der
  gescannten Art im Treffer fiel er weg, und „Kann ich die Beeren im Hinterhof essen?“ (Eibe im
  Hinterhof) blieb nach „🌿 Lina fragen“ still. Was nur hinzufuegen soll, laeuft als zweiter Durchgang
  NACH der Basis, nie als erweiterter erster (`_gsLinaScanBezugWarnung`, `scan_check` SL15).
- **08.12.2026 (Lese-Pruefung #384)** Ein Sieb fuer die Artenliste ist keines fuer Fremdtext.
  `_gsWarnungEcht` verwirft die Praefix-Entwarnungen der LISTE („Keine bekannten Risiken“) und warf
  damit auch „Kein Verzehr! Toedlich giftig.“ der KI weg. Fuer Text aus fremder Hand gilt nur
  `gsWarnungLeer`, die exakte Entwarnung (`scan_check` SL16).
- **08.12.2026 (Lese-Pruefung #384)** Ein Deckel, der den Kopf mitzaehlt, schrumpft, wenn der Kopf
  waechst. Der Kopf der SCAN-Zeile wurde um 60 Zeichen laenger (F7), und der letzte Hinweis der
  Pruefung fiel weg — gefunden hat es ein ALTER Fall (SL2), nicht der neue. Wer festen Text vor eine
  gedeckelte Zeile setzt, hebt den Deckel um genau diese Laenge (`GS_LINA_SCAN_MAX` 900 → 960).
- **08.12.2026 (Lese-Pruefung #384)** Eine Nachricht aus einem geladenen Gespraech hat keine Zeit.
  „Die Frage davor“ war die vorletzte im Verlauf — nach dem Laden eine von gestern („Wie ernte ich
  Brennnessel?“), und sie hielt die Warnung zum Scan von eben still. Jetzt traegt jede gesendete
  Frage `zeit`, und es zaehlt nur eine nach dem Scan (`scan_check` SL17; dass eine Frage NACH dem
  Scan weiter zaehlt, misst SL12 — SL17 allein blieb ohne den Stempel gruen).
- **09.12.2026 (A0b, v33.107, Runde 2 zu #384)** Eine Reparatur an EINER Anzeige laesst die zweite Anzeige
  derselben Angabe zurueck. B2 machte den Scan-Chat ehrlich; Linas SCAN-Zeile rechnete daneben
  selbst und sagte bei 5 von 6 Warnformen der KI etwas anderes — bei Stufe 0 nichts, und aus
  „giftig“ ohne Stufe wurde „Giftstufe 3 von 5“, eine Zahl, die die KI nie nannte. Gemessen wird, ob
  BEIDE dasselbe sagen, und gerechnet wird an EINER Stelle (`_gsScanKiWarnung`, `scan_check` SL21).
- **09.12.2026 (A0b)** Ein Satz, der „nie“ verspricht, braucht eine Liste, die es haelt. „Nie ihre
  Entwarnung“ stand in Doku und Release-Text, geprueft war nur die exakte Entwarnung: „Harmlos.“,
  „Keine Verwechslungsgefahr“, „Sans danger“ gingen als „Hinweis laut KI“ mit (0 von 27 erkannt).
  Jetzt eine geschlossene Liste ganzer Texte in fuenf Sprachen (`_gsScanKiEntwarnung`) — und was sie
  nicht kennt (eine Entwarnung in einem ganzen Satz), sagt die Doku, statt es zu verneinen (SL24).
- **09.12.2026 (A0b)** Ein Wert, dem eine Regel Bedeutung gibt, muss jeden Weg durch den Speicher
  ueberleben. `zeit` sagt „nach dem Scan gefragt“ — der Spiegel liess sie weg, die Cloud kennt sie
  nicht, und nach dem Neuladen warnte A1b bei einer Frage, die schon eine Art genannt hatte. Der
  Spiegel traegt sie jetzt, die Cloud uebernimmt sie vom Ende her, nur fuer dieselbe Gespraechs-Id
  (`_gsLinaZeitAusSpiegel`, SL25) — und „unveraendert?“ vergleicht nur Rolle und Text.
- **09.12.2026 (A0b)** Ein vorbelegter Satz ist fuer die Gegenprobe Teil der Frage. „Ich habe
  gerade Baerlauch gescannt.“ nennt eine Art und schaltete damit den Ort-Rueckfall ab — dieselbe
  Falle wie die Art im Treffer (B1), eine Ebene weiter vorn. Ein dritter Durchgang prueft die Frage
  ohne den Satz und fuegt nur hinzu (`bezug.anfang`, SL26).
- **09.12.2026 (A0c, v33.108, Lese-Pruefung #385)** Eine strengere Lese-Regel ist ein Rueckschritt, wenn sie
  stiller macht als die Anzeige daneben. A0b nahm die Stufe der KI nur als EINE Ziffer 0–5; bei 9, „7“,
  5.5 oder `true` schwiegen Lina und Scan-Chat, waehrend die Karte (`toxInfo`: `Number()`, gerundet,
  geklemmt) „Toedlich giftig“ zeigte. Ein fremder Wert wird mit der Regel der Anzeige gelesen, die die
  Person sieht, und was keine Zahl ist, aber „giftig“ sagt, bleibt „giftig“ — nie still (`_gsScanKiStufe`, SL27).
- **09.12.2026 (A0c)** Ein Feld, das die App selbst liest, darf nie aus dem JSON der KI kommen. Das
  geparste Ergebnis ging unveraendert weiter: `quelle:'artenliste'` schaltete SCAN-Zeile und A1b ab,
  ein `_gegenprobe` mit „bestaetigt“ sparte den zweiten Blick, `_userPicked` schrieb „Von dir gewaehlt“
  auf die Karte. Direkt nach dem Parsen faellt jedes solche Feld weg (`_gsScanKiSteuerfelderWeg`, SL30).
- **09.12.2026 (A0c)** Eine Zaehlung, die mit der Liste gebaut wurde, misst die Liste. A0b schrieb
  „27 von 27 erkannt“ — die 27 waren die Texte, aus denen die Liste entstand. Gegen unabhaengig
  formulierte Entwarnungen erkennt sie 3 von 86 (Lese-Pruefung #385). Wer eine Erkennung misst,
  nimmt Saetze, die NICHT beim Bau der Liste dabei waren — sonst bleibt nur „geschlossene Liste“ als Aussage.
- **09.12.2026 (A0c)** Eine Faltung an der Engstelle macht die an der Aufrufstelle gleichwertig.
  `_gsLinaKurz` faltet jetzt selbst; die Gegenprobe „Hinweis ohne `_gsScanKiText`“ blieb deshalb gruen,
  erst ohne beide wird sie rot. Wer eine Schutzschicht verdoppelt, nimmt in der Gegenprobe beide
  weg — und sagt, welche Gegenprobe gleichwertig ist (SL29).
- **09.12.2026 (K-STUFE, v33.108)** Eine fehlende Zahl ist keine 0. `toxInfo(r.toxicity||0)` machte aus einer Stufe,
  die die KI nicht nannte, „✅ Ungiftig“ — bei allen 553 giftigen Arten der Liste —, und die Pruefung daneben
  korrigierte nur eine endliche Zahl. Wer einen fremden Wert liest, trennt drei Faelle: eine Zahl, „giftig“ ohne
  Zahl, keine Angabe; nur die erste ist eine Stufe (`_gsScanKarteTox`, SL32). Und auf DERSELBEN Karte las der
  Fakten-Chip denselben Wert roh („true/5“) — gefunden erst bei der Suche nach Geschwistern, kein Fall sah ihn.
  Ebenso die zwei Kaesten („Toxizitaet 9/5“ neben „Toedlich giftig“) und der Reparaturweg einer abgeschnittenen
  Antwort, der eine fehlende Stufe als 0 schrieb — erst die Suche nach JEDEM `toxicity` fand sie (SL33).
- **13.12.2026 (v33.109, K-STUFE 2 und LR-1)** Wer einen fremden Wert WEITERGIBT, legt ihn in der Form ab, in der die Anzeige ihn
  liest. Verlauf, Cloud, eigene Art und Vorschlag nahmen die Stufe der KI roh: `true` wurde 1 („Leicht giftig“), „giftig“ ohne Stufe
  wurde 0 und verschwand, 9 blieb 9 — eine Anzeige, die selbst richtig liest, zeigt dann trotzdem das Falsche, weil es schon
  gespeichert ist. EINE Form fuer alles Weitergeben (`_gsScanKiAngabe`); wo die Ablage keine Spalte dafuer hat (`user_scans`), bleibt
  das Merkmal auf dem Geraet (SL35, SL36). Und ein Wert, den eine Pruefung ERSETZT, ist danach keine Angabe der Quelle mehr: das
  Pruefwerk setzte die Stufe der Liste in r.toxicity ein, Lina las sie als Stufe der KI, und ein „giftig“ der KI ging bei Stufe 1–2
  verloren (LR-1). Wer einen Wert ersetzt, merkt sich, was die Quelle sagte (`_tox_ki_giftig`), und gibt den Lesern EINE Lesart.
  Ein Vergleich zweier Angaben braucht fuer JEDE Richtung einen Satz: „stimmt mit unserer Artenliste ueberein“ stand auch da, wenn
  die KI hoeher einstufte, und „es gilt die unserer Artenliste (0 von 5)“ unter „Giftig laut KI“. Gefunden haben es der Fall ueber
  ALLE Anzeigen und eine Lese-Pruefung; eine Community-Art (Stufe null) fand erst das Nachpruefen einer eigenen Behauptung („jeder
  Eintrag traegt eine Stufe“ stimmt nur fuer die gepflegten).
- **16.12.2026 (A2a, v33.110)** Was eine Warnung vorsichtig macht, macht eine Anzeige falsch. `_gsArtenTreffer` zieht zu
  einem Namen die Familie und deklinierte Teilnamen mit — fuer die Gift-Gegenprobe richtig, fuer eine Karte „in dieser Antwort
  genannt“ nicht: „Efeu“ ergab eine Karte „Efeu-Geranie“ (sogar unter „darunter giftig“), „Knoblauch“ eine „Knoblauch-Sauerklee“,
  „den Gruenen Knollenblaetterpilz“ zwei andere Knollenblaetterpilze. Eine Karte zaehlt nur den ganzen Namen oder das Binomen, und
  ein Name in einem laengeren gehoert dem laengeren („Petersilie“ in „Hunds-Petersilie“). Wer eine Rechnung fuer einen zweiten
  Zweck nimmt, fragt, welcher ihrer Rueckfaelle fuer DIESEN Zweck eine Behauptung waere (SL37).
- **16.12.2026 (A2a), geloest 22.12.2026 (v33.126)** Ein Fenster, das schon einmal offen war, behielt seine Ebene (4001) und lag beim
  naechsten Oeffnen UNTER dem, das darueber stand — `.open` stimmt, zu sehen ist es nicht. Seit v33.126 holt EINE Regel jedes
  Fenster beim Oeffnen nach vorn (`_gsNachVorn`: openModal, `gsRegisterOverlay`, Beobachter fuer die Vollbilder). Kein eigener
  z-index mehr je Fenster. Gemessen wird mit `document.elementFromPoint` (android_check „Fenster-Ordnung“, SL37 (f)).
- **22.12.2026 (v33.126)** `closeModal` blendet 200 ms aus (`gs-closing`). Wer dasselbe Fenster vorher wieder oeffnete („Aehnliche
  Arten“: 100 ms), liess die Klasse stehen: offen, Deckkraft 0, und es fing jeden Tipp ab. `.open` und `display` sahen richtig aus.
- **16.12.2026 (A2a)** Eine Gegenprobe kann ein FRUEHERER Teil desselben Falls gruen machen. „Abmelden raeumt den
  Zwischenspeicher nicht“ blieb gruen: eine eigene Art aus Teil (c) stand noch in der Liste, das Abmelden baute die Liste neu und
  leerte den Speicher ueber `_gsArtenListeNeu` mit. Erst als (c) hinter sich aufraeumte, war sie rot. Ebenso „Stufe des Eintrags
  statt der Art“: bei den gewaehlten Arten waren beide gleich — erst die Christrose (Eintrag 3, Art 5) trennt sie.
- **16.12.2026 (A2a, Pruefung von #388)** `_gsLinaNorm` macht aus einem Bindestrich ein Leerzeichen — danach ist ein TEIL eines
  Bindestrich-Worts ein ganzer Name: „Rose“ in „Christ-Rose“, „Kerbel“ in „Wiesen-Kerbel“. Die Liste fuehrt beide Arten
  zusammengeschrieben (Christrose 5), und die Karte sagte „Rose ✅ Ungiftig“ — 38 von 43 solchen Schreibweisen. Mein Fall kannte nur
  Bindestrich-Namen, die die Liste MIT Bindestrich fuehrt (Hunds-Petersilie); gefunden hat es die Pruefung des Koordinators. Wer
  normierten Text durchsucht, fragt, welche Grenze die Normierung verwischt, und rechnet sie mit (`_gsLinaBindestriche`). Und wer
  zwei Regeln hintereinander baut (Rang, dann Gleichstand), braucht Testdaten, in denen sie verschieden waehlen — sonst bleibt die
  Gegenprobe gruen (die Stufe der ART hoeher als die des Eintrags trennt sie).
- **16.12.2026 (K1-Rest, v33.111)** Wer mehr „leere“ Namen erkennt, nimmt mehr Ergebnissen etwas weg — darum zuerst den Weg
  bauen, auf dem ein Ergebnis ohne Namen seine Moeglichkeiten behaelt, dann die Erkennung erweitern (Brett 7588). Und „leer“ heisst
  GANZ leer: die erste Fassung nahm einen Namen als leer, sobald IRGENDWO ein Unsicherheitswort stand — „Knollenblaetterpilz
  (unbestimmt)“ waere aus der Pruefung gefallen. Jetzt besteht ein leerer Name nur aus Unsicherheits-, Gattungs- und Fuellwoertern,
  gemessen in beiden Richtungen (42 leere Formen, 19 echte Namen, alle 6'759 Namen der Artenliste). Gefunden beim Schreiben der
  Gegenrichtung, nicht im ersten Lauf (SL39).
- **16.12.2026 (K1-Rest)** Eine Namenssuche mit Rueckfall sucht auch dort, wo es nichts zu finden gibt: `gsMatchScanToDb('Kraut')`
  ergab den Waldmeister, `'Strauch'` die Heidelbeere — und damit deren Verwechslungen fuer einen Scan, der keine Art nennt. Wer
  einen leeren Namen haben kann, fragt zuerst, ob er leer ist (SL39 (a)).
- **17.12.2026 (K1-Rest, Rest der Pruefung von c206b70)** Der Fix fuer den Bindestrich kannte nur Bindestriche — „Wiesen–Kerbel“
  (Halbgeviertstrich ohne Leerzeichen) und ein weiches Trennzeichen gaben weiter „Kerbel ✅ Ungiftig“. Wer eine Klasse repariert,
  sucht ihre Geschwister: jedes Zeichen, das die Normierung zu einem Leerzeichen macht und das ein Leser nicht als Wortgrenze liest.
  Und umgekehrt fragt er je Zeichen, was es meint — ein Geviertstrich ohne Leerzeichen trennt im Englischen zwei Satzteile
  („Yew—every part is toxic“) und bleibt deshalb eine Grenze (SL37 (n)).
- **17.12.2026 (K1-Rest, Vorgabe des Koordinators)** Die erste Fassung nannte in der Zeile ueber einer Warnung die
  Moeglichkeiten mit dem Namen der KI — „Maiglöckchen (essbar, Stufe 0)“ stand dann in einer Zeile der App, die eine Warnung
  einleitet. Ein Name aus der Antwort der KI ist Text der KI, auch ohne Marken; was die App selbst sagt, nimmt den Namen aus der
  Liste (`_gsScanLinaListe`). Und der Fall dafuer braucht einen Namen der KI, der vom Namen der Liste ABWEICHT: mit
  „Maiglöckchen“ gegen „Maiglöckchen“ war die alte Fassung gruen (SL39 (b) blieb es mit beiden, erst (j) trennt sie).
- **18.12.2026 (Pruefung zu #389)** Ein Wortschnitt an einem Zeichenbereich (`[a-zà-ÿß0-9]`) laesst von einem Namen in
  einer anderen Schrift kein Wort uebrig: „Зверобой“ und „蒲公英“ galten nach K1-Rest als leer, und ein Scan mit Name UND
  Latein in dieser Schrift bekam keinen Bezug. Woerter ueber `\p{L}\p{N}`; leer heisst: kein einziger Buchstabe, oder jedes
  Wort steht in der Menge (SL39 (a)). Wer eine Wortliste baut, misst sie auch an einem Wort, das sie nicht schreiben kann.
- **18.12.2026 (A3, v33.112)** Ein lesendes Werkzeug, das nicht in `GS_LINA_LESE_TOOLS` steht, laeuft am Ende von `gsLinaSend`
  VON SELBST (`gsLinaDispatch(_linaAct)`): `open_scanner` ausserhalb der Liste haette den Scanner ohne Tipp geoeffnet, mit
  Kamera. Die Liste ist die Sperre — die Gegenprobe „nicht in der Liste“ zeigt genau das (SL40 (a), (b)).
- **18.12.2026 (A3)** „Lina ist zu“ misst man am Fenster, nicht am Eingabefeld: `closeModal` laesst `#gs-lina-input` im DOM,
  offen heisst `#gs-nl-modal.open`. Der erste Fall meldete nach dem Tipp „Lina noch offen“ — die Sache stimmte, der Fall
  nicht. Und wer die Kamera zaehlt (`getUserMedia`), wartet zuerst die Zeitgeber eines frueheren Scans ab: `switchTab('scanner')`
  startet sie nach 200 ms, `showCameraPermDialog` nach weiteren 900 ms — ein Scan kurz davor zaehlte in den naechsten Teil
  hinein (SL40 (k3)).
- **22.12.2026 (v33.115, Gift-Fix, Brett 5609)** Wer eine Angabe ERSETZT, bevor die Pruefung sie sieht, macht die Pruefung
  blind. `_gsScanNeueArt` setzte bei einer gewaehlten Alternative die Stufe der Liste ein; das Pruefwerk verglich danach die Liste
  mit sich selbst und sagte „stimmt ueberein“ — Baerlauch, den die KI mit 4 einstufte, hiess „Ungiftig · Essbar Ja“. K-STUFE 2
  hatte die Liste dort ausdruecklich gelten lassen, und sein Fall mass nur Arten AUSSERHALB der Liste (SL35), wo die Frage nie
  entsteht. Jetzt traegt die Wahl die Angabe der KI wie ein direkter Scan, und EINE Rechnung (S2) haelt sie gegen die Liste. Zwei
  Nachbarn derselben Klasse kamen beim Messen dazu: der Verlauf zeigte fuer eine Art der Liste nur deren Stufe (auch nach einem
  direkten Scan mit KI 4), und der Weg zurueck zur ersten Antwort nahm die vom Pruefwerk berichtigte Stufe als Angabe der KI
  (`_tox_korrigiert.von`). Und zwei aeltere Faelle (H1, H3d) wurden rot, weil sie zu Recht die Stufe der GEWAEHLTEN Art im
  Verlauf verlangen: wer aendert, woher ein Wert kommt, sucht die Leser, die das alte Ergebnis als Vertrag nahmen (SL41).
  Und ein Wert, den die App EINSETZT, braucht eine Form, die kein Leser als Angabe der KI nimmt: die erste Fassung setzte neben
  einem „giftig“ der KI `edible = false` — `_gsScanKiWarnung` las das als „nicht essbar“ der KI, und Scan-Chat und Lina gaben
  „KI-Scan: Giftstufe 4/5, nicht essbar“ weiter, wo die KI „essbar“ gesagt hatte. Jetzt bleibt die Essbarkeit offen (null), auf
  der Wahl wie im direkten Scan (Brett fcff957a, SL42: KI 1/3/4 mit „essbar“, vorher „✅ Essbar Ja“ neben „Stark giftig“), und
  auch ohne Eintrag der Liste (Brett 53ff7620: dort stand „❔ Essbar · nicht geprüft“ daneben).
- **21.12.2026 (Nachlese zu Scheibe 5, v33.119)** Eine allgemeine Regel mit `!important` schlaegt ein Inline-Weiss:
  `input{color:var(--text)!important}` machte getippten Text auf dem dunkelgruenen Anmeldebildschirm im hellen Modus fast
  schwarz (1,5–1,9:1). Gesehen hat es kein Pruefstand, weil alle ANGEMELDET messen — `contrast_check` Durchgang 4 misst jetzt
  ohne Sitzung (`OHNE_SITZUNG` in `_seed.js`, eigener Kontext, damit der Rest des Laufs angemeldet bleibt) und liest die
  Farbe getippter Zeichen und Platzhalter aus dem FELD: ein Eingabewert ist kein Textknoten.
- **21.12.2026 (v33.119)** Eine Option in einem Waehler, die der Normalisierer nicht kennt, wird still zu seiner Vorgabe:
  „Tasse“ stand in `#harvest-unit`, `gsErnteUnitDb` machte kg daraus. Jede Option bildet auf sich selbst ab (`robust_check`
  „Ernte-Einheit“); der Bestand wird nicht umgeschrieben, sondern mit seinem Wert gezeigt (`gsErnteUnitBekannt`). Grenze, gefunden von der
  Lese-Pruefung: ein abgeglichener Eintrag steht laengst als kg da (der Hinweg schickte kg) — eine Notiz verspricht nur, was auch
  fuer den Bestand stimmt.
- **21.12.2026 (v33.119)** Der Name einer Ernte hat EINEN Leser: `_gsErnteName(e)`. Die Fruchtfolge las `name/crop/plant`,
  die Formulare schreiben `pflanze` — der Planer kannte keine von Hand eingetragene Ernte (`planer_check` R5).
- **21.12.2026 (v33.119)** Eine Release-Notiz ist eine Zusage: v33.104 sagte „kommt wie bisher an“, fuer Ernten und Scans
  vom anderen Geraet stimmte das nicht mehr. Berichtigt wird die alte Notiz UND in der neuen gesagt (`sync_check` bindet den Text).
- **23.12.2026 (v33.140)** Ein Pruefstand mit eigenen Saetzen misst das eigene Vokabular: N1 war gruen, und 224 von 390 fremden
  Notfall-Saetzen brachten keine Nummer. Umgekehrt fanden 450 fremde harmlose Saetze EINEN neuen Fehlalarm, 210 selbst gebaute Fallen hundert.
  Regel: Treffer misst man mit fremden Saetzen (erst zaehlen, dann lesen), Fehlalarme mit Fallen zu jedem Wort der Regel, in jeder Sprache.
- **23.12.2026 (v33.140)** Teilwoerter luegen: „treiben“ enthaelt „reib“, „garden“ enthaelt „arde“, „interesting“ „sting“, „Buchstaben“ „Buchs“,
  „Kübel“ „übel“. Und `[a-z]*` vor einem Suchwort macht aus einem 20'000 Zeichen langen Wort 180 ms Rechenzeit — ein Muster ohne Anker braucht es nie.
- **23.12.2026 (v33.142)** Ein Vorgabewert sieht aus wie eine Messung: die 0 der Buch-Einlese hiess auf der Artenseite „noch nicht
  geprueft“, daneben in der Trefferliste „✅“, bei Lina „alle nicht giftig“ und im Quiz „Nicht giftig ✅“ als richtige Antwort. Wer einen Zustand
  „weiss niemand“ einfuehrt, sucht ALLE Leser des Felds — und stellt die Frage an einer Stelle (`_gsToxOffen`), nicht in jeder Anzeige.
- **23.12.2026 (v33.142)** Ein strengeres Sieb kann etwas wegwerfen, das jemand sich erarbeitet hat: mit ungeprueften Arten aus dem Quiz
  loeschte „Ueben“ beim naechsten Laden auch die Karten zu Name und Latein (`gsTrainingLaden` raeumt, was `_gsQuizArt` nicht kennt).
  Jetzt gehen nur die zwei Fragen, deren Antwort niemand kannte. Wer ein Praedikat verschaerft, sucht zuerst, wer damit LOESCHT.
- **24.12.2026 (v33.161)** Eine Korrektur, die an einer Angabe haengt, wirkt nur dort, wo jemand die Angabe geprueft hat. v31.89 nahm „Junge Blaetter,
  Blueten oder Samen je nach Art verwendbar“ von den Arten mit Giftstufe ab 2. Bei 1'383 Eintraegen hatte niemand die Stufe geprueft: dort blieb der
  Satz stehen, auch bei Tabak und Gelber Narzisse. Regel: ein Satz, der wortgleich auf ueber tausend Eintraegen steht, sagt ueber keinen etwas. Er geht
  ueberall, nicht nur dort, wo eine zweite Angabe ihm widerspricht.
- **24.12.2026 (v33.161)** „Ein zweiter Ladeweg ruft JEDE Aufbereitung des ersten“ steht seit v33.48 da, und er rief eine von zweien: die andere war eine
  Funktion ohne Namen im Kopf der Seite. Kam die Liste im zweiten Versuch, stand auf Eisenhut „verwendbar“. Wer die Regel anwendet, ZAEHLT die Aufbereitungen.
- **24.12.2026 (v33.164)** „2 Änderungen sind seit über 24 Stunden nicht gesichert“ stand vier Sekunden nach dem ersten Start bei jedem neuen Konto und bei jedem, der nach
  mehr als einem Tag wiederkam. Gerechnet war das Alter der letzten Uebertragung, gesagt das Alter der Aenderung; „noch nie“ galt als sehr lange. Regel: ein Satz mit einer
  Zeitangabe rechnet mit genau der Zeit, die er nennt, und zaehlt nur, was wirklich so alt ist.
- **24.12.2026 (v33.164)** In jedem Pruefstand antwortet kein Server. Eine Warnung, die nur dort zu Recht steht, sieht auf jedem Bildschirmfoto aus wie die Umgebung. Wer eine
  Warnung prueft, braucht einen Start gegen einen Server, der Ja sagt, und einen gegen einen, der Nein sagt.
- **24.12.2026 (v33.165)** Nach einem Galeriefoto vom April rechnete jedes Kamerafoto derselben Sitzung mit April und mit dem Ort des Galeriefotos: `gsScanDatei` setzte `_gsScanExif`,
  niemand nahm es zurueck. Bei Baerlauch im Dezember stand „Passt zur Jahreszeit“ statt „Ausserhalb der Saison ist eine Verwechslung wahrscheinlicher“. Regel: Was zu EINEM Foto
  gehoert, reist mit dem Foto (Parameter); und ein Fall, der einen Zustand selbst aufraeumt, sieht nie, dass die App es nicht tut.
- **24.12.2026 (v33.165)** Der Hinweis „Standort nicht ermittelt“ hing mit z-index 5000 an `<body>`: im Scanner ueber Ausloeser und Galerie, bei Lina ueber dem Eingabefeld. `android_check`
  fuehrte ihn als „Leiste am Rand, deckt nichts zu“. Regel: Was zu EINEM Bildschirm gehoert, wohnt in diesem Bildschirm; und „deckt nichts zu“ ist eine Messung (`elementFromPoint`
  ueber die Knoepfe darunter), keine Beschreibung.
- **24.12.2026 (v33.165)** Die App fragte in den ersten vier Sekunden viermal nach dem Standort, dreimal davon hinter dem Startbild, auch auf dem Anmeldebildschirm und beim Start im
  Scanner. Ein „Blockieren“ dort gilt fuer immer. Regel: eine Berechtigung wird erst gefragt, wenn die Person sieht, wofuer, und der Knopf danach fuehrt an einen Ort, an dem es
  auch ohne sie weitergeht. Und: „der Bildschirm ist aktiv“ heisst nicht „die Person sieht ihn“ (`_gsStartseiteZuSehen`: Startbild, Anmeldung, Tour).
- **24.12.2026 (v33.166)** Nach „Zweites Foto“ ging das alte Foto drei Minuten lang mit dem naechsten mit, auch nach einem Umweg ueber die Startseite und bei einer ganz anderen
  Pflanze. Gesagt hat das nur ein Hinweis von dreieinhalb Sekunden. Regel: Ein Zustand, der die NAECHSTE Handlung veraendert, steht auf dem Bildschirm, solange er gilt, und
  Anzeige und Wirkung lesen dieselbe Rechnung. Und wer eine Liste leert, zeichnet ihre Anzeige neu (die Vorschaubilder standen nach dem Abmelden noch da).
- **25.12.2026 (v33.169)** „Was ist das?“ bei Lina tat nichts, wenn noch ein Scan-Ergebnis offen lag: `switchTab` auf den Tab, der schon offen ist, kehrte um, bevor die Kamera startete.
  Regel: ein Knopf, der woanders hinfuehrt, wird aus JEDEM Zustand des Ziels gemessen, auch aus dem, in dem man schon dort ist.
- **25.12.2026 (v33.169)** Die Karten „Offline“ und „Tageslimit“ hatten keinen Knopf zur Kamera und blieben bis zum Neuladen stehen, auch nach einem Tabwechsel; „Zurueck“ auf „KI nicht erreichbar“
  fuehrte auf einen schwarzen Sucher. Regel: jede Karte, die ein Fenster fuellt, hat einen Weg hinaus, und der wird angetippt, nicht nur gezeigt.
- **25.12.2026 (v33.169)** „Kamera wird gestartet…“ stand 1,4 s ueber dem laufenden Bild: Nach `await v.play()` sind `loadeddata` und `playing` meist schon vorbei, und erst die Frist raeumte
  auf. Regel: wer auf ein Ereignis wartet, fragt zuerst, ob es schon war.
- **25.12.2026 (v33.169)** Die Ergebniskarte blendete jeden Abschnitt einzeln ab Deckkraft 0 ein, der achte nach 0,3 s: 100 ms leere Flaeche zwischen Analyse und Ergebnis. Regel: der Inhalt
  schiebt sich ein, er wird nie aus dem Unsichtbaren geholt; und dasselbe Foto steht vor und nach dem Wechsel an derselben Stelle.
- **25.12.2026 (v33.169)** Ein 12-Megapixel-Foto ging verkleinert an die KI, die Blattadern waren weg, und das verwackelte Bild fiel niemandem auf: verkleinert sieht es fast gleich aus wie ein
  scharfes. Regel: Schaerfe misst man in voller Aufloesung; und wer verkleinert schickt, schickt die Mitte in voller Schaerfe mit, als Ausschnitt BENANNT, sonst zaehlt sie als zweites Foto.
- **25.12.2026 (v33.169)** Rot hiess bei den Moeglichkeiten „wenig wahrscheinlich“ und in derselben Karte „giftig“. Regel: eine Farbe, die warnt, bedeutet auf demselben Bildschirm nichts anderes.
- **24.12.2026 (v33.169)** Linas Gespraech bekam auf 320×568 131 px (23 % des Bildschirms): Raender am Kasten UND im Inhalt, ein Kopf in fuenf Zeilen, und ein `position:absolute`-✕, dem
  der Kopf keinen Platz liess (ab 360 px lag es auf „＋ Neu“). Regel: ein Fenster, in dem man LIEST, wird am Anteil seines Inhalts gemessen, auf dem kleinsten Bildschirm zuerst; und wer
  ein absolut gesetztes Element im Rahmen hat, reserviert seinen Platz im Kopf.
- **25.12.2026 (v33.169)** Ein hochgeladenes Scan-Foto fand seinen Verlaufseintrag nur, wenn der der neueste war, gleich hiess und keine Minute alt war. Bei langsamem Netz oder nach einer Umbenennung
  lag das Foto oben, und niemand fand es wieder. Regel: was zwei Enden verbindet, traegt eine Kennung (`scan_id`), keine Aehnlichkeit.
- **25.12.2026 (v33.169)** Lehnte der Server die Zeile eines Scans ab, ging sie spaeter mit dem Foto des NEUESTEN Scans hinaus: Der Schreiber griff auf eine globale Variable zurueck. Regel: was in eine
  Warteschlange geht, nimmt alles mit, was es spaeter braucht; ein Rueckfall auf „das letzte“ ist eine Verwechslung, die auf ihr Datum wartet.
- **25.12.2026 (v33.169)** Der Verlauf hielt 24 Bilder und warf das aelteste weg, auch wenn es nur auf diesem Geraet lag, waehrend gesicherte blieben. Regel: gekuerzt wird zuerst, was es anderswo noch gibt;
  geht doch die einzige Kopie, sagt es die Anzeige.
- **25.12.2026 (v33.169)** Wikipedia leitet kleine Arten auf den Artikel der Gattung oder einer anderen Art um, und dessen Bild stand als Bild der Art da. Regel: ein Bild gilt nur, wenn der Titel der Antwort
  das Binomen ist, nur die Gattung gewechselt hat oder der erste Satz das Binomen vor seinem Verb nennt (`_gsWikiBildPasst`; ein Sammelartikel wie „Mushroom poisoning“ nennt die Art erst spaeter); sonst lieber keines.
- **25.12.2026 (v33.169)** Neben dem eigenen Foto liest sich „Ungiftig“ als Aussage ueber DIESEN Fund, auch wenn es die Liste ueber die Art sagt. Regel: was neben dem Foto der Person steht, warnt, nennt einen Vorbehalt oder schweigt.
- **25.12.2026 (v33.169)** Der erste Entwurf der Infokarte begann mit dem grossen Bild; jede Warnung waere um dessen Hoehe nach unten gerutscht. Regel: der Schmuck steht unter der Warnung, und „schoener“ wird an der
  Tiefe jeder Warnung gegen den alten Stand gemessen, bevor es jemand schoen findet.
- **25.12.2026 (v33.169)** Fuer „Aehnliche Arten“ genuegte dieselbe Kategorie: zur Birke stand die Walderdbeere, 44 % der Vorschlaege waren nicht verwandt (jeder fuenfte Eintrag gemessen). Regel: was „aehnlich“
  heisst, wird aus der Verwandtschaft gerechnet (Gattung, dann Familie), und wo die Liste keine Verwandten kennt, steht nichts.
- **25.12.2026 (v33.179)** Ein geloeschter Scan stand nach dem naechsten Abgleich wieder da, und sein Foto blieb abrufbar: Geraeumt wurde einer von fuenf Orten. Regel: wer loescht, zaehlt zuerst die Wege ZURUECK
  (Abgleich, laufendes Hochladen, Warteschlange, automatisches Backup) und hat fuer jeden einen Fall.
- **25.12.2026 (v33.179)** „Scan-Verlauf speichern“ aus galt nur fuer das Geraet: Zwei Scans ergaben trotzdem drei Zeilen, zwei Fotos und zwei Art-Vorschlaege in der Cloud, und der naechste Abgleich holte sie in den
  Verlauf. Regel: wer einen Schalter baut, sucht ALLE Schreiber dessen, was er verspricht (hier vier), nicht den ersten; gelesen wird er an einer Stelle (`_gsScanMerkenAus`).
- **25.12.2026 (v33.179)** Ein Scan und seine Zeile in der Cloud wurden an Name und gerundeter Minute wiedererkannt: Fiel die Minute dazwischen, stand er doppelt da, und zwei echte in einer Minute wurden einer.
  Regel: eine Kennung reist mit, und Name und Zeit belegen nichts (`_gsScansPaaren`).
- **29.12.2026 (v33.179)** Fuer Scans von frueher schrieb der Abgleich eine VERMUTUNG (gleicher Name, 120 Sekunden) als Nummer der Zeile an den Eintrag. Das Loeschen nahm die Nummer als Beleg: Der Scan eines
  anderen Geraets ging mit, samt Foto. Regel: was nur vermutet ist, bekommt kein Feld, das spaeter jemand als Beweis liest; geloescht wird nur Eindeutiges, und sonst sagt der Satz, was bleibt.
- **29.12.2026 (v33.179)** `a.filter(…).concat.apply([], b)` nimmt von `a` nur die Methode, nicht den Inhalt: Die Nummer einer aelteren Zeile ging bei jedem Abgleich verloren, ohne Fehler. Gezeigt hat es eine
  Gegenprobe, die gruen blieb. Regel: bleibt eine Gegenprobe gruen, ist zuerst die Regel verdaechtig, nicht der Fall.
- **29.12.2026 (v33.179)** Eine Adresse ist nur ein Beleg, wenn sie EINEM Ding gehoert. Die Datei `…_scanSteinpilz.jpg` gehoerte jedem ohne Empfang gemachten Scan dieser Art, und das Loeschen nahm den falschen.
  Regel: vor dem Vergleichen fragen, wer diesen Wert VERGIBT und ob er ihn zweimal vergeben kann (`_gsFotoGeteilt`).
- **29.12.2026 (v33.179)** Zwei Karten desselben Scans zusammenlegen ist auch ein Loeschweg: Die Berichtigung „Maiglöckchen“ auf der oberen Karte verschwand, und es stand wieder „Bärlauch“ da. Regel: wer zwei
  Eintraege zu einem macht, zaehlt auf, was die Person an beiden getan hat, und nimmt es mit. Gefunden haben das eine Gegenlese und Zufallslaeufe gegen eine nachgebaute Cloud, kein geschriebener Fall.
- **29.12.2026 (v33.179)** „Seither entstanden“ wurde an der Uhr gemessen. Ging sie beim Scannen vor, lag ein alter Scan in der Zukunft, und „Alle loeschen“ liess ihn bei jedem Versuch stehen. Regel: was da
  ist und was dazukam, sagt ein Vergleich der KENNUNGEN vorher und nachher, nicht zwei Uhrzeiten desselben Geraets.
- **29.12.2026 (v33.179)** Der Schutz „eine leere Liste aus der Cloud ersetzt keine gefuellte“ hielt auch ein Loeschen auf: Ging mit dem letzten Scan die letzte gelernte Art, behielt das zweite Geraet sie und
  schickte sie zurueck. Regel: wer eine Liste leeren kann, braucht eine Marke, die sagt, dass das gewollt war (`_gsArtenOhneGeloeschte`), und prueft den Fall mit GENAU EINEM Eintrag.
- **25.12.2026 (v33.179)** Liste und Kachel zaehlten denselben Scan doppelt, waren sich also einig. Die Liste war repariert, und die Kachel daneben haette mehr gesagt, als sie oeffnet. Regel: wer eine Zaehlung
  berichtigt, sucht zuerst alle Anzeigen, die dasselbe zaehlen (hier drei).
- **25.12.2026 (v33.179)** Der Fall glich zweimal ab, um „danach aendert sich nichts mehr“ zu zeigen, und mass nur am Ende: Der zweite Abgleich heilte den Fehler des ersten, und die Gegenprobe blieb gruen.
  Regel: wer etwas zweimal laufen laesst, misst nach JEDEM Lauf.
- **25.12.2026 (v33.179)** „Geraet voll“ war nachgestellt, indem die ANFRAGE an IndexedDB abbrach; dann feuert `error`. Wirklich bricht es beim Festschreiben ab, und es kommt nur `abort`. Regel: einen Fehler dort
  erzeugen, wo er entsteht, sonst prueft der Fall einen anderen.
- **25.12.2026 (v33.179)** Das automatische Backup brachte nur zurueck, was nie in der Cloud war — geraten, und ein geloeschter, nie hochgeladener Scan kam wieder. Regel: ein Loeschen sagt eine MARKE
  (`_gsLoeschmarke`), nie eine Luecke; und sie traegt die Zeit des Tippens, nicht die der Antwort.
- **25.12.2026 (v33.179)** Das Loeschen las die bestaetigten Arten durch ein Sieb (`_gsListeLesen`, nur Objekte) und schrieb das Ergebnis zurueck: Blosse Namen von frueher waeren mit dem ersten geloeschten Scan
  verschwunden. Regel: wer eine Liste zurueckschreibt, liest sie roh; was ein Sieb nicht durchlaesst, ist danach weg.
- **25.12.2026 (v33.179)** 69 Gegenproben waren rot, und die Gegenlese fand trotzdem fuenf Fehler: Eine Gegenprobe prueft die Lagen, die im Fall stehen, nicht die, die fehlen. Regel: vor einem Loeschweg laesst
  man jemanden suchen, was zurueckkommt und was zu viel geht.
- **25.12.2026 (v33.170)** „Folge dem Zucker“ daempfte alles andere, und man sah trotzdem keinen Zucker. Der Fall dazu war gruen: Er verglich zwei Bilder, deren Teilchen verschieden alt waren, und mass die
  Bewegung. Regel: die Wirkung eines Schalters misst man an zwei GLEICH alten Bildern, und jeden Schalter auch gegen seine Nachbarn.
- **25.12.2026 (v33.170)** Eine Datei kam wegen eines Funklochs nicht an und galt fuer den Rest der Sitzung als „gibt es nicht“. Regel: ein Netzfehler ist nie eine Eigenschaft der Sache; gemerkt wird nur, was ankam.
- **25.12.2026 (v33.170)** „Zurueck“ im 3D-Fenster schloss die ganze App: Fuer die Stufen im Fenster gab es keinen Eintrag im Verlauf, und Chrome ueberspringt Eintraege ohne Antippen. `history.back()` im Pruefstand
  verzeiht das. Regel: gezaehlt wird die Zahl der Eintraege (`history.state.gsBack`), nicht nur, wohin ein `back()` fuehrt.
- **25.12.2026 (v33.170)** Der Text sagte „Buche und Birke bilden kein eigentliches Kernholz“, und das Modell daneben zeigte einen dunklen Kern. 641 Aussagen waren belegt, das Bild hatte niemand gegen die Quelle gehalten.
  Regel: was ein Modell, eine Zeichnung oder ein Symbol zeigt, ist auch eine Aussage; belegt wie ein Satz und am BILD gemessen.
- **25.12.2026 (v33.170)** Die naechste 3D-Ansicht wurde im Voraus gebaut, und beim Hineingehen stand das Bild trotzdem still: Gebaut war sie, aber Programme und Texturen lagen nicht auf der Grafik, und uebersetzt war fuer die
  falsche Zahl Lichter. Regel: „vorbereitet“ misst man am ersten echten Bild (kommt noch etwas dazu?), nicht am Aufruf der Vorbereitung.
- **25.12.2026 (v33.170)** Ein neues Vollbild lag auf Ebene 99990, und jede Meldung der App ging DAHINTER auf, auch eine Warnung. Alle Faelle waren gruen: Sie fragten, ob die Meldung da ist. Regel: „sichtbar“ misst `elementFromPoint` an ihrer
  Stelle; ein Vollbild liegt unter 9000, und was am Rand stehen bleibt (Verbindung, Update, Zahlung), darf nicht auf dem einzigen Weg hinaus liegen.
- **25.12.2026 (v33.170)** Der Qualitaetsregler machte das Bild auf Telefonen im Stromsparmodus unscharf: Er sah 30 Bilder je Sekunde und hielt das fuer Ueberlastung; in Wahrheit deckelt das Geraet die Rate selbst. Regel: wer auf eine
  Folge regelt (Bildrate, Antwortzeit), misst zuerst, ob er selbst die Ursache ist, hier die Kosten EINES Bildes. Sonst dreht er an einem Knopf, der nichts bewirkt, bis zum Anschlag.
- **25.12.2026 (v33.170)** Ein Ordner unter `/assets/` ist nach der Auslieferung ein Jahr lang unveraenderlich. Regel: die gegnerische Pruefung gehoert VOR die erste Auslieferung einer Version, nicht danach; hier fand sie zehn
  Stellen; neun sind behoben und werden gemessen, die zehnte (Zurueck-Geste vom Bildschirmrand auf dem iPhone) laesst sich nicht abstellen.
- **25.12.2026 (v33.170)** Der Satz zur Pilzkontrolle fehlte auf Telefonen von 601 bis rund 680 px Hoehe: Er stand in einem Kasten mit fester Hoehe, der innen rollt, und das sieht niemand. Der Fall dazu hiess „kein Text
  abgeschnitten“ und mass nur die BREITE, ein zweiter mass nur EINEN Schirm. Regel: wer „nichts ist abgeschnitten“ behauptet, misst Breite und Hoehe (`scrollHeight` gegen `clientHeight`) auf den Hoehen, die Browser mit
  eingeblendeter Leiste haben (600 bis 700 px), und was unbedingt dastehen muss, wohnt ausserhalb des rollenden Kastens.
- **25.12.2026 (v33.170)** Acht Faelle waren in der CI rot und hier gruen: Sie warteten feste Zeiten, und der langsamere Rechner zeigte in 400 ms kein einziges Bild. Regel: ein Fall wartet auf eine Bedingung oder auf die
  Uhr dessen, was er misst; haengt das Ergebnis selbst an der Geschwindigkeit, ist die Uhr gestellt (`gestellt` in `scripts/atelier/kern_faelle.js`). Vor dem Push einmal unter Last fahren (`taskset -c 0,1`, daneben ein rechnender Prozess).
- **25.12.2026 (v33.170)** Dieselben roten Faelle zeigten drei echte Schwaechen: Ohne Grafikchip lief das Atelier in Zeitlupe (die Uhr war auf 0,05 s je Bild gedeckelt), fand seine Stufe erst nach zwanzig Sekunden, und eine
  Meldung der App musste warten, bis ein Bild fertig war. Regel: „in der CI nur langsam“ ist ein Telefon, das jemand hat. Zuerst den Code fragen, dann den Fall.
- **25.12.2026 (v33.170)** `setOffline(true)` trennt in der Playwright-Fassung der CI (1.56) den Service Worker nicht: Er holte die Datei vom Pruefserver, und die „nie geladene“ Ansicht ging auf. Regel: „ohne Empfang“ stellt man
  her, indem der Server weg ist (`srv.s.close()`), nicht mit einem Schalter.
- **25.12.2026 (v33.170)** Ein Fall rief drei Meldungen und mass dreimal die erste: Die App zeigt sie nacheinander in EINEM Kasten. Regel: wer auf ein gemeinsames Element wartet, wartet auf SEINEN Inhalt, nicht auf das Element.
- **25.12.2026 (v33.170)** Eine Bremse, die ihre eigene Messung bremst, loest sich nie: Zwischen zwei teuren Bildern machte das Atelier Pause, und weil danach jedes Bild spaet kam, hielt es das Telefon weiter fuer langsam, bis zu
  einer Minute. Gefunden von einer Gegenlese vor dem Push. Regel: wer drosselt, misst die Ursache (was kostet EIN Bild?), nie den Abstand, den die Drossel selbst macht. Und eine Frist laeuft nach der echten Uhr, nicht nach einer, die er bremst.
- **25.12.2026 (v33.170)** Der Hinweis stand auf elf Bildschirmen ganz da, und mit grosser Schrift blieben daneben fuer den Text 0 px. Regel: grosse Schrift ist eine eigene Bildschirmgroesse; gemessen wird sie mit (AT68: Faktor 1,15 bis
  2 auf kleinen Schirmen), und gefragt wird nicht nur „steht A ganz da?“, sondern auch „was hat A dafuer verdraengt?“.
- **25.12.2026 (v33.170)** Nach jedem Drehen ignorierte das Atelier 350 ms lang jeden Tipp auf einen Punkt; gemeint war nur der Klick am Ende desselben Zugs. Rot wurde der Fall erst im schnellsten Lauf. Regel: eine Sperre gilt dem
  Vorgang (demselben Finger), nicht einer Zeitspanne; und ein Pruefstand wird auch einmal ohne Last gefahren, nicht nur mit.
- **25.12.2026 (v33.170)** Im Atelier flackerte ein Fleck am Stamm, auch wenn alles stillstand: Der Schatter warf Bildpunkte mit `discard` weg und las DANACH Texturen. Wie grob gelesen wird, rechnet die Grafik aus den
  Nachbarpunkten; ein weggeworfener rechnet nicht mehr mit, der Wert ist undefiniert. Regel: `discard` kommt nach der letzten Textur und der letzten Ableitung (`H.wirfWeg`); gemessen wird die Regel am Schattertext (AT71), nicht nur am Bild.
- **25.12.2026 (v33.170)** Derselbe Fall war schon im ersten CI-Lauf rot, in denselben zwei Ansichten, und ich hielt es fuer den langsamen Rechner. Regel: ein roter Fall ist erst erklaert, wenn man ihn hier rot gesehen hat. Der
  Browser der CI ist aelter (Chromium 141); Google liefert genau diese Version aus (`storage.googleapis.com/chrome-for-testing-public/<version>/linux64/`), `GS_PW=<Datei>` nennt eine, die `chromium.launch` damit umhuellt.
- **25.12.2026 (v33.170)** Ein Fall hoffte, dass die Reise beginnt, BEVOR der erste Hinweis kommt; auf dem langsamen Rechner stand der schon ueber dem Bild. Regel: wer eine Reihenfolge braucht, stellt sie her (hier: warten, bis der
  Hinweis dasteht, dann losfahren). Und die andere Reihenfolge ist auch eine, die jemand erlebt: Hier war sie ein Fehler der App.
- **25.12.2026 (v33.170)** Ein Escape schloss die Rueckfrage UND das Fenster darunter: Beide Zuhoerer sahen denselben Druck. Regel: wer eine Taste verarbeitet, ruft `preventDefault()`, und wer nach ihm kommt, fragt `defaultPrevented`.
- **25.12.2026 (v33.169)** Eine Zeile war hier 44 px hoch und in der CI 58: Der Browser dort zeichnet Schrift 1 bis 3 % breiter, und der Umbruch hing an 6 px. Nachstellen: Chromium mit `--font-render-hinting=full`.
  Regel: ein Mass, das an wenigen Pixeln haengt, haengt am Geraet; die Anordnung aendern, nicht die Grenze, und den Fall mit breiterer Schrift messen.
- **25.12.2026 (v33.169)** „Keine Warnzeile zugeklappt“ stimmte fuer die Liste, mit der verglichen wurde, und nicht fuer die Karte: Der Vorbehalt „eigenes Wissen, nicht geprueft“ stand in keiner Liste und war zugeklappt.
  Regel: wer „nichts ist leiser“ beweist, vergleicht zuerst JEDE Zeile, die verschwindet oder zuklappt, und erst danach die, die er fuer Warnungen haelt.
- **25.12.2026 (v33.172)** „Ungiftig“ stand bei der Bittermandel, weil die Liste die Art fuehrt und der Scan eine Varietaet nannte: Der Treffer auf den Artnamen galt als Treffer auf die Form.
  Regel: eine Angabe der Liste gilt fuer den Eintrag, den sie fuehrt. Nennt der Scan einen Rang-Zusatz, den der Eintrag nicht traegt (`_gsScanNurArt`), bleibt jede Warnung der Art, und jede Zusage faellt weg.
- **25.12.2026 (v33.172)** „Begonia rex Putz.“ wurde zum Schluessel `begonia re`: Das Muster fuer den Hybrid-Marker („x “) traf jedes x am Wortende. Die Giftwarnung der Liste fehlte.
  Regel: ein Marker ist ein eigenes Wort (`(^|\s)x\s`). Und wer einen Schluessel repariert, rechnet ueber die ganze Liste nach, welche gespeicherten Schluessel sich aendern (hier: die Gattung behaelt ihre alte Form).
- **25.12.2026 (v33.172)** 26 ungepruefte Buch-Eintraege (Geissblatt, Liguster, Schneebeere) galten als geprueft, weil die Erkennung an EINEM Vorlagensatz hing und sie einen zweiten trugen.
  Regel: wer Platzhalter an einem Text erkennt, zaehlt danach, was sonst noch leer und ohne diesen Text ist.
- **29.12.2026** Wer eine Warnung wegnimmt, zaehlt auf, was harmlos ist, nie, was gefaehrlich ist. „Kübel“ und „Dübel“ enthalten „übel“ und brachten die 145: Mit 110 Warnwoertern verstummten 360 von 14'622
  Notfallsaetzen, mit einer Liste bekannter Woerter keiner. Und die Reparatur baute die Teilwort-Falle selbst wieder ein („strampelt“ enthaelt „Ampel“) und kannte als Mensch nur „er“ und „sie“, nicht „Jemand“.
  Regel: ganze Woerter vergleichen, Unbekanntes bleibt laut, und jedes bekannte Wort einmal in einen Satz ueber einen Menschen setzen (`_gsNotfallKuebel`, `scan_check` N1k).
- **29.12.2026** „Jedes Wort bekannt“ galt nur fuer das, was der Zerleger als Wort sah: „Kübelpflanze 🤮“, „мой сын Kübelpflanze“ und „Kübelpflanze 145“ waren still. Und lauter bekannte Woerter sind noch
  keine Pflegefrage („Hat Blüten. Kübelpflanze“). Regel: auch pruefen, was der Zerleger wegwirft, und verlangen, dass der Text das Harmlose SAGT; „nichts Auffaelliges gefunden“ genuegt nie.
  Auch „ich“ ist Fragender UND Betroffener: harmlos nur neben einem Verb der Pflege. Und `[a-z]*pflanze` kennt auch einen ganzen Satz ohne Leerzeichen: Ein offenes Stueck bekommt eine Laenge.
- **29.12.2026** Eine gescannte Art ueberschrieb die zuletzt bearbeitete Pflanze: Vier Wege oeffnen das Pflanzen-Formular, aufgeraeumt hat es nur einer. Regel: ein Formular mit mehreren Eingaengen
  wird an EINER Stelle geleert, und jeder Eingang ruft sie (`_gsPflanzenFormular`).
- **29.12.2026** „Speichern" wartete auf den Foto-Upload. Was in dieser Zeit getippt, geoeffnet oder abgeglichen wurde, ging verloren, ein zweiter Tipp legte eine zweite Pflanze an. Der erste Umbau bewachte
  das Warten und riss drei neue Luecken; geholfen hat erst, NICHT mehr zu warten. Regel: Text sofort speichern, das Langsame ueber den Ausgangskorb nachtragen, nach jedem `await` die Pflanze neu suchen,
  und eine Marke sagt, welche Wahl gilt (`fotoAm`).
- **29.12.2026** Ein wartendes Pflanzenfoto kam live nie an: Der Korb lud es MIT Ueberschreiben hoch, und ohne Leserecht am Speicher lehnt der Server das ab. Regel: aus dem Korb ohne Ueberschreiben, ein Schluessel
  je FOTO. Und ein zusaetzlicher Durchgang gleich nach dem Speichern zaehlt nicht gegen das Aufgeben.
- **29.12.2026** `gsResolvePhotosIn` setzte ein Bild, nachdem das `<img>` laengst fuer eine andere Pflanze benutzt wurde. Regel: wer nach einem `await` in ein wiederbenutztes Element schreibt, fragt, ob es
  noch dasselbe zeigt. Dazu: ein `loading="lazy"`-Bild in einem ausgeblendeten Kasten laedt nie, und die App setzt `lazy` auf jedes `<img>` ohne Angabe.
- **29.12.2026** Ohne IndexedDB gibt es die Funktionen des Ausgangskorbs gar nicht (der ganze Block steigt vorher aus). Regel: wer einen Weg auf den Korb verlegt, baut den Weg ohne Korb mit und faehrt ihn einmal.
- **29.12.2026** Ein Prueffall liess sein Foto im Korb liegen; im ganzen Lauf lag darum „1 offen" ueber den Knoepfen eines spaeteren Falls. Regel: wer in IndexedDB schreibt, leert den Korb im `finally`, und ein
  neuer Fall laeuft einmal im GANZEN Pruefstand, nicht nur allein.
- **30.12.2026** `contrast_check` war rot, obwohl keine Farbe falsch war: Er liest je Funktion nur ein Stueck, und `_gsOfflineEngineInit` war laenger geworden als diese Grenze. Danach galt sie als entfernt.
  Regel: meldet ein Pruefstand einen Namen als verschwunden, zuerst die LAENGE der Funktion messen. `touch_check` und `wiring_check` lesen weiter nur 40'000 Zeichen; der laengste Oeffner hat heute 18'962.
- **30.12.2026 (v33.179)** Eine Regel, die Fragen AUSSUCHT, loeschte auch: v33.176 machte `_gsQuizArt` strenger, und „Ueben“ warf die Karten zu 143 Arten weg (dieselbe Falle wie bei v33.142). Gruen blieb alles, weil
  der Fall dazu EINE ungepruefte Art nahm. Drei Regeln: (1) Ein Loeschen haengt an seinem eigenen Grund (hier: Die Art steht nicht mehr in der Liste), nie an einer Regel, die etwas anderes entscheidet; was gerade nicht
  gefragt werden darf, ruht. (2) Ein Fall zu „nichts geht verloren“ fragt JEDE Art der Liste und auch eine Regel, die es noch nicht gibt, nie ein Beispiel. (3) Bei einem rohen Eintrag ist nur der Name sicher: Auch
  Gruppe und Standort sind Angaben, die jemand als „falsch“ wertet.
- **30.12.2026 (v33.181)** Der Schutz gegen versehentliches Leeren hielt auch das gewollte auf: Der letzte Favorit kam vom zweiten Geraet zurueck. Die erste Fassung nannte darum jede Liste „geleert“, die auf dem Geraet
  leer war. Leer war dort fast alles, von Anfang an: Ein Geraet mit vollem Speicher oder ohne Basis haette so die Listen des anderen geloescht. Gefunden hat es ein unabhaengiger Leser, kein Fall; meiner begann immer mit
  vollen Listen. Regel: LEER ist ein Zustand, GELEERT ein Ereignis. Wer es meldet, belegt das Vorher (die Basis kannte Eintraege), und der Fall beginnt auch dort, wo nie etwas stand.
- **30.12.2026 (v33.181)** Was man erst nach der Antwort merkt, weiss man nach einem Funkloch nicht: Das Leeren kam an, die Antwort ging verloren, und der wieder gesetzte Stern galt als „vom anderen Geraet entfernt“.
  Regel: Beim SENDEN merken, dass man es war; streichen erst, wenn ein Stand ankam.
- **30.12.2026 (v33.181)** „Loeschen“ im Suchverlauf und im Pflanzendoktor raeumte nur hier; nach dem naechsten Start war alles wieder da. Der erste Fall sah es nicht, weil er selbst `[]` schrieb, wo die App den
  Schluessel entfernt. Regel: Der Fall drueckt die echte Taste und misst nach einem Neustart.
- **30.12.2026 (v33.181)** Die gestellte Cloud kannte `sbFetch`, aber nicht das rohe `fetch` von `flushNow`; dort kam `[]` zurueck. Fuer die App hiess das „ein anderes Geraet war schneller“, und sie sendete
  nichts mehr. Regel: Hat die App zwei Wege zum Server, fuehrt der Fall beide auf DIESELBE Cloud.
- **30.12.2026 (v33.181)** Eine offene Ansicht folgte ihrem Scan auch dann, wenn der Abgleich ihre Karte mit einer zweiten zusammenlegte. Zum Oeffnen und Berichtigen ist das richtig; der Papierkorb der doppelten
  Karte haette so den einzigen Scan geloescht. Regel: Eine Zuordnung, die zum Zeigen reicht, reicht noch lange nicht zum Loeschen; dort zaehlt nur die Karte, die dastand.
- **30.12.2026 (v33.181)** Vier Gegenproben blieben gruen, weil das naechste Sortieren den Fehler gleich wieder heilte. Regel: Heilt etwas hinterher, misst der Fall die ANFRAGE, nicht nur den Endstand.
- **30.12.2026 (v33.181)** Lud die Artenliste nicht, legte die App 3,5 s nach dem Start die EINE freigegebene Art aus der Cloud hinein. Rund vierzig Stellen fragen nur nach der Laenge und hielten die Liste fuer da: Die Scan-Karte
  nannte den Knollenblaetterpilz „gegengeprueft“, und das Sortieren loeschte „Giftige“ und „Bäume“ in der Cloud. Regel: „Ist etwas da?“ und „Ist ALLES da?“ sind zwei Fragen; wer eine Laenge als Antwort auf die zweite nimmt, laesst
  niemanden einen einzelnen Eintrag dazulegen, bevor der Rest da ist. Und: Was ohne Daten leer aussieht, ist nicht leer. Vor jedem Loeschen fragen, woher die Leere kommt.
- **31.12.2026 (v33.182)** Ein Quiz ist eine Auskunft: Auch die FALSCHEN Antworten lehren. „Nur gekocht" galt bei allen 362 Speisepilzen als falsch, „Essbar" war richtig, auch bei der roh
  giftigen Morchel und beim Baerlauch mit seiner Warnung „LEBENSGEFAHR". Zwei Faelle waren gruen: Sie massen nur, ob die richtige Antwort zur ART passt. Wer etwas wertet, misst jede
  Antwort gegen den Eintrag. Ist keine sicher, wird nicht gefragt.
- **31.12.2026 (v33.182)** Die erste Fassung dieser Rechnung las EINEN Eintrag der Art. Vor grossen Mengen Ackersenf warnt aber nur einer von vieren. Regel: Eine ZUSAGE braucht jeden Eintrag, eine Warnung
  nur einen.
- **31.12.2026 (v33.182)** `(seed >> 3) % 7` ist fuer eine Zahl ueber 2^31 negativ. Die Tageszahl des Quiz ist ab dem 1.1.2028 jeden Tag so gross, und die Ersatzfrage waere an 342 von 366 Tagen leer geblieben. Regel: Was
  aus einem Datum rechnet, laeuft einmal mit einem Datum in zwei Jahren.
- **31.12.2026 (v33.182)** Alle Vorraete des Quiz sperrten ungepruefte Eintraege, die Rechnung selbst nicht: Wer ihr einen gab, bekam „Nicht giftig" als richtige Antwort (1'475 von 9'863 Fragen, gemessen auf v33.175; auf v33.176 1'357 von 9'037). Regel: Die
  Sperre steht in der Rechnung, nicht nur an den Wegen, die heute zu ihr fuehren.
- **31.12.2026 (v33.182)** „Ueben" legte Karten an, die es nie zeigte, und buchte sie als „heute geuebt". Regel: Ein Zaehler haengt an der Antwort der Person, nicht an der Funktion, die bucht.
