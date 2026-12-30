v33.@@SO@@: Die Sorte steht dabei

Auftrag Fernando, 25.12.2026: „Neue Sorten sollen gespeichert werden und als Karteikarte samt infos“. Baut auf der Kartei-Zuordnung auf. Kein Server-Teil, keine Migration, keine Abfrage an die Live-Datenbank. Byte-gleich mit dem Parser geprüft: `analyzeImage`, `_gsScanPruefwerk`, `gsMatchScanToDb`, `_gsArtAnzeige`, `_gsListeZumEssen`, `_gsLinaSicherheit`, `gsLinaSend`, `_gsLinaPflanzenInFrage`, `_gsArtenTreffer`. In `openScanHistoryDetail` weicht genau eine Zeile ab: „Essbar“ entfällt bei einer Sorte (Ja der Koordination, 30.12.2026).

@@COMMITS@@

## Was sich für dich ändert

- **Ergebniskarte:** Erkennt die KI eine Sorte, steht sie unter dem Namen: „Sorte laut KI: Thai Constellation“.
- **Kartei:** Jede Sorte hat ihre eigene Karte mit deinem Foto („Sorte laut KI: Albo“). Gezählt wird sie als eine Art.
- **Meine Pflanzen:** Das Formular hat jetzt das Feld „Sorte“, wie im Garten schon. Nach einem Scan ist es ausgefüllt, und du kannst es ändern, löschen oder selbst eintragen. Die Sorte steht auf der Pflanzenkarte, in beiden Suchen und im CSV-Export. Hast du die Art schon, und nur eine der beiden nennt eine Sorte, fragt die App: „Eine weitere Pflanze?“
- **Wichtig:** „Ungiftig“ und „essbar“ gelten für die Art. Bei einer Sorte steht das direkt dabei. Eine Warnung gilt immer auch für die Sorte.

## So geht es

Im Fund steht die Sorte hinter dem Artnamen im lateinischen Namen, in Anführung oder nach „cv.“. Dieser Name reist schon durch Verlauf, Cloud-Zeile und Backup. `_gsSorteAus(latein)` ist der eine Leser. Aus dem deutschen Namen wird nie gelesen: „Ail de l'ours (l'herbe d'or)“ ergäbe sonst „ours (l“.

Eine eigene Pflanze behält Namen und Latein der Art. Die Sorte steht im Feld `variety`, das die App für Pflanzungen im Garten längst hat. So finden Gift-Gegenprobe, Rezepte, Ernte, Aussaat und Lina die Pflanze wie jede andere. Ein erster Entwurf schrieb die Sorte in den Namen, und sechs Stellen fanden die Pflanze nicht mehr, darunter Linas Gift-Gegenprobe.

Keine Sorte sind: was über Gift oder Essen redet („ungiftige Zuchtform“, „pet friendly“, „zum Essen“), ein Platzhalter („unbekannt“, „OK“), eine Beschreibung mit kleinem Anfang („für Kinder geeignet“), zwei Sorten in einem Namen und ein Artname in Anführung: „Taxus 'Baccata'“ ist die Eibe. Ob es ein Artname ist, sagt die Liste. `_gsSorteDa` weiss trotzdem, dass hinter der Art etwas steht, und dann gilt „essbar“ nur für die Art. Echte Namen aus der Küche bleiben: „Delikatess“, „Golden Delicious“.

## Keine eigene Entwarnung für eine Sorte

| Fund | ohne Sorte | mit Sorte |
|---|---|---|
| Butternut-Kürbis, „Zierkürbis“ | Essbar: Ja | Essbar: nur die Art geprüft |
| Mandelbaum, „Bittermandel“ | Essbar: Ja | Essbar: nur die Art geprüft |
| KI warnt bei der Sorte (Stufe 4), Liste sagt 0 | – | Karteikarte: „Stark giftig laut KI“ |
| Holunder, „Haschberg“ (Liste: mässig giftig, essbar) | „Mässig giftig“, Essbar: Ja | „Mässig giftig“, Essbar: nur die Art geprüft |
| Eibe, „Fastigiata“ | „Tödlich giftig“ | „Tödlich giftig“, ohne jeden Zusatz |

- **Der Vorbehalt steht hinter jeder Entwarnung und nur dort.** Direkt unter „Ungiftig“ steht „Angaben gelten für die Art, nicht für die Sorte.“ Unter einer Giftplakette steht der Satz nie: Dort läse er sich als „deine Sorte ist nicht gemeint“. Das gilt auch für Arten, die essbar UND leicht giftig sind (Holunder, Petersilie); dort trägt ihn das Feld „Essbar“.
- 52 essbare Arten der Liste, je mit einer Sorte dahinter: 0-mal „Essbar: Ja“.
- Die Giftangabe bleibt genau die der Art. Jede giftige Art der Liste wird auch mit einer Sorte dahinter erkannt.
- Lina und der Scan-Chat lesen „Liste: nicht giftig (nur die Art geprüft), essbar (nur die Art geprüft)“, auch bei den anderen Möglichkeiten der KI. Bei einer Art, die die Liste nicht als essbar führt und als giftig, bleibt jedes Zeichen, wie es war.
- Auch der gespeicherte Scan in der Bilder-Galerie sagt bei einer Sorte nicht mehr „Essbar“ (`openScanHistoryDetail`, eine Zeile).

