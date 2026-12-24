# Aufträge für Codex

Arbeitsweise und Spuren: `docs/CODEX.md`. Aufträge 1 bis 6 stehen als Fragen auf dem Brett (`node scripts/austausch.mjs zeige <id>`):
1 `2026-12-24-a7bdccba` · 2 `2026-12-24-6279fe4e` · 3 `2026-12-24-f64fa49e` · 4 `2026-12-24-d7b93d95` · 5 `2026-12-24-af306b81` ·
6 `2026-12-24-a8042589`. 1 bis 5 sind fertig, 6 geht in den zweiten Durchgang (unten). Antworten zu 7 und höher gehen an die Sammelfrage `2026-12-24-02843e4b`.

Messen heisst hier: `index.html` von `main` im Browser (Playwright, Netz gesperrt), so wie es die Prüfstände in `scripts/` tun.

## 7 · Inventur aller offenen Befunde (Spur B, zuerst, weil Spur C davon lebt)
Auf dem Brett sind 124 Befunde offen, viele Wochen alt. Prüfe jeden einzeln auf `main`: Besteht er noch? Stelle ihn nach, verlass dich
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
1. Lies zuerst `docs/memory/07-lina.md`, `docs/NOTFALL-STILL-R7-R8-2026-12-24.md` (Branch des Koordinators
   `claude/quirky-ritchie-7fkc3f` oder `main`) und den Code samt Kommentaren. Dort steht, welche Wörter schon Fehlalarme auslösten.
2. Lass VOR der ersten Änderung zwei Unteragenten ohne Wissen über den Code je 300 neue Notfälle und 300 harmlose Sätze schreiben und
   lege sie weg. An ihnen misst du nur einmal, ganz am Schluss. Deine 1000 Sätze sind zum Arbeiten da.
3. Baue Regeln für Klassen (Symptom und Auslöser, Sprache, Satzbau), keine Liste der 286 Sätze. Reihenfolge: Atemnot, Bewusstsein,
   Kind oder Tier hat etwas geschluckt, Pilzgericht mit Beschwerden, Knopfbatterie, Stich mit Schwellung im Hals, starke Blutung, Sturz.
4. Bedingungen: kein bisher erkannter Satz wird leiser (auch nicht in `scripts/_notfall_saetze.json`), kein neuer Fehlalarm auf den bekannten harmlosen
   Sätzen, höchstens einer von 100 auf den weggelegten. `sensor_check`, `scan_check`, `nutzersicht_check` grün.
5. Deine Sätze kommen als neue Gruppe in den Prüfstand. PR als Entwurf mit der Tabelle je Sprache, vorher und nachher, bekannte und
   weggelegte Sätze getrennt.

## 24 · Lina schweigt bei zwei Arten (Spur C)
Deine Klassen 1 bis 3 aus Auftrag 1, Klasse 1 ist nachgestellt: „Maiglöckchen nein, die sind giftig. Tollkirsche ja.“ bleibt ohne
Warnung. Behebe 1 bis 3 in `_gsLinaSicherheit` und `_gsLinaZusageMehr`: eine Warnung in der Antwort gilt nur für die Art, zu der sie gehört.
Es darf nur mehr gewarnt werden, nie weniger, gemessen an allen Paaren aus `scripts/` und deinen 162. Klassen 4 und 5 (unnötige
Warnungen) baust du nicht; schreib dafür einen Vorschlag mit Zahlen, Fernando entscheidet. Dazu die Befunde `2026-12-08-dc96`
(nur, wenn `wer` niemanden nennt: er ist für eine andere Sitzung vorgesehen), `2026-12-01-5760`, `2026-12-02-4513`, `2026-11-25-a9d6`.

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
