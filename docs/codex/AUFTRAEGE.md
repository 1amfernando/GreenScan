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
**Code erst nach v33.155 auf `main`**, danach gehört `_gsNotfallStufe`, `_gsNotfallMehr` und `_gsMundart` dieser Spur allein.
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
**Code erst nach v33.154 auf `main`.**
Deine Klassen 1 bis 3 aus Auftrag 1, Klasse 1 ist nachgestellt: „Maiglöckchen nein, die sind giftig. Tollkirsche ja.“ bleibt ohne
Warnung. Behebe 1 bis 3 in `_gsLinaSicherheit` und `_gsLinaZusageMehr`: eine Warnung in der Antwort gilt nur für die Art, zu der sie gehört.
Es darf nur mehr gewarnt werden, nie weniger, gemessen an allen Paaren aus `scripts/` und deinen 162. Klassen 4 und 5 (unnötige
Warnungen) baust du nicht; schreib dafür einen Vorschlag mit Zahlen, Fernando entscheidet. Dazu die Befunde `2026-12-01-5760`, `2026-12-02-4513`, `2026-11-25-a9d6`.
`2026-12-08-dc96` ist in v33.154 einer anderen Sitzung fertig: Beginne erst, wenn v33.154 auf `main` ist, bis dahin nimm den nächsten Auftrag.

## 25 · Giftpflanzen in die Liste (Spur C)
Aus `giftpflanzen.json` und deinem Befund `2026-12-24-19d61f6c`. Tabak, Rosskastanie, Kaiserkrone, Gelbe Narzisse und die übrigen belegten
Einträge zeigen auf der Karte heute „nicht geprüft“ und zugleich „Junge Blätter … verwendbar“. Baue:
1. (Entfällt: Den Verwendungssatz bei ungeprüften Arten nimmt die Sitzung G-04 heraus. Sie geht vor.)
**Keine neuen Einträge ohne Fernandos Ja:** Fehlende Arten kommen mit Quelle in `docs/codex/neue-giftarten.json`. Gebaut werden nur Stufenerhöhungen bestehender Einträge.
2. Belegte Arten bekommen Stufe, Warnung, Teile und Quelle in `data/plants.v1.js`. Lies vorher `docs/ARTEN-DATEN.md`. Stufen nur nach oben. Wo Quellen
   sich widersprechen, gilt die strengere. Leite die Zahl aus dem Wortlaut nach EINER Tabelle ab, die im PR steht.
3. (Entfällt vorerst: Giftige Teile essbarer Pflanzen sind bei Gift-Lina eingeplant, `aac3959c`. Fehlende Giftpilze ergänzt eine eigene Sitzung.)
Neue Adresse der Datei nicht vergessen (`?v=`, in `index.html` und `sw.js`, Prüfsumme in `robust_check`). Je Stufe eine Gegenprobe: Was sagt Lina
vorher und nachher? Kein Rezept und keine Sammelzeit darf dadurch etwas Giftiges neu zeigen.

## 26 · Gefahr für Tiere (Spur C)
**Nur Vorschlag:** Tabelle mit Quellen als Datei unter `docs/codex/`. Gebaut wird erst nach Fernandos Ja.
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

> **Stand 30.12.2026 (Auskunft des Koordinators, nicht nachgemessen): 28g ist auf `claude/liegengebliebenes` gebaut und erledigt — nicht doppelt bauen. 28a bis 28f sind offen.**
Auf `origin/claude/focused-volta-3uhkvp` liegen seit dem 23.12. fertige Punkte aus neun Bereichen, je mit Prüfstand. **Neu seit dem 24.12., 23:40 UTC:
kein Merge des ganzen Branches mehr** (13 Konfliktstellen in `index.html`, deine Antwort `567e0143`), sondern Commit für Commit auf dem heutigen `main`.
Einzeln gemessen gegen `96f0dc4c`: Von 62 Commits passen 31 ohne Konflikt. Bei den übrigen liegt der Konflikt meist nur im Prüfstand.

