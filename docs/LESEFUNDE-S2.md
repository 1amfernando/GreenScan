# Lese-Prüfung zu PR #377 · S2 (eigene Arten in der Artenliste, nicht geprüft)

Stand 08.12.2026, Koordinator. Geprüft wurde Kopf `dff6b07` (v33.99, Basis main `2c44e01`) in drei Blickwinkeln (Konto/Eigentum/Fremddaten · „nicht geprüft“ an jeder Stelle, die eine Giftstufe liest · Lader/Speicher/Regression), je wichtigem Fund zwei Skeptiker, die ihn widerlegen sollten; die Funde stammen aus herausgeschnittenen Funktionsrümpfen, die in node liefen. **Kein Blocker.** Alle bestätigten Funde betreffen nur Nutzer, die eine EIGENE Art haben (vor S2 verschwand sie beim Neuladen) — der Normalfall ohne eigene Art ändert sich nicht (Lader überspringt Listeneinträge als `doppelt`; `_gsArtenListeNeu` läuft nur, wenn der Lader etwas entfernt oder geladen hat).

**Ohne Befund geprüft:** Kontowechsel ohne Neuladen · Eigentum (uid strikt) · Sieb `_gsArtEingang` (tox, Ids, nie essbar) · alle Schreiber beider Schlüssel gehen durch den Lader · keine neuen `onclick`/`innerHTML`-Zeilen · keine neuen Hosts · die 13 Längen-Speicher vollständig · Release-Eintrag und Archiv (626, v33.79 vorn, nichts verloren) · Lader idempotent · Voll-Speicher-Weg ohne Dubletten.


## Blickwinkel: konto

Blickwinkel Konto, Eigentum, Fremddaten, PR 377 (v33.99, S2). Ergebnis: kein blocker, zwei wichtige Funde, drei kleine und drei info.

Geprüft und ohne Fund:
- **Kontowechsel ohne Neuladen:** `gsEigeneArtenLaden` nimmt zuerst alle `_eigen` aus DB (26509), liest erst dann neu. Simuliert (A, Abmelden, B): nach dem Abmelden 0 eigene Arten, B sieht nur seine KI-Steckbriefe. Im Abmelden steht der Aufruf erst am Ende von `gsClearUserDataKeys` (90863); ein Wurf davor wird durch das Entfernen beim nächsten Lauf aufgefangen.
- **Race:** Der Lader ist rein synchron, ohne `await`; die Person wird beim Aufruf gelesen. Die Fensterstelle in `gsSyncUserDataOnLogin` (Lader nach `await gsLoadCloudScans`, ohne eigene Personenprüfung) schadet nicht: er lädt dann für die Person, die jetzt angemeldet ist.
- **Eigentum der KI-Steckbriefe mit uid:** Der Vergleich ist strikt (`roh.uid === wer`). Andere Schreibweise ('UID-A' gegen 'uid-a') ergibt „fremd" (simuliert). Ein Steckbrief mit uid eines anderen Kontos erscheint nie. `gs_scan_history`, `gs_confirmed_species` und `gs_favorites` stehen in GS_USER_KEYS (90505–90506), der Verlauf gehört also dem richtigen Konto.
- **Sieb:** Jede eigene Art geht durch `_gsArtEingang` (26347). Simuliert mit tox true, "3/5", "hoch", 99, -3, [] und null: nie essbar, tox nur 1–5 oder null. Ids beginnen immer mit SCAN_ oder USR_; im Katalog gibt es 0 solche Ids (grep in data/plants.v1.js). Kein Feld `uid` oder `sourceScan` landet in DB.
- **Neue Anzeigen:** Der Diff fügt keine neue `onclick`/`innerHTML`-Zeile hinzu (grep auf die + Zeilen: 0 Treffer). `_gsToxInfo`, die Marke und die Lina-Zeile sind feste Texte.
- **Schreiber der zwei Schlüssel:** Kein Weg umgeht den Lader, denn das Sieb sitzt am Lesen.
  - `gs_confirmed_species`: `gsSaveConfirmedScan`, `gsScanHistDelete`, `gsScanHistDeleteAll`, Boot-Reparatur (83968), Login-stateMap (91100, danach 'anmelden'), `_gsRestoreKey` (92379, danach 'wiederhergestellt'), `_gsApplyStateBlob` (92325, nur der Snapshot-Aufruf). `_gsBackupEinspielen` schreibt den Schlüssel nicht.
  - `gs_user_species_db`: nur `gsAutoEnrichNewSpecies` und der Lader selbst.
  - `DB.push` gibt es nur im Lader und in `gsMergeCommunitySpecies`.
- **Neue Hosts:** Keine. Alle + Zeilen des Diffs enthalten keine `https://`-Adresse; `sw.js` ändert nur die Version.
- **Längen-Zwischenspeicher:** Ich habe keinen übersehenen gefunden (`_gsLatIdx`, `_gsPilzGattungenMemo`, `_gsSchutzIndex`, `_gsAnzeigeMemo`, `_gsArtenN`, `_gsBinomeListe`, `_gsVerwechslungsArten`, die vier Lina-Caches, `_gsSearchIdx` sind alle in `_gsArtenListeNeu`).

Belege: Simulationen mit den herausgeschnittenen Funktionen in /tmp/claude-0/sim377 (t1 Eigentum, t2 Sieb, t3 Kontowechsel, t4 überlappende Anreicherung). Playwright-Prüfstände wurden nicht gefahren.


### K1 · wichtig · BESTÄTIGT

**gsAutoEnrichNewSpecies liest die Steckbrief-Liste VOR dem await und schreibt sie danach zurück: ein zweiter Scan überschreibt den ersten**

