# Aufträge für Codex

Arbeitsweise und Spuren: `docs/CODEX.md`. Aufträge 1 bis 6 stehen als Fragen auf dem Brett (`node scripts/austausch.mjs zeige <id>`):
1 `2026-12-24-a7bdccba` · 2 `2026-12-24-6279fe4e` · 3 `2026-12-24-f64fa49e` · 4 `2026-12-24-d7b93d95` · 5 `2026-12-24-af306b81` ·
6 `2026-12-24-a8042589`. 1 bis 5 sind fertig, 6 geht in den zweiten Durchgang (unten). Antworten zu 7 und höher gehen an die Sammelfrage `2026-12-24-02843e4b`.

Messen heisst hier: `index.html` von `main` im Browser (Playwright, Netz gesperrt), so wie es die Prüfstände in `scripts/` tun.

## 7 · Inventur aller offenen Befunde (Spur B, zuerst, weil Spur C davon lebt)
Auf dem Brett sind 124 Befunde offen, manche Wochen alt. Prüfe jeden einzeln auf `main`: Besteht er noch? Die
44, die Auftrag 28 schliesst, lässt du aus. Stelle ihn nach, verlass dich
nicht auf den Text. `docs/codex/befunde.json`: `[{id, urteil: besteht|behoben|nicht_pruefbar, beleg, wirkung: gefahr|datenverlust|
falsche_anzeige|aerger|unsichtbar, aufwand: klein|mittel|gross, dateien, braucht_fernando: true|false}]`. Pushe nach je 20 Befunden.
Nichts selbst schliessen; behobene schliesst die Auftraggeber-Sitzung nach einer Stichprobe.

## 8 · Fehler beheben (Spur C, dauernd)
Nimm aus `befunde.json` (Branch der Spur B) die bestätigten mit `braucht_fernando: false`, zuerst gefahr, dann datenverlust, dann
falsche_anzeige, bei Gleichstand den kleineren Aufwand. Solange die Datei fehlt, prüfe selbst Befunde mit kleinem Aufwand.
1. `node scripts/austausch.mjs wer <Funktion>`: ändert sie gerade jemand, nimm einen anderen Befund. Sonst `nehme <id>` und pushen.
2. Lies, was zur Stelle schon bekannt ist: `grep -n "<Funktion>" docs/CLAUDE-TAGEBUCH.md docs/memory/*.md`.
3. Erst der Fall im passenden Prüfstand, der auf dem alten Stand rot ist. Dann die kleinste Änderung, die ihn grün macht. Dann jeden Teil
   einzeln zurückbauen: der Fall muss wieder rot werden.
4. Acht bis zwölf Behebungen ergeben einen PR als Entwurf (jeder Merge kostet einen der wenigen Baue), ohne neue Versionsnummer. Im Text je Behebung: Befund-ID, vorher,
   nachher, welcher Fall. Zum Vermerk `[CF-Pages-Skip]`: `docs/CODEX.md`.
5. Ist die CI grün, melde es auf dem Brett. Ist sie rot, behebe die Ursache zuerst.

## 9 · Zwanzig Menschen benutzen die App (Spur B)
Spiele zwanzig ganze Wege im Browser durch, je mit einer anderen Person: Kind mit Tablet, Grossmutter mit grosser Schrift, Gärtner mit 200
Pflanzen, Pilzsammler ohne Empfang, Neuling ohne Konto, jemand auf Französisch, jemand mit vollem Speicher, nur Tastatur. Jeder Weg hat
mindestens zehn Schritte und ein Ziel. Halte fest: Fehler in der Konsole, Sackgassen, abgeschnittener Text, Meldungen ohne Folge,
Deutsch in anderer Sprache, verlorene Eingaben. `docs/codex/wege.json`: `[{person, ziel, erreicht, schritte, funde: [{schritt, was,
erwartet, nachstellen}]}]`.