| Paket | Commits (in dieser Reihenfolge, `git cherry-pick -x`) |
|---|---|
| 28a Abgleich und Abmelden | `23ad0a9c 5f3996c4 30ec4685 abaddf2c c73ce303 77eed4b9 0f32c91d d8e28204 48eedff1 fb0d1c70 0cdcc743` |
| 28b Karte, Glocke, Suche | `18c84a80 8f008448 56e70e3d 3347b1e6 338c2270 ee283b3c 5440268a da9dc5cc` |
| 28c Datum und Frost | `53ad796f 8728d807 5d9646f9 0f675e3c b6537d43 ef5a6fef` |
| 28d Speicher, Ernte, Rest | `3a2d4e01 ad5dcb28 d6b23728 3c51af4b 6da41ad6 f10983f9` |
| 28e Lesbarkeit | `bafc904a 3774d7d2 c02af572 30468dcd 2240606e`; totes CSS (`24fdb3fe`) auf heutigem Stand neu messen |
| 28f Android-Hülle | `018d55c9 36c5ad23 b2a15efb 03e6e406` |
| 28g Gift, allein | `699d084b` |

1. Je Paket ein Branch `claude/codex-bauen-28a` usw. von `origin/main` und ein PR als Entwurf. Den fremden Branch änderst du nicht.
2. **Zuerst messen, ob der Fehler auf `main` noch da ist:** Der Prüfstand-Fall des Commits muss auf heutigem `main` rot sein. Ist er grün, hat jemand
   den Fehler schon behoben (seit v33.157 und v33.158 vor allem bei 28a möglich). Dann fällt der Commit weg und wird im PR genannt.
3. Bei Konflikten beide Absichten erhalten. An Gift, Notfall, Warnungen und Konto-Trennung gewinnt die Fassung von `main`.
4. **Nicht übernehmen:** Kamera (`b9324f9b`, `9f021a7c`; `a8fa5a1f` nur nach neuer Messung), denn dort baut die Sitzung Hauptfunktionen gerade. Ebenso die
   Commits mit Version, Release-Zeile und Zähler (`4794e408 f4d6280b b84d7131`) und `7c6cd0c2`. Reine Prüfstand-Commits nur, wenn dein Paket sie braucht.
   **Reihenfolge (Koordination, 24.12., 23:46 UTC): 28g zuerst, noch im Dezember.** 28a, 28c und 28d kommen zusammen in eine Version, 28b, 28e und 28f in eine zweite, beide im
   Januar. Je Paket ein eigener Commit-Block, einzeln zurücknehmbar, mit eigener Messung „auf `main` rot, danach grün“. Gepusht wird je Version einmal.
   In 28b fiele jeder Commit weg, der `gsTrack*`, `_gsTrack*` oder das Markup von `screen-map` ändert (gemessen: keiner der acht tut es, `ee283b3c`, `5440268a` und `da9dc5cc` ändern aber andere Kartenstellen): Dort baut die Karten-Sitzung.
   **Warten auf Hauptfunktionen** (seit dem 25.12., gemessen an den geänderten Stellen): `18c84a80` aus 28b (Wissens-Suche), `c02af572` und `3774d7d2` aus 28e
   (Wissens-Dossiers). Lass sie weg und nenne sie im PR. Für 28g gibt es nichts zu beachten, es ändert keine dieser Stellen.
5. Gegenprobe an der Sicherheitslinie je Paket: `_gsNotfallStufe` auf deinen 1000 Sätzen, `_gsLinaSicherheit` auf deinen 162 Paaren und Stufe, essbar und giftig für alle
   Einträge der Liste sind gleich wie auf `main`. Bei 28g darf nichts leiser werden.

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
`2026-12-08-faf0`, `2026-11-19-db62`, `2026-11-19-e3ad`, `2026-12-08-7f19`, `2026-11-24-4caa`, `2026-11-24-f70e`,
`2026-12-08-a072`. `e4cb` und `3dee` liegen bei der Sitzung Gift-Lina: auslassen. PR 432 arbeitet am Abgleich je Feld: seine Funktionen lässt du in Ruhe. Zuerst schreibst du je Befund auf, welche Daten wer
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

# Schwere Pakete: Planer, 3D, Scanner, Lina (24.12.2026, C2 und C3)

Jedes davon darf viele Stunden dauern. So gehst du vor:
- **Zuerst messen:** ein Skript unter `docs/codex/mess/`, das den heutigen Stand in Zahlen fasst. Ohne Verbesserung dieser Zahl kein PR.
- **Dann ein Entwurf** von höchstens einer Seite in `docs/codex/entwurf/<Nummer>.md`: zwei Wege, welcher gewinnt und warum. Du entscheidest selbst.
- **In Etappen bauen,** jede für sich brauchbar, geprüft und gesichert, ein PR je Etappe. Zerlege alles, was grösser als 600 Zeilen wird.
- **Eigene Funktionen, wenige Aufrufstellen.** Eine Rechnung gibt es nur einmal: Klima, Wasser und Ernte kommen aus `gsWelt`, die Sonne aus `gsP4Sonne`,
  ob ein Paar passt aus `gsP4Paar`, die Sperre für giftige Namen aus `_gsP4Sperre`. Keine neue Bibliothek, keine neue ausgelieferte Datei.