Ob eine Sorte einer essbaren Art „Essbar: Ja“ heissen darf, entscheidet Fernando. Bis dahin sagt sie es nicht.

## Eine Warnung, die auf main fehlt

„Andere Möglichkeiten“: `_gsAltTox` verglich den ganzen lateinischen Text mit der Liste. „Convallaria majalis 'Alba'“ stand ohne Giftmarke und ohne Warnkasten da, mit einem Autor dahinter auch auf main. Jetzt entscheiden Gattung und Art, bei einer Kreuzung wie Rheum x hybridum mit oder ohne ihr „x“. Gemessen an 521 giftigen Arten in fünf Schreibweisen, darunter 15 Kreuzungen: keine leiser. Umgekehrt entsteht daraus keine neue Zusage: Steht hinter der Art noch etwas, und die KI nennt keine Stufe, bleibt die Marke weg wie bisher.

## Gelernt wird die Art

- Kennt die Liste die Art, wird eine Sorte davon nicht neu gelernt. Sie bekommt nur ihre Karte.
- Kennt sie die Art nicht, wird die Art gelernt, ohne die Sorte.
- Nennt der Fund nur Gattung und Sorte („Hosta 'Blue Angel'“), ist jede Sorte ein eigener Eintrag, als „nicht geprüft“.
- In der Kartei ist dieselbe Sorte EINE Karte, auch wenn die KI einmal „Narzisse“ und einmal „Zwerg-Narzisse“ sagt und die Liste nur den ersten Namen kennt. Die Karte trägt dann die Giftmarke des Eintrags.

## Berührte Stellen

| Funktion | was |
|---|---|
| `showScanResult` | drei Stellen: Zeile „Sorte laut KI“, Satz unter der Entwarnung, Feld „Essbar“ |
| `SCAN_SYSTEM_PROMPT` | eine Zeile: Name ohne Sorte, die Sorte nur, wenn sie sicher erkennbar ist. SO6 liest das Beispiel daraus mit demselben Leser wie die App |
| `_gsKarteiOrt`, `_gsKarteiKarte`, `_gsKarteiMarke` | eigene Karte je Sorte, Zahl der Arten; über eine Sorte sagt die Liste keine Entwarnung, dort zählt auch die KI |
| **Giftlinie:** `_gsAltTox`, `_gsAltMarke`, `_gsGegenprobeVerzehr` | Gattung und Art entscheiden über die Warnung; eine Sorte heisst nie „essbar“ und bekommt keine Zustimmung |
| **Giftlinie:** `_gsScanLinaZeile`, `_gsScanChatGift` | „(nur die Art geprüft)“ hinter jeder Entwarnung; „nur bedingt (leicht giftig)“ wird bei einer Sorte zu „nicht zusagen (…)“ |
| `openScanHistoryDetail` | eine Zeile, nur vorsichtiger |
| `gsAddScanToMyPlants`, `gsAddScanToGarden` | Sorte ins Feld, dieselbe Sorte nicht zweimal, eine andere ohne Frage, sonst die Rückfrage; Rande und Mangold sind trotz gleicher Sorte zwei Pflanzen; im Garten über das Formular, das es dort schon gibt |
| Formular „Pflanze hinzufügen“ (`editPlant`, `savePlant`), `gsNewPlantCard`, `gsFilterPlants`, `performSearch`, `gsExportPlantsCSV`, `_gsLinaPflanzeMerkmal` | Feld, Anzeige, Suche, Export. Bei zwei Fensterblättern nennt Linas Rückfrage die Sorte |
| `_gsLatWort` | Durch diese eine Funktion geht seit der Kartei-Zuordnung jeder Vergleich zweier lateinischer Namen (Karte, Lernen, Verlauf, Fotos). Hier zählt die Sorte, wenn der Fund keine Art nennt |
| `_gsBelegAusScan` | gelernt wird die Art, ohne die Sorte |

Ein bestehender Fall ist angepasst: `scan_check` S0b-2 (v33.172) verlangte für eine Sorte Zeichen für Zeichen die Karte der Art. „Essbar Ja“ heisst dort jetzt „nur die Art geprüft“, sonst bleibt jedes Zeichen. Und `sicherheit_check` 92 kennt eine benannte Ausnahme mehr: `so.sorte` baut den lateinischen Namen einer gelernten Art („Hosta 'Blue Angel'“), keinen Knopf. Der CSV-Export behält seine ersten vier Spalten; „Sorte“ folgt nach „Kategorie“.

## Geprüft

- `scan_check` SO1–SO11 (`scripts/_scan_sorte.js`), auf dem alten Stand rot. SO4 führt eine Sorte durch Cloud, leeres Gerät und Backup. SO5 geht den Weg über die echten Formulare. SO10 stellt 1'515 Pflanzen mit und ohne Sorte nebeneinander: Giftregeln, Rezepte, Ernte- und Aussaatdaten und Linas Gegenprobe sagen dasselbe.
- @@GP_SO@@ Gegenproben, jede einzeln rot.
- Vier Gegenlesen, seit der dritten mit einem Widerleger; alle bestätigten Funde sind behoben. Die letzte mass mit eigenen Skripten 27'264 Lagen giftiger Arten: Plakette, Warnkasten und Giftfeld 0 Unterschiede. 511 essbare Arten: 0-mal „Essbar Ja“.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Wie oft die KI eine Sorte richtig nennt. Von hier antwortet kein Modell.
- Ein echtes Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
