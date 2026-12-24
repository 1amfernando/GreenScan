# Bauauftrag „Gefahr für Tiere“ — eine eigene Tabelle mit Quelle statt einer Giftstufe

> **Nicht gebaut.** Entworfen am 22.12.2026, abgeglichen am 23.12.2026 mit `main` cefcf08c (v33.134). Auftrag A (Code) gehört zur
> Lina-/Hauptfunktionen-Linie, Auftrag B (Daten) zur Arten-Daten-Sitzung. **B braucht Zitate aus Quellen, die von hier nicht
> abrufbar sind** — ohne Zitat kommt nichts in die Artendatei. Ohne B zeigt A nur
> die Warntexte wörtlich, die schon in der Liste stehen (z. B. Bogenhanf), und zu Lilien nichts.

**Worum es geht.** Lilien und Taglilien stehen in der Liste auf Stufe 0 (sechs Einträge); keine ihrer Warnungen nennt Katzen. Die Giftstufe
(`tox`, `toxic`) ist eine Angabe für Menschen. Eine Aussage über Tiere steht darum in einer eigenen Tabelle `window.GS_TIER` mit
Quelle und ändert nie Stufe, Giftname oder Rezept.

## Was seit dem Entwurf gebaut ist — daran anschliessen, nicht daneben bauen
- **Tierfrage:** `_gsLinaTierFrage(text)` mit `GS_LINA_TIER_WOERTER` (v33.125). Eine zweite Wortliste gibt es nicht.
- **Zusage an ein Tier:** `_gsTierZusage`, `_gsTierZusageZeile` (v33.129), in Lina und im Scan-Chat.
- **Der Name `_gsTierNorm` ist vergeben** (Wörter mit je einem Leerzeichen). Der Leser hier heisst darum `_gsTierNameNorm`.
- **Zwei Sätze werden mit der Tabelle falsch:** `GS_LINA_TIER_SATZ` („… für Tiere führt sie keine“, geht an die KI) und die Zeile
  „… als giftig für Menschen — für Tiere führt sie keine Angaben.“ samt „Für Tiere führt unsere Artenliste keine Angaben …“. Deckt
  `GS_TIER` eine Art des Bezugs, tritt der Satz mit der Angabe an ihre Stelle; für alle anderen Arten bleiben sie Zeichen für
  Zeichen. Wer T2 baut, zieht dafür `sensor_check` „Lina 27“ und `scan_check` SL48 mit je einem Fall MIT Angabe nach.
- **Ohne Einblick (v33.134):** eine Zeile über der Antwort, die den Scan nennt, steht nur auf dem Bildschirm (`_msgA.vorsatz`). Der
  Hinweis aus Schritt 8 steht UNTER der Antwort und geht über `_gsLinaSatzAnhaengen` (ohne Einblick: `zusatz`), das erst danach
  läuft — beides stört sich nicht.
- **Ausgeliefert mit v33.150 (brett:2026-12-23-97d98e4e):** Linas Saison-Zeile nennt bei einer Tierfrage nur noch, was warnt, und der
  Satz TIERE steht auch ohne ARTEN-Zeile, genau einmal. Wer T2 baut, sieht zuerst nach, an wie vielen Stellen er dann im Kontext steht.
- **Neu gemessen am 23.12.2026:** 135 Einträge tragen ein Tierwort in der Warnung; 56 davon Stufe ≥ 2 oder `toxic` ohne ein
  Menschenwort; ab Stufe 3 ohne Menschenwort nur P164 (Sumpf-Schachtelhalm).

## Gemeinsam
- Ausgang: `origin/main`; vor jeder Scheibe `git fetch origin main` und `node scripts/austausch.mjs holen`; die Nummer vom Koordinator.
- Nicht anfassen: supabase/, .github/, _headers, _redirects, beide Datenschutztexte. Kein neuer Host, kein Link auf eine Quelle, kein Abruf.
- Der Branch origin/claude/arten-daten-lilien (f0b13dc) wird NICHT gemergt und nicht als Vorlage genommen.