## 10 · Grenzwerte (Spur B)
Nimm die Funktionen in `index.html`, die nur rechnen oder Text verarbeiten (Datum, Kalenderwoche, Fälligkeit, Mengen, Escaping,
Namensvergleich, Ort runden). Prüfe jede mit einem Skript gegen Regeln, die immer gelten müssen, mit tausend zufälligen und allen
schwierigen Eingaben: leer, `null`, `NaN`, Zeitumstellung, Schaltjahr, Jahreswechsel, Zeitzonen UTC und Zürich, Umlaute, Emoji,
sehr lange Texte. `docs/codex/grenzwerte.json` nur mit Verstössen: `[{funktion, eingabe, ergebnis, regel, wirkung_in_der_app}]`.
Ein Verstoss ohne erreichbaren Weg in der App kommt mit `wirkung_in_der_app: null` hinein.

## 11 · Messen die Prüfstände überhaupt etwas? (Spur B)
Baue kleine Fehler in die Funktionen der Sicherheitslinie ein (`_gsArtAnzeige`, `gsIstEssbar`, `gsIstGiftig`, `_gsLinaSicherheit`,
`_gsLinaZusageMehr`, `_gsNotfallStufe`, `_gsToxOffen`, `escHtml`, `_gsOcStr`, `gsSanitizeHtml`): eine Bedingung umdrehen, eine Zeile
weglassen, eine Grenze verschieben. Höchstens zehn je Funktion, je einer auf einer Kopie, nie committen. Fahre den passenden Prüfstand.
`docs/codex/luecken-tests.json`: `[{funktion, aenderung, pruefstand, bemerkt: true|false, fehlender_fall}]`. Die nicht bemerkten sind das
Ergebnis. Für sie schreibst du den fehlenden Fall als fertigen Code dazu.

## 12 · Alle sichtbaren deutschen Texte (Spur D)
Lies die Texte in `GS_I18N_JS_STRINGS` und den `data-i18n`-Elementen. Suche: Rechtschreibung, unverständliche Sätze, Fachwörter und
Englisch ohne Not, „ß“ statt „ss“, Wechsel zwischen Du und Sie, zwei Wörter für dieselbe Sache, zu lange Knöpfe, Zusagen, die die App nicht
hält. Dazu die fest eingebauten Tabellen mit Fassungen in fr, it, en, es: stimmt jede mit dem Deutschen überein? Bei Warntexten zählt jede
Abweichung. `docs/codex/texte.json`: `[{schluessel, sprache, alt, neu, grund, warntext: true|false}]`.

## 13 · Tödliche Doppelgänger und Pilze (Spur A)
Befunde `2026-12-22-6f1a0b07` (118 essbare Einträge ohne Hinweis auf den tödlichen Doppelgänger ihrer Gattung), `2026-12-23-6f1a0b08`,
`2026-11-19-a24a` (Pilze, die die Liste milder zeigt als das Register). Je Eintrag eine Fachquelle: VAPKO, Tox Info Suisse, DGfM,
WSL SwissFungi, Universitäten. `docs/codex/doppelgaenger.json`: `[{id, lat, name, stufe_liste, stufe_quelle: Wortlaut, doppelgaenger:
[{lat, name_de, unterschied, gefahr}], belege}]`. Beginne mit den Pilzen und den Doldenblütlern.

## 14 · Falsche Namen (Spur A)
Befunde `2026-12-22-5890d2c0` (554 Namen, die GBIF nicht kennt), `2026-12-08-5f95`, `2026-12-08-9533`, `2026-12-02-d456`,
`2026-12-02-1956`. Gleiches Format wie Auftrag 5: `docs/codex/namen.json`. Ein Name gilt nur als berichtigt, wenn zwei Quellen zum selben
Namen führen; sonst `sicher: false`. Eine Berichtigung, durch die eine giftige Art harmlos würde oder umgekehrt, kommt zuerst.

