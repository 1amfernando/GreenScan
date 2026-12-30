v33.@@KZ@@: Jeder Fund behält seinen Namen

Betrifft Kartei, Verlauf, Ergebniskarte, Scan-Detail, Bildvergleich, Korrektur und das Lernen neuer Arten. Kein Server-Teil, keine Migration, kein neuer Speicher-Schlüssel. Byte-gleich mit dem Parser geprüft: `gsMatchScanToDb`, `_gsNormLat`, `_gsScanPruefwerk`, `_gsArtAnzeige`, `_gsListeZumEssen`, `_gsArtenTreffer`, `_gsScanNurArt`, `_gsLinaSicherheit`, `_gsScanChatGift`, `_gsAltTox`, `gsLinaSend`, `analyzeImage`. In `openScanHistoryDetail` weichen genau drei Zeilen ab (unten).

@@COMMITS@@

## Was sich für dich ändert

- **Kartei:** Eine Gartenrose steht als Gartenrose da. Bisher trug ihre Karte den Namen einer Wildrose („Rosa elliptica“), weil beide auf Deutsch „Rose“ heissen.
- **Neu gelernt:** Arten, die unsere Liste nicht kennt, kommen jetzt auch dann in deine Artenliste, wenn eine andere Art gleich heisst. Frühere sichere Scans kommen beim nächsten Start dazu.
- **Ältere Namen:** Kiwi, Habichtskraut oder Sommerflieder gelten nicht mehr als „neu gelernt“, nur weil die KI einen anderen lateinischen Namen nennt. Die Karte führt zum Eintrag der Liste.
- **Warnung:** Karte, Scan-Fenster und Artenseite warnen gleich laut. Bisher sagte die Karte „Tödlich giftig“ und die Seite dahinter konnte „Ungiftig“ sagen.
- **Formen:** Bittermandel und Mandel haben je ihre eigene Karte, ebenso Zucchini, Zier- und Ölkürbis.
- **Verlauf:** „in DB“ steht nur noch bei Arten, die unsere Liste kennt. Verlauf und Kartei zählen gleich viele Arten.
- **Bild und Garten:** Der Vergleich zeigt das Bild deiner Art. „Dein Foto zur Art beitragen“ bietet keine fremde Art mehr an.

## Ursache

Kennt die Liste das Binomen eines Funds nicht, nimmt `gsMatchScanToDb` den Eintrag mit demselben deutschen Namen. Für eine Warnung ist das richtig: Ein Eisenhut anderer Art soll warnen wie der Eisenhut der Liste. Dieselbe Antwort entschied aber auch über Name, Bild, Verweis, Lernen und das gespendete Foto. **Warnen darf der Name, benennen nur das Binomen.**

`_gsFundIstArt(sp, latein, name)` sagt, ob ein Eintrag für diesen Fund steht; `_gsFundEintrag(latein, name, treffer, ki)`, welcher es ist.

| Antwort | wann |
|---|---|
| `gleich` | dasselbe Binomen; „cf.“, Bindestrich, „hybrid“ und „spec.“ ändern nichts. „aff.“ ist eine andere Art |
| `umbenannt` | ein belegter anderer Name, eine andere Schreibweise (Pinus silvestris), oder derselbe Artname unter anderer Gattung, wenn der deutsche Name hierher führt |
| `gruppe` | der Eintrag steht für seine ganze Gattung („Tulipa sp.“, „Petunia × hybrida“) |
| `name` | der Fund nennt keine Art; deutscher Name und Gattung oder Familie stimmen |
| leer | eine andere Art |

Karte, Verlauf, das Fenster dahinter, beide Zahlen (`_gsKarteiOrt`) und das Lernen (`gsEigeneArtenLaden`, `_gsArtSchonDa`) fragen dieselbe Rechnung. Vorher hatte das Lernen eine eigene: „Orchidee (Phalaenopsis sp.)“ stand auf der Karte der Liste und wurde daneben als neue Art gelernt.

## 895 andere Namen für 652 Arten

`GS_LAT_UMBENANNT` (28 KB Text) sagt, welche lateinischen Namen dieselbe Art meinen. Entstanden am 29.12.2026 mit der GBIF Backbone Taxonomy:

1. Je Art der Liste gefragt, unter welchen Namen Fundmeldungen eingehen (1'901 Arten). Genommen ab 0,3 % der Meldungen, mindestens 20.
2. Jeder Name einzeln bestätigt: genaue Übereinstimmung und bei GBIF dieselbe Art.
3. Meint ein ungeprüfter Eintrag der Liste eine geprüfte Art („Robinia pseudacacia“), führt er zu ihr.
4. Trägt ein Name einen anderen Artnamen, kam er nur nach einzelnem Durchlesen hinein. Nicht drin sind Namen, die hierzulande zwei Arten meinen (Spitzmorchel und Speisemorchel, Grapefruit und Orange), und solche, bei denen ich nicht sicher war.
5. Rund 20 Gattungswechsel, die GBIF noch unter beiden Namen führt (Curio rowleyanus, Anacamptis morio), sind von Hand ergänzt.

FA20 prüft die Tabelle: keine Kette, kein Name für zwei Arten, keiner gehört einer anderen geprüften Art, und jeder führt zu seinem Eintrag. Kennt die Liste eine Art unter keinem der Namen, werden Funde unter altem und neuem Namen zu EINER Karte. Die Quelle steht im Kommentar mit Lizenz (CC BY 4.0). Ob das genügt oder eine sichtbare Zeile braucht, ist deine bzw. Fernandos Entscheidung.

## Der Eintrag steht für den Fund, solange nichts lauter warnt

Führt nur ein anderer Name zu einem harmlosen Eintrag, und die KI nennt den Fund giftig, stand hinter der warnenden Karte eine Seite mit „Ungiftig“. Jetzt entscheidet `_gsFundLauter`:

| Fund | Karte | dahinter |
|---|---|---|
| ein alter Name führt zu einer harmlosen Art, die KI schweigt | die Art der Liste | ihre Seite |
| derselbe Fund, die KI nennt Stufe 4 | „🔴 Stark giftig laut KI“ | die eigene, gelernte Art mit derselben Warnung |
| „Gifthäubling (Pholiota mutabilis)“: der Name meint den tödlichen, das Latein das Stockschwämmchen | „☠️ Tödlich giftig“ | derselbe Satz, beide Arten bei ihrem Latein |
| ein Eintrag für die Gattung, die KI warnt | die Warnung | der Fund, nicht die harmlose Gattung |

Ausnahme ist die Erkennung selbst: Führt `gsMatchScanToDb` genau hierher, oder ist es wörtlich dasselbe Binomen, gilt die Liste, wie bisher.

Was dabei zählt, von laut nach leise: eine Stufe · „giftig“ ohne Zahl (als 3) · eine Warnung nur als Text · „Noch nicht geprüft“ · nichts. Ein ungeprüfter Eintrag der Liste sagt selbst nichts: Über ihm gilt die Stufe der KI, sonst „Noch nicht geprüft“.

**Der Text der KI reist mit.** Führt nur ein anderer Name zum Eintrag, steht auf dessen Seite und im Scan-Fenster auch, was die KI dazu schrieb („Hinweis der KI · nicht geprüft: …“), ebenso ihr Hinweis auf eine Verwechslung. Weggelassen wird nur eine klare Entwarnung („Keine“, „No“). Zuerst entschied eine Wortliste, welcher Text gefährlich klingt. Die Gegenlese fand, dass sie acht von neun gefährlichen Sätzen übersah („Verwechslungsgefahr mit dem Gefleckten Schierling!“), also gibt es sie nicht mehr.

Weiss die Karte mehr als die Seite dahinter (eine Warnung der KI aus einem anderen Scan, ein Name, der lauter warnt, eine Form, die die Liste nicht führt), steht ihre Warnung dort in einem Kasten darüber (`_gsKarteiKasten`). Das gilt auch hinter jedem Knopf des Scan-Fensters: Er gibt weiter, von welcher Karte die Person kommt. Der Kasten ist selten: Wer jede Art der Liste einmal scannt, sieht ihn auf 7 von 3'343 Karten.

Das Scan-Fenster zeigt den Warntext der KI jetzt auch dann, wenn kein geprüfter Eintrag für den Fund steht oder nur ein anderer Name dorthin führt (bisher nur, wenn die Liste gar nichts fand).

**Eine andere Möglichkeit angetippt und zurück:** Der Satz der KI zur ersten Bestimmung war danach weg, auch auf main; an seiner Stelle stand „Nicht in unserer Artenliste …“. Er bleibt jetzt in einem eigenen Feld am Verlaufseintrag (`ki_warnung`), übersteht auch den Abgleich mit der Cloud und zählt wieder, sobald die erste Bestimmung dasteht. Kein bestehender Text ändert sich. Umgekehrt heisst ein Satz der App oder der Liste nie „Hinweis der KI“.

**Fotos und Entfernen** fragen dieselbe Zuordnung: Ein Foto steht auf der Seite, zu der die Karte seines Funds führt. Wer eine gelernte Art entfernt, trifft nur ihre eigenen Einträge.

Eine kleine Folge in `openDetail`: „giftig“ ohne Zahl zählt dort jetzt wie überall als Stufe 3, die Notfall-Nummer steht also auch dann da.

## Die Seite einer gelernten Art warnt wie ihre Karte

„Blauer Eisenhut (Aconitum carmichaelii)“ gelernt, und die KI nannte keine Stufe: Die Karte warnte „Tödlich giftig“, die Seite dahinter schwieg. Jetzt trägt die gelernte Art die Stufe des Eintrags, dessen Namen sie teilt, mit dem Satz „Die Warnung oben stammt aus unserer Liste, von „Blauer Eisenhut“ (Aconitum napellus). Ob deine Art genauso giftig ist, hat niemand geprüft.“ und einem Knopf dorthin. Eine höhere Stufe der KI bleibt. Ein harmloser Namensvetter ergibt nichts, auch keine Entwarnung. Warnt eine Art aus der Community, steht dort „ein ungeprüfter Eintrag“, nicht „unsere Liste“.

## Eine Lücke, die v33.172 offen liess

v33.172 sagt: Eine Varietät, die die Liste nicht führt, erbt keine Entwarnung ihrer Art. Das gilt auf der Ergebniskarte, im Scan-Chat und bei Lina. Die Kartei liest dieselbe Zuordnung und kannte die Regel nicht. Gemessen auf `main`, Fund „Bittermandel / Prunus dulcis var. amara“, KI: Stufe 4, giftig:

| | auf main | jetzt |
|---|---|---|
| Karte | die der Mandel, „Prunus dulcis“, zusammen gezählt | eigene, „Prunus dulcis var. amara“ |
| Marke | keine | „🔴 Stark giftig laut KI“; ohne Warnung der KI „❔ Noch nicht geprüft“ |
| Tipp auf die Karte | zur Artenseite der essbaren Mandel | zu ihrem Scan |

`_gsFundForm(sp, latein)` gibt den Zusatz, den der Eintrag nicht trägt. Grundform („subsp. purpurea“), Hybride („Mentha × piperita“) und Autorennamen sind keine Form. Ob die Liste für die Form bürgt, entscheidet weiter allein `_gsScanNurArt` (unverändert). Gezählt werden Arten, nicht Karten. Zwei Formen, die die Liste nicht oder nur ungeprüft führt, sind ebenfalls zwei Karten. Nennt die KI eine davon giftig, warnen beide: Auf main teilten sie eine Karte, und die warnte.

## Vorher und nachher

| 216 Alltagspflanzen, einmal gescannt | vorher | jetzt |
|---|---|---|
| Die Karte führt zu einer anderen Art | 17 | 0 |
| Eine Art, die die Liste nicht kennt, wird gelernt | 13 | 24 |

Die Marke jeder Karte bei einem einzelnen Fund, alter und neuer Stand nebeneinander, 14'445 Funde. Keiner davon trägt eine leisere Giftmarke:

| Fund | Karten | gleich | lauter | nur „Noch nicht geprüft“ fällt weg |
|---|---|---|---|---|
| Alltagspflanzen | 216 | 214 | 1 | 1 |
| jeder geprüfte Eintrag, mit seinem Namen und Latein | 3'161 | 3'161 | 0 | 0 |
| anderer lateinischer Name, die KI schweigt | 871 | 806 | 13 | 52 |
| derselbe, die KI nennt Stufe 4 | 871 | 868 | 3 | 0 |
| anderer lateinischer Name mit einem fremden deutschen Namen, die KI schweigt | 871 | 590 | 229 | 52 |
| derselbe, die KI sagt „giftig“ ohne Stufe | 871 | 840 | 31 | 0 |
| derselbe, Stufe 4 | 871 | 863 | 8 | 0 |
| Name und nur die Gattung | 1'143 | 1'143 | 0 | 0 |
| Form, die die Liste nicht führt | 3'118 | 945 | 2'173 | 0 |
| dieselbe, die KI nennt Stufe 4 | 1'043 | 57 | 986 | 0 |
| ungeprüfter Eintrag | 1'409 | 1'331 | 19 | 59 |

„Noch nicht geprüft“ fällt weg, wo jetzt der geprüfte Eintrag derselben Art antwortet (Klette „Lappa officinalis“ → „Arctium lappa“).

- Jeder der 3'161 geprüften Einträge führt zu seiner eigenen Seite.
- **6'600 zufällige Karteien** aus ein bis vier Funden, gelernten Arten und Namen, angetippt und gelesen: 0 Fehler, keine Karte ohne Ziel, keine Seite leiser als ihre Karte (auf main in derselben Messung: 1'218). Von 16'493 verglichenen Funden stehen 5'632 auf einer lauteren Karte als bisher und 29 auf einer leiseren. Die 29 sind einzeln gelesen: Zwei verschiedene Funde teilten sich bisher eine Karte, fast immer wegen des gleichen deutschen Namens, und haben jetzt je ihre eigene, mit ihrer eigenen Warnung.
- Linas Gegenprobe, 779 giftige Namen mal vier Antworten, ohne und mit gelerntem Namensvetter: 3'116-mal nie leiser.
- Mit der grösseren Artenliste aus #488 (2'936 ungeprüfte Arten mehr) sind alle Fälle ebenso grün.