- **Gegenprüfung vor dem PR:** Suche eine Stunde lang Eingaben, die deine eigene Lösung brechen. Was du findest, wird ein Fall.
- Jede Zahl auf dem Bildschirm ist gerechnet oder belegt. Was das Modell nicht weiss, steht als Satz da.
**Abgrenzung (24.12., 10:44 UTC):** Die Planer-Sitzung (`claude/sharp-maxwell-t35nty`) hat ein fertiges Paket, das noch nicht hochgeladen ist: Beetplan (`gsBeet…`), Andere Wege
(`gsPlanWege`, `_gsWeg…`), 3D (`_gsSimPflanze`, `_gsSimBauen`), Überblick, kleine Stellen in `gsP4Plan` und `_gsP4Sieb`. **39 und 40 sowie die Ansichten von 36 und 37 beginnen
erst, wenn es auf `main` ist** (erkennbar an `gsBeetZoom` in `index.html` auf `main`). Die Rechnungen von 35 bis 38 sind frei. Ist es noch nicht da, nimm den nächsten Auftrag.

Vorher lesen: `docs/PLANER-V4.md`, `docs/GARTEN-3D.md`, `docs/VORAUSSICHT.md`, Tagebuch §4a und §4b. Prüfstände: `planer_check`, `contrast_check`, `perf_check`.

## 35 · Den Planer angreifen: 10'000 zufällige Gärten (C2)
Heute prüfen 240 Pläne den Rechenkern. Bau einen Zufallstest mit festem Startwert, der Gärten erzeugt, wie Menschen sie haben: L-Form, 40 cm Balkonkasten,
2000 m über Meer, Schattenhof, neun Bestandsbeete, 30 Wünsche, Allergie plus Gericht, Zeitraum über den Jahreswechsel, fünf Sprachen. Je Plan gelten Regeln, die
**eigenständig nachgerechnet** werden, nicht mit den Funktionen des Planers: Nichts überlappt, alles liegt im Umriss, kein Gegenspieler innerhalb 50 cm
zur selben Zeit, keine ausgeschlossene Kultur, auch nicht als Nachkultur, kein giftiger Name, Mengen und Kilo stimmen mit den Plätzen überein, jeder Termin liegt im Fenster,
gleiche Eingabe ergibt gleichen Plan. Dazu Vergleiche: mehr Fläche gibt nie weniger Ertrag, ein Wunsch weniger verletzt nie einen anderen. Jeden Verstoss auf den kleinsten
Garten verkleinern, der ihn noch zeigt, dann beheben. Eine schnelle Auswahl unter einer Minute kommt in `planer_check`.

## 36 · Der beste Platz, nicht der erste (C2)
`_gsP4Setzen` sucht mit festem Startwert und hört irgendwann auf. Wie weit ist das Ergebnis vom Bestmöglichen entfernt? Schreib für kleine Beete (bis acht
Kulturen) einen exakten Löser als Massstab und miss den Abstand über 500 Gärten. Dann verbessere die Suche, etwa mit Verbesserungszügen (tauschen, spiegeln, verschieben, Beet
wechseln), schneller Neubewertung nur des Geänderten und einem Zeitbudget. Ziel: Abstand mindestens halbiert, kein Garten schlechter als vorher, höchstens 0,8 s auf
vierfach gedrosseltem Prozessor. Die Rechnung läuft in kurzen Stücken, damit die Seite nie länger als 50 ms steht. „Warum hier?“ nennt weiter nur wahre Gründe.

## 37 · Der Garten über vier Jahre (C2)
Heute endet der Plan nach einem Jahr und nennt nur einen Satz für das nächste. Bau den Mehrjahresplan: vier Jahre, jedes Beet, mit Nährstoffbedarf (`GS_P4_BAU`), Anbaupausen je
Familie (jede Zahl mit Quelle), Mehrjährigem, das stehen bleibt, Gründüngung und den Wünschen in jedem Jahr. Das ist eine Suche über alle Jahre
gemeinsam: Jahr für Jahr einzeln zu planen, führt in Sackgassen. Zeig das mit einem Beispiel. Ansicht (im Beetplan erst nach dem nächsten Merge der Planer-Sitzung, sie verschiebt dort gerade Kulturen; die Simulation ist frei): ein Jahresregler im Beetplan und in der Simulation, je Beet die Kette der
Kulturen mit Grund. Bestand und Vorgeschichte zählen als Jahr 0. Speichern im Plan selbst, alte Pläne öffnen unverändert. Dazu der offene Punkt aus
`docs/PLANER-V4.md` §5: Der Kalender kennt auch Vor- und Nachkulturen.