- Ort: index.html:36661-36663 (Lesen vor dem Aufruf), 36703 (await callAI), 36733-36735 (unshift + setItem auf der veralteten Liste), 36739 (gsEigeneArtenLaden('neu'))
- Skeptiker: bestätigt (wichtig), bestätigt (klein)
- Beleg: Simuliert mit der echten Funktion (t4.js in /tmp/claude-0/sim377, KI gestellt): Scan 'Zz Eins' startet, 5 ms später 'Zz Zwei'; Zwei ist früher fertig und wird gespeichert, danach schreibt Eins seine zu Beginn gelesene Liste zurück. Ergebnis: Speicher = ['Zz Eins'], Liste = ['Zz Eins'], Zwei ist weg, obwohl dort schon ✅ „Neue Art in DB: Zz Zwei“ gemeldet wurde.
- Szenario: Zwei unbekannte Arten werden innerhalb der Anreicherungszeit (callAI mit 1600 Token, einige bis zehn Sekunden) gescannt. Der spätere Schreiber ersetzt den Stand des früheren. S2 verschärft das: `gsEigeneArtenLaden('neu')` räumt alle `_eigen` und liest aus dem Speicher neu, die Art verschwindet also schon in der laufenden Sitzung aus der Artenliste (vor S2 hielt `DB.push` sie bis zum Neuladen). Der Satz „bleibt in der Artenliste“ aus dem Release-Text stimmt dann nicht. Auch Einträge anderer Konten auf dem Gerät hängen an dieser Liste (500er-Deckel gemeinsam).
- Vorschlag: `userDb` erst unmittelbar vor `unshift` neu lesen (nach dem await und nach der Personenprüfung), nicht am Anfang. Der Vorab-Lesezugriff für die Dubletten-Prüfung (36663) bleibt, der Schreibzugriff arbeitet auf frisch gelesenen Daten. Fall in scan_check S2: zwei überlappende Anreicherungen, beide müssen im Speicher und in DB stehen.


### K2 · wichtig · BESTÄTIGT

**Foto-Beitrag aus der Artenansicht hängt unbedingt an eigenen Arten und schickt eine Kennung, die nur dieses Gerät kennt**

- Ort: index.html:41443-41444 (Knopf in openDetail ohne Bedingung), 22979-23030 (gsContributeSpeciesPhoto, _gsDoContributePhoto), supabase/migrations/v29_34_rate_limit_wiring_and_orphan_gc.sql (fn_contribute_species_image prüft nur 'nicht leer'); S2-Kommentar 18366-18369 und docs/memory/05-fallen.md nennen genau diese Klasse als geschlossen
- Skeptiker: bestätigt (wichtig), bestätigt (klein)
- Beleg: openDetail setzt den Knopf „Eigenes Foto zu dieser Art beitragen“ für JEDEN Eintrag (kein `_unv`/`_eigen` davor). Der Aufruf lädt das Foto in den Bucket species-images und ruft fn_contribute_species_image(p_species_id => 'SCAN_<ms>' bzw. 'USR_<ms>'); die Funktion hat keinen Fremdschlüssel auf species (species_images.species_id ist text) und nimmt jede nicht leere Zeichenkette. `_gsListenEintrag` schliesst nur den Weg über das Scan-Ergebnis (39684) aus.
- Szenario: S2 hält eigene Arten dauerhaft in der Liste. Wer eine davon öffnet und den (freiwilligen, bestätigten) Foto-Knopf nimmt, bekommt „wird nach kurzer Prüfung als Arten-Bild gezeigt“, in der Moderation steht aber ein Eintrag zu einer Art-Id, die der Server und jedes andere Gerät nicht kennen. Das Foto bleibt im öffentlichen Bucket ohne Zuordnung. Vor S2 war das nur in der Sitzung nach dem Scan erreichbar.
- Vorschlag: Den Foto-Knopf in openDetail (und `gsContributeSpeciesPhoto`/`gsContributeScanPhoto` selbst) für `sp._eigen` auslassen bzw. mit einem Satz ablehnen; dieselbe Frage („ist das ein EINTRAG der Liste?“) wie `_gsListenEintrag`. `gsKorrekturOeffnen` darf bleiben (sie meldet name/lat und `ungeprueft`).


### Kleinere Funde (nicht von Skeptikern geprüft)

- **K3** (klein) Altbestand-Zweig: ein Steckbrief ohne uid gehört dem ersten Konto, dessen Verlauf den Namen kennt, und der Stempel ist endgültig — Ort: index.html:26477-26493 (_gsEigeneArtGehoert, roh.uid falsy → Verlaufsvergleich), 26542 (roh.uid = wer + Rückschreiben), 36730 (enriched.uid = _wer || null) — Beleg: Simuliert (t1.js): unbesitzter Steckbrief, nur B hat dieselbe Art im Verlauf, B meldet sich zuerst an → 'zugeordnet: 1', Stempel 'uid-B' im Speicher; danach A: 'fremd: 1', A sieht ihn nicht mehr. — Vorschlag: Altbestand nur zuordnen, wenn auf dem Gerät genau EIN Konto in Frage kommt (z.B. gs_last_active_uid) oder ihn gar keinem zuweisen und still verwerfen. Neue Einträge ohne Person gar nicht speichern.

- **K4** (klein) Wörterbücher des Laders sind einfache Objekte mit Schlüsseln aus fremder Hand (constructor, __proto__) — Ort: index.html:26515 (latDa, nameDa), 26522 (verlauf = {namen:{}, lat:{}}), 26531 (nameDa[...] Prüfung), 26477-26493 (verlauf.namen[nm]) — Beleg: Simuliert (t1.js): zwei Steckbriefe ohne uid mit den Namen 'constructor' und '__proto__' und leerem Verlauf → 'zugeordnet: 2' (Konto C bekommt sie ohne jede Übereinstimmung) und 'doppelt: 2' (beide werden verworfen). — Vorschlag: `Object.create(null)` für diese vier Wörterbücher (oder `_gsNachschlag`/hasOwnProperty); ein Fall mit Name 'constructor'.