## Auftrag A · index.html und Prüfstände

Nicht anfassen in A: data/plants.v1.js; die Funktionen _gsLinaSicherheit, _gsLinaGiftArten, _gsLinaGiftWort, _gsArtenTreffer, gsIstGiftig, _gsArtAnzeige, _gsSammelSicher, _gsPflanzeArt, gsGartenRezepte; die Liste GS_LINA_ZEILEN_RANG. Kein Speicherschlüssel. Kein Lookbehind in einem regulären Ausdruck (älteres iOS-Safari beendet sonst das ganze Skript). Gelesen wird nur `window.GS_TIER`, nie ein nackter Name GS_TIER (statik_check).

Form der Tabelle, die der Leser erwartet (sie kommt später aus der Artendatei; in den Fällen wird sie gestellt):
`window.GS_TIER = { stand, quellen:{ kuerzel:{ name, url, abgerufen:'JJJJ-MM-TT', sagt, rat } }, angaben:[ { lat:'Lilium' | ['A b','C d'], ebene:'gattung'|'art', tiere:{ katze|hund|haustier : 'leicht'|'giftig'|'schwer' }, q:['kuerzel'] } ] }`

### Scheibe T1 — Leser und Anzeige

### Schritt 1 · Leser (neben _gsArtAnzeige, Suchmuster `function _gsArtAnzeige(`)
- `var GS_TIER_TIERE = ['katze','hund','haustier'], GS_TIER_GRADE = ['leicht','giftig','schwer'];`
- `_gsTierIndex()`: baut aus window.GS_TIER `{ok, art, gattung, quellen, liste}`; alle Tabellen mit Object.create(null); Tier und Grad nur über hasOwnProperty und die zwei Listen; eine Quelle gilt nur mit name und abgerufen in der Form JJJJ-MM-TT; `ebene:'gattung'` nur, wenn `_gsLatTeile(lat).einWort`; Art-Schlüssel über `_gsNormLat`. Gemerkt je Tabellen-Objekt UND DB.length; in `_gsArtenListeNeu` geleert.
- `_gsTierGefahr(lat)` → `{stand, grund, tiere:[{tier,grad}], quellen:[{name,abgerufen,rat}], ebene, bezug}`. stand: 'angabe' · 'keine' · 'nicht_bekannt' (grund 'tabelle_fehlt' oder 'ohne_latein'). Erst die Art, dann die Gattung.
- `_gsTierNameNorm(s)`: `_gsLinaNorm(String(s).replace(/(\p{L})[-\u2010\u2011\u2013\u00AD](?=\p{L})/gu, '$1'))`.
- `_gsTierImText(text)`: je Angabe die Namen der Listeneinträge, die sie deckt (ohne `_eigen`; Klammer-Zusatz am Ende weg; über `_gsTierNameNorm`; länger als 3 Zeichen), als Muster `(?:^| )NAME(?:n|en|e|s|es|ns)?(?:GS_LINA_TEILWORT(?:n|en|e|s)?)?(?= |$)`; dazu bei Gattungsebene das Gattungswort und bei Artebene das normierte Binomen, je ohne Endung. Gemerkt wie der Index. Rückgabe: Liste `{name, g}` je Bezug einmal.
- `_gsTierText(warning)`: gibt den Text zurück, wenn er ein Tierwort trägt, sonst ''. Muster: `/(?:^|[^a-zäöüß])(?:katzen?|hunde?n?|haustiere?n?|pferde?n?|weidevieh|vieh|weidetiere?n?|tiere?n?|schafe?n?|ziegen?|rinder[n]?)(?![a-zäöüß])/i`. Dazu ein Index der Listeneinträge mit solchem Text (nur `_gsListenEintrag`, ohne `_community`), nach `_gsNormLat(lat)` und nach `_gsRezFalten(name)`.
- `_gsTierPflanze(p)` → `{art:'angabe', g, weg:'latein'|'name', latein}` · `{art:'text', zitate:[…]}` · `null`. Reihenfolge: die Felder p.species, p.lat, p.latin, p.variety über `_gsTierGefahr`; dann `_gsTierImText(p.name)`; dann Zitate über Latein und über `_gsRezFamilieF(_gsRezFalten(p.name))`. Keine Schleife über DB je Pflanze.
- Fall (scan_check „Tier-Leser“): drei Zustände, 15 Latein-Formen (Lilium martagon, lilium lancifolium, Lilium, Lilium sp., Lilium 'Stargazer', Lilium x hybridum, × Lilium, Hemerocallis lilioasphodelus → angabe; Spathiphyllum wallisii, Liliumx, constructor, Stargazer, San Marzano → keine; __proto__ und '' → nicht_bekannt), fünf kaputte Tabellen (undefined, null, Zeichenkette, {}, angaben als Objekt), kaputte Zeilen. Gegenprobe: Gattungszweig ausbauen → rot; Object.create(null) durch {} → „constructor“ darf nicht angabe werden.
- Fall (scan_check „Tier im Text · die Liste ist das Orakel“), Tabelle gestellt mit Lilium und Hemerocallis (Katze: schwer): jeder Eintrag ohne Angabe in acht Formen (Name; Latein; „Ist NAME giftig für meine Katze?“; „Die NAMEn und Katzen“; NAME + „blätter“; Leerzeichen durch Bindestrich; Bindestrich durch Leerzeichen; desc + warning + lookalike) → 0 Treffer. Jeder Eintrag mit Angabe in fünf Formen → Treffer. Dazu fest: „Sind Lilien giftig für meine Katze?“, „Taglilien“, „Lilienblüten“, „Lilium regale“ treffen; „Friedens-Lilie“, „Calla-Lilie“, „Tigerlilie“, „Grünlilie“ nicht. Erwartung aus einem Vorab-Lauf in Node: 0 falsch, 0 still. Gegenprobe: das Zusammenziehen ausbauen → „Friedens-Lilie“ trifft; die Mehrzahl-Endung ausbauen → „Lilien“ still.
- Fall (scan_check „Eine Tier-Angabe ändert nichts für Menschen“): Tabelle deckt Allium ursinum mit Katze: schwer. Mit und ohne Tabelle gleich: gsIstGiftig(Bärlauch), _gsToxInfo, Object.keys(_gsLinaGiftArten().kurz), _gsLinaSicherheit('Ja, Bärlauch kannst du essen.', _gsArtenTreffer('Bärlauch')), gsGartenRezepte() mit einer Pflanze „Bärlauch“. Statisch: die Rümpfe der unter „Nicht anfassen“ genannten Funktionen enthalten weder „GS_TIER“ noch „_gsTier“. Gegenprobe: in gsIstGiftig probeweise die Tier-Angabe mitzählen → rot.