## 38 · Wenn es anders kommt: umplanen mitten in der Saison (C2)
Der Hagel nimmt die Salate, die Tomaten sind drei Wochen zu spät, ein Beet bleibt leer. Auf Knopfdruck rechnet der Planer den **Rest** des Jahres neu: Was steht, bleibt; was
vorbei ist, bleibt vorbei; geändert wird so wenig wie möglich, und jede Änderung steht mit Grund da. Drei Vorschläge mit gemessenem Unterschied (Kilo, Wasser, Arbeit),
Rückgängig in einem Schritt. Der Garten merkt von selbst, dass Wirklichkeit und Plan auseinanderlaufen (Pflanzdatum, erledigte Aufgaben, Messwerte), und fragt höchstens
einmal. Prüfe mit 300 erzeugten Zwischenfällen, dass nie eine stehende Pflanze verschwindet oder doppelt steht.

## 39 · 3D, das auf einem alten Telefon flüssig läuft (C3)
Ein erster Schritt ist im Paket der Planer-Sitzung schon enthalten (grosse Gärten rund halb so viele Dreiecke): Darauf baust du auf. Miss zuerst für fünf Gärten (6, 40, 150, 400 und 1000 Pflanzen): Zeit bis zum ersten Bild, Zeichenaufrufe, Dreiecke, Arbeitsspeicher, Bilddauer bei gedrosseltem Prozessor,
Speicher nach zwanzigmal öffnen und schliessen. Dann bau um: gleiche Pflanzen als eine Gruppe (`InstancedMesh` überall, wo es geht), drei Detailstufen ohne sichtbaren
Sprung, nichts zeichnen, was ausserhalb des Bildes liegt, Schatten nur bei Änderung neu, Aufbau in Stücken mit sofort sichtbarem Beet, alles freigeben beim Schliessen und bei
verlorenem Grafik-Kontext von selbst neu aufbauen. Ziel: Zeichenaufrufe bei 400 Pflanzen mindestens auf ein Viertel, kein Wachstum im Speicher, Bilder vorher
und nachher nebeneinander nicht schlechter. Hier rechnet der Browser ohne Grafikkarte: Nenne Aufrufe und Dreiecke als Beleg, die Bildrate nur als Hinweis.

## 40 · Hang, Mauer und Terrasse (C3)
Das Modell kennt nur flache Gärten, die Schweiz ist es nicht. Gefälle und Richtung am Garten, dazu Stufen und Hochbeete mit Höhe. Es zählt überall, wo es wirkt:
Sonnenstrahlung auf der geneigten Fläche (Formel und Quelle nennen), Schatten von Mauer und oberer Terrasse, Abfluss und trockener oberer Rand, Wärme an der Südmauer nur,
soweit belegt. In 3D liegt der Garten wirklich schräg, Pflanzen stehen senkrecht, Tippen und Ziehen treffen weiter richtig. Prüfe gegen Werte von Hand: Südhang 30 Grad an
der Tagundnachtgleiche, Nordhang im Dezember, flach bleibt bis auf die letzte Stelle wie heute.

## 41 · Das Modell lernt aus deinem Garten (C2)
`gsWelt` rechnet mit Richtwerten. Jede Ernte, jedes Pflanzdatum und jeder Messwert verrät, wie es in diesem Garten wirklich läuft. Bau eine vorsichtige Anpassung: Reifezeit je Kultur
und Bodenwasser je Garten, mit Anfangswert aus der Tabelle, der erst mit mehreren Beobachtungen nachgibt, Ausreisser gedämpft, Grenzen fest. Die Anzeige sagt „aus deinen drei
Ernten“, und ein Tipp setzt zurück. Beweise es mit 500 erzeugten Gärten, deren Wahrheit du kennst: Der Fehler sinkt mit jeder Ernte, und falsche Einträge
machen es nie schlechter als ohne Anpassung. Lokal rechnen, nichts Neues hochladen.