- **K5** (klein) Eigene KI-Steckbriefe lassen sich nirgends löschen; Scan-Historie leeren lässt sie samt Konto-uid und Scan-Zeit auf dem Gerät — Ort: index.html:21869-21880 (gsScanHistDeleteAll: nur gs_scan_history und gs_confirmed_species), 90429 (gs_user_species_db in GS_KEEP_ON_LOGOUT), 36724-36730 (id, scannedAt, sourceScan.original_name, uid) — Beleg: grep nach 'USR_' und 'isUserAdded': nur die Erzeugung (36724/36728), keine Löschstelle. gsScanHistDelete behandelt nur h_ und c_ Einträge. Der Eintrag bleibt nach Abmelden im Speicher (gestempelt) und wird nach S2 beim nächsten Anmelden desselben Kontos wieder in der Artenliste und Suche gezeigt. — Vorschlag: In gsScanHistDelete/DeleteAll auch den passenden Steckbrief des Kontos entfernen (nach uid und Name) und `gsEigeneArtenLaden('geloescht')` rufen; oder eine Zeile „Aus meiner Artenliste entfernen“ am eigenen Eintrag.

- **K6** (klein) Eine eigene Art, die später in den Katalog kommt, fällt als 'doppelt' heraus; ihre Id in Favoriten bleibt ohne Ziel — Ort: index.html:26528-26531 (nimm: doppelt → return false), 41441 (Favorit über sp.id) — Beleg: Der Lader verwirft eine eigene Art, wenn Binomen oder Name in der Liste stehen; nirgends werden Favoriten, Sammlungen oder Tagebuch von der SCAN_/USR_-Id auf den Katalog-Eintrag umgehängt (grep: nur der Lader kennt die Ids). Arten-Daten-Releases (zuletzt v33.98, +23 Arten) machen das regelmässig wahr. — Vorschlag: Beim Verwerfen als doppelt die Id merken und in ps_favs auf die Id des Katalog-Eintrags umschreiben, oder die Lücke in STATUS als bekannt führen.

- **K7** (info) Verhalten ändert sich: Art-Vorschlag mit Foto-Adresse und genauem Standort geht jetzt auch bei Scans ab 95 % hinaus — Ort: index.html:22530-22561 (gsScanPersistToCloud → species_proposals, scanner_context mit ctx.lat/lon aus userLocation), 18371-18412 (_gsListenEintrag-Filter in gsMatchScanToDb), 39640 (gsSaveConfirmedScan läuft vor dem await-Pfad) — Beleg: Vor S2 legte gsSaveConfirmedScan die Art (synchron, 39640) in DB, bevor der Abgleich in gsScanPersistToCloud (nach Foto-Upload und user_scans-Insert) lief; der Abgleich fand die eigene Art, ein Vorschlag ging nicht hinaus. Jetzt filtert gsMatchScanToDb eigene Arten heraus, die Zeile wird geschrieben. — Vorschlag: Fernando wissen lassen (STATUS „Nicht geprüft“/Auswirkung); bei Gelegenheit `_gsOrtGrob` auf scanner_context anwenden.

- **K8** (info) Scan-Arten tragen keine uid: ihr Eigentum hängt allein am Leeren von gs_confirmed_species beim Abmelden — Ort: index.html:26433 (GS_EIGENE_ARTEN, quelle 'scan'), 90506 (GS_USER_KEYS), 91100 (Login-Abgleich) — Beleg: Simuliert (t3.js, Worst Case): bleibt gs_confirmed_species von A im Speicher stehen, lädt B die Scan-Art von A als eigene Art ('Zz a'); der KI-Steckbrief von A wird mit uid dagegen verworfen. — Vorschlag: Optional: `uid` auch im Scan-Eintrag speichern und im Lader prüfen (Defence in Depth).

- **K9** (info) ki_tox und ki_essbar werden geschrieben und nirgends gelesen; die Zahl der Arten zählt eigene Arten mit — Ort: index.html:26464-26465 (ki_tox, ki_essbar), 18160-18186 (gsArtenZahlen ohne _eigen-Ausnahme), 101508 (stat-total) — Beleg: grep nach ki_tox/ki_essbar: nur der Schreiber in `_gsEigeneArt`. gsArtenZahlen zählt jedes Element von DB mit lat, also auch `_eigen`. — Vorschlag: Entweder im Detail als „KI sagte: …“ zeigen oder die Felder weglassen; gsArtenZahlen mit `!x._eigen` zählen oder die Differenz nennen.


## Blickwinkel: nichtgeprueft

Kein Blocker belegt. Fünf Stellen, die die S2-Tabelle nicht nennt, sind "wichtig": Scan-Chat-Kontext sagt "Toxizität: 0/5" für eine eigene Art (N1), Verlauf-Detail behauptet "keine Artenseite" (N2), Community-Ablösung verliert die KI-Warnung (N3), die Ablösung leitet Ids nicht um (N4) und Schwellwert-Vorlagen lesen KI-Licht 0–100 als lux (N5).

