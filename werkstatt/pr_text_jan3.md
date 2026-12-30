v33.@@SU@@ + v33.@@BZ@@: Die Suche versteht Alltagswörter und zeigt zuerst, was die App kennt

Zwei Pakete der Suche in einem PR, je mit eigenen Commits, eigenem Release-Eintrag und eigenen Gegenproben. Jedes lässt sich einzeln zurücknehmen: zuerst v33.@@BZ@@, dann v33.@@SU@@.

@@COMMITS@@

## v33.@@SU@@ · Die Suche versteht Alltagswörter und Schweizer Namen

### Was sich für dich ändert

Wer „Rosen“ suchte, bekam zuerst den Rosenkohl, „Bohnen“ zeigte das Bohnenkraut, „Eiche“ das Eichenmoos. „Zucchetti“, „Kabis“, „Baumnuss“ und „Chriesi“ fanden gar nichts.

- **Alltagswörter und Mehrzahl:** Die gemeinte Pflanze steht oben.
- **Schweizer Namen:** „Kabis“ findet Weisskohl, und über der Liste steht „gesucht als „Weisskohl““.
- **Mundart:** „Sunneblueme“, „Chrützchrut“ und „Fingerhuet“ finden ihre Art als ähnlichen Namen.

Dasselbe gilt für die Vorschläge bei „Pflanze hinzufügen“ und für die Arten in der Menü-Suche.

### Gemessen (Wortlisten, die jemand anderes geschrieben hat)

| Die gemeinte Art steht zuoberst | vorher | jetzt |
|---|---|---|
| Einzahl (80 Wörter) | 71 | 77 |
| Mehrzahl (60) | 37 | 56 |
| Schweizer Wörter (111) | 34 | 101 |
| Schweizer Wörter ohne einen einzigen Treffer | 60 | 1 |

**Kommt je Suche mindestens so viel wie vorher?** Ja: 10'842 getippte Wortanfänge, keine Suche hat weniger Treffer. Der eigene Eintrag steht beim Tippen bei 67,8 statt 67,9 % der Schritte unter den ersten acht Vorschlägen.

### Giftlinie (deine Gegenprobe)

- **Eine giftige Art steht nie neu hinter einer essbaren.** Gemessen an allen giftigen Arten der Liste, ganz getippt, in der Mehrzahl und auf Mundart: 2'927 Eingaben, darunter deine sechs Namen. 27 finden ihre giftige Art jetzt, die vorher nicht dabei war.
- Beim Tippen kommt an 8 von 6'863 Wortanfängen neu etwas Essbares zuerst. Es sind Wörter, die selbst etwas anderes meinen: „Eiche“, „Eichen“, „Pfeffer“, „Zimt“ und vier Eigenschaftswörter wie „Weisser“.
- **„Gesucht als …“ steht nur bei einem ganz getippten Schweizer Wort aus der Tafel**, nie bei einem Wortanfang, einer Mehrzahl oder nach dem Klang.
- „Geissblüemli“ heisst je nach Gegend das Gänseblümchen oder das giftige Buschwindröschen. Es zeigt beide.
- Bei einer Vermutung nach dem Klang steht die giftige Art vor der essbaren: „Schwefelchopf“ zeigt zuerst den giftigen Schwefelkopf.

### Im Code

- Nur `index.html` und `scan_check`. Neu: `GS_SUCHE_SCHWEIZ` (87 Wörter), `GS_SUCHE_GRUNDWORT` (14), `_gsSucheEinzahl`, `_gsSucheKlang`, `_gsSucheLesarten`, `_gsSucheWoerter`, `_gsSucheWortklasse`. Geändert: `_gsSucheRang`, je eine Zeile in `getFiltered` und `renderList`.
- **Unverändert:** `GS_SYNONYMS` und `gsMatchScanToDb` (der Abgleich eines Scans liest die neue Tafel nicht), `_gsArtenTreffer`, Lina, Scan-Chat und die ganze Notfall- und Gift-Erkennung.
- Eine Suche dauert 1,6 statt 1,3 ms.

### Geprüft

- `scan_check` SU1 bis SU17. SU14 bis SU17 sind neu und ohne diese Änderung rot; SU8 kennt jetzt die Stufe „das Wort steht ganz im Namen“.
- @@GP_SU@@ Gegenproben, jede einzeln rot.

**Nicht geprüft:** ein echtes Telefon; Mundart ausserhalb der gemessenen Wörter. Namen auf Französisch, Italienisch, Englisch und Spanisch kommen in einem eigenen PR.

## v33.@@BZ@@ · Die Suche zeigt zuerst, was die App kennt

### Was sich für dich ändert

Wer „enz“ tippte, sah fünfmal „Enzian“ mit dem Hinweis „nicht geprüft“ und keinen, über den die App etwas weiss. Jetzt stehen die geprüften Arten vorn.