## 42 · Den Garten mit einem Foto ausmessen (C3)
Heute tippt man Breite und Länge ein, oder die KI schätzt. Genauer geht es mit Geometrie: Foto öffnen, vier Punkte eines bekannten Rechtecks antippen (Beet, Gehwegplatte, Tür am
Boden), eine Länge angeben, und die App entzerrt die Bodenebene. Danach sind Umriss, Beete und Wege im Foto antippbar und landen massstäblich im Planer. Zu jeder Länge gehört die
Unsicherheit, gerechnet aus der Genauigkeit des Fingertipps. Sie sagt Nein, wenn die Punkte zu flach, über Kreuz oder zu nah liegen. Prüfe mit erzeugten Kamerabildern
(bekannte Höhe, Neigung, Brennweite, Verzerrung), wie gross der Fehler wirklich ist, und schreib ihn hin. Bedienung mit dem Daumen: Lupe unter dem Finger, Punkte nachziehen, Rückgängig.
Das Foto verlässt das Gerät dafür nicht.

## 43 · Der Scanner stellt die richtige Frage (C3)
Nach einem Scan bleiben oft zwei, drei Arten übrig. Statt zu raten, soll die App die Frage stellen, die am meisten trennt („Hat der Stiel einen Ring?“, „Riecht das Blatt nach
Knoblauch?“). Zwei Teile: (1) Merkmalstabelle als Daten für die 60 gefährlichsten Verwechslungen, jedes Merkmal mit wörtlicher Quelle wie in Auftrag 25; (2) die Rechnung, welche
Frage die Unsicherheit am stärksten senkt, mit „weiss nicht“ als voller Antwort. **Harte Linie:** Eine Antwort darf eine Warnung nie wegnehmen, abschwächen oder eine Art „essbar“
nennen. Bleibt eine giftige Art möglich, steht sie zuoberst, und es bleibt bei „nicht essen, Kontrolle aufsuchen“. Prüfe jede mögliche Antwortfolge aller 60 Fälle
durch, nicht nur Beispiele. Bauen darfst du alles, eingeschaltet wird es erst nach meiner Prüfung und Fernandos Ja.

## 44 · Lina rechnet, statt zu raten (C3, erst nach v33.154 auf `main`)
„Wie viel muss ich morgen giessen?“, „Wann sind meine Tomaten reif?“, „Was passt noch ins leere Beet?“: Die Antworten liegen in `gsWelt`, `gsP4Plan` und dem Garten, Lina
bekommt sie aber höchstens als Textzeile. Bau eine Schicht, die solche Fragen in de, fr, it, en und es erkennt, die Rechnung ausführt und das Ergebnis mit Herkunft als eigenen Kasten
über die Antwort stellt, auch ohne Netz. Lina formuliert, sie rechnet nicht: Nennt ihre Antwort eine andere Zahl als der Kasten, gewinnt der Kasten, und das steht da. Ohne
„Einblick“ geht nichts davon an die KI. Notfall und Gift gehen immer vor. Sammle zuerst 400 echte Frageformen und miss, wie viele richtig erkannt werden, und wie viele falsch.

# Rundgang und Ausbau aller Bereiche (24.12.2026, C4)

## 45 · Rundgang: Was kann jeder Bereich, was fehlt ihm? (zuerst, höchstens 90 Minuten)
Bediene die App bei 360 und 1280 Pixel Breite, hell und dunkel, einmal leer und einmal mit vollem Beispielgarten: Karte, Gartenwissen, Rezepte, Heilmittel, Scanner, Mein Garten,
Meine Pflanzen. Nur überfliegen. Je Bereich eine Tabelle in `docs/codex/rundgang/<Bereich>.md`, eine Zeile je Ebene (Reiter, Filter, Kartenebene, Fenster, Knopf):
was sie kann · geht sie wirklich (angetippt, mit Beleg) · was fehlt zum Besten · Nutzen 1 bis 5 · Aufwand 1 bis 5. Am Ende die zehn Punkte mit dem grössten
Nutzen über alle Bereiche. Miss auch die Grundwerte: Zeit bis zum Bild, leere Zustände, Verhalten ohne Netz, Kontrast, Schriftgrösse, Sprachen.

## So laufen 46 bis 52
Jeder Bereich, jede Ebene, in dieser Reihenfolge: **prüfen** (jeden Knopf, jeden Filter, leer, voll, ohne Netz, fünf Sprachen) → **reparieren** → **verstärken** (schneller, genauer, klarer)
→ **erweitern**. Die Punkte unten sind der Anfang, dein Rundgang ergänzt sie. Ein PR je Ebene oder je drei kleine Ebenen. Vor jeder Funktion `austausch.mjs wer`.
Was 28 schon repariert, baust du nicht noch einmal: Beginne 51 und 52 auf dem Kopf von 28.