Antworten auf (a)–(d):
(a) `_gsToxInfo` (index.html:26706) habe ich als herausgeschnittenen Rumpf mit stubbarem `TOX` ausgeführt: null, undefined, '', NaN, "hoch" und "3/5" ergeben ❔. 0 und "0" ergeben ✅, 7 wird auf 5 geklemmt, -2 ergibt 0, `{}` und `null` als Art ergeben ❔. Eine eigene Art kann 0 nie tragen, denn `_gsEigeneArt` (26466) setzt alles unter 1 auf null. Kein Fund.
(b) Alle drei Schreibwege laufen vor der Anzeige durch `_gsEigeneArt` (26455–26470). Die Rohdaten bleiben mit tox 0 und edible true in `gs_confirmed_species`, `gs_user_species_db` und in der Cloud-Zeile `user_species` (36748) liegen, werden aber nur über den Lader gelesen. Karte, Detail und Lina zeigen die KI-Essbarkeit nirgends als Tatsache (Lina "Giftigkeit nicht geprüft", Detail ❔). `ki_tox` und `ki_essbar` werden geschrieben, aber nirgends gelesen (grep: nur 26426/26464/26465). "Warnung ab Stufe 1 bleibt sichtbar" gilt bis zur Community-Ablösung (siehe N3).
(c) `_unverified` heisst an allen Stellen gleich. Gelesen wird es in 18267 (`gsIstEssbar`), 18311/18338 (Gruppe/Vorsicht), 37902 (Prüfwerk nicht prüfbar), 38928, 40767 (Filter ungiftig), 40890, 40948–40955 (Karte), 41100–41269 (Detail) und 95088 (Lina-Gift). Die Logik stimmt für die neuen Einträge. Keine Abweichung gefunden.
(d) Die Katalog- bzw. Community-Ablösung (Katalog gewinnt) leitet nichts um (N4). Die Pflanzenliste hängt an Latein und Name (`_gsArtZuPflanze`, 30235) und bricht nicht.

Prüfstand-Lücken: S2-3 prüft nur tox 0 → null, und `Zzz Scankraut` trägt `_unverified:true` schon im Rohwert (Vorlage statt Ware). S2-4 prüft nur Stufe 3; `Zzz Giftkraut` liefert `toxic:true` schon im Rohwert mit, die Ableitung aus der Stufe wird also nicht gemessen. Nicht abgedeckt sind die KI-Stufen 2, 4 und 5, `tox` als String, `tox 0` mit `toxic:true` und `edible:true` bei einem Pilz. S2-14 misst Sammlungen, Eingrenzen und CSV per Quelltext-Regex statt an der Wirkung.

Nicht ausgeführt, weil dieser Lauf nur liest und die Playwright-Prüfstände der CI gehören: die Prüfstände, ein echter Scan-Chat mit KI, die Community-Ablösung im Browser.


### N1 · wichtig · BESTÄTIGT

**Scan-Chat bekommt für eine Art ohne Giftstufe "Toxizität: 0/5"**

- Ort: index.html:41432 (openDetailChat-Aufruf, übergibt null), 39753–39758 (setzt _lastScanResult.toxicity = null), 39813 (Kontext mit `(r.toxicity||0)`)
- Skeptiker: bestätigt (klein), bestätigt (wichtig)
- Beleg: Z. 41432 übergibt `sp.tox==null?'null':…`, Z. 39757 legt `toxicity: spTox` (null) in `_lastScanResult`, Z. 39813 baut den KI-Kontext `'Toxizität: ' + (r.toxicity||0) + '/5, Essbar: ' + r.edible`. Mit null ergibt das "Toxizität: 0/5, Essbar: undefined". Beide Zeilen stehen nicht im S2-Diff (`git diff origin/main` ohne Treffer), sind also Bestand. S2 macht aber jede gescannte Art zu einem solchen Fall. Nicht ausgeführt (kein KI-Netz), Befund aus dem Quelltext. Die S2-Tabelle nennt diesen Weg nicht.
- Szenario: Die Person scannt eine Art ab 95 % (tox null durch Entwarnung der KI). Sie öffnet nach dem Neuladen die Detailkarte und tippt "Frag die KI". Die KI liest "Toxizität: 0/5" und kann "ungiftig" antworten, obwohl die Karte "nicht geprüft" sagt.
- Vorschlag: Im Kontext `toxicity == null` als Text "Giftstufe: nicht geprüft" ausgeben, nicht als 0/5. `edible` nur nennen, wenn gesetzt. Dazu ein Fall in scan_check: Detail einer eigenen Art öffnen, `openScanChat` rufen und `_scanChatHistory[0].content` auf "0/5" prüfen.


### N2 · wichtig · BESTÄTIGT

**Scan-Verlauf sagt zu einer eigenen Art "keine Artenseite", obwohl es sie gibt**

- Ort: index.html:22039 und 22071 (Verlauf-Detail), 40015–40023 (_gsVerlaufArt), 21947 (Verlaufsliste)
- Skeptiker: bestätigt (wichtig), bestätigt (klein)
- Beleg: `_gsVerlaufArt` ruft `gsMatchScanToDb`, und das schliesst eigene Arten über `_gsListenEintrag` aus (Z. 18371ff, u.a. Z. 18403/18411). Bei null zeigt Z. 22071 "Diese Art steht nicht in unserer Artenliste — deshalb gibt es keine Artenseite dazu." Die Art steht aber als `_eigen`-Eintrag in DB, wird gesucht und hat über `openDetail` eine Seite. Die Zeile `dbId: c.id` (Z. 21835) wird nirgends gelesen.
- Szenario: Die Person bestätigt einen Scan ab 95 %, startet neu, öffnet Scan-Verlauf → den Eintrag. Dort steht "nicht in unserer Artenliste", während die Suche denselben Namen findet. Das widerspricht dem Ziel von S2 ("sie müssen dann auch gefunden werden") und der App-Regel, dass eine Anzeige nur sagt, was sie weiss.
- Vorschlag: In `_gsVerlaufArt` bei Misserfolg eine eigene Art derselben Person suchen (z.B. `_gsEigeneArtFinden(name, lat)`) und "Zur Art" mit dem Hinweis "nicht geprüft" anbieten. Sonst den Satz auf "Noch nicht in der geprüften Artenliste" ändern.


### N3 · wichtig · BESTÄTIGT

**Community-Ablösung ersetzt eine eigene Art mit KI-Warnung durch einen Eintrag ohne Stufe**