### Schritt 2 · Artendetail (openDetail, Suchmuster `// Warnbox` und `label:_t('tag_nontoxic','Ungiftig')`)
- `var _tier = _gsTierGefahr(sp.lat);` Bei 'angabe' ein Kasten `tierBox`, im html-Array direkt nach `wH`. Klasse `danger-box`, wenn ein Grad 'schwer' ist, sonst `warn-box`; role="note"; Zeichen 🐾 mit aria-hidden.
- Inhalt in dieser Reihenfolge, jeder Wert durch escHtml: Überschrift; je Tier ein Satz; Geltung; bei sp._eigen oder sp._community der Satz zur ungeprüften Bestimmung; je Quelle (höchstens zwei) der Quellensatz, ohne gültige Quelle der Satz „keine Quelle hinterlegt“; der Satz zur Giftstufe; bei einer Quelle mit rat der Tierarzt-Satz.
- Datum: die drei Teile von abgerufen in `new Date(j, m - 1, t).toLocaleDateString(gsLocale())`; nie `new Date('JJJJ-MM-TT')`.
- Die Plakette „Ungiftig“ bekommt zusätzlich `&& _tier.stand !== 'angabe'`. Skala, t.label und der Abschnitt „Toxizität & Sicherheit“ bleiben unverändert.
- Fall (scan_check, aus dem gerenderten HTML, Tabelle gestellt): P155 hat den Kasten vor „📖 Beschreibung“, keine Plakette „Ungiftig“ im Kopf, die Skala sagt weiter „Stufe 0“; FD1377 hat den Kasten UND „Noch nicht geprüft“; HP006 hat keinen Kasten; ohne Tabelle sind alle drei wie vorher. Gegenprobe: Leser fest auf 'keine' → rot; fest auf 'angabe' → Friedenslilie rot.