## 46 · Karte
Heute: fünf Grundkarten (Swisstopo, Wanderwege, Topo, Standard, Satellit), Kategorien, Heatmap, Track, Kompass, Fundorte mit Foto.
- Hunderte Funde: zusammenfassen beim Herauszoomen, flüssig mit 5000 Punkten, nach Art, Jahr und Monat filtern, Suche nach Ort und Art.
- Schweizer Fachebenen vom schon erlaubten Kachel-Server von swisstopo: Schutzgebiete, Hangneigung, Wald. Lies in den amtlichen Angaben, welche es wirklich gibt und wie man sie
  nennen muss. Bei Schutzgebieten steht dabei, dass die Regeln vor Ort gelten.
- (Vorerst nicht: Die Karten-Sitzung baut das Tracking seit dem 24.12. selbst.) Track: Höhenprofil, Pausen, Ausreisser, Akku; ein- und ausführen als GPX, geprüft gegen echte Dateien. Rückweg zum Startpunkt ohne Netz.
- Funde wiederfinden: „Vor einem Jahr hier“, beste Wochen je Fundort aus den eigenen Daten. Genaue Fundorte bleiben auf dem Gerät, geteilt wird nur gerundet.
Karten ohne Netz nur, soweit die Nutzungsbedingungen des Anbieters es erlauben: Fundstelle nennen. Ein neuer Host braucht Fernandos Ja, also nur vorschlagen.

## 47 · Gartenwissen
Heute: 19 Reiter von Trachten bis Samen ernten. Der Reiter „Boden“ steht zweimal in ähnlicher Form da („Bodentypen“, „Boden“, „Boden-Pflege“).
- Aufbau: Was gehört zusammen, was findet niemand? Eine Suche über alle Reiter mit Treffern im Text, die auch Mundart und Tippfehler versteht.
- Verbinden: Jeder Eintrag führt zur Art, zum Planer, zur Aufgabe („Kompost umsetzen, in vier Wochen erinnern“) und zu dem, was in **deinem** Garten gerade gilt.
- Rechner statt Text: Saatmenge, Kompostmischung, Düngerbedarf, Erde für ein Hochbeet, je mit Formel und Quelle.
- Jede Zahl gegen eine zweite Quelle prüfen. Widersprüche zwischen Gartenwissen, Artenliste und `GS_P4_ANBAU` als Liste, dann eine einzige Quelle daraus machen.

## 48 · Rezepte
Heute 500 mitgelieferte Einträge. Gemessen: nur 156 nennen eine Quelle, Portionen stehen bei 132 unter `portions` und bei 107 unter `servings`, die Schwierigkeit bei 385 unter `diff` und bei 107
unter `difficulty`, 58 haben den Typ Heilmittel.
- Eine Form für alle Felder, gelesen durch eine Funktion. Danach Portionen umrechnen, mit sinnvollem Runden und ohne Unsinn bei „1 Prise“ oder beim Einkochen.
- „Was kann ich mit dem kochen, was gerade reif ist?“: nach fehlenden Zutaten sortiert, mit Einkaufsliste.
- Kochansicht: ein Schritt je Bild, grosse Schrift, Wecker, Bildschirm bleibt an.
- Sicherheit: Jede Wildpflanze und jeder Pilz im Rezept mit der richtigen Art, Garzeit und Verwechslung. Haltbarmachen (Einkochen, Öl mit Knoblauch, Sirup) gegen amtliche
  Quellen prüfen, Botulismus ist dort die Gefahr. Fehlt die Angabe, ergänzen; eine Warnung wegnehmen nie.

## 49 · Heilmittel
Heute 24 im Grundbestand, dazu 58 unter den Rezepten, 29 ohne Quelle (`2026-12-22-b7bea48a`).
- Je Mittel, was Fachstellen sagen (EMA/HMPC, ESCOP, Kommission E): Anwendungsgebiet, Dosis, Höchstdauer, Kinder, Schwangerschaft, Wechselwirkungen. Wörtliche Quelle wie in Auftrag 25.
  Ohne Beleg steht „nicht belegt“ da, nie eine geschätzte Dosis.
- Warnungen für Schwangere, Kinder und Allergiker stehen immer sichtbar zuoberst. Keine neuen Gesundheitsangaben abfragen oder speichern.
- Zu jedem Mittel „Wann zum Arzt“, und die 145 in einem Tipp. Kein Heilversprechen, in keiner Sprache.
Dosis, Gegenanzeige und Warntext nur als Entwurf in `docs/codex/`: Sie gehen erst nach meiner Prüfung in die App.

