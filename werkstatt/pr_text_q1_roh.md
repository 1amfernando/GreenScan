v33.@@Q1@@: Quiz – vorsichtiger bei „essbar?“ und „giftig?“

Quiz-Paket 1. Betrifft zwei Fragen an zwei Stellen: das Schnell-Quiz der Startseite und die Ersatzfrage des Tagesquiz. `_gsArtAnzeige`, `gsIstEssbar`, `gsMatchScanToDb` und die Gift-Kette sind byte-gleich. Kein Server-Teil, keine Migration.

@@COMMITS@@

## Was sich für dich ändert

- **Speisepilze:** Richtig ist jetzt „Nur gut durchgegart, nach Pilzkontrolle“.
- **Giftpflanzen:** Was tödlich giftig ist, heisst auch im Quiz so.
- **Eindeutig:** Ist „essbar?“ oder „giftig?“ bei einer Art nicht klar zu beantworten, fragt das Quiz etwas anderes.
- **„Üben“:** Oben zählt nur noch, was du beantwortet hast. Bisher stand oft schon nach dem Öffnen „1 heute geübt“ da.
- **Ab 2028:** Die Ersatzfrage des Tagesquiz wäre an vielen Tagen leer geblieben. Behoben.

## Matrix: jede Art, vier Fragen, mit dem Code der Seite

{ARTEN} geprüfte Arten, gemessen auf v33.173. Vorher → jetzt:

| Schnell-Quiz „Ist … essbar?“ | Arten |
|---|---|
{SE}

Die Ersatzfrage geht dieselben Wege; dort hiessen die giftigen schon „Giftig“.

| „Wie giftig ist …?“ | Schnell-Quiz vorher | Ersatzfrage vorher | jetzt | Arten |
|---|---|---|---|---|
{SG}

**Leiser als vorher: {LEISER}.** {GIFTIG_SATZ}

| Regel, mit eigenem Massstab gemessen | vorher | jetzt |
|---|---|---|
{REGELN}
| Ersatzfrage: Tage mit so einem Füllwort, von 372 | {TAGE_ALT} | {TAGE_NEU} |

{TAGE_SATZ}

## Die Rechnung

`_gsQuizFrage(sp, typ)` gibt die richtige Antwort und drei sicher falsche zurück, oder `null`. Dann kommt die Familie (Schnell-Quiz) oder der lateinische Name (Ersatzfrage).