## Die Scan-Ansicht: genau drei Zeilen

„Referenzbild dieser Art“, „In DB öffnen“ und „Zu meinen Pflanzen“ fragen jetzt `_gsFundEintrag` statt nur „gibt es einen Treffer“. Mit dem Parser verglichen: drei Zeilen der Funktion weichen ab. Der Bild-Lader am Ende ist unverändert; ohne Rahmen kehrt er um, bevor er etwas anfragt.

6'145 Funde, alte und neue Ansicht nebeneinander: Giftzeile 0 und „Essbar“ 0 Unterschiede. 387 zeigen kein fremdes Referenzbild mehr, 356 keinen Knopf zu einer anderen Art. Eine kommt dazu: Yucca gigantea findet ihren Eintrag.

## Zwei Punkte, die deine Bedingungen auslegen

- **Ungeprüfte Einträge** (dein Ja vom 25.12.): Sie zählen für ihr eigenes Binomen bei Name, Bild, Verweis und Lernen, nie für eine Aussage. An allen 1'409 gemessen: 1'326 Karten tragen „Noch nicht geprüft“, 21 warnen, und 62 tragen keine Marke, weil sie zu einem geprüften Eintrag derselben Art führen („Birnbaum / Pirus communis“ zum Birnbaum). Keine sagt „Ungiftig“, und keine führt ohne den Vorbehalt zu einem ungeprüften Eintrag. Auch `_gsListeZumEssen` sagt bei allen „nicht prüfbar“.
- **Der Weg zur Warnung:** Die Karte merkt sich den Namensvetter und trägt seine Giftmarke weiter. Nennt die KI für den Fund eine höhere Stufe, gilt die höhere.