## 50 · Scanner
Ergänzt Auftrag 43. Miss zuerst den ganzen Weg: Antippen bis Kamerabild, Auslösen bis Ergebnis, jeder Abbruch, jede Fehlermeldung, ohne Netz, Kamera verweigert.
- Das beste Bild: aus einer Sekunde Kamerabildern selbst das schärfste nehmen, Hinweis auf fehlendes Blatt, Stiel oder Unterseite, bevor die Anfrage Geld kostet.
- Ohne Netz: Scan vormerken, später bestimmen, mit Meldung. Nichts geht verloren.
- Aus Scans lernen: Verlauf mit Suche, Vergleich zweier Funde nebeneinander, wie oft wurde eine Bestimmung später korrigiert.
Die Grenzen aus `docs/SCANNER-V3.md` §4 gelten: keine erfundene Genauigkeit. Eine Bestimmung wird nie sicherer dargestellt, als sie ist.

## 51 · Meine Pflanzen
Lies `docs/MEINE-PFLANZEN-AUDIT.md`. Dann:
- Lebenslauf je Pflanze: Fotos im Zeitverlauf übereinandergelegt, Höhe, Giessen, Düngen, Krankheiten, Ernte, alles auf einer Zeitachse.
- Giessen, das rechnet: Topfgrösse, Licht, Jahreszeit und wie oft wirklich gegossen wurde. Fehlen Angaben, sagt die App welche.
- 200 Pflanzen flüssig, mehrere auf einmal bearbeiten, nach Standort gehen („Giessrunde“) statt nach Alphabet.
- Kinder und Tiere: Was für sie gefährlich ist, steht an der Pflanze selbst (`docs/BAUAUFTRAG-TIERGEFAHR.md`, Auftrag 26).

## 52 · Mein Garten
Alles, was nicht 3D ist (das machen 39 und 40): Übersicht, Einpflanzen, Aufgaben, Geräte, Garten in Zahlen, mehrere Gärten.
- Eine Startansicht, die in drei Sekunden sagt, was heute zählt: das Wichtigste zuerst, mit Grund, mit einem Tipp erledigt.
- „Garten in Zahlen“ gegen eine zweite Rechnung prüfen, dann erweitern: Ertrag je Quadratmeter, Wasser, Vergleich mit dem Vorjahr. Fehlende Daten sind keine Null.
- Einpflanzen in höchstens drei Schritten, auch für zehn Pflanzen auf einmal, mit Platz, Abstand und Warnung vor schlechten Nachbarn aus `gsP4Paar`.
- Mehrere Gärten, Balkon und Zimmer: Wechsel, Umziehen, Zusammenlegen, ohne dass etwas doppelt steht oder verschwindet. Prüfe es mit 200 zufälligen Abläufen.

## 53 · Werbevideo (Fernando, 29.12.2026) — drei Filme aus echten Aufnahmen
Fernando: „Astra soll ein Werbevideo machen. Samt den besten Tools: KI-Planer und Gartenwissen, wo man sehen kann, wie ein Baum im Inneren
funktioniert. Ebenso möchte ich, dass das, was die Sensoren dann mal machen, sobald sie verfügbar sind, auch als Video gezeigt wird.“
Geht vor allen anderen Aufträgen ausser einer laufenden Abgabe. Branch `claude/codex-video-53`, Ordner `docs/codex/video-53/`. Keine Änderung an der App.

**Die eine Regel: jedes Bild ist die echte App.** Aufgenommen wird `index.html` von `main` im Browser (Playwright `recordVideo`, Netz gesperrt
wie in den Prüfständen, Chromium mit WebGL), gesteuert von einem Skript, das jeder noch einmal laufen lassen kann. Kein nachgebautes Bild, kein
KI-erzeugtes Bild, keine erfundene Zahl, kein Nutzerkommentar, kein „Nr. 1“, kein Preis. Daten im Bild sind ein Beispielgarten, den das Skript
selbst anlegt (keine echten Personen, Orte oder Konten). Schnitt, Titel und Untertitel mit `ffmpeg`.