- **Gefragt sind alle Einträge der Art.** Vor grossen Mengen Ackersenf warnt nur einer von vieren, vor dem Schierling nur einer der Fenchel. Eine Zusage gilt nur, wenn sie jeder trägt; den Schwefelporling auf Nadelholz nennt einer giftig, also fragt das Quiz dort nicht nach „essbar“.
- **„Essbar“** ohne Zusatz verlangt alles davon: Stufe 0, eine Angabe zu Risiken und keine Warnung, kein Wort wie „roh“, „gekocht“ oder „Blausäure“ im Text, keine Art, an der ein Teil giftig oder nur ein Teil essbar ist (`GS_LINA_TEILE`, dazu Steinobst, Ahorn, Spargel, Bocksdorn), kein gefährlicher Doppelgänger, und der Eintrag nennt eine Speise.
- **Speisepilze** heissen immer „Nur gut durchgegart, nach Pilzkontrolle“. Das sagt die App auch auf der Artenseite („Pilze nie roh essen“). Nicht gefragt werden Trüffel, Zucht-Champignon, Kaiserling, Leberreischling und Zitterzahn (man isst sie oft roh) und alle, zu denen die App den Alkohol verbietet: Tintlinge, Hexen-Röhrlinge, Morcheln (`_gsPilzOhneAlkohol`, dieselbe Regel wie bei den Rezepten). Dagegen hilft kein Garen, der Antwort fehlte die Hälfte.
- **Zwei Pilze stehen doppelt da:** Graukappe und Grauer Tintling unter einem alten lateinischen Namen als essbar, unter dem heutigen als giftig. Unter dem alten fragt das Quiz nicht mehr. Gesucht mit 899 alten Namen: Es sind die einzigen zwei Paare, bei denen beide Einträge geprüft sind.
- **Giftige Arten** heissen „Giftig“, ab Stufe 3 „Stark giftig“, bei Stufe 5 „Tödlich giftig“. Steht im Eintrag nur „Giftig für Weidevieh“ (Sumpf-Schachtelhalm), fragt das Quiz nicht. Das Jakobskreuzkraut fragt es weiter, dort nennt die Liste auch die Leber.
- **Falsche Antworten** widersprechen der Liste nie: Nennt sie Tee, eine Heilanwendung oder Tiere, stehen „Nur als Tee“, „Nur als Tierfutter“ und „Nur für Tiere giftig“ nicht als falsch da. Bei giftigen Pilzen ist „Nur gut durchgegart“ eine der falschen Antworten, ausser ihr Text spricht vom Kochen: Garen macht sie nicht essbar.
- **„Nicht giftig“** gibt es nur, wenn der Eintrag etwas zu Risiken sagt. Zwölf Einträge tragen Stufe 0 ohne ein Wort dazu (Artischocke, Weissfichte). Und nicht, wenn auch eine giftige Art so heisst: Hartriegel, Fetthenne, Berg-Wohlverleih (die Arnika). Der Fall sucht solche Namen in der ganzen Liste.
- **Das Symbol** über der Ersatzfrage ist jetzt ein Fragezeichen. Totenkopf, Teller oder Haken verrieten die Antwort.
- **„Nicht essbar“** gibt es nur noch bei Pilzen und Moosen. Bei Pflanzen heisst `edible: false` nur, dass die Liste es nicht weiss (Kartoffelrose).
- **Ungeprüfte Einträge** beantwortet das Quiz nie. Alle Vorräte sperrten sie schon; wer aber einem Quiz so einen Eintrag gab, bekam eine Entwarnung als richtige Antwort: 1'475 von 9'863 Fragen (1'409 Einträge, sieben Fragearten), etwa „Wie giftig ist Rotbuche?“ → „Nicht giftig ✅“. Jetzt 0, gleich auf welchem Weg der Eintrag kommt (gemessen von Gift-Lina, hier geschlossen).
- **Überall dieselbe Frage:** Die Ersatzfrage gilt für alle am selben Tag. Eigene, vom Scanner gelernte Arten und die Vorlagen, die zwei Sekunden nach dem Start dazukommen, ändern keine Antwort.

## Im Code

- Neu: `_gsQuizFrage` und `_gsQuizDoppel`, mit fünf Wortlisten.
- Geändert: `dqBuildQuestion` (Fragetyp 2 und 5) und `initQuiz` (dieselben zwei Fragen).
- `_gsGiftNennt` (v33.167) kennt einen zweiten Wert: Mit ihm zählen die eigenen Arten nicht. Ohne ihn antwortet es wie bisher: {GN} Arten, mit und ohne eigene Giftpflanze, dieselbe Liste.
- `>>>` statt `>>` beim Fragetyp der Ersatzfrage. Ab dem 1. Januar 2028 wird die Tageszahl an vielen Tagen grösser als 2^31; die Fragenummer wurde negativ und die Frage brach ab.
- Je eine Zeile in `gsBattleBuildQuestions` und `_gsTrainingRender`: Battle und „Üben“ fragen wie bisher nicht nach Gift und Essbarkeit. Bisher fiel das weg, weil es nur zwei falsche Antworten gab. Battle stellt mit denselben Zufallszahlen dieselben 600 Fragen (120 Runden, beide Stände nebeneinander, Zeichen für Zeichen gleich).
- **„Üben“ zählt nur, was jemand beantwortet hat.** Es legte Karten zu diesen zwei Fragen an, zeigte sie nie und buchte sie als richtig und als „heute geübt“: Nach blossem Öffnen lag in 12 von 40 Versuchen eine Karte da und zählte als geübt, jetzt in keinem. Alte rücken wie bisher ungesehen eine Box weiter, zählen aber nicht mehr (`gsTrainingBuchen`, dritter Wert).
- **Alte Lernkarten ruhen.** Nachgestellt mit einer Karte aus der Zeit, als ihr Eintrag noch als geprüft galt (v33.172 stellte 26 um): „Üben“ fragte sie auch bisher nicht, löschte sie aber still. Jetzt bleibt sie liegen (`_gsTrainingRuht`), zählt nicht mit, belegt keinen der 500 Plätze, und sobald die Art geprüft ist, ist sie wieder da.
- **Schneller:** Eine Karte findet ihre Art im Verzeichnis der lateinischen Namen statt mit einem Gang durch die ganze Liste. 500 Karten laden dauert auf dem Prüfrechner 18 statt 751 ms; gefunden wird bei 23'984 Karten derselbe Eintrag wie vorher.
- Nicht angefasst: `initQuizModal`. Das Fenster dazu kann niemand öffnen; es geht mit Paket 2.

## Geprüft

- `quiz_check`: sechs neue Fälle, einer angepasst. Der erste stellt jede Art auf vier Fragen und hält jede richtige und jede falsche Antwort gegen alle Einträge der Art. Einer nimmt Rhabarber, Kartoffel, Bohne, Holunder, Tomate und Aprikose, einer stellt 372 Tage von 2026 und die ersten 60 von 2028, einer legt eigene Arten an und nimmt die Vorlagen weg, einer gibt dem Quiz jeden ungeprüften Eintrag und legt alte Lernkarten dazu, und einer hält Battle und „Üben“ fest.
- `scan_check` NG1, eine Zeile angepasst: Lernkarten zu Gift und Essbarkeit einer ungeprüften Art verschwanden bisher beim Öffnen von „Üben“, jetzt ruhen sie.
- @@GP_Q1@@ Gegenproben, jede einzeln rot.
- Zwei Gegenlesen, jeder Fund nachgemessen. Die zweite fand zwölf (Alkohol, doppelte Pilze, Zähler von „Üben“, das Symbol); alle sind behoben.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Die Tagesfragen vom Server (eigene Tabelle).
- Ob die Angaben der Artenliste stimmen. Das Quiz sagt, was die Liste sagt.
- Ein echtes Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