## 15 · Heilmittel und Rezepte (Spur A)
Die mitgelieferten Heilmittel (82, davon 29 ohne Quelle, Befund `2026-12-22-b7bea48a`) und die mitgelieferten Rezepte. Quellen: EMA/HMPC, ESCOP, BfR,
Tox Info Suisse. `docs/codex/heilmittel.json`: `[{name, pflanze, behauptung_app, belegt: ja|teilweise|nein, wortlaut, nicht_bei:
[schwangerschaft|stillzeit|kinder|leber|medikament …], hoechstmenge, roh_giftig, belege}]`. Gefährliches zuerst, dafür sofort ein eigener
Befund mit `--dringlichkeit dringend`.

## 16 · Schutz in der Schweiz (Spur A)
Welche Arten der Liste sind bundesweit geschützt (NHV, Anhang 2) oder stehen auf der Roten Liste (BAFU, Info Flora, SwissFungi)? Dazu die
Sammelregeln für Pilze je Kanton (Schontage, Menge). `docs/codex/schutz.json`: `{arten: [{id, lat, schutz, rote_liste, belege}],
kantone: [{kanton, menge_kg, schontage, sonst, stand, belege}]}`. Nur amtliche Quellen.

## 17 · Zwei Geräte, schlechtes Netz (Spur B)
Schreibe ein Skript nach dem Vorbild von `scripts/sync_check.js`, das zwei Geräte und einen gestellten Server zufällig handeln lässt: Pflanze
anlegen, ändern, löschen, offline gehen, neu laden, abmelden, Konto wechseln, Speicher voll. Nach jeder Folge muss gelten: nichts
Eingetragenes ist verschwunden, nichts Gelöschtes kommt zurück, kein Konto sieht Daten des anderen, beide Geräte zeigen am Ende
dasselbe. Mindestens 1000 Folgen mit gespeicherter Startzahl. `docs/codex/zwei-geraete.json` mit der kürzesten Folge je Verstoss, das
Skript daneben. Halte die Funde gegen die offenen Befunde, damit Bekanntes nicht doppelt kommt.

## 18 · Server-Code lesen (Spur B)
`supabase/functions/` und `supabase/migrations/`, nur lesen: falsche Spalten, fehlende Fehlerbehandlung, Zeitzonen, doppelte
Meldungen, Abfragen ohne Grenze, Regeln, die ein Konto auf Zeilen eines anderen lassen. Die reinen Module in `_shared/` kannst du mit `node`
ausführen, die Zugriffsregeln mit `scripts/rls_check.js`. `docs/codex/server.json`: `[{datei, zeile, was, wirkung, nachgestellt: wie|null,
schon_auf_dem_brett: Id|null}]`.

## 19 · Schnell und schlank (Spur B)
Miss und nenne Zahlen: Startzeit bei vierfach gedrosselter CPU (je fünf Läufe, Median und Streuung), die zehn längsten Blockaden, Speicher
nach fünfzigmal Öffnen und Schliessen jedes Fensters, Zuhörer und Zeitgeber, die liegen bleiben, Funktionen ohne einen einzigen
Aufrufer (auch in `onclick`-Texten und zusammengesetzten Namen suchen), doppelte Funktionen. `docs/codex/tempo.json`. Vorschläge nur mit
gemessenem Gewinn, vorher und nachher.

## 20 · Ohne Maus, ohne Sehen (Spur B)
Jeden Hauptbildschirm und die zwanzig wichtigsten Fenster nur mit Tastatur bedienen und den Accessibility-Baum lesen: fehlende Namen,
Fokus verloren, Fokus hinter dem Fenster, Escape schliesst nicht, Bild ohne Text, Zustand nicht angesagt, Schrift 200 Prozent.
`docs/codex/zugang.json`: `[{ort, was, wcag, nachstellen}]`. Was `a11y_check`, `touch_check` und `contrast_check` schon melden, weglassen.

## 21 · Neue Änderungen gegenprüfen (Spur B, dauernd)
Jeden neuen Merge auf `main` und jeden offenen PR, der kein Entwurf ist, einmal je Commit: Was geht kaputt, das vorher ging? Eigene
Eingaben schreiben, alt gegen neu im Browser vergleichen. Einen bestätigten Fehler sofort als `neu befund --an` an den Branch des
Verfassers, mit Commit-ID. Nichts gefunden: eine Zeile in `docs/codex/gegenpruefung.md` mit Commit-ID und was du geprüft hast.