- Ort: index.html:26390–26410 (gsMergeCommunitySpecies, `a.tox = null; a.toxic = false`), 26515–26520 (nimm: Dublette gewinnt die Liste)
- Skeptiker: bestätigt (klein), bestätigt (klein)
- Beleg: Die eigene Art läuft durch `nimm()`: ein gleiches Binomen oder ein gleicher Name in DB ergibt `erg.doppelt++`, sie wird nicht geladen. `gsMergeCommunitySpecies` legt jede Community-Art mit `tox = null`, `toxic = false`, `edible = false` an (Z. 26404ff) und ruft danach `gsEigeneArtenLaden('community')` (Z. 26407). `ki_tox` wird nirgends gelesen, trägt die Stufe also nicht weiter. Der Weg ist der übliche Lebenslauf: `gsScanPersistToCloud` schickt die Art als species_proposal, die Freigabe erzeugt die Community-Art.
- Szenario: Die Person scannt einen Doppelgänger und die KI sagt Stufe 4. Bis zur Freigabe steht dort ☠️ GIFTIG, und die Art ist in der Sammlung "Giftige". Nach der Freigabe zeigt derselbe Name nur noch ❔ "nicht geprüft", und die Warnung ist weg. CLAUDE.md §3.3 und die S2-Regel sagen "eine Warnung bleibt sichtbar". Beim Ablösen durch einen echten Katalogeintrag mit tox-Zahl ist das unkritisch.
- Vorschlag: In `nimm()` oder `gsMergeCommunitySpecies` beim Ablösen durch eine Art ohne Zahl die höhere KI-Stufe der eigenen Art (`ki_tox >= 1`) als Warnung auf die Community-Art übertragen (`tox`, `toxic`), oder die eigene Art behalten, wenn ihre Warnung höher ist. Dazu ein Fall in scan_check: eigene Art Stufe 4, danach Community-Merge, die Stufe muss bleiben.


### N4 · wichtig · BESTÄTIGT

**Bei der Ablösung bleiben Ids ohne Umleitung: Favorit und Sammlung zeigen ins Leere**

- Ort: index.html:26515–26520 (nimm: nur `doppelt++`), 41187–41190 (openDetail), 10331–10333 (gsCollItemOpen), 41244/41529–41544 (ps_favs)
- Skeptiker: bestätigt (klein), bestätigt (klein)
- Beleg: Eine abgelöste Art verliert ihre Id `SCAN_…`/`USR_…`. `ps_favs` (Id-Liste) und `user_collection_items.item_ref` behalten sie. `gsCollItemOpen('species', ref)` ruft `openDetail(ref)`, und das zeigt bei einer unbekannten Id den Toast "Art nicht gefunden: SCAN_1764000000000" (Z. 41188–41190). `isFav` (Z. 41244) ist für den ablösenden Eintrag falsch, `favs.length` zählt die tote Id weiter (Z. 41544). Der Vacuum räumt nur System-Sammlungen auf (Z. 10085ff). Die Pflanzenliste ist nicht betroffen: sie hängt an Latein und Name (`_gsArtZuPflanze`, 30235). Nicht im Browser nachgestellt, Befund aus dem Quelltext.
- Szenario: Die Person legt die gescannte Art in eine eigene Sammlung oder markiert sie als Favorit. Wird sie später durch einen Community- oder Katalogeintrag abgelöst, ergibt der Tipp in der Sammlung einen Fehler-Toast mit roher Id. Der Stern ist leer, und der Favoriten-Zähler stimmt nicht mehr.
- Vorschlag: Beim Ablösen eine Tabelle alte Id → neue Id führen (z.B. `gs_art_id_umleitung`, im state-Blob). `openDetail` und der `isFav`-Vergleich lösen darüber auf. Alternativ beim Laden `ps_favs` und die Sammlungs-Referenzen umschreiben.


### N5 · wichtig · BESTÄTIGT

**Schwellwert-Vorlagen lesen das KI-Licht 0–100 einer eigenen Art als lux und nennen es "Artenliste"**

- Ort: index.html:30235–30241 (_gsArtZuPflanze iteriert DB inkl. _eigen), 30337–30338 (gsSchwellwertVorlagen), 26368 (Sieb klemmt 0–100), 36691 (Prompt "lightMin":0-100)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Der Katalog trägt `lightMin/lightMax` in lux (data/plants.v1.js: HP001 200/800/2000, 119 Einträge). Der KI-Steckbrief liefert 0–100, das Sieb behält das (Z. 26368). `gsSchwellwertVorlagen` bildet daraus `threshold: art.lightMin` mit dem Grund "Artenliste {id} ({name}): mindestens {n} lux" (Z. 30337), `quelle: 'artenliste'`. Die Rechnung ohne `_gsListenEintrag` ist der Quelltext-Befund. Die Licht-Defaults in Z. 43216 sind nicht betroffen (sie verlangen `lightOptimal`, die eigene Art hat `lightOpt`).
- Szenario: Die Person koppelt einen Lichtsensor an eine Pflanze, deren Latein einer gescannten eigenen Art entspricht. Die Vorlage lautet "Artenliste USR_… : mindestens 40 lux" (eine Zahl der KI auf Skala 0–100, falsch beschriftet und in falscher Einheit). Bei Annahme feuert der Alarm bei fast jeder Beleuchtung.
- Vorschlag: In `_gsArtZuPflanze` (oder an Z. 30337) `_gsListenEintrag(e)` verlangen. Oder `lightMin/Max/Opt` in `_gsEigeneArt` löschen, solange die Einheit nicht stimmt. Dazu ein Fall in sensor_check.


### Kleinere Funde (nicht von Skeptikern geprüft)