### Schritt 3 · Artenkarte (_gsArtKarteHtml)
- Marke als `<span class="tag" style="flex-shrink:0;background:var(--surface2);color:var(--text);">`; eingefügt nach der Giftig-Marke, sonst an erster Stelle. Text: der schwerste Eintrag (Gleichstand: katze, hund, haustier), bei weiteren Tieren „ · +N“.
- `.sp-tox`: bei sp.tox === 0 und Angabe steht 🐾 mit title und aria-label (ganzer Satz); sonst wie bisher.
- Fall: Karte P155 mit Marke und 🐾; bei 320 px Breite liegt `getBoundingClientRect().right` der Marke innerhalb von `.sp-tags`. Liegt sie ausserhalb, gilt die Kurzform (🐾 Katzen / Hunde / Haustiere) mit dem ganzen Satz als title; der Fall hält dann die Kurzform fest. Gegenprobe: Marke ans Ende der tags → bei einer Art mit zwei anderen Marken fehlt sie.

### Schritt 4 · Scan-Ergebnis (showScanResult, nach den Karten „⚠️ Wichtig“ und „⚠️ Hinweis“, vor `sr2-pruef`)
- Latein-Kandidaten: r.latin, dann dbSp && dbSp.lat. Erste Angabe gilt. Eine `sr2-card` mit Überschrift, Sätzen, Geltung, IMMER dem Satz zur ungeprüften Bestimmung, Quelle. Werte über `esc`.
- Fall: {name:'Tigerlilie', latin:'Lilium lancifolium'} mit Karte und Bestimmungs-Satz; {latin:'Spathiphyllum wallisii'} ohne. Gegenprobe: den Bestimmungs-Satz ausbauen → rot.

### Schritt 5 · Eigene Pflanzen (gsNewPlantCard; Pflanzungszeile in renderGarden, Suchmuster `class="planting-row"`; openPlantingDetail)
- Karte: unter `.plant-card-name` eine Zeile mit der Marke (Angabe) oder „🐾 Hinweis zu Tieren“ (Text). Farbe var(--c-danger-d) bei schwer, sonst var(--c-warn-d).
- Aufgeklappt nach `.plant-expand-grid`: bei Angabe die Sätze, die Zuordnung (Latein oder Name) und die Quelle; bei Text je Zitat der Satz „Die Artenliste sagt zu dieser Art: …“ (höchstens zwei, der Rest gezählt).
- Pflanzungszeile: dieselbe Marke hinter dem Namen; im Pflanzungs-Detail unter `pd2-name` dieselben Sätze (per textContent oder escHtml).
- Fall (nutzersicht_check „Meine Pflanzen · Tiere“): myPlants [{name:'Meine Lilie'}, {name:'Lilli', latin:'Lilium candidum'}, {name:'Friedenslilie'}, {name:'Omas Blume'}, {name:'Bogi', lat:'Sansevieria trifasciata'}], plantings [{name:'Taglilien'}, {name:'Tomate', variety:'San Marzano'}]. Erwartet: Marke bei den ersten zwei und bei „Taglilien“; „🐾 Hinweis zu Tieren“ bei „Bogi“, aufgeklappt mit einem wörtlichen Warntext der Liste; die übrigen ohne. Dazu 100 Pflanzen zeichnen und die Aufrufe von DB.forEach und DB.filter während des Zeichnens zählen: nicht mehr als ohne die neue Zeile. Gegenprobe: nur gsNewPlantCard verdrahtet → „Taglilien“ rot; variety aus den Feldern nehmen → eine Pflanze {variety:'Lilium regale'} rot.