## 22 · Findet Lina, was Menschen meinen? (Spur D)
Schreibe blind 600 Pflanzen- und Pilznamen, wie Leute sie sagen: Alltag, Mehrzahl, Mundart, Tippfehler, dazu fr, it, en, es. Je Name die
gemeinte Art mit Quelle. Danach messen mit `_gsArtenTreffer("Kann ich <Name> essen?")`: richtig, falsch, nichts. Bekannt: „Tomaten“ findet
nichts (`2026-12-17-3cb3`), „Wandelröschen“ auch nicht (`2026-12-08-60ab`). `docs/codex/namen-alltag.json`: `[{name, sprache, lat, beleg,
treffer: richtig|falsch|nichts, gefunden}]`. Ein falscher Treffer, der eine giftige Art harmlos erscheinen lässt, kommt zuerst.

## 6 · Zweiter Durchgang (Spur A und D, dauernd)
Der erste Durchgang war ein Namensabgleich mit vier Quellen: 16 Belege, 1'367 ohne. Jetzt in die Tiefe, in kleineren Paketen zu 20. Zuerst die 142
Einträge in Gattungen mit giftigen Arten, davon die 29 mit Gattungswarnung ganz vorn. Je Art: Name erst klären (Synonym, Einlesefehler),
dann Fachliteratur, Floren und Giftnotrufe in mehreren Sprachen. Neu je Eintrag: `gesucht_in: [Quellen, die du wirklich geöffnet hast]`, auch bei
`kein_beleg`. Ohne diese Liste weiss niemand, was „kein Beleg“ wert ist. Dateien `docs/codex/ungeprueft/tief-001.json`.

## 23 · Notfälle, die Lina nicht erkennt (Spur C, zuerst)
Deine Messung aus Auftrag 2 stimmt, nachgemessen auf v33.152: 286 von 500 Notfällen ohne Reaktion, zwei Fehlalarme. Behebe das in `_gsNotfallStufe`
und dem, was dazugehört. Seit v33.152 kann auch die KI einen Notfall melden (`[[NOTFALL]]`), aber erst nach ihrer Antwort und nur mit
Empfang; die Erkennung im Gerät bleibt die erste Wand.
**Abgrenzung (24.12., 10:36 UTC):** Die Sitzung Hauptfunktionen hat ein eigenes, noch nicht gepushtes Paket für Stich und Biss, Mundart, Rauchgas, getrunkene
Farbe und „Pizza“. Diese Themen lässt du aus. Deins sind Atemnot, Bewusstsein, Verschlucktes, Knopfbatterie, Blutung, Sturz, Pilzgericht mit
Beschwerden und die Sprachen de, fr, it, en, es. Sie ändert `_gsNotfallRegeln`, `_gsNotfallStichRegeln`, `_gsNotfallStufe` und `_gsMundart`: Schreib deine
Regeln darum in eine eigene Funktion mit genau einem Aufruf in `_gsNotfallStufe`. So lassen sich beide Pakete ohne Streit zusammenführen.
1. Lies zuerst `docs/memory/07-lina.md`, `docs/NOTFALL-STILL-R7-R8-2026-12-24.md` (Branch des Koordinators
   `claude/quirky-ritchie-7fkc3f` oder `main`) und den Code samt Kommentaren. Dort steht, welche Wörter schon Fehlalarme auslösten.
2. Lass VOR der ersten Änderung zwei Unteragenten ohne Wissen über den Code je 300 neue Notfälle und 300 harmlose Sätze schreiben und
   lege sie weg. An ihnen misst du nur einmal, ganz am Schluss. Deine 1000 Sätze sind zum Arbeiten da.
3. Baue Regeln für Klassen (Symptom und Auslöser, Sprache, Satzbau), keine Liste der 286 Sätze. Reihenfolge: Atemnot, Bewusstsein,
   Kind oder Tier hat etwas geschluckt, Pilzgericht mit Beschwerden, Knopfbatterie, starke Blutung, Sturz.