- **N6** (klein) Offline-Chat und Menü-Suche schweigen bei tox null, statt "nicht geprüft" zu sagen — Ort: index.html:64844 (getSmartAnswer: `pa.tox > 0`, `pa.edible`), 61316–61330 (Menü-Suche: `(Number(a.tox)||0) >= 3`) — Beleg: Der Offline-Chat nimmt `DB.filter` ohne `_gsListenEintrag` (Z. 64825) und gibt für eine eigene Art Name, KI-Beschreibung und KI-Verwendung wie eine Katalogkarte aus. Die Giftzeile erscheint nur bei `pa.tox > 0`, bei null kommt nichts. Eine Katalogart mit tox 0 sieht genauso aus. Lina sagt dagegen "Giftigkeit nicht geprüft" (Z. 93825ff). Die Menü-Suche zeigt "Giftig" nur ab 3, ohne ❔-Marke. Beide Stellen stehen nicht in der S2-Tabelle. Es ist Schweigen, keine falsche Zusage. — Vorschlag: Im Offline-Chat bei `_eigen`/`tox == null` eine Zeile "❔ Giftigkeit nicht geprüft" ergänzen. In der Menü-Suche bei `_eigen` die Marke "nicht geprüft" zeigen (wie `_gsArtKarteHtml`, Z. 40951).

- **N7** (klein) S2-11 findet zwei an die Länge der Artenliste gebundene Speicher nicht — Ort: index.html:82617/82641–82646 (_gsUnsafeBinomCache/_gsUnsafeBinomLen), 62380–62391 (_gsFundArtMerker); scripts/scan_check.js:6960ff (S2-11) — Beleg: Ich habe die drei Regexe von S2-11 auf den Quelltext angewendet. Sie finden 14 Namen (u.a. `_gsLatIdxN`, `_gsSearchIdx`), aber weder `_gsUnsafeBinomLen` (endet nicht auf N) noch `_gsFundArtMerker` (Schlüssel `db.length + ':' + …`). `_gsArtenListeNeu` (26440–26455) leert beide nicht. Der Fund-Merker wird nur beim Abmelden zurückgesetzt (Z. 90321). Ein Wirkungsfall liess sich nicht herstellen: der Binom-Cache wird nur für Rezept-/Heilmittel-Verlinkung gelesen (82667, 82763) und eine eigene Art tei — Vorschlag: Beide in `_gsArtenListeNeu` aufnehmen (`_gsUnsafeBinomCache = null; _gsUnsafeBinomLen = -1; _gsFundArtMerker = {…leer…}`). Die Regex in S2-11 um den Namen `…Len` und um Merker mit `db.length` im Schlüssel erweitern. Oder eine Liste der Speicher führen und den Fall dagegen halten.

- **N8** (klein) S2-3, S2-4 und S2-14 messen zum Teil die Vorlage — Ort: scripts/scan_check.js (Fixture im Init-Script von p3, S2-3, S2-4, S2-14) — Beleg: Die Fixture `Zzz Scankraut` trägt `_unverified:true` schon im Rohwert (S2-3 prüft darum nicht, dass der Lader es setzt). `Zzz Giftkraut` trägt `toxic:true` schon im Rohwert (S2-4 prüft nicht die Ableitung aus der Stufe, Z. 26365). Geprüft werden nur tox 0 → null und Stufe 3 (und 1). Nicht abgedeckt: KI-Stufen 2, 4 und 5, `toxic:true` ohne Stufe, `tox 0` mit `toxic:true` (wird auf false gesetzt, Z. 26466), `tox` als String, `edible:true` bei `cat:'pilz'`, Katalog-/Community-Ablösung und eine Warn — Vorschlag: Fixture-Rohwerte ohne `_unverified` und ohne `toxic` anlegen. Dazu je eine Art mit Stufe 2, 4 und 5, eine mit `tox:'3'` und eine mit `tox:0, toxic:true`. Die Gegenprobe "Regel ausgebaut → rot" je Regel.

- **N9** (info) gsIsSpeciesKnown und gsMatchScanToDb beantworten "kennt die Liste die Art?" verschieden — Ort: index.html:40246–40262 (gsIsSpeciesKnown), 40288 (einziger Aufrufer), 39640 vs. 40224 (Reihenfolge) — Beleg: `gsIsSpeciesKnown` läuft über `DB` ohne `_gsListenEintrag` und zählt eine eigene Art als bekannt. `gsMatchScanToDb` (18371ff) tut es nicht. `gsSaveConfirmedScan` (Z. 39640) legt die Art vor `gsProposeNewSpeciesFromScan` (Z. 40224) in DB. Bei einem Scan ab 95 % geht darum der Zweig "bereits bekannt" und die lokale `gs_proposal_queue` wird nicht geschrieben. Der Cloud-Vorschlag in `gsScanPersistToCloud` (Z. 22540ff) nutzt `gsMatchScanToDb` und bleibt unberührt. — Vorschlag: In `gsIsSpeciesKnown` bei der DB-Schleife `_gsListenEintrag(s)` verlangen, oder den Aufruf durch `gsMatchScanToDb` ersetzen.

- **N10** (info) Planer-Pool filtert eigene Arten nicht, nur die Reihenfolge schützt — Ort: index.html:68658–68690 (gsPPbuildDBContext) — Beleg: Die Schleife kennt kein `_gsListenEintrag`. Eine eigene Art mit `cat:'kraut'` passt über den `edible`-Zweig (cat enthält "kraut"), und `toxic` ist für tox null und Stufe 1–2 falsch. Eigene Arten stehen am Ende von DB (`DB.push`). Mit node über data/plants.v1.js gemessen: 4'537 Einträge, der 60. Treffer des Pools liegt bei Index 102 (`shade`, `full_sun`, `part_sun` gleich), `pool.length >= 60` bricht also lange davor ab. — Vorschlag: `if (!_gsListenEintrag(s)) continue;` an den Schleifenanfang. Die Regel gehört an eine Stelle und soll nicht an der Reihenfolge hängen.


## Blickwinkel: lader