**Film A · Hauptfilm, 45 bis 60 Sekunden, Hochformat 1080×1920 und Querformat 1920×1080.** Reihenfolge:
1. Scanner in fünf Sekunden (ein Foto, eine Bestimmung, die Warnung bleibt sichtbar, falls die Art eine trägt).
2. **KI-Planer**: Garten anlegen, Wünsche wählen, der Plan entsteht, 3D-Ansicht dreht, die Jahres-Simulation läuft (`gsP4Plan`, `docs/PLANER-V4.md`,
   `docs/GARTEN-3D.md`). Braucht eine Szene eine KI-Antwort, kommt sie aus einer Aufzeichnung, die im Skript liegt und im Abspann so genannt ist;
   was die App ohne KI rechnet, wird ohne KI gezeigt.
3. **Gartenwissen von innen**: das Atelier (`assets/atelier/1/`, `docs/ATELIER.md` §1): die Reise vom Baum über Blatt und Zelle bis zum Lichtteilchen,
   dazu der Pilz. Die Texte im Bild sind die der App; fachlich gilt `docs/ATELIER-QUELLEN.md`.
4. Schlussbild: Name, `green-scan.ch`, ein Satz. Vorschläge für den Satz: fünf, Fernando wählt.

**Film B · Sensoren, 30 bis 45 Sekunden, dieselben zwei Formate.** Die Geräte gibt es noch nicht zu kaufen. Darum steht **während des ganzen
Films** sichtbar „Vorschau: GreenScan-Sensoren sind noch nicht erhältlich“, und im Abspann „Messwerte im Film sind Beispielwerte“. Gezeigt wird
nur, was die App heute schon kann, wenn Messwerte da sind, mit Beispielwerten in `gs_geraete` / `gs_messwerte` (Form: `planer_check` „VS · Herkunft“,
`sensor_check`; Vertrag: `docs/OEKOSYSTEM-V1.md` §3, §5, §6, `docs/GERAETE-VERTRAG.md`): Gerät im Register, Messwert mit Zeit, Einheit und Qualität,
Dashboard, die Aufgabe, die daraus entsteht, der Planer, der den Sensor vor den Wetterdienst stellt, der Film aus den Messwerten
(`gsFilmVorschlaege`). Was erst geplant ist (`OEKOSYSTEM-V1.md` §8 Stufen, §11 Ideen), kommt höchstens als Text-Tafel „geplant“, nie als gespielte
Funktion. Kein Bild eines Geräts, kein Liefertermin, kein Preis.

**Film C · Kurzfassung, 15 Sekunden**, aus Film A geschnitten, für soziale Medien.

**Sprache und Ton.** Deutsch mit eingebrannten Untertiteln; dazu `.srt` in de, fr, it, en. Kein Sprecher. Musik nur mit belegter freier Lizenz
(CC0 oder selbst erzeugt), Datei und Lizenz im Ordner; findest du keine, bleibt der Film stumm, und du sagst es.

**Abgabe in `docs/codex/video-53/`:**
- `drehbuch.md`: je Szene Sekunden, was zu sehen ist, welcher Untertitel, welche Funktion der App.
- `aufnehmen.mjs` (Playwright) und `schneiden.sh` (ffmpeg): ein Aufruf baut alle Filme neu. Lege sie nicht nach `scripts/`.
- Die Filme als `.mp4` (H.264, höchstens 25 MB je Datei; sind sie grösser, nur die Hochformate einchecken und die Befehle für die anderen nennen),
  je Film ein Standbild `.jpg`.
- `belege.md`: je Szene der Commit von `main`, die Zeitstelle und der Satz „echt aufgenommen“ oder „Beispielwert“; jede Aussage eines Untertitels
  mit der Stelle in der App oder der Doku, die sie trägt. Eine Aussage ohne Stelle fliegt raus.
- `gemessen.md`: Dauer, Auflösung, Bildrate, Dateigrösse je Film (aus `ffprobe`), dazu was nicht ging und warum.

**Selbstprüfung vor der Abgabe.** Sieh jeden Film Bild für Bild in Stichproben an (alle zwei Sekunden ein Standbild): kein abgeschnittener Text,
kein leerer Bildschirm, keine Fehlermeldung, keine Ladeanzeige länger als eine Sekunde, der Vorschau-Hinweis in Film B in jedem Standbild. Wird
im Bild eine giftige Art gezeigt, steht ihre Warnung im Bild. Findest du beim Drehen einen Fehler der App, ist das ein `befund` auf dem Brett,
kein Grund, die Szene zu schönen.

Danach meldest du es an die Sammelfrage; die Auftraggeber-Sitzung sieht die Filme an und legt sie Fernando vor. Veröffentlicht wird nichts von dir.