4. Bedingungen: kein bisher erkannter Satz wird leiser (auch nicht in `scripts/_notfall_saetze.json`), kein neuer Fehlalarm auf den bekannten harmlosen
   Sätzen, höchstens einer von 100 auf den weggelegten. `sensor_check`, `scan_check`, `nutzersicht_check` grün.
5. Deine Sätze kommen als neue Gruppe in den Prüfstand. PR als Entwurf mit der Tabelle je Sprache, vorher und nachher, bekannte und
   weggelegte Sätze getrennt.

## 24 · Lina schweigt bei zwei Arten (Spur C)
Deine Klassen 1 bis 3 aus Auftrag 1, Klasse 1 ist nachgestellt: „Maiglöckchen nein, die sind giftig. Tollkirsche ja.“ bleibt ohne
Warnung. Behebe 1 bis 3 in `_gsLinaSicherheit` und `_gsLinaZusageMehr`: eine Warnung in der Antwort gilt nur für die Art, zu der sie gehört.
Es darf nur mehr gewarnt werden, nie weniger, gemessen an allen Paaren aus `scripts/` und deinen 162. Klassen 4 und 5 (unnötige
Warnungen) baust du nicht; schreib dafür einen Vorschlag mit Zahlen, Fernando entscheidet. Dazu die Befunde `2026-12-01-5760`, `2026-12-02-4513`, `2026-11-25-a9d6`.
`2026-12-08-dc96` ist in v33.154 einer anderen Sitzung fertig: Beginne erst, wenn v33.154 auf `main` ist, bis dahin nimm den nächsten Auftrag.

## 25 · Giftpflanzen in die Liste (Spur C)
Aus `giftpflanzen.json` und deinem Befund `2026-12-24-19d61f6c`. Tabak, Rosskastanie, Kaiserkrone, Gelbe Narzisse und die übrigen belegten
Einträge zeigen auf der Karte heute „nicht geprüft“ und zugleich „Junge Blätter … verwendbar“. Baue:
1. Der Verwendungssatz verschwindet bei jeder ungeprüften Art (`_gsToxOffen`), nicht nur bei den belegten. Die Stelle mit `SATZ` in
   `index.html` tut es heute erst ab Stufe 2.
2. Belegte Arten bekommen Stufe, Warnung, Teile und Quelle in `data/plants.v1.js`; fehlende wie Rizinus, Engelstrompete, Paternostererbse,
   Ruhmeskrone, Zimmerkalla, Kermesbeere, Lorbeerrose kommen neu hinein. Lies vorher `docs/ARTEN-DATEN.md`. Stufen nur nach oben. Wo Quellen
   sich widersprechen, gilt die strengere. Leite die Zahl aus dem Wortlaut nach EINER Tabelle ab, die im PR steht.
3. Giftige Teile essbarer Pflanzen (`teile`) als Warntext an der Art, ohne sie als giftig einzustufen.
Neue Adresse der Datei nicht vergessen (`?v=`, in `index.html` und `sw.js`, Prüfsumme in `robust_check`). Je Stufe eine Gegenprobe: Was sagt Lina
vorher und nachher? Kein Rezept und keine Sammelzeit darf dadurch etwas Giftiges neu zeigen.

## 26 · Gefahr für Tiere (Spur C)
`docs/BAUAUFTRAG-TIERGEFAHR.md` ist der Bauplan, deine 40 Angaben aus `tiergefahr.json` sind die Daten. Sieh zuerst mit `wer` und auf dem
Brett (`zeige 2026-12-23-634aa7b0`) nach, ob schon jemand baut; dann baue nur, was fehlt. „Giftig ohne Angabe zur Schwere“ heisst auf dem
Bildschirm nie „leicht“. Für Pflanzen ohne Angabe bleibt der heutige Satz, dass die Liste nichts über Tiere weiss.