### Schritt 6 · Querschnitt T1
- sicherheit_check (neue Datei unter scripts/sicherheit/): Quellenname und sagt mit h.BOESE in der gestellten Tabelle; Detail, Scan, Pflanzenkarte gerendert; `__pwned` unberührt, der Text sichtbar; h.anfragen() ohne die Adresse der Quelle. Gegenprobe: escHtml am Quellennamen ausbauen.
- contrast_check: ein gestelltes Fenster „artendetail-tier“ (P155 mit Tabelle), beide Modi. Gegenprobe: Schrift im Kasten auf var(--text2).
- Lokal laufen lassen: statik_check, scan_check, nutzersicht_check, sicherheit_check (neue Datei), contrast_check, touch_check, i18n_check, robust_check. S1-4 (Gattung Lilium) muss unverändert grün sein.
- Doku: Zeile in `docs/CLAUDE-TAGEBUCH.md` §3.3 („Gefahr für Tiere“: Quelle GS_TIER über _gsTierGefahr / _gsTierImText / _gsTierPflanze; niemals in tox, toxic, _gsLinaGiftArten, gsGartenRezepte), dieselbe Regel in docs/memory; Eintrag in `docs/status/`, STATUS.md §1.

### Scheibe T2 — Lina und Scan-Chat (gestapelt auf T1; eine gegnerische Runde mit dem Schutzziel: was die Basis für Menschen warnt, warnt unverändert; für Tiere nie eine Entwarnung)

### Schritt 7 · Tierwörter und Zeile
- Ein Tierwort im Text erkennt `_gsLinaTierFrage(text)`; keine neue Wortliste.
- `var GS_LINA_TIER_MAX = 600;` `_gsLinaTierZeile(text)`: '' ausser wenn `_gsTierImText(text)` trifft oder `_gsLinaTierFrage(text)`. Aufbau: Kopf; Angaben („Gattung X: für Katzen sehr giftig — schon kleine Mengen können lebensgefährlich sein (Quelle: NAME).“; Grad-Wörter „leicht giftig“, „giftig“, „sehr giftig — …“; Tier-Wörter Katzen, Hunde, Haustiere); dann für jede Art aus `_gsArtenTreffer(text).arten` ohne Angabe ein Zitat, falls ein Listeneintrag ihres Binomens einen Warntext mit Tierwort trägt (über `_gsLinaKurz(text, 120)`), sonst gesammelt „Zu A, B führt die App-Liste keine Angabe zu Tieren.“ (Namen über `_gsLinaKurz(name, 40)`, höchstens drei, Rest gezählt); dann immer der Schlusssatz. Über dem Deckel fallen ganze Teile von hinten, mit „(+N weitere Arten ohne Zeile)“; Kopf, Angaben und Schluss fallen nie. Wortlaut der Sätze: siehe Liste unten.
- Einbau in gsLinaContext an beiden Stellen direkt nach der ARTEN-Zeile (Suchmuster `_gsLinaArtenZeile(`), mit demselben Text wie sie (im zweiten Zweig also `_sb ? _gsScanChatText(_sb.r, frageText || '') : (frageText || '')`).
- Einbau im Scan-Chat: an den systemPrompt (Suchmuster `'Du bist ein Schweizer Botanik- und Mykologie-Experte. '`) wird `' ' + _gsLinaTierZeile(_gsLinaScanText(r, msg))` angehängt, wenn nicht leer.
- sensor_check: die Schranke an den zwei Stellen mit `GS_LINA_ZAHLEN_MAX + GS_LINA_EINBLICK_MAX + GS_LINA_ARTEN_MAX + 400` um `+ GS_LINA_TIER_MAX` erhöhen.
- Fall (sensor_check „Lina · TIERE“, Tabelle gestellt): „Sind Lilien giftig für meine Katze?“ → Angabe; „Ist Monstera giftig für Hunde?“ → wörtliches Zitat; „Ist Bärlauch giftig für Hunde?“ → „keine Angabe“ und der Schlusssatz; „Wie pflege ich meine Lilie?“ → Angabe; „Wie pflege ich Bärlauch?“ → keine Zeile; ohne Tabelle und mit Tierwort → Kopf, „keine Angabe“, Schluss; Länge höchstens GS_LINA_TIER_MAX, die Zeile endet auf den Schlusssatz; Einblick aus → die Zeile ist im Kontext und „Lina · Einblick ehrlich“ bleibt grün; GS_LINA_ZEILEN_RANG ist unverändert. Beide Gift-Orakel, Lina 20 und Lina 21 unverändert. Gegenprobe: je Zweig ausbauen → der Satz fehlt; „TIERE“ in GS_LINA_ZEILEN_RANG eintragen → „Einblick ehrlich“ rot.