Blickwinkel Lader/Speicher/Regression: Der Kern von S2 ist sauber. Startreihenfolge stimmt (Dedup bei 26605 vor dem Start-Aufruf bei 102117, gsStore ist da, der Nachlader ersetzt window.DB und der Lader läuft danach; nichts geht verloren oder doppelt). Der Lader ist idempotent (zweimal laufen gibt denselben Stand). Alle setItem-Rückgaben werden gelesen, der Voll-Speicher-Weg verliert nichts und erzeugt keine Dubletten. Normale Arten ändern sich nicht: der Lader überspringt sie als `doppelt`, Art-Vorschlag, „in DB“ und „Foto beitragen“ verhalten sich wie vorher; alle 4532 Listeneinträge haben ein numerisches tox 0..5, `_gsQuizArt` ändert den Quiz-Pool für sie nicht. gsMatchScanToDb deckt die vier Wege ab, Community-Einträge bleiben matchbar. Release-Eintrag (20 Einträge, Objekte {emoji,bold,text}, Emoji als Zeichen) und Archiv (626 Einträge, v33.79 vorn, keine Dublette, nichts verloren gegenüber main) sind in Ordnung. Auffälligkeiten: (1) Der Lader läuft bei jedem Pull-Takt und setzt dabei `_lastSearchResults` auf null, auch wenn sich nichts geändert hat; das „weitere Arten laden“ bleibt dadurch still stehen. (2) Die Rechnung kostet ca. 9,5 ms in Node (ohne eigene Arten) bei jedem Start und jedem Pull-Takt. (3) Zwei Caches fehlen in `_gsArtenListeNeu`. (4) Kein Löschweg für KI-Steckbriefe (USR_), und der Release-Satz „gehören deinem Konto“ stimmt für diese gerätelokalen Einträge nicht. Dazu kleinere Punkte.


### L1 · wichtig · BESTÄTIGT

**Pull-Takt leert _lastSearchResults: „weitere Arten laden“ zeichnet nichts mehr**

- Ort: index.html:26453 (_gsArtenListeNeu), 26552 (gsEigeneArtenLaden), 41040-41043 (loadMoreList)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: gsSyncUserDataOnLogin (periodischer Pull: alle 2 min bei sichtbarer Seite, bei Fokus mit 25 s Sperre) ruft den Lader mit 'anmelden'. Mit mindestens einer eigenen Art ist `erg.entfernt > 0` (die Arten werden bei jedem Lauf erst entfernt, dann neu angehängt), also läuft `_gsArtenListeNeu()` (26552), und die setzt `window._lastSearchResults = null` (26453). loadMoreList entfernt den Knopf (`oldBtn.remove()`, 41039), liest `validRes = window._lastSearchResults || []` (41040), `slice` ist leer, `return` (41043): kein Knopf, keine Karten.
- Szenario: Person mit mindestens einer eigenen Art scrollt die Suchliste und sieht „weitere Arten laden“. Zwischen Anzeige und Tipp läuft ein Pull-Takt (alle 2 min, oder beim Zurückkehren in die App). Der Tipp lässt den Knopf verschwinden und zeichnet nichts; auch der IntersectionObserver-Pfad endet an derselben Stelle. Die Liste hört still auf, bis die Person neu sucht oder filtert. Gilt auch nach einem Scan-Löschen/Speichern, das den Lader ruft.
- Vorschlag: Nur zurücksetzen, wenn sich die Menge der eigenen Arten wirklich geändert hat (Signatur aus ids vergleichen, bei gleicher Signatur früh zurück, ohne entfernen/anhängen). Und `_lastSearchResults` nicht auf null setzen, sondern neu aufbauen bzw. nur invalidieren und loadMoreList bei null die Suche erneut rechnen lassen (`renderList()`).


### L4 · wichtig · NICHT BESTÄTIGT

**Kein Löschweg für KI-Steckbriefe (USR_); Release-Text „gehören deinem Konto“ stimmt für sie nicht**

- Ort: index.html:21851-21881 (gsScanHistDelete / gsScanHistDeleteAll), 90429 (GS_KEEP_ON_LOGOUT), 82047 (Release-Satz)
- Skeptiker: nicht bestätigt (info), nicht bestätigt (info)
- Beleg: gsScanHistDelete und gsScanHistDeleteAll („Alle Scans löschen“, Meldung „Scan-Historie geleert“) fassen `gs_user_species_db` nicht an. `gs_user_species_db` ist gerätelokal (nicht im Blob, nicht im Snapshot, nicht im Backup) und steht in GS_KEEP_ON_LOGOUT mit uid-Stempel. Der Release-Satz lautet: „🔒 Nur deine: die Arten gehören deinem Konto. Nach dem Abmelden stehen sie nicht mehr in der Liste.“
- Szenario: Person löscht alle Scans und liest „Scan-Historie geleert“; die eigene Art bleibt in Liste und Suche stehen. Nur „Alle Daten löschen“ oder Konto löschen räumen sie. Wer das Gerät wechselt, findet die Arten nicht wieder, obwohl der Text von „deinem Konto“ spricht. Beim Konto auf dem Gerät bleibt nur der Stempel der uid.
- Vorschlag: Löschen eines Scans bzw. aller Scans entfernt den zugehörigen USR_-Eintrag über `_gsEigeneArtVergessen`, oder der Dialog sagt, dass der Steckbrief bleibt. Den Satz im Release-Eintrag auf „auf diesem Gerät“ ändern, sofern die Steckbriefe nicht in den Blob gehen.

- Gegenstimme: Nicht als „wichtig“ bestätigt. Das Gerüst stimmt, die Schlüsse daraus halten nicht.

STIMMT (selbst nachgelesen):
- gsScanHistDelete (index.html:21845-21867) und gsScanHistDeleteAll (21868-21881) fassen `gs_user_species_db` nicht an. Sie räumen nur `gs_scan_history` und `gs_confirmed_species` und rufen danach gsEigeneArtenLaden. Der Lader liest die KI-Steckbriefe aus der Ablage neu ein, also bleibt ein USR_-Eintrag in der Liste.
- `gs_user_species_db` steht nicht in STATE_KEYS, im Blob oder im Backup. Im Quelltext kommt der Schlüssel nur in 26434, 36661 und 90429 vor. Weg gehen die Steckbriefe nur über `clearAllData` und „Konto löschen“, beide per `localStorage.clear()`.
- Die USR_-Einträge stehen nicht in `_gsBuildScanHistList` (21807-21842). Es gibt in der Oberfläche keinen Griff zum Löschen.