## Bewusst nicht geändert

| Stelle | Grund |
|---|---|
| `gsMatchScanToDb`, `_gsScanPruefwerk`, `_gsScanArtFinden`, `_gsListeZumEssen`, `_gsArtAnzeige`, `_gsScanLinaListe`, Linas Verwechslungen, `_gsSammelSicher`, `_gsArtenTreffer` | Giftlinie: Für eine Warnung genügt der Name |
| Sammlungen (`_gsSmartMatchDB`) | Ein Eisenhut anderer Art fiele sonst aus „Giftige“ |
| `gsMergeCommunitySpecies` | Eine Community-Art trägt keine Stufe und nähme dem Fund die Warnung |
| `gsScanPersistToCloud`, `gsProposeNewSpeciesFromScan` | mehr Vorschläge an den Server, eigene Entscheidung |
| `_gsFundArt` (Saison, eigene Funde auf der Karte) | eigene Regel: Steht ein Name für mehrere Arten, nennt sie keine |
| Rezepte, Heilmittel, Suchvorschläge (`_gsRezeptPflanzen`, `_gsWolkeArten`, `_gsRenderSugList`) | Sie zeigen Warnungen, keinen Fund |
| Planer, Garten, `gsLookupLatByName`, `getOfflineAnswer` | Dort tippt die Person einen Namen ohne Binomen |