### Schritt 8 · Hinweis der App
- `_gsTierHinweis(frage, antwort)`: '' ausser wenn `_gsTierImText(frage)` trifft UND (`_gsLinaTierFrage(frage)` oder `_gsLinaTierFrage(antwort)`). Text: „🐾 Aus der Artenliste der App:“ + je Bezug die Tier-Sätze + Geltung + Quellensatz (oder „keine Quelle hinterlegt“) + bei rat der Tierarzt-Satz; alles über `_gsSatz`.
- gsLinaSend: direkt nach der Definition von `_gsLinaSatzAnhaengen` (Suchmuster `var _gsLinaSatzAnhaengen = function`): `var _th2 = _gsTierHinweis(<Text wie bei der ARTEN-Zeile, mit Scan-Bezug>, reply); if (_th2) _gsLinaSatzAnhaengen(_th2);`. Prüfen, ob die Ersatzantwort (`_gsLinaErsatz`, ohne KI) durch dieselbe Stelle läuft; wenn nicht, dort denselben Hinweis anhängen.
- In Lina und im Scan-Chat läuft davor schon `_gsTierZusageZeile`: trägt der Hinweis eine Angabe zur Art des Bezugs, entfällt deren Satz „keine Angaben“ (siehe oben).
- Scan-Chat: nach dem Block mit `_scWarn`: `var _sth = _gsTierHinweis(_gsLinaScanText(r, msg), answer); if (_sth) answer = answer + '\n\n' + _sth;`.
- Fall (sensor_check „Lina · Hinweis der App“, callAI gestellt): Antwort „Nein, Lilien sind für Katzen harmlos.“ auf die Katzen-Frage trägt den Hinweis mit Quelle; ohne Einblick steht er in `zusatz` und fehlt in der nächsten Anfrage an die KI; „Friedens-Lilie und Katze“ ohne Hinweis; „Wie pflege ich meine Lilie?“ mit Antwort ohne Tierwort ohne Hinweis; ohne KI (Ersatzantwort) mit Hinweis; Scan-Chat mit r.latin „Lilium lancifolium“ und Frage „Ist die giftig für meine Katze?“ mit Hinweis unter der Antwort. Gegenprobe: Hinweis fest in content → ohne Einblick in der nächsten Anfrage, rot; Tierwort-Bedingung ausbauen → Pflegefrage trägt ihn, rot.
- Danach die Fälle der Giftlinie vollständig: sensor_check ganz, scan_check ganz.