WIDERLEGT oder abgeschwächt:
1. Es ist keine Projekt-Regel verletzt und es gibt keinen Schade

- Gegenstimme: Die Beobachtung stimmt, die Einstufung „wichtig“ und der Vorschlag nicht.

STIMMT (am Quelltext in /tmp/claude-0/pr377/index.html belegt):
- gsScanHistDelete (21845-21868) und gsScanHistDeleteAll (21869-21881) lesen und schreiben gs_user_species_db nicht. Es gibt keine Stelle, die einen einzelnen KI-Steckbrief (USR_) entfernt. Nur „Alle Daten löschen“ (clearAllData, 60771: localStorage.clear) räumt ihn.
- gs_user_species_db steht nur in GS_KEEP_ON_LOGOUT (90429). Im state-Blob steht es nicht (der Blob führt gs_confirmed_species, 60425). Das Zurücklesen von `user_species` gibt es nirgends (nur der POST bei 36748).

WIDERLEGT oder überzogen:
1. Kein Rückschritt durch S2. Auf origin/main (2c44e01) lag gs_user_species_db genauso ohne Löschweg, wurde aber beim Start nicht in DB geladen. S2 macht den Eintrag nur sichtbar. Die Lücke ist bekannt und als offene Entscheidung notiert: STATUS.md:66-


### Kleinere Funde (nicht von Skeptikern geprüft)

- **L2** (klein) Lader rechnet bei jedem Start/Pull-Takt über alle 4532 Einträge, auch ohne eigene Arten — Ort: index.html:26510-26552 (gsEigeneArtenLaden) — Beleg: Gemessen in Node an dem extrahierten Rumpf: ca. 9,5 ms mit 0 eigenen Arten (`DB.forEach(merke)` mit `_gsNormLat` über alle Einträge, bevor die Listen aus dem Speicher gelesen werden), 13-17 ms mit 3, 30-40 ms mit 584. Nach einer Invalidierung kommen der Neuaufbau von `_gsLatIndex` (ca. 10 ms) und des Suchindex (ca. 25 ms) dazu. Auf einem Telefon rund das 4- bis 6-fache. — Vorschlag: Zuerst `gs_confirmed_species` und `gs_user_species_db` lesen; sind beide leer und `_gsEigeneArtenStand` zeigt 0 geladen, sofort zurück. Die Bekannt-Mengen aus `_gsLatIndex` nehmen statt neu mit `_gsNormLat` zu rechnen.

- **L3** (klein) _gsArtenListeNeu deckt zwei weitere an DB gebundene Caches nicht ab — Ort: index.html:57622-57645 (_gsWissenLinkCache / gsWissenFindSpecies), 82616/82641 (_gsUnsafeBinomCache, _gsUnsafeBinomLen), Liste 26446-26453 — Beleg: `_gsWissenLinkCache` ist eine Name→{id,name,lat,emoji}-Zuordnung, die nie zurückgesetzt wird und nicht in der Liste von `_gsArtenListeNeu` steht. `_gsUnsafeBinomCache` hängt an `db.length`, steht ebenfalls nicht in der Liste. — Vorschlag: Beide in `_gsArtenListeNeu` zurücksetzen (`_gsWissenLinkCache = {}`, `_gsUnsafeBinomCache = null; _gsUnsafeBinomLen = -1`) und einen Fall in `robust_check`, der jeden `DB.length`-Cache gegen die Liste hält.

- **L5** (klein) Alte ungestempelte Steckbriefe werden beim Lesen dem ersten passenden Konto zugeschrieben — Ort: index.html:26536-26545 — Beleg: Beim Lesen werden Einträge ohne uid mit der uid der gerade angemeldeten Person gestempelt und zurückgeschrieben (über `_gsListeLesen`, das Nicht-Objekte verwirft). — Vorschlag: Ungestempelte Einträge entweder nur dem Konto zuordnen, dessen Scan-Historie dieselbe Art enthält, oder bewusst als „gerätegemeinsam“ stehen lassen und das im Kommentar sagen.

- **L6** (klein) Dublettenprüfung des Laders enger als die des Scan-Matchers — Ort: index.html:26510-26552 vs. 18371-18424 (gsMatchScanToDb) — Beleg: Der Lader erkennt eine Dublette am gleichen Namen (klein geschrieben) oder am gleichen `_gsNormLat`-Binomen; gsMatchScanToDb kennt zusätzlich Synonyme und Namensteile. — Vorschlag: Dieselbe Rückfallkette wie gsMatchScanToDb verwenden (oder deren Funktion rufen) und Treffer als `doppelt` zählen.

- **L7** (info) Verhaltens- und Randpunkte, kein Fehler — Ort: index.html:40246 (gsIsSpeciesKnown), gsAutoFillLookalikes, gsNormalizeCatEmojis, 36649-36780 (gsAutoEnrichNewSpecies), gsArtenZahlen — Beleg: (a) Ein Scan mit mindestens 95 % einer Art, die nicht in der Liste steht, löst jetzt einen `species_proposals`-POST aus, den früher das DB.push in der Sitzung unterdrückte; gewollt, der Server dedupliziert über den Pending-Schlüssel. (b) gsIsSpeciesKnown zählt eigene Arten mit, wirkt aber nur auf die lokale `gs_proposal_queue`. (c) gsAutoFillLookalikes und gsNormalizeCatEmojis ändern eigene Arten einmal; die Änderung geht beim nächsten Lader-Lauf verloren, weil sie neu aus dem Speicher gebaut we — Vorschlag: Zählungen mit „deine“ kennzeichnen, wo sie eigene Arten enthalten; bei (c) die Änderung vor dem Zurückschreiben in den Speicher legen oder nach dem Lader erneut anwenden.