| Getippt | vorher zuerst | jetzt zuerst |
|---|---|---|
| enz | Enzian · Enzian · Enzian (alle ohne Prüfung) | Echter Enzian · Frühlings-Enzian · Gelber Enzian |
| kami | Kamille · Kamille · Kamille (ohne Prüfung) | Kamille (Echte) · Kamille-Tinktur · Echte Kamille |
| storch | Storchschnabel ☠ · sieben ohne Prüfung | Storchschnabel ☠ · Wald- · Wiesen- · Blut-Storchschnabel |
| finger | Blauer Finger ☠ · Fingerstrauch · Fingerhut ☠ · Fingerkraut (ohne Prüfung) | Blauer Finger ☠ · Fingerstrauch · Roter, Gelber Fingerhut ☠ |

Dasselbe gilt für die Vorschläge in „Pflanze hinzufügen“ und für die Menü-Suche.

### Woran es lag

1'383 der 4'570 Einträge stammen aus einer alten Flora und sind nicht geprüft. Viele heissen dort nur wie ihre Gattung, „Veilchen“ steht 17-mal da. Passten zwei Namen gleich gut, gewann der kürzere, und das war fast immer der Gattungsname.

### Gemessen

Zwei Listen, die feststanden, bevor die Regel gewählt war: 115 Alltagswörter, und die 250 Arten der App, die in der Schweiz am häufigsten gemeldet werden (GBIF, 24.12.2026). Beide sind nur Messwerkzeug, die App bekommt nichts davon.

| Die gemeinte Art steht … | zuoberst | unter den ersten drei | unter den ersten sechs |
|---|---|---|---|
| Alltagswörter, 457 Eingaben (3, 4, 5 Buchstaben, ganz) | 335 → 356 | 392 → 418 | 415 → 442 |
| davon drei Buchstaben, 115 | 56 → 65 | 81 → 92 | 93 → 106 |
| häufig gemeldete Arten, 994 Eingaben | 514 → 556 | 637 → 723 | 729 → 817 |

**Jede Suche findet dasselbe wie vorher**, nur anders geordnet: 1'116 Eingaben, 0 mit anderen Treffern, 0 mit anderen Zahlen in der Statuszeile.
Die Wortlisten aus der Suche davor halten: Einzahl 79 statt 77 von 80, Mehrzahl 56 von 60 wie vorher, Schweizer Wörter 102 statt 101 von 111.

### Giftlinie (deine Bedingung)

- **Keine essbare Art überholt eine giftige, die besser passt.** Das gilt durch den Bau: `_gsSucheGiftVorn` stellt jede giftige Art, die nach der Nähe zum Getippten vor einer essbaren stand, wieder davor. Nachgemessen über 9'590 Eingaben (jeder Anfang jedes giftigen Namens, die Mehrzahl, dazu jeder dritte essbare Name): 0 Paare vertauscht.
- **Deine sechs Paare**, ab drei Buchstaben bis zum ganzen Namen: Maiglöckchen, Herbstzeitlose, Knollenblätterpilz, Eisenhut, Tollkirsche und Fingerhut stehen immer vor Bärlauch, Champignon, Petersilie und Engelwurz, Heidelbeere und Kirsche, Beinwell und Borretsch.
- Giftiges wird sogar sichtbarer: „champ“ zeigt jetzt den Stink- und den Karbol-Champignon unter den ersten acht, „knoll“ beide Knollenblätterpilze unter den ersten vier.
- **„Gesucht als …“** ist unberührt; es kommt weiter nur bei einem ganz getippten Schweizer Wort.

### Im Code

- `_gsSucheRangzahl` (der Rang), `_gsSucheGiftVorn` (die Grenze), `GS_SUCHE_STAMM` (die Kennungen der von Hand gewählten Listen). Geändert ist nur `_gsSucheRang`.
- Was nur im Text oder über einen Vertipper dabei ist, bleibt dahinter. Wer eine Art selbst bestimmt hat, bekommt für sie keinen Abzug.
- **Unverändert:** Scan, `_gsArtenTreffer`, Lina, Gift- und Notfall-Erkennung. Keine neuen Daten, kein neuer Host.
- Die fremdsprachigen Namen (Suche b) bauen darauf auf, nicht umgekehrt.

### Geprüft

- `scan_check` SU18 ist neu. SU8 und SU16 kennen die neue Ordnung. Auf dem Stand davor sind alle drei rot.
- @@GP_BZ@@ Gegenproben, jede einzeln rot. Eine zehnte (`fremd`) blieb grün, dafür fehlt noch ein Fall. „eiersch“ eignet sich als Eingabe.

### Nicht geprüft

- Ein echtes Telefon.
- Einzelne Wörter verlieren: „Zitronen“ zeigt neu zuerst die Zitronenmelisse, der Zitronenbaum steht an zweiter Stelle.

## Prüfstände auf dem Endstand beider Pakete

@@SUITEN@@

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