## 27 · Zweite Meinung zu den Gift-Angaben (Spur A)
Frage `2026-12-23-4c1448f6` (elf Pilze und Ginkgo) und deine eigenen Belege aus den Aufträgen 3 und 4: Ein Unteragent, der die Dateien nicht geschrieben
hat, öffnet jede Quelle neu und prüft Zitat, Artname und Aussage. `docs/codex/zweitpruefung.json`: `[{datei, id_oder_lat, zitat_stimmt,
art_stimmt, aussage_gedeckt, anmerkung}]`. Abweichungen berichtigst du und nennst sie.

# Bau-Pakete (24.12.2026, C1 bis C3)

Für alle gilt der Ablauf aus Auftrag 8: erst nachstellen, dann der rote Fall, dann die kleinste Änderung, dann zurückbauen. Ein Befund, der auf `main` nicht
mehr besteht, kommt als „behoben“ in deine Antwort statt in den Code. Vor jeder Funktion `node scripts/austausch.mjs wer <Funktion>`. Nennt es
jemanden ausser `focused-volta` (siehe 28), lass den Punkt weg und schreib es dazu. Die Texte: `node scripts/austausch.mjs zeige <id>`.

## 28 · 44 fertige Reparaturen auf die Webseite bringen (C1, vor allem anderen)
Auf `origin/claude/focused-volta-3uhkvp` liegen seit dem 23.12. 44 fertige Punkte aus neun Bereichen, je mit Prüfstand. Sie kamen nie auf
`main`, weil `main` weitergezogen ist. Das ist mehr als ein Drittel aller offenen Befunde.
1. Neuer Branch `claude/codex-bauen-28` von `origin/main`, dann `git merge origin/claude/focused-volta-3uhkvp`. Konflikte: `index.html` (8 Stellen), `sw.js`,
   `data/releases.v1.js`, `STATUS.md`, `docs/CLAUDE-TAGEBUCH.md`, `scripts/nutzersicht_check.js`. Den fremden Branch änderst du nicht.
2. Bei jeder Stelle beide Absichten lesen und beide erhalten. An Gift, Notfall und Warnungen gewinnt immer die Fassung von `main`.
   Die Versionsnummer v33.141 dieses Branches ist vergeben: Version, Release-Eintrag und Cache-Name bleiben auf dem Stand von `main`.
3. Prüfe auch, was ohne Konflikt zusammenfloss: Für jede Funktion, die beide Seiten geändert haben, der Vergleich alt gegen neu im Browser. Alle
   Prüfstände, die der Branch geändert hat, lokal grün, dazu `node --check` für jede Skriptdatei.
4. Gegenprobe an der Sicherheitslinie: `_gsNotfallStufe` auf deinen 1000 Sätzen, `_gsLinaSicherheit` auf deinen 162 Paaren und Stufe, essbar und giftig für alle
   Einträge der Liste sind gleich wie auf `main`.
5. PR als Entwurf mit der Liste der 44 Punkte. Was sich nicht sauber zusammenführen lässt, kommt heraus und wird benannt.

## 29 · Schwacher Empfang und Start (C2)
- `2026-11-11-1243`: `networkFirst` in `sw.js` wartet ohne Frist, mit einem Balken Empfang bleibt die Seite weiss. Nach kurzer Frist die App aus dem
  Cache zeigen, das Netz im Hintergrund weiterlaufen lassen. Die Frist an einem gedrosselten Netz messen.
- `2026-11-11-9400`: jede Adresse mit anderem `?…` legt eine eigene Kopie der 6-MB-Seite ab. Eine genügt.
- `2026-11-16-0ea0`: fremde Bilder nicht über den Worker holen, wenn der Host dort gesperrt ist.
- `2026-11-11-21ed`: der Tipp auf eine Mitteilung lädt die laufende App neu. Eine Nachricht an das offene Fenster, das `_gsAppRuhig()` fragt.
Prüfstand `offline_check`. Ein Fehler hier legt die App für alle lahm: Prüfe Neuinstallation, Update von der vorigen Version und ganz offline.