## Funde für die Giftlinie, heute live, hier nicht angefasst

- **Ein giftiger Name beim Binomen einer harmlosen Art:** Nennt die KI einen giftigen deutschen Namen mit dem heutigen Binomen einer harmlosen Art (Gifthäubling / Kuehneromyces mutabilis), warnt die Ergebniskarte. Die Kartei zeigt die harmlose Art ohne Marke, auf main ebenso.
- **Bittermandel ohne „var.“:** „Bittermandel / Prunus dulcis“ nennt genau das Binomen der Mandel und heisst „Ungiftig“ und „Essbar“, auf main ebenso.
- **Eine Warnung der KI nur als Text** bei genau dem Binomen eines Eintrags der Liste steht weder auf main noch hier auf der Karte.
- **„cf.“ versteckt die Art vor der Erkennung:** `_gsNormLat` macht aus „Amanita cf. phalloides“ „amanita cf“. Kennt die Liste den deutschen Namen nicht, findet `gsMatchScanToDb` nichts, und es bleibt die Stufe der KI.
- **Der Zweitname geht vor dem Binomen:** `gsMatchScanToDb` liest zuerst `GS_SYNONYMS`. „Fleissiges Lieschen / Impatiens glandulifera“ landet so bei Impatiens walleriana. Karte und Verweis stimmen jetzt trotzdem; Warnung und Prüfwerk nicht.
- **Eine Zusage erbt den Namensvetter:** „Edelrose / Rosa hybrida“ heisst auf der Ergebniskarte „✅ Ungiftig“ und „✓ In unserer Artenliste vorhanden“, belegt mit Rosa gallica.
- **Ein knappes „Ja“ bleibt stumm:** Hat die Person eine Art mit einem kurzen giftigen Namen gelernt (Goldregen, Buchsbaum, Akelei, Nieswurz, Germer, Clivia) und nannte die KI keine Stufe, warnt Lina bei „Kann ich Goldregen essen?“ → „Ja, das geht.“ nicht. Mit „Ja, Goldregen kannst du essen.“ warnt sie. Vor diesem Paket genauso.
- **Auf der Ergebniskarte geht der Warntext der KI verloren:** Wer dort eine andere Möglichkeit antippt und zurückgeht, sieht ihn nicht mehr, auf main ebenso. Im Verlauf und in der Kartei behebt es dieses Paket (oben). Auf der Karte beträfe es `_gsScanNeueArt` und den Warnkasten in `showScanResult`; das habe ich nur gemessen.
- **Ein Eintrag sieht nach einem Datenfehler aus:** „Storchschnabel / Geranium cicutarium“ trägt Stufe 3. Und „Weisrtanne“ ist ein Tippfehler.

## Geprüft

- `scan_check` FA1–FA38 (`scripts/_fund_art.js`), auf dem alten Stand rot. FA21–FA38 tippen die Karte wirklich an und lesen den Text auf dem Bildschirm; FA38 tippt dazu jeden Knopf im Fenster an.
- @@GP_KZ@@ Gegenproben, jede einzeln rot.
- Fünf Gegenlesen, seit der dritten mit einem Widerleger; alle bestätigten Funde sind behoben. Die letzte mass mit eigenen Skripten: Auf main hatten 378 von 2'624 Karten eine leisere Seite dahinter, hier 0 von 2'576. 700 zufällige Verläufe ergeben vorwärts und rückwärts dieselbe Kartei.
- Ein bestehender Fall liest mehr als bisher: Der Knopf im Scan-Fenster nennt jetzt auch die Karte (`openDetail('ID','Karte')`), und SV1 und SV3 finden die Id in beiden Formen.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Ob die KI das richtige Binomen nennt.
- Ein echtes Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