Sichtbare Sätze (wörtlich, jeder als ganzes Literal in `_gsSatz('…')`, unter 120 Zeichen):
🐾 Für Haustiere · Für Katzen leicht giftig. · Für Katzen giftig. · Für Katzen sehr giftig — schon kleine Mengen können lebensgefährlich sein. · dieselben drei mit „Für Hunde“ und „Für Haustiere“ · Gilt für die ganze Gattung {1}. · Gilt für die Art {1}. · Die Bestimmung selbst ist nicht geprüft — die Angabe gilt, wenn es wirklich eine Art der Gattung {1} ist. · Die Bestimmung selbst ist nicht geprüft — die Angabe gilt, wenn es wirklich {1} ist. · Quelle: {1}, abgerufen am {2}. · Zu dieser Angabe ist keine Quelle hinterlegt. · Diese Angabe ist nicht Teil der Giftstufe dieser Art (Skala 0–5). · Hat dein Tier davon gefressen oder daran geleckt: sofort die Tierarztpraxis anrufen. (nur bei rat:true) · Marken „🐾 Katzen: leicht giftig“, „🐾 Katzen: giftig“, „🐾 Katzen: sehr giftig“, ebenso Hunde und Haustiere, Zusatz „ · +{1}“ · 🐾 Hinweis zu Tieren · Die Artenliste sagt zu dieser Art: „{1}“ · Zugeordnet über das Latein dieser Pflanze ({1}). · Zugeordnet über den Namen dieser Pflanze — prüfe, ob es wirklich eine Art der Gattung {1} ist. · Zugeordnet über den Namen dieser Pflanze — prüfe, ob es wirklich {1} ist. · 🐾 Aus der Artenliste der App:
An die KI (deutsch, kein `_gsSatz`): Kopf „TIERE (App-Liste; die Giftangaben oben gelten nicht für Tiere):“ · Zitat „Zu {Name} sagt die App-Liste wörtlich: „{Warntext}“.“ · „Zu {Namen} führt die App-Liste keine Angabe zu Tieren.“ · Schluss „Für Tiere keine Entwarnung geben, die hier nicht steht; eigenes Wissen über eine Gefahr für Tiere als „nicht aus der App-Liste“ kennzeichnen; bei Verdacht an die Tierarztpraxis verweisen.“

## Auftrag B · data/plants.v1.js

Voraussetzung: Zitate von Fernando (oder freigegebener Abruf). Ohne Zitat wird nichts in die Datei geschrieben.

### Schritt 1 · Nicht übernehmen: Commit f0b13dc. Die Einträge P155, W459, FD1369, FD1370, FD1377, FD1378 bleiben Zeile für Zeile wie auf main (`git diff origin/main -- data/plants.v1.js` zeigt keine dieser Ids). Brett: der Branch ist durch diese Entscheidung ersetzt.

### Schritt 2 · Quelle je Angabe. Abzurufen (Namen aus Wissen, Adressen selbst feststellen): (1) Giftpflanzen-Datenbank CliniTox, Institut für Veterinärpharmakologie und -toxikologie der Universität Zürich: Lilium, Hemerocallis; (2) ASPCA Animal Poison Control, „Toxic and Non-Toxic Plants“: Lily, Day Lily; (3) US-FDA „Lovely Lilies and Curious Cats“. Je Quelle festhalten: name, url, abgerufen (Tag des Abrufs), sagt (wörtlich, höchstens 300 Zeichen; das Zitat nennt Gattung oder Art, Tierart und Schwere), rat (true nur, wenn die Quelle selbst zum sofortigen Tierarztbesuch rät). Grad-Regel: schwer nur bei Lebensgefahr oder Organversagen schon bei kleinen Mengen; giftig bei „giftig“ ohne Schwere; leicht bei Magen-Darm-Reizung. ebene 'gattung' nur, wenn das Zitat die ganze Gattung nennt; sonst Zeilen je Art (Lilium martagon, Lilium candidum, Lilium bulbiferum, Hemerocallis fulva, Hemerocallis flava). hund nur, wenn die Quelle Hunde ausdrücklich als gefährdet nennt. Es gibt keinen Wert für „ungiftig“.