## 30 · Suchen und Abbrechen (C2)
- `2026-11-11-5e72`: drei Suchen (`gsCommunitySearch`, `gsKnowledgeGlobalSearch`, `gsFriendsSearchTrigger`) zeigen die zuletzt angekommene statt der
  zuletzt gefragten Antwort. Suche danach dieselbe Bauform in der ganzen Datei.
- `2026-11-16-8186`: `callAI` und `callVisionAI` nehmen `opts.signal`; der Knopf „Abbrechen“ im Scanner bricht die Anfrage wirklich ab, und ein Abbruch
  ist kein Fehler auf dem Bildschirm. Der Satz nach dem Abbrechen muss weiter stimmen.
- `2026-11-19-f05b` und `2026-11-19-dee0`: Antworten, die nach einem Kontowechsel bei der nächsten Person landen.

## 31 · Speicher und Konto (C3, auf dem Kopf von 28 aufbauen)
`2026-12-02-e4cb`, `2026-12-08-faf0`, `2026-11-19-db62`, `2026-11-19-e3ad`, `2026-12-08-7f19`, `2026-11-24-4caa`, `2026-11-24-f70e`, `2026-11-19-3dee`,
`2026-12-08-a072`. PR 432 arbeitet am Abgleich je Feld: seine Funktionen lässt du in Ruhe. Zuerst schreibst du je Befund auf, welche Daten wer
verliert, und beginnst mit dem schlimmsten. Prüfstände `sync_check`, `speicher_check`, `backup_check`, `sicherheit_check`.

## 32 · Artenliste, Namen und Mengen (C3)
- Lina findet „Tomaten“ und „Wandelröschen“ nicht: `2026-12-17-3cb3`, `2026-12-08-60ab`. Regel für alle Alltagsnamen, die in genau einer
  Art stecken, keine Einzelliste. Kein Name darf dadurch auf eine harmlosere Art zeigen als vorher.
- `2026-11-25-dedf` Latein in Kleinbuchstaben ist trotzdem ein Pilz, `2026-12-01-066b` „toxisch“ und „phototoxisch“ sperren das Sammeln.
- `2026-12-01-dcee` Weissdorn ohne Erntezeit (mit Quelle), `2026-12-22-2c259d47` Rezept zeigt ins Leere, `2026-12-08-017f` Ernte zählt „Bund“ als Stück und Liter gar nicht.
- Die sechs sicheren Namen aus deiner `einlese-namen.json`. Alte Kennungen bleiben, damit Favoriten und Sammlungen nichts verlieren.
Zum Schluss: Stufe, essbar und giftig für alle Einträge vorher und nachher vergleichen, jede Abweichung im PR begründen.

## 33 · Meldungen, Kompass, Zeit (C2)
- `2026-11-25-72ca` und Idee `2026-11-25-bd8a`: lokale Meldungen über `registration.showNotification`, sonst erscheinen sie auf Android nie. Tipp darauf öffnet
  die richtige Stelle, ohne neu zu laden (Auftrag 29).
- `2026-11-11-9ca0`: Kompass und Lichtmesser brauchen `deviceorientationabsolute`; ohne Nordrichtung sagt die App das.
- `2026-11-11-000a`: Tag des Jahres in der Sommerzeit. Eine Funktion für alle Stellen, an allen 366 Tagen und um Mitternacht geprüft.

## 34 · Schnellere und schärfere Prüfstände (C2)
Ein CI-Lauf dauert rund 27 Minuten und bremst jede Version. Miss die Dauer je Prüfstand und je Fall, dann beschleunige die zehn langsamsten: auf Ereignisse
warten statt feste Pausen, den Browser einmal starten, unabhängige Fälle gleichzeitig (Idee `2026-12-21-f7ef0575`). Kein Fall fällt weg, keiner wird
weicher: Baue für jeden geänderten Fall den alten Fehler einmal ein, er muss weiter rot werden. Dazu `2026-12-23-27f30859` und die fehlenden
Fälle aus Auftrag 11. `.github/` bleibt unberührt; braucht es dort etwas, schreib den Vorschlag in die Antwort. Vorher und nachher in Minuten.