### Schritt 3 · Am Dateiende, nach der letzten Zeile, eine zweite IIFE anhängen:
`(function(){ if(typeof window==="undefined") return; window.GS_TIER = { stand:'JJJJ-MM', quellen:{ … }, angaben:[ { lat:'Lilium', ebene:'gattung', tiere:{ katze:'schwer' }, q:['…'] }, { lat:'Hemerocallis', ebene:'gattung', tiere:{ katze:'schwer' }, q:['…'] } ] }; })();`
Die Werte folgen dem Zitat, nicht dieser Vorlage. Die Zeilen der Artenliste bleiben byte-gleich.

### Schritt 4 · Auslieferung mit Bump: Nummer aus `naechste`; `node scripts/_bump.js`; Release-Eintrag in GS_RELEASES (user_items als Objekte, Emoji als Zeichen); nächste freie ?v=-Zahl an allen Stellen (`git grep -n "plants.v1.js?v=" -- index.html sw.js scripts`), Prüfsumme in robust_check („Adressen ziehen mit“).

### Schritt 5 · robust_check, drei Fälle in Node (Vorbild: der Fall „Giftlinie · Daten“):
(a) „Tier-Angaben · Form und Quelle“: Tier und Grad aus dem Vokabular (gegen GS_TIER_TIERE und GS_TIER_GRADE in index.html gehalten, sobald sie dort stehen); mindestens eine Quelle je Angabe mit name, url (https), abgerufen (JJJJ-MM-TT), sagt (10 bis 300 Zeichen); ebene 'gattung' nur mit einem Wort; jede Angabe deckt mindestens einen Listeneintrag oder nennt im Kommentar, warum nicht. Fehlt GS_TIER ganz: „noch keine Tabelle“, der Fall läuft mit gebauten Zeilen. Gegenprobe im Fall: Zeilen ohne q, mit Grad „toedlich“, Gattungsebene mit „Lilium martagon“, Quelle ohne abgerufen oder sagt melden je einzeln.
(b) „keine Stufe ab 3 mit Tierwort ohne benannten Grund“: Tierwort-Muster wie in Auftrag A; Ausnahmen mit Grund: P164, K252, BA101, BA399. Gegenprobe: die sechs Zeilen aus f0b13dc → sechs Verstösse.
(c) „Stufe ab 2 oder toxic nur wegen Tieren wächst nicht“: Einträge mit Tierwort und ohne Menschenwort (`/mensch|kinder|nicht essen|nicht zum verzehr|verzehr|haut|schleimhaut|augen|allerg|abführend|oral|verletzung|dornen|blattspitzen|magenreizend|giftig \(|^giftig[!.]|beeren/i`); die Id-Liste beim Bau messen und einfrieren (am 23.12.2026: 56). Ein neuer Eintrag dieser Klasse ist rot mit dem Satz „Tier-Aussagen gehören nach GS_TIER“. Gegenprobe: die sechs Zeilen aus f0b13dc → fünf Verstösse.

### Schritt 6 · Doku: docs/ARTEN-DATEN.md (Regel: eine Tier-Aussage ändert keine Stufe; sie steht in GS_TIER mit Quelle); Eintrag in `docs/status/`, STATUS.md §2; Brett-Eintrag zur Entscheidung; der Vermerk in docs/ablage/arten-tox3-paket5.md verweist darauf.

### Schritt 7 · Altbestand, nur auf Zuruf und je mit Zitat: HP003 und H071 bleiben auf Stufe 2 mit ihrem Warntext; eine Zeile `{ lat:['Dracaena trifasciata','Sansevieria trifasciata'], ebene:'art', tiere:{…}, q:[…] }` deckt auch HP162 und HP256. Zwiebel und Knoblauch (G019, G020) bleiben Stufe 0 und essbar; ihre Hunde- und Katzen-Angabe gehört in GS_TIER. Nichts wird gesenkt.

Nicht anfassen in B: index.html ausser Version, ?v= und Release-Eintrag; tox, toxic, warning, uses der sechs Lilien-Einträge; jede Stufe wegen einer Tier-Aussage.