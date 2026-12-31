# Die vier Hauptfunktionen — Arbeitsliste

Home · Scanner · Suche · Lina. Seit dem 11.11.2026 kümmert sich eine eigene Sitzung um
diese vier (Auftrag Fernando). Diese Datei ist ihre Arbeitsliste und die Übergabe an jede
Untersitzung: was geliefert ist, was offen ist, wo es im Code steht.

**Lesart:** Die offenen Punkte stammen aus einer Bestandsaufnahme durch zwei Lese-Agenten
(11.11.2026, Stand v33.58). Sie sind **gelesen, nicht gemessen** — wer einen Punkt nimmt,
misst zuerst nach (CLAUDE.md §5: ein Eintrag ist ein Befund, keine Anweisung). Zeilennummern
gelten für v33.58 und wandern; gesucht wird über den Funktionsnamen.

## Geliefert

| Version | Was |
|---|---|
| v33.61 | Filter „Essbar/Giftig/Ungiftig" fragen die Art · `_gsArtAnzeige` macht nichts essbarer · Menü-Einträge setzen den Filter · Trefferliste escaped · Notfall-Erkennung auf Spanisch · Scan-Chat mit Notfallnummer und Gegenprobe |
| v33.61 (16.11.) | Suche 1–8, 10 · Lina 1, 2, 3, 5, 6 (Lina-Untersitzung), 4, 7, 8 · Scanner 1, 2, 3, 5, 7 (Scanner-Untersitzung) · Scanner 6, 8, 10 · Home 1, 1b, 2, 5, 6, 7 — Einzelheiten in STATUS (je) |
| v33.64 (19.11.) | Scanner 11 — Pilz-Scanner: alle Register-Arten ans Modell (Server, braucht die Auslieferung), Schwelle wie am Server, rote Kopfzeile auch ohne Farbe, Kandidaten mit Namen und Warnung, Fehler als Satz, keine Antwort nach dem Abmelden |
| v33.67 (19.11.) | Scanner 4 — „Abbrechen" auf der Wartefläche (die späte Antwort wird weder gezeigt noch gespeichert), ein neuer Scan ersetzt den laufenden (ein Zähler, eine Antwort), keine erfundenen Meldungen mehr über der Kamera |
| v33.113 (21.12.) | Scanner 16 (Scheibe B) — Oberfläche um das Bild: nichts liegt übereinander (eine Spalte unten, quer eine Zeile), die Statuszeile ist für jeden Inhalt eine Pille, der Kamerabereich behält seine Höhe, das ✕ der Fotos 24 × 24, die Wartefläche passt auf kurze Bildschirme, die Ergebniskarte sperrt alles dahinter (inert) und führt den Fokus — `kamera_check` Teil 2 |
| v33.115 (22.12.) | Gift-Fix (Brett 5609) — eine gewählte Alternative, eine Korrektur und der Weg zurück behalten die höhere Giftstufe von Liste und KI (wie der direkte Scan), „stimmt überein“ nur bei gleicher Stufe, kein „Essbar Ja“ neben einem „giftig“ der KI (auch im direkten Scan mit Stufe und „essbar“, mit und ohne Eintrag der Liste, Brett fcff957a und 53ff7620), der Verlauf speichert und zeigt die höhere Stufe |
| v33.116 (21.12.) | Lina L1 — Vorlieben: drei feste Angaben (Anbau, Zeit pro Woche, Erfahrung) unter „👤 Profil“, nur mit Einblick als eine Zeile im Kontext, Lina schlägt sie auf einer Karte vor, gespeichert wird erst beim Tipp; Warnungen, Giftstufen und Essbarkeit ändern sich nie |
| v33.117 (21.12.) | Lina L2 — Muster: aus den abgehakten Aufgaben gerechnet, welche Pflege oft später kam als geplant; „nicht prüfbar“ ohne Intervall, mit zu wenigen Erledigungen und beim Giessen draussen; nur mit Einblick als eine Zeile, nie „vergessen“ |
| v33.118 (21.12.) | Lina L3 — „Mir fällt auf“: beim Öffnen sagt Lina von selbst, was ansteht — Frost mit Quelle und Stand, ein notierter Schädling mit Tag, die voraussichtliche Ernte (nie für eine Pflanzung, deren Art die App als giftig kennt), ein Muster; gerechnet, ohne KI, nur mit Einblick, ohne Anlass keine Zeile; „Lina fragen“ füllt nur das Feld |
| v33.120 (22.12.) | Giftlinie (Brett 865e4e4c) — eine Pflanzung mit dem Latein einer giftigen Art, auch im Sortenfeld, wo ein KI-Plan es ablegt: keine Ernte-Schätzung im Kalender, keine Gartenrezepte, kein Ernte-Punkt bei Lina; das Sortenfeld schränkt nur ein; ohne Artenliste sagt der Kalender, warum er nicht schätzt; ein Datum am Satzende trägt einen Punkt |
| v33.122 (22.12.) | Lina-Sicherheit, Fund 1 von (kia) — nach einem Scan trägt eine Zusage zum Essen die giftigen Verwechslungen des Scans und das Urteil der Karte (Pilzkontrolle, nicht essbar, nicht gegengeprüft, nach einer widersprechenden Gegenprobe „Nicht verzehren.“), im Wortlaut der Karte; Geschmack und Küche zählen als Zusage, Pflege, Standort und Schnecken nicht; je Scan und Person einmal gerechnet; die Karte erkennt den Lärchen-Röhrling (in der Liste unter „baum“) als Pilz · Fund 2: bei einer Frage zu einem Tier kein „nicht giftig“ und kein „essbar“ aus der Liste in Linas Kontext, eine Warnung bleibt „für Menschen“; kein Pflanzenname mit Tierwort macht eine Tierfrage |

## Offen — Scanner

1. ✅ v33.61 — **Alternative wählen erzeugt einen zweiten Scan.** `gsPickAlternative` ruft
   `showScanResult` erneut; dort laufen `gsAddToScanHistory`, `gsScanPersistToCloud` und
   `saveScanToHistory` noch einmal. Der falsche Eintrag bleibt im Verlauf und in der Cloud.
2. ✅ v33.61 — **Die gewählte Alternative zeigt die Merkmale der verworfenen Art.** `Object.assign`
   übernimmt `diagnostic_features` und `next_photo_hint`.
3. ✅ v33.61 (Karte, Verlauf und Artvorschläge im Feld) — **Eine Korrektur ändert nichts Sichtbares.** `gsSubmitScanMistake` sendet nur; Ergebnis
   und Verlauf behalten den falschen Namen. Freitext ohne Artvorschlag.
4. ✅ v33.67 (`scan_check` AB1–AB4) — **Kein Abbrechen während des Scans.** Nur ein Sekundenzähler; `callVisionAI` hat 60 s
   Timeout und eine Wiederholung. Gemessen 19.11.: auf der Wartefläche waren nur Glocke und
   Hauptmenü antippbar; der Zurück-Knopf führte zur Startseite, und die Antwort wurde trotzdem
   gezeichnet und gespeichert. Dazu zwei Fehler derselben Form: ein zweiter Scan bekam den
   Zähler des ersten in seine Wartefläche („0 · 5 · 1 · 6 · 2 s") und dessen spätere Antwort
   über sein Ergebnis; und der Auslöser startete fünf erfundene Meldungen („🧬 Prüfe
   Merkmale…"), die nach einem Fehler endlos über der Kamera wechselten. Jetzt: „Abbrechen"
   führt zur Kamera, jeder Scan hat eine Nummer (`_gsScanNr`), nach jedem `await` gilt nur
   der laufende; die erfundenen Meldungen sind weg. Abgebrochen wird die Folge, nicht der
   Aufruf — ein echtes Signal in `callVisionAI` bleibt Brett-Idee 2026-11-16-8186 (der Satz
   nach dem Abbrechen sagt, dass der Versuch zählen kann). Der Zurück-Knopf bleibt, was er
   war: wer weggeht, findet das Ergebnis beim Zurückkommen.
5. ✅ v33.61 — **Fehlermeldungen in Technikersprache** in `analyzeImage` (Rohantwort bei kaputtem JSON,
   `gsTestApiKey()`, Modellname; `errMsg` roh statt über `_gsFehlerText`). „In 60s retry"
   ohne Countdown.
6. ✅ v33.61 (Liste, Detail und Galerie-Detail; `scan_check` SV1–SV3) — **Verlauf rechnet anders als die Ergebniskarte.** `gsScanHistoryOpen` findet die Art über
   einen Namensvergleich statt `gsMatchScanToDb` und hat eigene Sicherheitsstufen.
7. ✅ v33.61 — **`_gsRetryLastScan` gibt `opts` nicht weiter** — „Trotzdem bestimmen" führt beim
   erneuten Versuch wieder zur Qualitätsrückfrage.
8. ✅ v33.61 (`scan_check` SC2; „nur bei einem Treffer" stimmte nicht mehr — seit v30.73 auch ohne)
   — **Scan-Chat:** Verlauf wird bei jedem Öffnen geleert; erscheint nur bei einem Treffer in
   der Artenliste; Prompt nur deutsch; kein Übergang zu Lina (`gsDoctorToLina` als Vorbild).
9. **brett 2e3a:** `gsAboCanUse('scan')` liest einen Tageszähler, den keine Stelle schreibt.
10. ✅ v33.61 (bestätigt — und auch „Zu meinen Pflanzen" bekam nie ein Foto; `scan_check` SB1) —
    Verdacht: das Vorschaubild im Verlauf ist leer (`video.srcObject` ist nach `stopCamera`
    schon `null`).
11. ✅ v33.64 (`edge_check` 80_pilz, `scan_check` PZ1–PZ4) — **Pilz-Scanner** (Brett 2714): das Modell
    kannte live nur 200 der 276 Register-Arten (19 giftige fehlten — Satansröhrling, Tiger-Ritterling,
    Grünling, Käppchenmorchel …); die App sagte bei 60–69 % „✅ Speisepilz", der Server verlangte die
    Kontrolle; ein tödlicher Pilz ohne `safety_color` bekam die Kopfzeile „⚠️ Vorsicht"; Kandidaten
    standen als roher Slug da; Fehler als Kennung („rate_limited"); eine Antwort nach dem Abmelden wurde
    gezeichnet. **Offen:** der Eintrag im Scan-Verlauf — erst, wenn der Verlauf die Essbarkeit des
    Registers zeigt und die vorsichtigere gewinnt: die Artenliste ist bei 10 Giftpilzen milder als das
    Register, 34 fehlen ihr (Brett 2026-11-19-a24a). Die Function muss Fernando ausliefern
    (FUER-FERNANDO §31).
    **Nachtrag v33.71 (`scan_check` PZ5, PZ6) — ein Ergebnis gehört zu seinem Foto.** Gemessen 19.11.: ein
    neues Foto liess das Urteil des vorigen stehen („✅ Speisepilz" unter einem anderen Pilz); wer während der
    Bestimmung das Fenster schloss und mit einem neuen Foto wieder öffnete, sah den Knopf weiter auf
    „⏳ Identifiziere…", und die Antwort zum alten Foto erschien unter dem neuen — bei einem Giftpilz samt
    Vollbild; nach dem Schliessen legte sich die Vollbild-Warnung später über die App. Jetzt eine Nummer je
    Bestimmung (`gsPilzAbbrechen`), und der Knopf trägt danach wieder seine eigene Beschriftung statt fest
    „🔍 Pilz identifizieren" in jeder Sprache.
    **Nachtrag 24.11. (gegnerische Prüfung, `scan_check` PZ7):** in fr/it/en/es wartet die Anzeige auf bis zu zwei
    Übersetzungs-Abfragen — NACH der Prüfung, und `gsMushroomRunScan` wartete nicht auf sie: unter einem neuen Foto
    stand „✅ Speisepilz" des alten, sogar über einem neueren „TÖDLICH"; PZ5 lief nur auf Deutsch. Jetzt wartet die
    Bestimmung auf ihre Anzeige und reicht `gilt` hinein. Dazu: ein später kodiertes älteres Foto verdrängt kein neueres
    mehr (`_gsPilzFotoNr`), ein abgelöster Netzfehler bleibt still (der Zweig war ungeprüft), wer während der
    Bestimmung schliesst (ein Tipp auf den dunklen Rand genügt), bekommt einen Satz statt Stille, und „⏳ Identifiziere…"
    geht durch die Sprachschicht.

12. ✅ v33.74 (`scan_check` VG1–VG7, gebaut 24.11.) — **Die Bestimmung lässt sich nicht am Bild prüfen.** Referenzbilder
    gab es nur in der Artenansicht und im Scan-Verlauf; auf der Ergebniskarte, wo man die Bestimmung liest, keines —
    und keines für die Alternativen. Jetzt „🔍 Mit Bildern vergleichen" unter der KI-Sicherheit: dein Foto steht fest
    oben, darunter die erkannte Art und bis zu drei Alternativen, je mit Referenzbild (freigegebenes Community-Foto aus
    dem eigenen Speicher, sonst Wikipedia), der Marke aus dem Streifen (`_gsAltMarke`, EINE Rechnung) und dem
    Unterscheidungsmerkmal; „Das ist es" wählt wie ein Tipp auf die Alternative. **Geladen wird erst auf Antippen** — die
    Datenschutzerklärung nennt Wikipedia „wenn du eine Art öffnest". Das Bild einer Art holen jetzt zwei Funktionen an
    EINER Stelle (`_gsWikiBildHolen`, `_gsCommunityBilderHolen`); die Artenansicht zeichnet sie wie bisher. Dabei
    behoben: ein Netzfehler galt als „kein Bild" (bis zum Neuladen blieb die Art ohne Bild), und ein Bild aus der
    Wikipedia-Antwort wurde von jedem Host genommen (jetzt nur `upload.wikimedia.org`). Jedes Wikipedia-Bild trägt
    seinen Nachweis (Dateiseite auf Commons: Urheber und Lizenz).
13. ✅ v33.74 (`scan_check` PV1–PV4, gebaut 24.11.) — **Pilz: die Verwechsler hatten keinen Namen und kein Bild.**
    `mushroom-identify` schickt die Verwechsler als Paare von Slugs (ohne Namen); die Warnbox zeigte „Amanita
    Phalloides" statt „Grüner Knollenblätterpilz", in jeder Sprache — genau dort, wo „☠️ LEBENSGEFAHR" steht. Der Fall
    dazu (PZ1) stellte einen Namen, den die Function nie schickt. Jetzt kommen Name (in der Sprache der App), Latein und
    Essbarkeit aus dem REGISTER (`_gsPilzRegister`, ein Leser `_gsPilzVerwechsler`, höchstens 2,5 s, ein Fehler wird
    nicht gemerkt), und „☠️ TÖDLICH" steht beim Verwechsler. Dazu „🔍 Mit Bildern vergleichen" im Pilz-Ergebnis: dein Foto,
    die Art und bis zu drei Verwechsler (die gefährlichsten zuerst, jeder einmal), je mit Referenzbild, Essbarkeit aus dem
    Register, Risiko und sichtbarem Unterschied — bewusst ohne „Das ist es" (bei Pilzen entscheidet die Kontrolle, und das
    steht im Fenster). Dasselbe Fenster wie Scanner 12 (`_gsVglFenster`), dieselben drei Regeln; der Vergleich gilt nur,
    solange die Bestimmung gilt (`_gsPilzNr`). Dazu (Brett bc4f) der regionale Pilz-Hinweis und die Verwechsler-Galerie:
    dieselben Namen aus dem Register statt kleingeschriebenem Latein (`_gsPilzNameBekannt`, `scan_check` PV5).
14. ✅ v33.78 (`scan_check` PV7, Prüfung von #347, gebaut 24.11.) — **Der Pilz-Vergleich liess die gefährlichsten
    Verwechsler weg.** Er sortierte nur nach dem Paar-Risiko, und die erste Nennung einer Art gewann: gemessen fielen bei
    sechs Paaren BEIDE Knollenblätterpilze heraus (einmal „gering" zuerst genannt, einmal „mittel"), stehen blieben
    zwei Speisepilze — still gekürzt auf drei. Antwortete das Register nicht, standen Latein-Slugs ohne jeden Hinweis da.
    Jetzt zuerst nach der Gefahr laut Register (tödlich vor giftig vor unbekannt), je Art ihr höchstes Paar-Risiko,
    „N weitere Doppelgänger stehen nur in der Warnbox“; fehlt die Register-Angabe, sagt die Warnbox es (mit Zahl), und
    am Verwechsler steht „❓ Essbarkeit nicht geladen“.
15. ✅ Scheibe A (v33.105; `scan_check` SL1–SL7, Auftrag Fernando vom 08.12.2026: „Ich will dass der Scanner und Lina
    verknüpft werden“) — **Vom Ergebnis führte kein Weg zu Lina.** Jetzt steht „🌿 Lina fragen“ unter jedem Ergebnis; es öffnet
    Lina mit vorbelegter Frage und sendet nichts. Lina bekommt mit Einblick eine SCAN-Zeile (`_gsScanLinaZeile`): das Ergebnis als
    Angabe der KI, die anderen Möglichkeiten mit Giftstufe und „essbar“ der ART aus der Liste (nie der Zahl der KI), eine Warnung der
    KI (eine Entwarnung nur, wenn die App sie erkennt — Lina 20c) und die Hinweise der Prüfung — kein Foto. Der Bezug gilt nur für die Person, die geklickt hat, und das
    Gespräch, das dabei offen war (`_gsLinaScanBezug`). Die Gift-Gegenprobe bleibt, wie sie ist, und kennt die gescannte Art wie in
    der Frage genannt — auch ohne Einblick. 26 Gegenproben, jede einzeln rot. Offen: Lina über ihren eigenen Knopf nach einem
    giftigen Scan (Brett 2026-12-08-5b25). Es folgen A3, A2a und B.
16. ✅ Scheibe B (v33.113; `kamera_check` Teil 2, A–G) — **Die Oberfläche um das Bild überdeckte sich selbst.** Gemessen auf
    v33.112: der Tipp lag unter Zoom und Objektiven (0 von 21 Punkten frei), auf dem iPhone alle drei Objektiv-Knöpfe unter
    Statuszeile und Leiste, nackter Text in der Statuszeile 1,1:1 auf dem Kamerabild, das ✕ eines gesammelten Fotos auf
    15 × 15 px beschnitten, nach einem ✕ auf der Ergebniskarte schrumpfte der Bildrahmen von 859 auf 309 px, und hinter der
    Karte landeten 19 von 70 Tab-Schritten auf verdeckten Knöpfen. Jetzt: Tipp unter der oberen Leiste, die Statuszeile als
    Pille für jeden Inhalt (leer unsichtbar), unten EINE Spalte im Fluss (quer eine gemeinsame Zeile), `#cam-section` bekommt
    `display` aus einer Regel, die Wartefläche passt auf 320 × 568, und solange die Karte steht, ist alles dahinter `inert`,
    der Fokus auf dem Artnamen. Überschneidung mit dem Entwurf #380 (Zoom-Pille, Objektiv-Leiste, obere Knöpfe): B fasst
    davon nichts vor und dreht nichts zurück; wer #380 auf main bringt, setzt es um.
17. ✅ Gift-Fix (v33.115; `scan_check` SL41 und SL42, Brett 2026-12-22-5609, fcff957a und 53ff7620) — **Eine gewählte Alternative verlor die Stufe der KI.**
    Nachgestellt auf main f200327: Scan „Herbstzeitlose“, Alternative Bärlauch mit KI 4 gewählt → „✅ Ungiftig · Essbar Ja · stimmt
    überein“; Edelweiss (KI 5) „Ungiftig“, Wald-Sauerklee (Liste 1, KI 3) „Leicht giftig“. `_gsScanNeueArt` setzte die Stufe der
    Liste ein, und das Prüfwerk sah die der KI nie. Jetzt trägt die gewählte Art die Angabe der KI, und S2 hält sie wie beim
    direkten Scan gegen die Liste. Dabei mitgefunden: der Verlauf zeigte für eine Art der Liste nur deren Stufe (auch nach einem
    direkten Scan mit KI 4 „Essbar“), und der Weg zurück zur ersten Antwort sagte „stimmt überein“, wo die Liste höher lag.
    12 Gegenproben, jede einzeln rot; gegen den alten Stand ist SL41 rot.
    Mit im selben Stand (Brett fcff957a): der DIREKTE Scan zeigte „✅ Essbar Ja“ neben „Stark giftig“, wenn die KI zugleich eine
    Stufe ab 1 und „essbar“ nannte und die Liste die Art essbar führt (Bärlauch, KI 1/3/4). Eine Regel in S2, dieselbe wie bei
    der Wahl: die Essbarkeit bleibt offen (null). Nicht false — das las `_gsScanKiWarnung` als „nicht essbar“ der KI, und Scan-Chat
    und Lina gaben es auf dem Wahl-Weg schon so weiter. Dieselbe Regel gilt ohne Eintrag der Liste (Brett 53ff7620, Entscheidung
    des Koordinators): dort stand „❔ Essbar · nicht geprüft“ neben „Stark giftig“, auch nach einer Wahl. SL42 (16 Lagen),
    6 Gegenproben einzeln rot; gegen 7e483e5 rot, und gegen 47cd7bc rot in den Lagen ohne Eintrag.
18. ✅ v33.163 (`kamera_check` Teil 1c) — **Wer die Kamera beim ersten Mal nicht erlaubte, sah für immer „Kamera wird gestartet…“.** Dasselbe
    bei „keine Kamera“ und „von einer anderen App belegt“. Das Fehlerbild mit Grund und „Foto hochladen“ gab es, erreichbar nur für
    Personen, die schon einmal erlaubt hatten. Jetzt steht es auf jedes Nein da, mit einem ✕ hinaus und im Dunkelmodus lesbar. Ein Satz je
    Grund (`_gsKamGrund`) für alle sechs Wege zur Kamera; vorher stand in fünf davon englischer Text oder „Kein Stream“. In der Android-App
    nennt der Rat die Telefon-Einstellungen, in einem Browser ohne Kamera Chrome und Safari. 9 Gegenproben, jede einzeln rot.
19. ✅ v33.165 (`scan_check` „EXIF · Datum und Ort gehören EINEM Foto“) — **Datum und Ort eines Galeriefotos galten für jedes weitere Kamerafoto.** Im Auftrag an die KI, in der
    Prüfung der Jahreszeit und auf der Karte. Bärlauch im Dezember bekam so „Passt zur Jahreszeit“ statt einer Warnung. Jetzt reisen die Angaben mit ihrem Foto.
20. ✅ v33.166 (`scan_check` „Zweites Foto“, `sicherheit_check` „Abmelden · Scanner“) — **Nach „Zweites Foto“ ging das alte Foto unbemerkt mit dem nächsten mit**, drei Minuten
    lang und auch bei einer anderen Pflanze. Jetzt geht es nur mit, solange der Scanner es zeigt, und „Andere Art“ nimmt es heraus.
21. ✅ v33.169 (`scan_check` EK1, EK2, NA1, SB9, `kamera_check`) — **Schlichter, und die Auswertung sieht mehr:** Auslöser in der Mitte, ein Hinweis, keine Ringe, Ecken und Linien ohne
    Bedeutung. Dasselbe Foto steht in Analyse und Ergebnis an derselben Stelle. Auf der Karte kommt zuerst, was warnt (`GS_SR2_ORDNUNG`), unten stehen drei Tasten statt sieben Knöpfen. Der
    Auslöser nimmt das schärfste von höchstens sechs Bildern, und die KI bekommt die Mitte des Fotos in voller Schärfe dazu.
22. ✅ v33.169 (`scan_check` KA1–KA20) — **Kartei: jede Art, die du scannst, bekommt eine Karte mit deinem Foto:** „Mehr → Kartei und Scan-Verlauf“. Neu gelernte Arten behalten ihr Foto, auch wenn der
    Verlauf den Scan vergisst. Nach dem Scan steht die Karte direkt im Ergebnis. Bilder von Wikipedia erscheinen nur noch, wenn sie wirklich diese Art zeigen.
23. ✅ v33.179 (`scan_check` GL1–GL21) — **Gelöscht heisst gelöscht:** Ein Scan verschwindet hier und in der Cloud, samt Foto, auch ohne Empfang. Vorher stand er nach dem nächsten Abgleich wieder da, und
    sein Foto blieb abrufbar. Sagt der Server Nein, bleibt der Scan stehen, und ein Satz sagt es. Ein sicher bestimmter Scan steht nicht mehr doppelt im Verlauf. Und „Scan-Verlauf speichern“ aus gilt jetzt
    auch für die Cloud.
24. ✅ v33.181 (`scan_check` GL22, GL23; `sync_check` H18) — **Nachlese zu „Gelöscht heisst gelöscht“ (dazu `offline_check` 24b, 24c):** Notiz und „Falsch erkannt“ treffen immer den Scan, der dasteht, auch die Galerie öffnet den richtigen. Mit dem
    letzten Scan geht die Art auch aus den automatischen Sammlungen. Und eine geleerte Liste bleibt leer: der letzte Favorit, der Suchverlauf, der Verlauf des Pflanzendoktors.
    Dazu ein Fund vom Prüfen: Fehlt die Artenliste, sagt die Scan-Karte „Nicht gegengeprüft“, und die automatischen Sammlungen bleiben.
25. ✅ v33.182 (`quiz_check`) — **Quiz: „essbar?“ und „giftig?“ aus einer Rechnung.** `_gsQuizFrage` für das Schnell-Quiz und die Ersatzfrage des Tagesquiz: Ein Speisepilz heisst „Nur gut
    durchgegart, nach Pilzkontrolle“, „Essbar“ steht nur, wo kein Eintrag der Art warnt, und kein Wort ist leiser als vorher. Folgt im Januar: Standort, Saison und Kategorie, „Üben“ und Battle.

## Offen — Lina

1. ✅ v33.61 — **KI fällt aus, Gerät ist online:** nur „versuch es nochmal". `getSmartAnswer` greift nur
   bei `!navigator.onLine`; kein Knopf zum erneuten Senden.
2. ✅ v33.61 (Zeitangabe seit L8; ein Abbruch braucht ein Signal in callAI → Brett 2026-11-16-8186) — **Entwurf geht beim Warten verloren.** `gsLinaRender` baut das Fenster samt Eingabefeld
   neu. Kein Abbruch, keine Zeitangabe (45 s Timeout, 2 Wiederholungen).
3. ✅ v33.61 — **Sternchen stehen roh da.** Antworten laufen durch `escHtml` ohne Auszeichnung — auch die
   Notfallzeile trägt `**…**`. Vorlage: `addScanChatMsg` seit v33.61.
4. ✅ v33.61 (Verlauf mit den letzten 20; „＋ Neu" verliert damit nichts; `sensor_check` L5 —
   und seit L9 bleibt das laufende Gespräch offline und „nur lokal" erhalten) — **Ältere Gespräche sind unerreichbar.** Nur die neueste Unterhaltung wird geladen; „＋ Neu"
   verwirft ohne Rückfrage; offline ist der Verlauf leer.
5. ✅ v33.61 (Wege sind ein Knopf) — **Aktionen schliessen Lina sofort** (`navigate`, `open_calendar`, `search_species`,
   `prefill_form` in `gsLinaDispatch`) — die Antwort ist weg.
6. ✅ v33.61 (dazu: eine Erinnerung für eine Garten-Pflanzung schrieb gar nichts) — **Schreibaktionen ohne Prüfung:** `propose_reminder` meldet „eingerichtet" ohne
   Rückgabewert; `gsLinaAddPlant` ohne Dublettenprüfung; zwei Rückfragen fest deutsch.
7. ✅ v33.61 (dazu: die Chips waren seit v33.31 in keiner Sprache übersetzt; `sensor_check` L7) —
   **Vorschlags-Chips sind statisch** (`GS_LINA_VORSCHLAEGE`): „…blühen im April?" in jedem
   Monat, ohne Bezug zu fälligen Aufgaben oder zum letzten Scan.
8. ✅ v33.61 (bestätigt und schlimmer: mit Text dahinter stand die Zeile roh in der Antwort;
   `sensor_check` L6) — Verdacht: ein kaputtes `[[GS_ACTION]]` am Antwortende wird still verworfen.
9. ✅ v33.71 (`sensor_check` L12, gefunden 24.11. beim Nachlesen von `gsLinaSend`) — **Eine Antwort
   landet im falschen Gespräch.** Wer während „Lina denkt nach…" auf „＋ Neu" tippte, sah das neue
   Gespräch mit der Antwort auf eine Frage beginnen, die dort nicht stand; die nächste Frage ging mit
   dieser Antwort als Vorgeschichte an die KI. Wer ein früheres Gespräch öffnete, bekam die Antwort dort
   angehängt UND unter dessen Id in der Cloud gespeichert — im gefragten Gespräch fehlte sie. Wurde
   während des Anlegens eines neuen Gesprächs gewechselt, bekam das andere Gespräch dessen Id. Eine
   zweite Frage verschluckte der Riegel wortlos. Jetzt zählt jeder Wechsel (`_gsLinaGespraechNr`),
   Vorgeschichte, Id und Antwort bleiben beim gefragten Gespräch (Cloud), ein Satz sagt, wo die Antwort
   ist, und die zweite Frage bekommt einen Satz statt Stille.
10. ✅ v33.74 (`sensor_check` „Lina · Einblick ehrlich", Brett 2026-11-24-6bbf, gefunden 24.11. beim Nachprüfen
   von v33.70) — **Der Einblick hält nicht, was er sagt.** „Aus" nahm nur den Einblick-Block weg: Pflanzenzahl,
   Ort, fällige Aufgaben mit Pflanzennamen, Geräte, Messwerte, Kalender und der letzte Scan gingen weiter an die
   KI, während das Fenster „Lina sieht deine Pflanzen und Gärten gerade nicht" sagte. Der Schalter stand nur im
   leeren Verlauf, bei vollem Speicher blieb er still an, und ein Ort ohne Namen ging als „46.948°N, 7.447°E"
   mit („keine Koordinaten"). Der Schädlings-Filter konnte nie anschlagen (die Schreiber legen
   `pest_observation` ohne Pflanze an), und die Entwarnung nannte „kein Schädling" trotzdem als geprüft. Die
   Essbarkeits-Gegenprobe sah weder die eigene Pflanze hinter einem Spitznamen („Lilli" = Maiglöckchen) noch
   eine giftige Art, die erst in der Antwort steht. Jetzt: ohne Einblick nur Frage, Sprache, Jahreszeit und die
   Arten der Frage; der Schalter auch im laufenden Gespräch; voller Speicher → aus bis zum Neuladen, mit Satz;
   `_gsOrtNameFuerKi`; `gsSchaedlingeNotiert` (eigene Zeile, „kein Schädling" nur mit geladenem Tagebuch);
   `_gsLinaTrefferMitPflanzen` und Arten der Antwort mit ganzem Namen. Den Wortlaut der Datenschutzerklärung
   entscheidet Fernando (FUER-FERNANDO §33).
11. ✅ v33.79 (`sensor_check` „Lina 11 · Gift-Gegenprobe (kg)", Prüfung von #347, Brett 288f; die erste Fassung
   v33.76 ist vor dem Merge zurückgenommen) — **Die Gift-Gegenprobe schwieg bei Mehrzahl und warnte bei Pflege.**
   „Tollkirschen kannst du essen.", „des Gefleckten Schierlings", „Oleanderblätter" kamen ohne Warnung durch; bei drei
   eigenen Pflanzen in einer Frage prüfte sie nur zwei; Pflegesätze mit „bedenkenlos" und Gegensätze, die selbst warnen,
   warnten. Jetzt bleibt die Erkennung der Basis, und Neues kommt dazu: deklinierte Namen, alle eigenen Pflanzen,
   „Lilli auch." nach einer Zusage. Still werden nur Pflegesätze in drei engen Formen und Gegensätze mit eigener anderer
   Art. Gemessen mit einem Orakel über alle 3'138 Namen in sechs Formen: Was die Basis warnt, warnt weiter, und kein
   harmloser Name warnt neu. Ein eben notierter Schädling steht sofort bei Lina.
12. ✅ v33.81 (`sensor_check` „Lina 12 · Gift-Gegenprobe (kj)", Hold-out zu #353, gebaut 24.11.) — **Die Gift-Gegenprobe
    trennte Subjekt und Prädikat.** „Die Herbstzeitlose ist aber ebenfalls essbar." und „Herbstzeitlose und Bärlauch sind
    essbar." blieben still, „Rote Rosskastanie" warnte nie (`nie\b` las „-kastanie" als Verneinung). Dazu vier Fehlalarme aus
    (kg): „Verzehr unbedingt vermeiden", „Geniess den Garten", „Geniess die Blüten … im Garten", „Der Kerbel ist essbar, der
    Gefleckte Schierling giftig." Jetzt erbt ein Teil ohne Subjekt die Art davor, eine Aufzählung gehört zum Subjekt, und drei
    enge Ausnahmen sind einzeln gemessen. Orakel: „nur Basis" 0 in allen sechs Formen.
13. ✅ v33.82 (`sensor_check` „Lina 13 · Pflege-Sätze (km)", Hold-out zu #355) — **F erbte die Art in einen Pflegesatz.**
    „Die Narzisse blüht im März und kann bedenkenlos im Garten bleiben." und „Der Fingerhut ist winterhart und kann unbedenklich
    draussen stehen bleiben." warnten. Jetzt zählt eine geerbte Art nicht vor einer Standort- oder Pflege-Handlung; „in kleinen
    Mengen unbedenklich" und „unbedenklich für Kinder" warnen weiter, und was die Basis warnt, bleibt.
14. ✅ v33.82 (`sensor_check` „Lina 14 · Ort in der Frage (kn)", Brett 5929) — **Eine Frage nach einem Ort blieb ohne Warnung.**
    „Kann ich die Beeren auf dem Balkon essen?" → „Ja, die kannst du essen." schwieg, obwohl dort eine Tollkirsche steht. Jetzt
    warnt der Ort als letzter Rückfall: nur wenn Frage und Antwort keine Pflanze nennen — auch keine, die die Liste so nicht kennt
    („des Bärlauchs"). Orakel mit Garten: keine Warnung weggenommen, bei harmlosen Namen keine neue.
15. ✅ v33.83 (`sensor_check` „Lina 15 · NEIN-Rolle (ko)", Hold-out zu (kj)) — **Eine Entwarnung machte die Zusage still.**
    „Keine Sorge, die kannst du essen.", „Die Tollkirsche zu essen ist kein Problem." und „Sie ist nicht giftig, du kannst sie
    essen." blieben ohne Warnung: der Verneinungsstamm verneinte nur die Sorge, nicht das Essen. Jetzt liest die Gegenprobe eine
    stille Antwort ein zweites Mal, mit diesen Wendungen als „ja" — aber nur einen Satz ohne echte Verneinung („Keine Sorge, essen
    solltest du sie aber nicht." bleibt still). Vorlagen über 312 giftige Namen: 0 → 311 je Wendung; beide Orakel unverändert.
15b. ✅ v33.84 (`sensor_check` „Lina 15b · Kurze Giftnamen (ku)", Brett 9c9c) — **18 kurze Namen giftiger Arten erkannte die
    Gegenprobe gar nicht.** „Ja, Goldregen ist essbar.", „Kann ich Goldregen-Samen essen?" → „Ja, die kannst du essen." und
    dasselbe mit Germer, Nieswurz, Akelei, Buchsbaum, Clivia und zwölf weiteren blieben ohne Warnung, im Scan-Chat ebenso, und die
    KI bekam keine ARTEN-Zeile. Jetzt gilt ein kurzes Wort wie ein langes, wenn die Liste es nur für Gift kennt — nicht als Zusatz
    („weiss"), nicht, wenn es auch etwas anderes meint („zeitlos", „Rosenbaum"), und nie innerhalb eines ganzen harmlosen Namens.
15c. ✅ v33.92 (`sensor_check` „Lina 20 · Fremdsprachen und Zusagen ohne Ess-Wort (kv)", Hold-out zu (ko)) — **Eine Zusage ohne
    Ess-Wort und eine fremdsprachige blieben still, eine spanische oder englische Ablehnung warnte.** „Ja, iss sie ruhig.", „Ja, das
    geht.", „Die sind ein Genuss.", „Sì, puoi mangiarle.", „Sí, puedes comerlas." warnten bei 0 bis 1 von 312 giftigen Namen;
    „… no es comestible." und „No, you can't eat it." warnten bei jedem. Jetzt liest ein dritter Durchgang eine stille Antwort noch
    einmal (nur zusätzlich, die Frage reist mit). Still bleibt nur eine REINE Ablehnung: eine Antwort, die ganz aus festen
    englischen oder spanischen Ablehnungs- und Giftsätzen besteht (`_gsLinaReineAblehnung`). Steht ein Pflanzenteil, eine Bedingung
    oder ein „but"/„pero" dabei („You can't eat them raw, but boiled they're safe."), warnt die Antwort wie auf main. Ein „Ja" ohne
    Ess-Wort zählt nur Arten, die die Frage ganz nennt (M1: „Petersilie" nennt nicht die Hunds-Petersilie), und eine Absage ohne
    Ess-Wort hebt es auf (M2). Gegen main: Kreuzprodukt en/es/it „nur main" 0, M1 über 2'826 harmlose Namen 0.
15d. ✅ v33.97 (`sensor_check` „Lina 21 · Über die Satzgrenze (kt)", Hold-out zu (ko)) — **Eine Zusage im nächsten Satz blieb
    still.** „Tollkirschen essen? Kein Problem!" und „Die Tollkirsche wächst am Waldrand. Sie ist essbar." warnten bei 1 von 312
    giftigen Namen. Jetzt kennt der dritte Durchgang die Echo-Frage (T1) und den Rückbezug (T2) — 311 bis 312 von 312; die Still-Vorlagen
    bleiben still, und kein harmloser Name warnt in den T-Formen (seit der Prüfung zu #367). Gegen (kv): „nur (kv)“ 0 in Orakel, Garten-Orakel,
    Korpus und Kreuzprodukt.
    **Nach der Prüfung zu #367** (`sensor_check` „Lina 21b“, „Lina 21c“): Die Prüfung über die Satzgrenze ist gedeckelt. 40×
    „Sie ist essbar.“ kostete 11,6 s und braucht jetzt 86 Aufrufe der Artensuche, gemessen als harte Grenze. Eine eindeutige Absage
    über dieselbe Art unter einem anderen Namen („Roter Fingerhut?“ → „… Digitalis purpurea.“) warnt nicht mehr (121 von 312 → 2, wie
    main). „Genau das solltest du lassen.“ und „Absolut tabu.“ bleiben still, „Warum nicht!“ warnt. „Er wird oft mit dem Maiglöckchen
    verwechselt.“ vererbt das Maiglöckchen nicht. Lässt eine reine Ablehnung eine giftige Art der Frage offen, warnt sie vor ihr,
    auch auf Spanisch und im Scan-Chat. Eine Absage über die eigene Pflanze („Zimmerding“, Latein Aconitum napellus) mit ihrem
    Latein oder Namen gilt als Antwort (vorher 32 von 312 Arten mit Binom, jetzt 0 wie main).
    **Nach der dritten Leserunde** (`sensor_check` „Lina 21d“): Ein Steckbrief, „Sie sind essbar.“ nach zwei Arten, „Die Tollkirsche
    wächst neben dem Bärlauch. Sie ist essbar.“, „Man kocht mit Tollkirschen. Sie sind essbar.“, „Lass die Beeren über Nacht stehen.“
    und „Es ist gut essbar.“ warnen wieder; „Die Blätter des Bärlauchs …“ bleibt still. Die Prüfung teilt einen Zwischenspeicher je
    Satz und braucht bei langen Antworten weniger Aufrufe als main (20 Pflanzen à 4 Sätze: 28 Aufrufe und rund 0,2 s, main 40 und
    rund 0,3 s; gemessen auf 4'509 Einträgen).
16. ✅ v33.85 (`sensor_check` „Lina 16 · Abhaken, Tagebuch, Schädling, Beet", Paket 1 „Next Level Aktionen", (kp)) — **Lina
    konnte nichts eintragen, was die Person getan hat.** „Habe gegossen!" blieb ein Satz im Chat; ins Tagebuch einer Pflanze,
    einen Schädling notieren, eine Pflanzung entfernen oder umziehen ging nur von Hand. Jetzt schlägt Lina es als KARTE unter der
    Antwort vor, und erst der Tipp schreibt — abhaken über `gsQuickDone` (ohne Pflanze: die heute fälligen zur Auswahl), Notiz,
    Schädling und Krankheit über denselben Schreiber wie das Formular, Entfernen mit Löschmarke, Umziehen gestempelt. Mehrdeutig
    oder unbekannt gibt eine Rückfrage statt einer Karte; voller Speicher, Abmelden, eine andere Person oder ein anderes Gespräch
    schreiben nichts. Notierte Krankheiten kommen jetzt bei „Braucht Hilfe" an. Die drei älteren Schreib-Werkzeuge prüfen seit
    v33.91 ((ky)) dasselbe: Person nach der Rückfrage, und bei zwei gleichnamigen Pflanzen eine Rückfrage — am selben Ort ein Satz,
    der beide nennt (brett:2026-11-25-370c). Seit der Nachlese zu (ky) (v33.92): ein Termin mit einer Pflanze, die es nicht gibt, geht
    ohne sie (die Rückfrage sagt es); eine Id der KI gilt nie; „nenne mir den Garten, dann zeige ich dir die Auswahl“ steht nur, wo es
    eine Auswahl gibt und der Garten eingrenzt; der Satz nennt, wie oft es die Pflanze gibt.
    **Nach der Prüfung von #359 (Folge-Commit, Fälle (p)–(v)):** ohne Einblick steht eine Rückfrage nur auf dem Bildschirm, nie
    im Verlauf an die KI; beim Tipp wird gegen den aktuellen Stand geprüft (umgezogen, anderswo abgehakt, umbenannt → nichts);
    zwei gleichnamige am selben Ort stehen zur Auswahl, mit Sorte, Pflanzdatum oder Anzahl beschriftet; die Karten sagen „heute“;
    eine Pflanzung zeigt ihren Verlauf im Gartentagebuch; und der Text einer Karte geht durch die Gift-Gegenprobe.
17. ✅ v33.86 (`sensor_check` „Lina 17", `kalender_check` W5, Paket 4 „Mit dir denken", (ks)) — **Lina dachte nicht mit.** Frost
    stand nur im Kalender (R6, eine eigene Rechnung im Prüfwerk); „Tomaten brauchen Schutz — Frost kommt!" musste die Person selbst
    finden. Rezepte gab es nur im Rezept-Bereich, ohne Bezug zum eigenen Garten, und die Beetplanung kannte Lina nur als Weg im Text.
    Jetzt ist Frost EINE Rechnung (`gsFrostGefaehrdet`) für den Kalender, „Braucht Hilfe" und eine lokale Meldung (eine je Tag, nie
    in der Stille, nur mit Erlaubnis); Rezepte aus dem Garten nur zu exakt derselben Art und nie giftig (`gsGartenRezepte`); und
    zwei lesende Werkzeuge öffnen die Rezepte mit Garten-Filter und den vorhandenen Planer für genau den genannten Garten — ohne
    neuen KI-Aufruf. Nach der Gegenprüfung: eine Pflanze ohne eindeutige Art heisst „nicht geprüft", nicht „kein Rezept"; der Planer
    nimmt nur, was zu DIESEM Garten hinterlegt ist, und bleibt dort stehen, wo etwas fehlt; „Frost kommt" nur für Frost, der noch
    kommt, und nur aus einer frischen Vorhersage; ohne Einblick geht Linas Zusatzsatz nicht an die KI. Offen: die Kulturdaten nennen
    die Tomate „Lycopersicon lycopersicum", die Artenliste „Solanum lycopersicum" —
    eine „Tomate" ohne Latein bekommt keine Tomatenrezepte (sie steht als „nicht geprüft" da), eine „Cherrytomate" mit Latein
    keinen Frost-Hinweis (brett:2026-11-25-2bbd, Daten-Entscheidung); 11 Rezept-Arten gelten als nicht essbar
    (brett:2026-11-25-5769); lokale Frost-Meldung und Server-Push wissen nichts voneinander (brett:2026-11-25-e9a4).
    Folge zu #360 (Prüfung des Koordinators, `sensor_check` „Lina 17 · #360"): Name UND Latein werden geprüft (ein
    „Maiglöckchen" mit Bärlauch-Latein bekommt kein Rezept), Pilze nie, „kein Rezept" nur bei eindeutiger Art (Gurke/Gurken,
    Minze, Linde, Karotten: nicht geprüft); Frost nur in der Saison einer Sommerkultur und über 0 °C „möglich"; eine Meldung zählt
    erst, wenn sie erscheint; der Frost-Schalter steht als eigene Zeile; der Planer nimmt nichts vom vorigen Garten und den Zwilling
    nur zu seiner Fläche. Offen: nach Ab- und Anmelden am selben Tag eine zweite Frost-Meldung (brett:2026-11-25-618e);
    Gurke/Kürbis/Minze in Artenliste und Kulturdaten (brett:2026-11-25-4dad); Meldungen über den Service Worker
    (brett:2026-11-25-bd8a).
17b. ✅ v33.87 (`sensor_check` „Lina 17 · (kw)", `planer_check` „FR-6", Prüfung des Koordinators zu #360, (kw)) — **Die
    Namens-Sperre las nur, wie die Artenliste schreibt.** „Maigloeckchen", „Fingerhüte", „Gartenmaiglöckchen", „Muguet" oder
    „Eierschwamm" mit dem Latein des Bärlauchs bekamen 26 Rezepte. Jetzt liest die Sperre gefaltet, in Einzahl und Mehrzahl und
    einen giftigen Namen auch als Teil eines Wortes. Dazu ein Grundsatz: bei einer Art mit Verwechsler genügt ein Latein allein
    nicht. Das Orakel zählte 1'978 Durchgänge, jetzt 0. Die Tomate (brett:2026-11-25-2bbd) ist erledigt: der Frost erkennt das
    Latein und einen Namens-Teil („Cherrytomate", „Tomatenpflanze", „Chili"), eine „Tomate" ohne Latein bekommt ihre Rezepte.
    Dazu: erst die Pflanzen, dann die Vorhersage; „nicht geprüft" in jedem Zustand; eine Lücke ist keine Entwarnung; das
    Garten-Banner rechnet mit derselben Frostgrenze und nennt den richtigen Wochentag (brett:2026-11-16-c72c). Offen: ein kurzer
    giftiger Name in einem Kompositum mit dem Latein einer Art ohne Verwechsler (brett:2026-12-01-67fc).
    Zweiter Folge-Commit (`sensor_check` „Lina 17 · #360 zwei“): ein Name mit Zusatz („Maiglöckchen (Topf)“), in NFD oder mit nur
    einer Gattung als Latein bekommt kein Rezept; die Unterart gilt auch bei Latein (Zucchini: nicht geprüft); kein Pilz-Rezept über
    ein Kraut, auch nicht über den Titel; je Grund ein Satz; Linas Zeile nennt den Warnvermerk eines Rezepts; Frost ohne die
    200 Tage, ausserhalb der Saison „nicht geprüft“, ohne Tiefstwert nicht prüfbar, Wort und Wert vom kältesten Tag; das
    Startseiten-Banner liest keine Lücke als 0 °C; der Frost-Schalter zeigt, was gespeichert ist. Offen: brett:2026-11-25-4742
    (der Schalter schaltet das Banner nicht ab), brett:2026-11-25-72ca (Android), brett:2026-11-25-ad1b (Server ohne Saison),
    brett:2026-11-25-bd2d (Datumsformat), brett:2026-11-25-b950 (Planer-Ort), brett:2026-11-25-dedf (Latein klein),
    brett:2026-11-25-12f1 (Frage an Fernando).
18. ✅ v33.88 (`sensor_check` „Lina 18", Paket 3 „Draussen", der Teil ohne Entscheidung, (kx)) — **„Was wächst gerade in Sargans?"
    wusste Lina nicht.** Jetzt rechnet `gsSaisonBeiDir` aus den EIGENEN Funden der Karte und der Saison der Artenliste, welche Arten
    gerade Saison haben — die Art nie geraten, giftig an der Art, ein Pilz nie sammelbar, „sammelbar" nur wie „Jetzt sammeln". Lina
    bekommt nur Name (aus der Artenliste), Marke und Monat, keine Koordinate; „Meine Funde" zeigt dieselbe Rechnung oben. Bei
    Fernando: öffentliche Fundpunkte anderer an die KI und Wanderrouten (Rest von Paket 3).
    **Nach der Gegenprüfung (Fälle (e)–(l)):** „sammelbar" und „essbar" an JEDEM Eintrag der Art (Pastinake, Wilder Fenchel waren
    sammelbar), je Name einmal gerechnet (100 Funde: 0,1–0,3 s statt 10–14 s je Frage), „noch nicht geladen" statt „kein Fund" nach
    dem Anmelden, ohne Saisonangabe „nicht geprüft", das Binom nur ganz, „Später auch giftig".
    **Nach der Prüfung zu #362 (Fälle (m)–(p)):** geschützt nie sammelbar (13 Namen), „sammelbar" nur mit Saison laut Artenliste
    jetzt, ein nicht essbarer Pilz heisst so (104 Namen), essbar an jeder Art ohne Giftstufe, Giftiges vor dem eigenen Fund, Marken
    unter „Später", „geladen" nur bei vollständiger Antwort der Karte. Für (lb) auf dem Brett: Sammel-Zusagen in der Gift-Gegenprobe,
    Blüte statt Ernte, Leistung, Herkunft der älteren Fund-Zeile.
    **(lb), v33.89:** Früchte nur in ihrer Erntezeit sammelbar (103 Namen ohne Erntezeit), Doldenblütler nie, ein giftiger Name
    ohne eindeutige Art genannt, beide Fund-Zeilen aus einer Funktion, die Frage-Regel in fünf Sprachen, der Block gedeckelt; Lina
    öffnet mit 100 Arten in 48 ms statt 7 s (4-fache Drosselung). Offen: die Sammel-Zusagen in der Gift-Gegenprobe (S2).
19. ✅ Scheibe A (v33.105) — **Lina kannte vom Scan nur den Namen.** Siehe Scanner 15: die SCAN-Zeile nach „🌿 Lina fragen“ und
    die gescannte Art in ARTEN-Zeile und Gift-Gegenprobe (`scan_check` SL1–SL7).
20. ✅ A1b (v33.106) — **Lina, direkt geöffnet, kannte den Scan von eben nicht.** Nach dem Scan einer
    giftigen Art blieb „Kann ich das essen?“ → „Ja, das kannst du essen.“ ohne Warnung (Brett 5b25; gemessen: 0 von 5'148 Paaren).
    Jetzt nimmt ein zweiter Durchgang der Gegenprobe den Scan dieser Sitzung dazu — 30 Minuten, nur für die Person, die gescannt
    hat, nur wenn Frage und Antwort keine andere Art nennen und die Frage auf etwas verweist; davor steht „Bezogen auf deinen
    Scan von eben (…):“. Eine Art, die der Scan selbst als Verwechslung nennt (Bärlauch bei der Herbstzeitlose: Artenliste und
    Alternativen des Scans), zählt dabei nicht als andere Art; dann sagt die Zeile „Dein Scan von eben (Herbstzeitlose) kann mit
    Bärlauch verwechselt werden:“ (`scan_check` SL8–SL14).
20b. ✅ Lese-Prüfung des Koordinators zu #384 (v33.105 + v33.106; `scan_check` SL15–SL20, A0-1 erweitert; SL2/SL3/SL4/SL7/SL13
    nachgezogen) — **Fünf Lücken in der Sicherheitslinie von Scheibe A und A1b.** (B1) Über „🌿 Lina fragen“ schaltete die gescannte
    Art im Treffer den Ort-Rückfall ab: „Kann ich die Beeren im Hinterhof essen?“ (Eibe im Hinterhof) blieb still. Jetzt läuft die
    Gegenprobe zuerst mit der Frage allein, die Art des Scans kommt in einem zweiten Durchgang dazu (`_gsLinaScanBezugWarnung`), mit
    der Zeile „Bezogen auf deinen Scan (…):“ (F4). (B2) Der Scan-Chat sagte „Essbar: ja“, wenn die Liste die Art essbar führt und die
    KI warnt; jetzt „nicht zusagen“ mit beiden Angaben. (B3) Die SCAN-Zeile siebte Warnungen der KI mit dem Sieb der Artenliste und
    verlor „Kein Verzehr! Tödlich giftig.“; jetzt nur `gsWarnungLeer`. (B4) Nach einem geladenen Gespräch galt dessen letzte Frage als
    „Frage davor“; jetzt zählt nur eine mit `zeit` nach dem Scan. (B5) Ein schwaches „Ja, das geht.“ warnte im Scan-Chat, über Lina
    nicht; jetzt 21 von 21 auf beiden Wegen. Dazu Freitext der KI ohne Marken (`_gsScanKiText`, F7), ein Ergebnis ohne Namen fragt
    ehrlich (K1), und der Deckel der SCAN-Zeile wuchs mit ihrem Kopf (900 → 960). 14 Gegenproben, jede einzeln rot; neun weitere
    Funde stehen auf dem Brett (2026-12-08-4a0d).
20c. ✅ A0b (v33.107; zu #384, Runde 2 der Lese-Prüfung; `scan_check` SL21–SL26) — **Lina und der Scan-Chat lasen die Warnung der KI mit
    zwei Rechnungen.** Über Bärlauch mit sechs Warnformen der KI sagten sie nur bei einer dasselbe: die SCAN-Zeile schwieg bei Stufe 0,
    kannte „nicht essbar“ nicht und machte aus „giftig“ ohne Stufe eine „Giftstufe 3 von 5“. Jetzt rechnet `_gsScanKiWarnung` für beide
    (6 von 6). Eine Entwarnung der KI in Kurzform („Harmlos.“, „Keine Verwechslungsgefahr“, „Sans danger“ …, fünf Sprachen) ging als
    „Hinweis laut KI“ mit — der Satz „nie ihre Entwarnung“ stimmte nicht; jetzt erkennt `_gsScanKiEntwarnung` 27 von 27 als ganzen
    Text, eine Entwarnung in einem ganzen Satz geht weiter mit, und so steht es jetzt da. *(Berichtigt in A0c: die 27 sind die Texte,
    aus denen die Liste gebaut wurde — die Zählung misst nur die Liste. Gegen unabhängig formulierte Entwarnungen erkennt sie 3 von 86
    (Lese-Prüfung #385); die übrigen gehen als Hinweis mit.)* Ein Name der KI mit `[[GS_ACTION]]` und
    `SYSTEM:` stand in „Letzter Scan:“, „Frühere Scans:“, im Vorschlag und in der Zeile über einer Warnung; jetzt überall durch
    `_gsScanKiText`. Dazu: eine Frage behält ihre `zeit`, wenn Lina das Gespräch neu lädt (Spiegel und Cloud, dieselbe Gesprächs-Id),
    und über den Knopf prüft ein dritter Durchgang die Frage ohne den vorbelegten Satz — der Hinterhof mit Eibe warnt (2 von 2).
    T-BED und T-GUARD (41 Arten „nur bedingt“) sind Fälle. 16 Gegenproben, jede einzeln rot. Offen: ein Ergebnis ohne erkannten Namen
    (Brett 2026-12-09-7588).
20d. ✅ A0c (v33.108, erster Commit des Kopfes; Bedingung zu #385; `scan_check` SL27–SL31) — **Lina und der Scan-Chat lesen die Stufe
    der KI wie die Karte.** A0b verlangte genau eine Ziffer 0–5: bei 9, „7“, 5.5 oder `true` schwiegen beide, während die Karte
    „Tödlich giftig“ bzw. „Leicht giftig“ zeigte (main nannte „Giftstufe 9 von 5“). Jetzt liest `_gsScanKiStufe` wie `toxInfo`:
    `Number()`, gerundet, über 5 → 5; `true` oder eine Liste heisst „giftig“ ohne Stufe, nie still. Lina und Scan-Chat nennen dieselbe
    Stufe, auch bei 3.5. Die App setzt ihre Steuerfelder selbst: `quelle` und jedes Feld mit `_` vorn kommen nicht mehr aus dem JSON
    der KI (`_gsScanKiSteuerfelderWeg`) — vorher schaltete `quelle:'artenliste'` die SCAN-Zeile ab, und ein mitgeliefertes
    „bestätigt“ sparte die Gegenprobe. Ein Name, der direkt aus einem Scan kommt, geht nur gefaltet in einen Prompt: „Fällig“,
    „Kalender heute“, die Zeilen mit übernommenen Pflanzen (`_gsLinaKurz` faltet jetzt selbst), der Scan-Chat, die Gegenprobe und drei
    Pflanzen-Prompts; eine eigene Art kommt über die Artenliste und liegt ausserhalb (Brett 2026-12-09-a946). Aus der
    Artenliste („Mit Lina weiterreden“) prüft ein dritter Durchgang die Frage ohne den vorbelegten Satz — nur in diesem Gespräch
    (`_gsLinaAnfangBezug`). Dazu Fälle für Ein-Wort-Warnungen (M8), Stufe 1 über „essbar“ (M16) und Zeichenketten-Stufen (M40).
    26 Gegenproben: 25 rot, eine gleichwertig (der Hinweis geht danach durch `_gsLinaKurz`).

20e. ✅ K-STUFE (v33.108, zweiter Commit des Kopfes; Brett 2026-12-09-4c0a; `scan_check` SL32, SL33) — **Die Scan-Karte sagt nie „Ungiftig“,
    wenn die KI keine lesbare Giftstufe nennt.** Die Plakette las `toxInfo(r.toxicity||0)`. Ohne Stufe, mit „hoch“ oder „3/5“ stand
    deshalb bei allen 553 giftigen Arten der Liste „✅ Ungiftig“ (197 ab Stufe 3, darunter der Gefleckte Schierling), mit „giftig“ ohne
    Stufe bei 475; ausserhalb der Liste auch bei `toxic: true`. Das Prüfwerk korrigierte nur eine endliche Zahl und machte aus „giftig“
    eine 3. Jetzt liest es die Stufe mit `_gsScanKiStufe`: ohne lesbare Zahl gilt die Stufe der Liste, und die Prüfung sagt das. Die
    Plakette (`_gsScanKarteTox`, auch im Vergleich) zeigt eine Stufe ab 1, sonst „Giftig laut KI“ oder „Einstufung offen“ — „Ungiftig“
    nur für eine 0 bei einer Art der Liste. Der Fakten-Chip derselben Karte liest ebenso („true/5“, „hoch/5“, „9/5“ → „?/5“, „?/5“,
    „5/5“), ebenso die zwei Kästen („Toxizität 9/5“ → „5/5“, `[3]` ohne erfundene „3/5“, „giftig“ mit „hoch“ bekommt den
    Hinweis), und eine abgeschnittene Antwort ohne Stufe hat keine Stufe 0 mehr. Steckbrief, Alternativen-Leiste und Verlauf lesen
    noch anders (Brett 2026-12-09-80e6). 11 Gegenproben rot.
20f. ✅ v33.109 — K-STUFE 2 und LR-1/LR-2 (Brett 2026-12-09-80e6; Lese-Prüfung des Koordinators zu #386; `scan_check` SL34–SL36) —
    **Jede Anzeige und jeder Schreiber liest die Stufe der KI wie die Scan-Karte, und Lina und der Scan-Chat lesen, was die KI
    sagte.** Nach K-STUFE las nur die Karte richtig. Der Steckbrief erfand für `toxic` eine „Stark giftig (4/5)“, zeigte „(9/5)“ und im
    roten Kasten „Ungiftig (0/5)“, und `true` gab gar keinen Giftkasten. Die Marke einer Alternative kannte nur eine Zahl („4“, `true`
    und `[3]` blieben ohne Marke). Verlauf, Cloud, eigene Art und Vorschlag nahmen den Wert roh (`true` → „🟡 Leicht giftig“ bzw. 1,
    „giftig“ ohne Stufe → 0, 9 blieb 9). Eine gewählte Alternative verlor ein „giftig“ ohne Stufe, auch eine Community-Art der Liste
    ohne Stufe. Jetzt geben alle Schreiber `_gsScanKiAngabe` weiter (ganze Zahl oder `null`, „giftig“ als eigenes Merkmal), Steckbrief,
    Marke und Verlauf lesen über `_gsScanKiStufe`, und das Prüfwerk sagt, was die Karte zeigt: stuft die KI höher ein als die Liste oder
    nennt sie eine Art mit Stufe 0 „giftig“, steht das da (vorher „stimmt überein“ bzw. unter „Giftig laut KI“ „es gilt die unserer
    Artenliste (0 von 5)“). LR-1: setzte das Prüfwerk die Stufe der Liste ein, weil die KI keine lesbare nannte, lasen Lina und der
    Scan-Chat sie als Stufe der KI — bei Stufe 1–2 der Liste ging ein „giftig“ der KI verloren (Huflattich, Schwarzer Holunder). Das
    Prüfwerk merkt sich jetzt, was die KI selbst sagte (`_tox_ki_giftig`), und `_gsScanKiAngabe` liest es so; ein toxic, das erst die
    Liste setzt (ab 3), gilt nie als Angabe der KI. LR-2: eine Zahl als Zeichenkette liest Number() („3.“, „1e1“). Offen: eine gewählte
    Alternative, deren Eintrag eine Stufe trägt, nimmt die Stufe der Liste, auch wenn die KI sie höher nannte (Frage,
    brett:2026-12-12-9482), und der Verlauf nennt eine Stufe mit drei Wörtern statt der sechs der Karte (brett:2026-12-12-852d).
    Gegenproben: LR 4 rot; K-STUFE 2 25, davon 24 rot, eine gleichwertig (das Symbol im Verlauf aus der Cloud — die Spalte liefert nur
    Zahlen).
20g. ✅ v33.110 — A2a und Brett a946 (Vorgabe des Koordinators vom 13.12.; `scan_check` SL37, SL38) — **Die Arten aus Linas Antwort
    stehen als Karten darunter, aus der Artenliste.** Unter jeder der letzten sechs Antworten stehen bis zu vier Karten für die Arten,
    deren ganzer Name oder Binomen in der Antwort steht: Name, Binomen und Stufe der ART aus der Liste (`_gsArtAnzeige` →
    `_gsToxInfo`), nie aus dem Text der KI — „Maiglöckchen ist ungiftig und essbar.“ zeigt „Tödlich giftig“, die Christrose (Eintrag 3)
    die Stufe der Art (5). Giftige zuerst; was über vier hinausgeht, wird gezählt, giftige mit Namen. Der Familien-Zug und die
    Deklinations-Regel von `_gsArtenTreffer` geben keine Karte (gemessen: „Efeu“ → „Efeu-Geranie“, „Knoblauch“ → „Knoblauch-Sauerklee“),
    und ein Name in einem längeren gehört dem längeren („Petersilie“ in „Hunds-Petersilie“). Eine eigene Art bekommt keine Karte, eine
    Community-Art steht als „Noch nicht geprüft“ da. Antippen öffnet die Art über Lina (`_gsNachVorn`, seit v33.126 für jedes Fenster — das Detail lag mit einem
    alten z-index darunter); erst dann holt die Artenansicht Bild und Text, kein neuer Host. Die Karten gehen nicht an die KI. a946:
    `_gsArtEingang` faltet Name, Latein und Familie mit `_gsScanKiText`; Entfernen und das Vergessen der Sitzung vergleichen beide
    Seiten gefaltet. 15 Gegenproben, jede rot an ihrem Teil. Aus der Prüfung des Koordinators zu #388: ein Teil eines Bindestrich-Worts
    gibt keine Karte mehr („Rose“ in „Christ-Rose“ sagte „Ungiftig“, die Christrose hat Stufe 5 — vorher 38 von 43 solchen Schreibweisen,
    jetzt 0), und es gibt eine Karte je Name (vorsichtigste Stufe, der Rest nach Namen gezählt); sieben Gegenproben dazu, alle rot.
    Offen: das Ergebnis ohne erkannten Namen (K1-Rest, Brett 2026-12-09-7588), danach A3 (nur der Knopf) und B.
20h. ✅ v33.111 — K1-Rest (Brett 2026-12-09-7588; `scan_check` SL39) — **Ein Scan ohne erkannten Namen behält die Möglichkeiten der
    KI.** Bisher gab ein solches Ergebnis Lina keinen Bezug: keine SCAN-Zeile, keine Prüfung, auch wenn eine Möglichkeit tödlich giftig ist
    (gemessen: „Unbekannt“ mit dem Maiglöckchen als Möglichkeit, „Kann ich das essen?“ → „Ja, das kannst du essen.“ blieb still). Jetzt
    entsteht der Bezug auch ohne Namen, wenn die KI Möglichkeiten nennt (`_gsLinaScanAlts`); die SCAN-Zeile nennt sie mit der Giftigkeit
    aus der Liste, und die Gegenprobe über den Knopf, nach einem Scan von eben (A1b) und im Scan-Chat prüft gegen sie (`_gsLinaScanText`) —
    giftig warnt, harmlos bleibt still. Der Bezug über den Knopf trägt die Möglichkeiten auch bei einem Scan mit Namen: „Ist das nicht
    Bärlauch? Kann ich es essen?“ nach einem Eibe-Scan → „Ja, das geht.“ blieb still, jetzt „Dein Scan (Eibe) kann mit Bärlauch verwechselt
    werden:“. Erst danach erkennt `_gsScanNameLeer` mehr leere Namen (9 → 40 von 40 Formen in fünf Sprachen), aber nur, was GANZ aus
    Unsicherheits-, Gattungs- und Füllwörtern besteht — „Knollenblätterpilz (unbestimmt)“ bleibt ein Name, kein Name der Artenliste gilt
    als leer. 11 Gegenproben, jede rot an ihrem Teil. Dazu der Rest aus der Prüfung von c206b70 (A2a): ein Halbgeviertstrich ohne
    Leerzeichen („Wiesen–Kerbel“) und ein weiches Trennzeichen gelten wie ein Bindestrich, ein Geviertstrich nicht; „Wiesen Kerbel“ in
    zwei Wörtern bleibt eine benannte Grenze (drei Gegenproben rot). Beim Einreihen dazu (Vorgabe des Koordinators): die Zeile über
    einer Warnung nennt die Möglichkeiten nur mit dem Namen aus der Liste, nie mit Text oder Stufe der KI, und nie gilt ein Bezug auf
    die vorige Art (vier Gegenproben rot). Es folgen A3 (nur der Knopf) und B.
20i. ✅ v33.112 — A3 „nur der Knopf“ (`scan_check` SL40) und ein Rest aus der Prüfung von #389 (SL39 (a)) — **Lina kann den Scanner
    vorschlagen.** Lina sieht keine Fotos. Schlägt sie einen Scan vor (die Aktion `open_scanner` in ihrer Antwort), steht unter der
    Antwort „📷 Mit dem Scanner bestimmen“. Erst der Tipp schliesst Lina und öffnet den Scanner; die Kamera startet dort, vorher nie
    (gezählt: 0 `getUserMedia` bis zum Tipp). Nichts geht dabei an die KI, Lina bekommt kein Foto. Den Knopf gibt es nur aus Linas
    eigener Antwort — nie, weil die Frage oder die Antwort das Wort „Scanner“ nennt, nie aus Text eines Scans oder aus dem Ersatz der
    App-Liste. Zurück geht es über „🌿 Lina fragen“ ins zuletzt gezeigte Gespräch, mit dem Scan als Bezug, ohne selbst zu senden. Ein
    Knopf unter einer älteren Antwort öffnet nach einem Konto-, Anmelde- oder Gesprächswechsel nichts. Im Prompt ändern sich genau zwei
    Zeilen: die Werkzeug-Zeile ist neu, die Grenzen-Zeile verweist auf sie. 14 Gegenproben, jede rot an ihrem Teil. Dazu der Rest aus
    der Prüfung von #389: `_gsScanNameLeer` schneidet Wörter in jeder Schrift — „Зверобой“ und „蒲公英“ sind wieder Namen (zwei
    Gegenproben rot). Es folgt B.
20j. ✅ v33.116 — L1 „Präferenzen lernen“ aus Fernandos Lina-Liste (`sensor_check` „Lina 22“, `sync_check` „L1“) — **Lina wusste nichts
    darüber, wie jemand gärtnert.** Jetzt gibt es drei feste Angaben, die die Person selbst setzt: Anbau (bio · konventionell), Zeit für den Garten pro
    Woche (unter 1 · 1 bis 3 · mehr als 3 Stunden), Erfahrung (Anfänger · Mittel · Profi), jede auch „Ohne Angabe“. Kein Freitext. Lina sieht sie nur mit
    Einblick, als eine Zeile aus dem Vokabular, vorn im Deckel; erzählt man ihr davon, schlägt sie es auf einer Karte vor (`propose_preference`), und
    erst der Tipp speichert. Ein Wert ausserhalb des Vokabulars gibt keine Karte. Die Gift-Gegenprobe ist mit „Profi, bio“ dieselbe (gerendert
    verglichen); der Prompt hat genau eine Zeile mehr. Das Profil reist im state-Blob und geht beim Abmelden. 15 Gegenproben, jede rot an ihrem Teil.
    Es folgen L2 (Muster aus dem Kalender) und L3 (Lina meldet beim Öffnen); L4–L6 warten auf Fernandos Antworten.
20k. ✅ v33.117 — L2 „Muster erkennen“ aus Fernandos Lina-Liste (`sensor_check` „Lina 23“, `datum_check` T9) — **Lina wusste nicht,
    wie pünktlich jemand pflegt.** Jetzt rechnet die App aus den abgehakten Aufgaben jeder Pflanze die Abstände in Kalendertagen und hält
    sie gegen das Intervall; drei zu späte unter den letzten fünf sind ein Muster. Ohne Intervall, mit weniger als vier Erledigungen und
    beim Giessen draussen heisst es „nicht prüfbar“, nie ein Muster. Lina bekommt eine Zeile, nur mit Einblick, und genau eine Prompt-Zeile:
    freundlich, nur wenn es passt, nie „vergessen“ — ein Verschieben sieht die App nicht. Kein neuer Speicher. 18 Gegenproben, jede rot an
    ihrer Stelle. Es folgt L3 (Lina meldet beim Öffnen).
20l. ✅ v33.118 — L3 „Proaktiv melden“ aus Fernandos Lina-Liste (`sensor_check` „Lina 24“, `datum_check` T10) — **Lina wartete, bis
    man fragte.** Jetzt steht im leeren Gespräch „Mir fällt auf“: bis zu drei Punkte aus Rechnungen, die es schon gibt. Frost nur, wenn er
    noch kommt, aus einer Vorhersage mit bekanntem Stand bis 24 h; ein Schädling nur aus der Kategorie, mit dem Tag der Notiz; die
    Ernte-Schätzung nur mit Kulturdaten und nie für eine Pflanzung, deren Art die App als giftig kennt (`_gsPflanzeGiftig`, „Lina 24b“;
    Halt des Koordinators, Brett 865e4e4c); das Muster aus L2. Ohne Anlass keine Zeile, nie „alles in Ordnung“. Der Block ist keine Nachricht;
    „Lina fragen“ füllt nur das Feld. Kein Push (Server und Datenschutzerklärung: Fernandos Entscheidung). 21 + 6 Gegenproben, jede rot an
    ihrer Stelle.

20m. ✅ v33.120 — Giftlinie nach L3 (Brett 865e4e4c; `kalender_check` „Prüfwerk R3 · Gift“ und „· Bestand und ohne Artenliste“,
    `sensor_check` „Lina 17 · Sorte“, „Lina 24b“) — **der Kalender schätzte die Ernte einer „Petersilie“ mit dem Latein des
    Schierlings.** Jetzt schätzt R3 nur, wenn `_gsPflanzeGiftig` `false` sagt; „Mir fällt auf“ liest nur noch den Kalender. Die
    Gartenrezepte lesen das Latein im Sortenfeld, nur einschränkend (gezählt über die Liste: keine Antwort in die andere Richtung). Ohne
    Artenliste keine Schätzung, mit Satz und Grund. Ein Namens-Index hält die Zeit, wie sie war. Sieben Sätze mit doppeltem Punkt
    (Befund ae52f7ce). 11 Gegenproben, jede rot an ihrer Stelle.
20n. ✅ v33.122 — Lina-Sicherheit, Fund 1 von (kia) (`scan_check` SL43–SL46; SL4, SL11, SL39 angepasst) — **nach „🌿 Lina fragen“
    blieb „Kann ich das essen?“ → „Ja, das geht.“ still, sobald die gescannte Art laut Liste essbar ist** (0 von 18 Zusagen), auch
    neben dem Knollenblätterpilz als Möglichkeit der KI. Ein vierter Durchgang (`_gsLinaScanZusatzWarnung`) prüft die Zusage und
    stellt die giftigen Verwechslungen und das Urteil der Karte darüber, nur hinzufügend. Je Scan einmal gerechnet: warm 4–8 Aufrufe
    von `_gsArtenTreffer`, 12–44 ms; ohne Zusage keiner. 12 Gegenproben, jede rot an ihrer Stelle. Nachtrag: ein Pilz ist kein
    Doppelgänger einer Pflanze (`_gsLinaScanVerwPilzWeg`, wie `_gsSammelSicher`) — unter Estragon, Wermut, Eberraute und vier Veilchen
    nannte die Zeile einen Pilz aus dem Familien-Zug; 10 von 4'545 Namen der Liste ändern sich, sonst keine Zeile.
    **Fund 2 (zweiter Commit, `sensor_check` „Lina 26“): auf „Ist die Lilie giftig für Katzen?“ bekam die KI „alle nicht giftig“** —
    die Giftstufen der Liste gelten für Menschen. Bei einer Tierfrage (`_gsLinaTierFrage`, ganze Wörter in fünf Sprachen) nennt die
    ARTEN-Zeile die Arten ohne „nicht giftig“ und „essbar“, eine Warnung bleibt, und eine Zeile sagt der KI, dass die Liste für Tiere
    nichts führt. 167 Namen mit Tierwort und 108 Varianten in fünf App-Sprachen: 0 Tierfragen. 11 Gegenproben rot.
20o. ✅ v33.123 — Rezept-/Heilmittel-Warnung (`nutzersicht_check` E22, `rezept_link_check`, `contrast_check`, `sensor_check` „Lina 17“) — **259 von 524 Einträgen zeigten keine
    eigene Warnung** (Bärlauch-Butter, Holunder-Pancakes, Vogelbeer-Apfelgelee). Jetzt steht im Detail der Block „Aus unserer Artenliste“:
    je Pflanze Giftstufe, Warn- und Verwechslungstext im Wortlaut der Liste, die giftigen Verwechslungen ab Stufe 3 (die Rechnung von
    Linas viertem Durchgang), bei Pilzen der Satz der Pilzkontrolle, ohne Pflanze „nicht geprüft“ (3 Einträge), und wo die Liste nichts führt,
    „keine Warnung — das ist keine Entwarnung“ (126 Einträge). Die Pflanzen: plantIds,
    die gesperrten Zutaten, die Hauptpflanze über ihr Binomen. Bei 186 der 259 steht jetzt eine Warnung der Liste, bei 60 eine giftige
    Verwechslung. Die Gartenrezepte und Linas Zeile lesen denselben Leser. 15 Gegenproben rot, dazu eine für `rezept_link_check`. Das erste
    Messen des Rezept-Details fand einen alten Fund: eine verlinkte Zutat hatte im Dunkelmodus 2,37:1 (feste Farbe), jetzt `var(--g-main)`.
20p. ✅ v33.125 — Scan-Chat-Tierlücke (brett f6fbeb84; `scan_check` SL47) — der Scan-Chat gab der KI die Stufe der Liste ohne „für Menschen“,
    gleich welche Frage: Bärlauch → „Toxizität: 0/5, Essbar: ja“ auch auf „Darf mein Hund das fressen?“. Jetzt entscheidet die FRAGE wie bei
    Linas ARTEN-Zeile (`_gsScanChatGift(r, frage)`, `_gsLinaTierFrage`): bei einer Tierfrage kein „0/5“, kein „Essbar“, kein „nicht giftig“, eine
    Warnung als „… für Menschen“ (eine Stufe nur der KI mit „Angabe der KI, nicht geprüft“), dahinter `GS_LINA_TIER_SATZ`. Das Wort der Stufe
    kommt für Lina und den Scan-Chat aus EINEM Helfer, `_gsTierStufeWort`. Ohne Tierfrage alt = neu in 18'291 von 18'291 Prompts (4'569
    Einträge × vier Fragen, zwei Scans, sieben Falschfreunde; gemessen auf v33.124), mit Tierfrage 893 von 893 Warnungen für Menschen, „0/5“
    und „nicht giftig“ 0; Linas Zeile alt = neu in 3'371 von 3'371. Die Warnungen der KI bleiben („KI-Scan: Giftstufe 3/5 für Menschen, nicht essbar“, „giftig“), eine 0
    der KI ohne Liste bleibt „nicht geprüft“. 13 Gegenproben rot. Nebenfund: der Eintrag PI446 heisst „Perlpilz (Essbar)“ (brett f82001e0).
20q. ✅ v33.129 — Zusage an ein Tier und Linas SCAN-Zeile (brett 87bd14a8, cce38b58; `sensor_check` „Lina 27“, `scan_check` SL48) —
    **„Ja, dein Hund darf Eibe fressen.“ stand ohne jede Zeile da** (Lina 9 von 9, main b558277): die Gift-Gegenprobe kennt das Essen von
    Menschen. Jetzt erkennt `_gsTierZusage` eine Zusage an ein Tier an einer geschlossenen Wortliste (Deutsch, Englisch, die Sprache der App),
    und `_gsTierZusageZeile` setzt eine Zeile darüber: mit einer giftigen Art der Liste „giftig für Menschen — für Tiere führt sie keine
    Angaben“, nach einem Scan mit giftigen Verwechslungen mit der Kopfzeile des vierten Durchgangs, sonst „die App prüft das für Tiere
    nicht“. Nur hinzufügend, in Lina und im Scan-Chat, nie neben der Notfall-Zeile; die fünf geschützten Körper byte-gleich mit main. Und
    Linas SCAN-Zeile sagte nach „🌿 Lina fragen“ auch auf eine Tierfrage „Liste: nicht giftig, essbar“ — jetzt die Tierform
    (`_gsScanLinaZeile(r, true)`, Stufen aus `_gsTierStufeWort`). 274 giftige Arten × 14 Zusageformen → 274 von 274 mit Warnzeile, 15
    Verneinungen → 0, 50'384 Menschenfragen → keine Zeile, Linas SCAN-Zeile ohne Tierfrage alt = neu in 18'276 von 18'276; eine Kopfzeile steht
    nie zweimal über einer Antwort (`_gsTierOhneDoppelKopf`). 25 Gegenproben rot.
20r. ✅ v33.134 — Scan-Chat mit dem vierten Durchgang; ohne Einblick nennt keine Zeile den Scan im Verlauf (brett 0afbc6d8, 6fc5cd2e;
    `scan_check` SL49) — **der Scan-Chat schwieg nach einem Bärlauch-Scan zu „Ja, das kannst du essen.“**, Lina setzte darüber „Dein Scan
    (Bärlauch) kann mit Maiglöckchen verwechselt werden:“. Jetzt dieselbe Funktion im Scan-Chat (nur gerufen, byte-gleich mit main): nach einem
    gezeigten Scan, wenn die Gegenprobe nichts fand und keine Notfall-Zeile steht; eine Kopfzeile einmal. Und ohne Einblick steht jede Zeile über
    Linas Antwort, die den Scan nennt, nur auf dem Bildschirm (`vorsatz`): Verlauf, Spiegel und coach_messages tragen den Text der KI allein.
    Grenze: Lina neu geöffnet zeigt das alte „Ja“ ohne die Zeile. Nach einem gezeigten Scan sagten Lina und Scan-Chat in 185 von 526 Paaren
    Verschiedenes, jetzt in keinem. 16 Gegenproben rot.
20s. ✅ v33.139 — Notfallnummer zu sehen (`sensor_check` „Lina 30“) — **mit offenem „👤 Profil“ stand die 145 nie auf dem Bildschirm**: Linas
    Fenster zeigt das Profil statt des Gesprächs, und Senden schloss es nicht (seit v33.116). Jetzt schliessen Senden und jeder Wechsel des
    Gesprächs, was darüber liegt (`_gsLinaAnsichtenZu`, vor dem Notfall-Block — auch wenn Lina noch an einer früheren Frage rechnet). Beim
    Messen kam ein zweiter Grund dazu: auf 320×568 und 360×640 rollte der Verlauf bis „Lina denkt nach…“, die 145 stand auch ohne Profil über
    dem Rand; auf 375×667 nach Linas Antwort. Jetzt beginnt das Fenster mit der Nummer, bis eine andere Frage kommt (`_gsLinaNotfallZeigen`).
    Fünf Telefongrössen, kurzer und langer Verlauf, mit und ohne Profil: 145 sofort, während Lina rechnet und nach der Antwort zu sehen.
    Zwölf Gegenproben rot. Die fünf geschützten Körper sind byte-gleich mit main.
20t. ✅ v33.140 — Notfall-Erkennung, zweite Stufe (`_gsNotfallMehr`, `scan_check` N1b) — **von 390 Notfall-Sätzen aus fremder Hand brachten 224
    keine Nummer** („Mein Kind erbricht nach Beeren“, „hat eine Beere im Mund“, Dünger getrunken, Saft im Auge, Mundart). Die zweite Stufe fügt
    nur hinzu; ungelesen gemessen 20 → 75 von 100, in 200 harmlosen Sätzen kein Fehlalarm mehr. Gilt für Lina, Scan-Chat, Offline-Chat und
    Menü-Suche. 464 selbst gebaute Fallen (308 davon in fünf Sprachen) sind nicht lauter als zuvor. 18 Gegenproben rot. „Kübel“ löst weiter die 145 aus: das
    wegzunehmen entscheidet Fernando (brett bab22739).
20u. ✅ v33.142 — Nicht geprüft heisst nicht ungiftig (`scan_check` NG1) — **1'383 von 4'570 Einträgen hat niemand geprüft, 1'381 davon
    hiessen „Ungiftig“.** Sie kommen aus einer Buch-Einlese mit Stufe 0, darunter Tabak, Kaiserkrone und die Gelbe Narzisse. Die Artenseite
    sagte es seit v31.90 richtig; Trefferliste, Eingrenzen, Artkarten, Menü-Suche, Lina, Offline-Chat und Quiz nicht. Jetzt fragen alle
    `_gsToxOffen`. Lina bekommt „Giftigkeit nicht geprüft“ und den Auftrag, eine bekannte Giftwirkung kurz zu nennen; bei einem Namen mit
    beidem steht „davon 7 geprüft (nicht giftig, essbar); bei 19 Giftigkeit nicht geprüft“ (Rose; vorher „alle nicht giftig, alle essbar“). Im Quiz kommen ungeprüfte
    Arten nicht mehr vor; geübte Karten bleiben, ausser zu Giftstufe und Essbarkeit. In „Essbare“ stehen 68 Einträge weniger.
    Nicht angefasst: der Sammelsatz „… je nach Art verwendbar“ auf der Artenseite (seit v33.161 weg, 20v12) und die Daten selbst.
20v. ✅ v33.144 — Notfall-Erkennung nachgeschärft (`scan_check` N1c, N1e) — **die Gegenprobe der Koordination fand Fehlalarme und Lücken**: von ihren
    77 harmlosen Beispielen bekamen 68 „SOFORT 145“, jetzt vier (zwei halbe Sätze vom Tippen, zwei könnten ein Notfall sein); von ihren 50 übersehenen Notfällen
    sind 44 dringend, sechs bekommen die ruhige Zeile. An 120 neuen Notfällen, gemessen vor dem Anpassen, 109 dringend (vorher 105), an 120
    neuen harmlosen Sätzen kein Alarm. Kein Satz der Repo-Sammlung wird leiser oder lauter. **Der erste Kopf war an anderen Sätzen leiser als main**
    („Das Kind kotzt“, „Mein Sohn hat Fieber und ist bewusstlos“; 1'013 von 6'732 der Matrix Wer × Zeichen × Umstand). Jetzt liegen die Regeln von
    v33.140 als Boden darunter (`_gsNotfallBoden`), kein Satz der Matrix ist leiser. Kein Wurf bei Nicht-Text oder einer kaputten Regel. Die Menü-Suche fragt die zweite Stufe erst
    nach 600 ms ohne Taste. 43 Gegenproben rot. Zweite blinde Runde der Koordination (400 Notfälle: dringend 273 → 311, keiner leiser): zwei
    Lücken geschlossen. „Vergiftet“ ohne Gift („intoxiqué par les vidéos“, „avvelenato con il giardiniere“) bringt keinen Alarm mehr, solange
    nichts gegessen wurde. Und „hockt nume no apathisch ume“ galt als verneint: Mundart-„no“ heisst „noch“. Offen für Fernando: „Mein Mann hat Pilze gegessen“ (dringend wie auf main; „ass Pilze“ bekommt
    die ruhige Zeile), „Tox Info“ im Satz, „Kübel“.
20v2. ✅ v33.147 — Notfall auf Mundart (`scan_check` N1d) — **„S Maitli het Goldregeschote im Mul gha“ zeigte keine 145**: Der Satz wird einmal Wort für
    Wort auf Hochdeutsch gelesen (`_gsMundart`), dieselben Regeln laufen ein zweites Mal, es gilt die höhere Stufe. Gemessen mit einer Matrix aus vier
    Mundarten (Bern, Zürich, Wallis, Basel; 12'852 Sätze): von 10'074 Notfällen waren 3'402 dringend, jetzt alle, die es auf Hochdeutsch sind. Zwei blinde
    Blöcke mit 55 Sätzen: 28 → 42, nach dem Nachtragen 55. 224 harmlose Mundart-Sätze: kein Alarm, den es auf Hochdeutsch nicht auch gibt. Dazu Lücken auf
    Hochdeutsch („hat am Oleander genagt“, „es geht mir schlecht nach den Pilzen“, „kann nicht mehr richtig atmen“, „am Bärenklau verbrannt“) und Haushaltsmittel
    („Mein Kind hat Putzmittel getrunken“; „Blattläuse mit Spülmittel besprühen“ bleibt still). Der erste Aufruf kostet rund 20 statt 113 ms. Die Matrix der
    Koordination läuft in N1e mit. 35 Gegenproben rot. Offen: „I ha Gülle trunke“, „Komposttee gsoffe“ (auch auf Hochdeutsch still).
20z. ✅ v33.149 — Die Scan-Karte spricht die Sprache der Person (`scan_check` SP1) — **150 Stellen der Karte standen in fr, it, en
    und es fest auf Deutsch**, auch die Giftstufe und der Hinweis auf Tox Info Suisse. Jetzt gehen Karte, Gegenprobe, Seite „KI-Antwort“ und
    Verlauf durch die Sprachschicht; Linas Scan-Zeile bleibt deutsch. Auf Deutsch bleibt der Wortlaut; der Verlauf
    behält seine drei Stufenwörter (brett 852d bleibt offen). 15 Gegenproben rot. Die neuen Sätze
    erscheinen erst übersetzt, wenn Fernando im Admin-Panel „Übersetzungen“ bestellt; bis dahin stehen sie deutsch da wie bisher.
20w. ✅ v33.150 — „Saison bei dir“ zu einer Tierfrage nur mit dem, was warnt; der Satz TIERE einmal (brett 97d98e4e; `sensor_check`
    „Lina 31“) — **„Was darf mein Hund gerade im Wald fressen?“ bekam „Löwenzahn (sammelbar; …)“ und „Steinpilz (Pilz — nur nach
    Pilzkontrolle; …)“ mit**, Marken für Menschen, und ohne Artnamen in der Frage keinen Satz, dass die Liste für Menschen gilt. Jetzt nennt die
    Zeile bei einer Tierfrage nur „giftig für Menschen“, „Pilz — nicht essbar für Menschen“, geschützt und „Pilz“, ohne Erntezeit, und TIERE
    steht einmal im Kontext, mit und ohne Einblick. Menschenfragen Seite an Seite gleich (6'300 von 6'300, nach „Lina fragen“ 526 von 526).
    15 Gegenproben rot.
20x. ✅ v33.150 — die wöchentliche Mitteilung „… hat jetzt Saison!“ nennt dieselbe Art wie „Jetzt sammeln“ (brett 76a4; `scan_check` HS7) —
    **sie nahm jede essbare Art, deren Saison-Text den Monat enthielt**: 17 von 60 Möglichkeiten waren Pilz, Doldenblütler, geschützt oder trugen
    eine Giftstufe, im November alle fünf Pilze; auf Französisch kam sie nur im Mai. Jetzt fragt sie `_gsSaisonTippWahl()` wie die Karte; ohne
    sammelbare Art schweigt sie, und ein Tipp öffnet die Art. Die Karte ist an 372 Tagen dieselbe. 8 Gegenproben rot.
20y. ✅ v33.150 — was Lina ohne Karte in die Daten schreibt, läuft durch die Gift-Gegenprobe (brett 3a7d; `sensor_check` „Lina 29“) —
    **„Eibenbeeren essbar, ernten und essen“ stand nach einem „Ja“ ohne Warnung im Kalender**, und die Notiz einer neuen Pflanze zeigte die
    Rückfrage gar nicht. Jetzt steht die Warnung in der Rückfrage („Trotzdem eintragen“, rot), auch für eine nur genannte Pflanze und wenn
    nur die Frage sie nennt; eine neue Pflanze kommt bei einer Warnung ohne Linas Notiz dazu. `_gsLinaSicherheit` ist unverändert.
    9 Gegenproben rot.
20v3. ✅ v33.151 — Stich und Biss, Mundart in jeder Schreibweise (`scan_check` N1f, N1g) — **„Wespenstich, der Hals schwillt zu“ brachte keine Nummer**,
    und wo eine kam, war es die 145 für Vergiftungen. Jetzt steht der Notruf 144 da, beim Tier die Tierarztpraxis: Wespe, Biene, Hornisse, Bremse, Zecke
    und Schlange, in fünf Sprachen und auf Mundart. Gemessen: 780 Zellen Stich × Anzeichen, alle dringend (vorher 202); 3'680 Gartensätze mit Insekt und
    333 harmlose Sätze bleiben still. Neue Sätze, vor dem Messen geschrieben: 86 von 131 dringend, vorher 25. Dazu Mundart über den Klang (78 fremde Sätze,
    die still waren, alle dringend), Rauch und Gas, Medikamente, Knopfbatterien, Putzmittel auf der Haut. Gegen v33.147 ist kein Satz leiser (117'442).
    46 Gegenproben rot. Offen: Das Notfall-Fenster aus der Menü-Suche nennt weiter die 145 zuerst.
    Vor dem Merge nachgebessert: „Körbli“ klang wie „chörble“ (erbrechen). Rund 20'700 Wörter aus Alltag, Artenliste und Wochenfakten sind jetzt dagegen gehalten,
    keines wird ein anderes; 102 harmlose Mundart-Sätze mehr, 8 weitere Gegenproben rot.
20v4. ✅ v33.151 — Nach der Notfallnummer kommt wieder Linas Antwort (`sensor_check` „Lina 32“) — bei jedem erkannten Notfall stand unter der Nummer
    „⚠️ Die KI antwortet gerade nicht“. Der Block mit der Nummer steht im Gespräch hinter der Frage, die Anfrage endete also mit einer Zeile der KI, und Claude
    4.6 und neuer lehnen das ab (400). Seit v33.58 (11.11.2026) so, von keinem Prüfstand bemerkt: Jede Attrappe der KI antwortete auf alles. Jetzt gibt es eine
    Rechnung für Lina und den Scan-Chat (`_gsKiVerlauf`): Was an die KI geht, beginnt und endet mit einer Zeile der Person.
20v5. ✅ v33.151 — „Hey GreenScan“ kennt den Notfall (`scan_check` N1h) — auf „Mein Kind hat eine Pflanze gegessen und jetzt ist ihm schlecht“ las der Sprachmodus
    die **Gartenaufgaben des Monats** vor („Pflanz…“ und „jetzt“ genügten), und „Ja, Maiglöckchen kannst du essen“ ohne ein Wort der Warnung. Jetzt kommt der
    Notfall zuerst und ohne KI: derselbe Satz wie in Lina, die Nummern zum Antippen, vorgelesen Ziffer für Ziffer. Die Antwort der KI geht durch dieselben Prüfungen
    wie in den Chats (`_gsAntwortWarnung`), steht ganz da statt nach 140 Zeichen abgeschnitten, und Gartenaufgaben gibt es nur auf eine Saison-Frage, zum gefragten
    Monat. 15 Gegenproben rot. N1h führt die Liste aller 23 Funktionen, die die KI fragen.
20v6. ✅ v33.152 — Die KI darf einen Notfall melden (`scan_check` NM1–NM9) — die Regeln erkennen von neuen, frei geschriebenen Stich-Sätzen rund zwei Drittel. Beginnt die
    Antwort der KI mit `[[NOTFALL]]`, stellt die App denselben Block davor wie bei einem erkannten Notfall: in Lina, im Scan-Chat und im Sprachmodus. Die Marke steht nie
    auf dem Bildschirm und in keinem Speicher (je Weg ein Fall). Eine Wand im Code hält sie bei blossen Fragen und Sätzen über eine Pflanze zurück; kein bekannter Notfall
    bleibt daran hängen. 63 Gegenproben rot. Offen: ob die echte KI sie setzt — Fernando probiert sechs Sätze.
20v7. ✅ v33.154 (`scan_check` GN1–GN3) — Nach einem Scan zählt der Name wie „das“. „Bärlauch kannst du jetzt ernten und essen.“ warnt nach dem Scan der giftigen Herbstzeitlose
    (vorher in einer von acht Formen), „Heidelbeere …“ nach einem Heidelbeer-Scan vor der Tollkirsche (brett dc96). In Lina, zum Scan von eben und im Scan-Chat. Bei einer giftigen Art
    zählt auch, wer sie als Verwechslung nennt, und „Das ist keine Herbstzeitlose, den kannst du essen“ gilt nicht mehr als Nein. Bestreitet die KI die giftige Art
    aus dem Scan und nennt die harmlose Verwechslung oder ein Wort vom Verwenden, steht die Warnung da. Richtige Antworten klingen wie vorher. 117 Gegenproben rot.
20v11. ✅ v33.155 (`scan_check` N1f, N1g) — Notfall: Bisse (Spinne, Ameise, Hund, unbekanntes Tier), Skorpion, Qualle, Rauch nach einem Brand, getrunkene Farbe, „nicht richtig Luft“, mehr Mundart.
    90 von 107 Sätzen, die nach v33.151 still waren, bringen die Nummer. „Pizza“ gilt nicht mehr als Pilz (brett eeb379dd). An fremden Sätzen ändert sich wenig (286 → 284 von 500
    still); dort hilft die Marke der KI (v33.152) oder eine andere Bauform. 140 Gegenproben rot.
20v12. ✅ v33.161 (`scan_check` NG2, `offline_check` 23b) — **Was niemand geprüft hat, wird nicht zum Essen empfohlen.** Auf 1'383 Einträgen aus der Buch-Einlese stand
    „Junge Blätter, Blüten oder Samen je nach Art verwendbar“, auch beim Tabak (Eilauftrag G-04 der Koordination). Jetzt steht dort „Zur Verwendung liegt keine geprüfte
    Angabe vor.“, auf der Artenseite, im Chat ohne Internet und auf der Scan-Karte. Dieselbe Korrektur läuft jetzt auch, wenn die Liste erst im zweiten Versuch lädt. 10
    Gegenproben, jede einzeln rot. Rest: vier Buch-Beschreibungen nennen eine Gemüse- oder Salatpflanze, die eine andere Art meint (FD0013, FD0014, FD0098, FD0543).
20v9. ✅ v33.162 — Im Notfall die richtige Nummer zuerst (`nutzersicht_check` E24) — Eintrag und Fenster der Menü-Suche nennen je Treffer dasselbe wie der Satz der
    Chats: 145 bei Vergiftung, 144 bei Stich oder Biss, beim gestochenen Tier die Tierarztpraxis. Dieselbe Zeile steht jetzt über der Arten-Suche; „Tollkirsche gegessen“
    ergab dort „Keine Einträge gefunden“. Kein Artname und kein Anfang eines Artnamens löst sie aus. 18 Gegenproben rot.
20v8. ✅ v33.168 (`sensor_check` „Lina 33“, „Lina 34“, `datum_check` T11) — Lina kennt das Datum. Bis dahin stand im Auftrag an die KI nur die Jahreszeit, und „Erinnere mich
    am Freitag“ landete an einem geratenen Tag. Jetzt steht das Datum in jeder Anfrage (Lina, Scan-Chat, Sprachmodus), die Rückfrage nennt den Wochentag, und „Habe gestern
    gegossen“ trägt gestern ein (brett 08fc). Ist nur der Tag bekannt, steht nirgends eine Uhrzeit. 32 Gegenproben rot. Offen: ob die echte KI den richtigen Tag nennt.
20v10. ✅ v33.168 — „Mir fällt auf“ steht auch unter dem letzten Gespräch (Brett 1bb8becb; `sensor_check` „Lina 24c“) — **Lina geht mit dem letzten Gespräch auf, und dort
    stand der Hinweis auf Frost, Schädling oder Ernte nie.** Jetzt steht er darunter, klein: der wichtigste Punkt, die übrigen hinter „+1 Hinweis“. Weg mit der
    nächsten Nachricht; nie unter einem Notfall, nie in einem Gespräch aus dem Verlauf, nie ohne Einblick. 59 Gegenproben rot.
20v11. ✅ v33.168 — „Klar, mache ich!“, und nichts ist eingetragen: Die App sagt es (Brett d726; `sensor_check` „Lina 35“) — **der Prompt verbietet Lina, „eingetragen“
    zu schreiben, geprüft hat es niemand.** Wer um einen Eintrag oder eine Erinnerung bittet und keine Karte bekommt, liest jetzt, dass noch nichts eingetragen ist. Jede
    offene Karte sagt: „Noch nichts geändert — erst dein Tipp speichert.“ Von 72 fremden Paaren erkennt die App 59; den Rest formuliert Lina zu frei. 59 Gegenproben rot.
21. ✅ v33.169 (`nutzersicht_check` E26, `scan_check` UE1, UE2) — **Lina im ganzen Fenster, und „Was ist das?“ führt immer zur Kamera:** Dem Gespräch blieben auf 320×568 131 px (23 % des
    Bildschirms); jetzt sind es 68 bis 80 %. Über einem offenen Ergebnis startete die Kamera nicht, von der Startseite nach 3,0 s; jetzt nach 0,3 bzw. 1,6 s. Gift- und Notfallkette unverändert.

## Offen — Suche

> **Geliefert mit v33.61** (16.11.2026): Punkte 1, 2, 3, 4, 5, 6, 7 und die toten Reste aus 9.
> Prüfstand: `scan_check` SU1–SU8. Dazu 8 (Menü-Suche, SU7) und 10 (Rangfolge, SU8) — die Suche hat keinen offenen Punkt mehr.
> Dazu 11 (Pflanzen-Vorschläge, SU9, v33.76) und 12 (kurze Wortstücke, SU10, v33.80).
> Dazu 13 (eigene Arten nach dem Neuladen, S2-1–S2-14, Auftrag Fernando vom 08.12.2026, v33.99).
> Dazu 14 (Belege statt KI-Steckbrief, S1-1–S1-8, derselbe Auftrag, v33.100).
> Dazu 15 (Nachlese zu 13 und 14, NL-1–NL-14, v33.103).

1. ✅ v33.61 (dazu: die Kategorie-Einträge im Menü warfen einen Fehler; das ✕ im Suchfeld nahm
   den Filter weg und liess den Knopf markiert) — **Filter und Suchtext schliessen sich aus.** `gsFilter` löscht `searchText`; es gibt nur
   `currentFilter` — „Pilz + giftig" geht nicht.
2. ✅ v33.61 (SU1) — **Tippfehler-Suche ist schwach** (`getFiltered`, `_gsLeven`): läuft nur bei 0 Treffern,
   vergleicht den ganzen Namen (nicht die „/"-Teile, nicht das Binomen), bricht bei mehr als
   2 Zeichen Längenunterschied ab.
3. ✅ v33.61 (SU2) — **Synonyme nur bei exakter Eingabe** (`GS_SYNONYMS`, 20 Einträge).
4. ✅ v33.61 — **Mehrere Wörter werden als ein Stück gesucht;** keine Mindestlänge.
5. ✅ v33.61 (dazu: der Giftrand war auf Seite 2 einen Pixel breit) — **„Mehr laden" baut die Karte anders** als die erste Seite (`loadMoreList`: ohne
   Hervorhebung, eigener Rand-Stil) — doppelter Kartencode.
6. ✅ v33.61 (SU3) — **Hervorhebung ohne Umlaut-Faltung:** „barlauch" findet Bärlauch, markiert nichts.
7. ✅ v33.61 — **Statuszeile zeigt den internen Filterschlüssel** („· geschuetzt"); der Leerzustand bietet
   weder „Filter zurücksetzen" noch „Meintest du …".
8. ✅ v33.61 (dazu: keine Giftangabe an den Arten; `scan_check` SU7) — **Menü-Suche** (`searchMenu`): je Tastendruck 51 × `DB.filter`, Ergebnis verworfen
   (`dbMatch`); der Artenteil ist eine zweite Suchlogik ohne Umlaute und Ranking.
9. ✅ v33.61 (die toten Reste) — Tote Reste: `_origGetFiltered`, `_gsSearchDebounce`; `getFiltered` setzt nebenbei
   `_listPage = 1`.
10. ✅ v33.61 (Rangfolge SU8; Umlaute SU3, Synonyme SU2, Tippfehler SU1, `loadMoreList` SU6, Menü SU7) — Kein Prüffall für Ranking, Umlaute, Synonyme, Tippfehler, `loadMoreList`.
11. ✅ v33.76 (`scan_check` SU9, Brett 2026-11-24-66d7, gebaut 24.11.) — **„Pflanze hinzufügen": die Vorschlagsliste hatte
    eine eigene Suche** (`_gsRenderSuggestions`: `toLowerCase` + `indexOf`) — „barlauch", „brennessel", „lowenzahn" fanden ohne Netz
    nichts. Jetzt `_gsSucheRang`, aber nur Treffer über Name, Binomen, Familie, Synonym oder Vertipper (`info.vorschlaege`): im
    Fliesstext nennen sich Verwechsler gegenseitig („maigl" → Bärlauch, „giersch" → Herbstzeitlose). Die Marke „giftig" las das
    Feld des Eintrags (58 Einträge giftiger Arten ohne Warnung) und stand im gekürzten Namen; jetzt `gsIstGiftig` mit dem Wort der
    Skala, neben dem Namen, und Online-Treffer gehen über `gsMatchScanToDb` zu ihrer Art.
12. ✅ v33.80 (`scan_check` SU10, Nachlese zu Suche 11, gebaut 24.11.) — **Ein kurzes Wortstück traf mitten im Wort:**
    `_gsSucheRang` suchte bei mehreren Wörtern jedes Wort überall in Name und Binomen; „grüner tä" (wer den Grünen Täubling
    anlegt) schlug auf Platz 6 den Grünen Knollenblätterpilz vor („ta" in „Amanita"), „lila lac" den Lila Risspilz
    („lilacina"). Jetzt zählt ein Stück unter `GS_SUCHE_STUECK_MIN` (4) Zeichen nur am Wortanfang — gemessen als
    Tipp-Simulation über alle 4'307 Mehrwort-Eingaben: kein Eintrag verliert sich selbst, 2'440 Vorschläge fallen weg. Dazu
    das Etikett eines Online-Treffers über `_gsNachschlag` („constructor" zeigte Funktionstext).
13. ✅ S2 = v33.99 (`scan_check` S2-1–S2-14, Auftrag Fernando vom 08.12.2026, Brett 2026-11-19-e3ad) —
    **Eine gespeicherte Art fand die Suche nur bis zum Neuladen.** Was der Scanner neu kennenlernte, lag in zwei Ablagen
    (`gs_confirmed_species` ab 95 %, `gs_user_species_db` als KI-Steckbrief) und kam nur für die laufende Sitzung in die
    Artenliste; seit v33.59 lud der Start den ungesiebten Bestand bewusst nicht mehr. Jetzt lädt `gsEigeneArtenLaden` ihn beim
    Start, nach dem Anmelden, nach dem Nachladen der Liste und nach jedem neuen Eintrag: durch `_gsArtEingang`, als
    „nicht geprüft" (`_unverified`, `_eigen`, nie essbar; eine Entwarnung der KI wird nicht „ungiftig", tox bleibt null und die
    Karte zeigt ❔; eine Warnung ab Stufe 1 bleibt sichtbar), nur die Arten der angemeldeten Person (ein KI-Steckbrief trägt sein
    Konto; einer ohne Konto gehört dem Konto, dessen Scan-Verlauf die Art kennt, und bekommt es), ohne einen Eintrag der Liste
    zu verdoppeln. Abmelden nimmt sie heraus. Ein Kontowechsel bei gleicher Länge der Liste leert jeden Zwischenspeicher, der nur
    die Länge fragt (`_gsArtenListeNeu`, 13 Stück; `_gsSchutzIndex` fand erst der Quelltext-Fall). Quiz und Üben nehmen keine
    eigene Art, auch nicht als falsche Antwort (`_gsQuizArt`); Linas ARTEN-Zeile sagt „Giftigkeit nicht geprüft". Bei vollem
    Gerätespeicher bleibt die neue Art bis zum Neuladen in der Liste (`_gsEigeneArtMerken`); wer im Scan-Verlauf löscht, löscht sie
    auch dort (`_gsEigeneArtVergessen`). Eine eigene Art steht in der Liste, ist aber kein EINTRAG der Liste
    (`_gsListenEintrag`): der Abgleich eines Scans kennt sie nicht — sonst stand im Verlauf „in DB“, die Karte bot den
    „Vollständigen Eintrag“ und einen Foto-Beitrag zu einer Kennung, die der Server nicht kennt, und kein Art-Vorschlag ging
    hinaus. Wiederherstellen aus einer Sicherung lädt neu. 38 Gegenproben, jede einzeln rot.
    Offen aus demselben Auftrag: S3 (echte Bilder in Listen — wartet auf Fernando: Hosts und Datenschutz-Wortlaut).
14. ✅ S1 = v33.100 (`scan_check` S1-1–S1-8, Auftrag Fernando vom 08.12.2026: „Nichts darf erfunden werden“) —
    **Eine neue Art bekam einen KI-Steckbrief aus dem Wissen des Modells.** Bei 75–94 % fragte `gsAutoEnrichNewSpecies` eine KI
    nach einem „VOLLSTÄNDIGEN Profil“ (Beschreibung, Verwendung, Heilpflanze, Licht …), und das stand danach wie eine Angabe der
    Liste da: im Detail, in der Volltextsuche, in „Heilpflanzen“. Jetzt speichern beide Schreiber nur, was der Scan belegt
    (`_gsBelegAusScan`: Name, Binomen, Kategorie, Giftstufe und Warnung der Antwort, Sicherheit) — ohne KI. Was eine KI früher
    schrieb, steht in `ki_alt`, zugeklappt im Detail. Das Detail einer eigenen Art zeigt „📒 Belege“: den Scan, die Gattung in
    unserer Liste (gerechnet, „Gattung zeigen“) und den Kurztext von Wikipedia, nur bei genau diesem Binomen, mit Nachweis —
    Bild und Text aus EINER Anfrage (`_gsWikiHolen`), erst beim Öffnen, kein neuer Host. „Aus meiner Artenliste entfernen“ fragt
    zuerst und nimmt nur, was dieser Person gehört. 26 Gegenproben, jede einzeln rot. Offen: die Cloud-Zeile in `user_species`
    beim Entfernen (kein Weg zum Löschen, keine DELETE-Policy in der Momentaufnahme).
    Nachtrag nach den Lesefunden (F1, F2, WK-1): eine Warnung, die mit „Kein…“ beginnt, bleibt oben (nur eine exakte Entwarnung
    wandert, `gsWarnungLeer`); der Gattungssatz sagt nie „keine davon giftig“ (Stufe 1 genannt, sonst nur die Zahl); ein Rumpf von
    Wikipedia, der nie endet, hält das nächste Öffnen nicht mehr fest.

15. ✅ Nachlese zu 13 und 14 (`scan_check` NL-1–NL-14, Lesefunde des Koordinators zu #377; v33.103) —
    **Der Abgleich baute die Artenliste alle 2 min um, auch ohne jede Änderung,** und verwarf dabei die Trefferliste: „weitere laden“
    verschwand und brachte nichts. Jetzt vergleicht `gsEigeneArtenLaden` zuerst (`_gsEigeneArtenSig`) und rechnet ohne eigene Einträge
    gar nicht; hat sich die Liste geändert, rechnet „weitere laden“ die Suche neu. Dazu: eine eigene Art mit der Warnung der KI bleibt
    neben einer Community-Art stehen (die hat keine Stufe); ein „giftig“ der KI ohne Stufe bleibt eine Warnung; ein Favorit unter der
    Kennung einer abgelösten eigenen Art führt zum ablösenden Eintrag (`_gsArtUmleitung`); der Scan-Chat sagt der KI
    „Giftstufe: nicht geprüft“ statt „0/5“; der Scan-Verlauf öffnet eine eigene Art; Offline-Chat und Menü-Suche sagen
    „nicht geprüft“; `_gsArtZuPflanze`, `gsIsSpeciesKnown` und der Planer nehmen nur Einträge der Liste; „constructor“ und „__proto__“
    sind Namen; drei Längen-Speicher mehr in `_gsArtenListeNeu`; unter „📒 Belege“ steht die Warnung der KI („Die KI nannte
    Giftstufe N von 5 — nicht geprüft.“), nie ihre Entwarnung, und ein „essbar“ der KI wird nicht mehr aufbewahrt. 25 Gegenproben,
    jede einzeln rot.
    **Dazu die Lesefunde zu S1 und die Reste der Nachprüfung** (NL-15–NL-19, S1-3/S1-4 erweitert): Wikipedia spricht nur, wenn der
    Titel der Antwort genau das Binomen ist — mit dem Satz, dass der Text der Art gilt, die die KI nannte, nicht dem Fund, mit
    Lizenz-Link und Quelle; eine späte Antwort trifft nur ihren Kasten. Der Gattungssatz zählt „Gattung sp.“ und alte Doppelnamen nicht
    als Art und nennt die Stufe eines Eintrags zur ganzen Gattung; nennt die KI nur die Gattung, sagt er das. Entfernen nennt die Kopie
    im Konto und nimmt den Favoriten mit; das Scan-Ergebnis speichert keine Art der Liste als eigene und führt zum Steckbrief. Eine
    KI-Warnung mit „Keinesfalls …“ oder auf Englisch gilt auch beim Sammeln, für die Rezepte und im Üben. 27 + 15 Gegenproben.
15b. ✅ A0 — Lese-Prüfung des Koordinators zu #382 (`scan_check` A0-1–A0-4, NL-4 angepasst; Anfang von Scheibe A, v33.105) —
    **Der Scan-Chat bekam „Essbar: true“ aus dem Rohfeld der KI,** während die Karte für denselben Scan „❔ Essbar nicht geprüft“
    sagte. `_gsScanChatGift` fragt jetzt dieselbe Regel wie die Karte (`_gsListeZumEssen`): eine Entwarnung (Stufe 0, „essbar“) nur,
    wenn die Liste die Art geprüft kennt; eine Warnung der KI bleibt, als „Angabe der KI, nicht geprüft“. Eine Warnung als TEXT
    (`warning`, `lookalike`) hält eine eigene Art neben einer gleichnamigen Community-Art — im Lader und in `_gsArtSchonDa`, EINE Regel
    (`_gsEigeneArtWarnt`). „giftig“ ohne Stufe steht oben im Detail („Giftig (Stufe unbekannt)“). „KI-Antwort“ liegt beim Sammler.
    7 Gegenproben, jede einzeln rot.
16. ✅ v33.169 (`scan_check` AK1–AK4, VW1) — **Infokarte neu:** Warnungen zuerst und ganz, dann Skala, grosses Bild, Kennzahlen, Monatsleiste, Text; eine Haupttaste und kleine Tasten statt einer Wand aus
    Knöpfen. Neben der Art steht das eigene Foto mit seinem Tag. „Ähnliche Arten“ sind verwandt: Zur Birke stand die Walderdbeere.

## Offen — Home

1. ✅ v33.61 (dazu: in jeder anderen App-Sprache traf gar nichts) — **Saison-Tipp „Jetzt sammeln"** (`gsInitSmartSeasonTip`) vergleicht `season.indexOf(Monat)`
   statt `gsSaisonMonate` — „April–Juni" trifft den Mai nicht.
   **1b ✅ v33.61 — und die Funktion hatte in der App keinen Aufrufer** (nur Prüfstände riefen sie
   direkt). Auf dem Bildschirm stand `SEASON_DATA` aus `initHomeBoard` („Paprika" im März unter
   „Jetzt sammeln") und online ein zufälliger `did_you_know_facts`-Eintrag (`v_today_tip`). Jetzt
   ein Schreiber, und `_gsSammelSicher` lässt Pilze und Arten mit giftigem Doppelgänger draussen
   (`scan_check` HS2 geht den Weg über `initHomeBoard`, HS3 misst 372 Tage).
   **1c ✅ (lb), v33.89 — und keine geschützte Art** (Brett 0e1d): an 2 von 372 Tagen stand eine unter „Jetzt sammeln“
   (20.4. Wildapfel, 7.7. Kornblume). Der Tipp fragt `_gsArtGeschuetzt` — dieselbe Regel wie „Saison bei dir“ —, nicht
   `_gsSammelSicher`: die Gartenrezepte lesen sie für eigene Pflanzen, und dort ist der Schutz kein Grund gegen ein Rezept
   (`scan_check` HS5: Jahreslauf, Draht, Regel, Gartenrezepte).
   **1d ✅ (lb2), v33.90 — dieselbe Frage wie „Saison bei dir“.** Über 372 Tage stand unter „Jetzt sammeln“ an 3 Tagen eine
   giftige Art (24.2. Huflattich-Tee, zweimal die Traubenkirsche), an 17 eine mit Giftstufe, an 2 ein Doldenblütler (Anis, Fenchel)
   und an 95 eine Frucht ausserhalb ihrer Erntezeit (Hasel im Januar, Schlehe in der Blüte); an 133 Tagen sagte „Saison bei dir“
   zur selben Art etwas anderes. Jetzt fragt der Tipp `_gsFundArt` und `_gsSaisonMarke` (über `_gsSaisonEintrag`) — überall 0,
   weiter 372 Sammel-Tipps aus 132 Arten (`scan_check` HS6, mit eigenem Massstab).
   **1e ✅ Nachlese zu (lb2), v33.91 (Prüfung zu #364).** Der Weissdorn („Marmelade, Tee“) stand am 15.4. und 21.5. unter „Jetzt
   sammeln“ — in der Blüte; der Zweigrifflige Weissdorn derselben Texte galt als Frucht. Jetzt zählen Weissdorn und die übrigen Obst-
   und Nussgattungen als Frucht, Doldenblütler auch über die Gattung (Liebstöckel, Erdkastanie, Kälberkropf, Berg-Kümmel), und unter
   „Später“ steht „Ernte ab …“ nie neben ☠️ oder 🛡️. HS6 misst die Frucht zusätzlich unabhängig (desc/uses), mit fünf benannten Ausnahmen.
   **1f ✅ v33.167 — der Tipp sagt, woher er kommt** (Brett c819; `scan_check` HS8). Im Januar stand unter „Jetzt sammeln“ an 16 von 31 Tagen
   Yuzu, Pomelo oder Kumquat aus dem Wintergarten und an 15 Gemüse aus dem Beet; an 155 von 366 Tagen im Jahr etwas, das nicht wild wächst,
   nichts zum Essen ist oder einen Doppelgänger hat, darunter an 4 Tagen im März der Dreieckige Lauch („Wie Bärlauch verwendbar“), ohne ein Wort zu
   Maiglöckchen und Herbstzeitlose.
   Jetzt: „Jetzt sammeln“ (262 Tage, nur Wildes), „Jetzt im Garten“ (42), „Jetzt in der Natur“ (62: Hasel, Moose, Flechten zum
   Ansehen). Von November bis Februar wechselt der Tag ab. Januar 16 statt 6 verschiedene Arten, Dezember 21 statt 9, im ganzen Jahr 137 statt 87.
   Jede Art zum Essen hätte der Tipp auch vorher nennen dürfen. 38 Gegenproben rot.
   Rückrichtung (HS9, Fund der Koordination): Nennt der Eintrag einer Giftpflanze die Art als Doppelgänger, steht sie nicht unter „Jetzt sammeln“.
   Weg sind Rosmarin, Blaue Glockenblume, Rapunzel-Glockenblume und Weisse Rübe (17 Tage). 14 Gegenproben rot.
   Dieselbe Frage an deinen Funden (v33.168, HS10, Brett 4eb24dcb): „Meine Funde“ und Lina nennen diese vier und die Scharlach-Johannisbeere
   (die Tollkirsche nennt sie) nicht mehr „sammelbar“, Schwarzwurzel und Chinakohl schon. 6 Gegenproben rot.
2. ✅ v33.61 (`scan_check` HW1, HW2; dazu: die Sturmwarnung las die Stunden 00–02 Uhr) — **Wetterkarte hat zwei Schreiber** (`loadHomeWeather`, `gsApplyWeatherToWidget`) mit
   eigenen Regeln für Frost und Regen statt `GS_WETTER_GRENZEN`; was dasteht, hängt davon ab,
   wer zuletzt lief. Kein Prüffall (`hw-*` kommt in `scripts/` nicht vor).
3. ✅ v33.71 (`nutzersicht_check` E9 Teil 4, `scan_check` D1g) — **„Arten" zählt verschieden:** Lexikon zeigt `DB.length`, Home `gsArtenZahlen().arten`.
   Die Startseite zählt richtig; der Fehler liegt im Wissen-Tab → Brett `2026-11-16-4d79`
   (dort auch „Essbar" und „Giftig" mit eigenen Regeln).
   **Behoben 19.11.:** Kopf-Chip und Kachel „Arten" zeigen 3'136 (vorher 4'337 Einträge), „Essbar"
   1'062 wie Startkachel und Filter (vorher 1'130 — die 68 ungeprüften Einträge zählten mit),
   „Giftig" 675 wie der Filter (vorher 598 — die 77 Einträge der Stufe 1 mit `toxic` fehlten:
   Spitzmorchel roh, Stinktäubling, Gelbe Teichrose). „Giftig" ist jetzt EINE Funktion
   (`gsIstGiftig`) für Filter und Kachel, und jede Kachel öffnet die Liste, die sie zählt — E9 tippt
   sie an und vergleicht die Zahl mit den Treffern danach. Dabei: E9 las die Startkachel mitten in
   ihrer Hochzähl-Animation, sobald er früh lief (3'129 … 3'134) — er wartet jetzt, bis die Zahl steht.
   Und `scan_check` D1g verlangte für dieselbe Kachel noch die alte Regel (598): zwei Fälle, zwei Regeln —
   D1g rechnet jetzt die Regel des Filters mit eigenem Massstab nach.
4. ❎ nachgesehen 16.11.: kein Fehler — beide zählen dasselbe wie die Liste, die die Kachel öffnet (Verlauf + bestätigte Karten). **`stat-scans` hat zwei Schreiber;** Verdacht auf Doppelzählung. Fester Ersatzwert 4330.
5. ✅ v33.61 (bestätigt: ohne Bauernregel eine leere Folie mit Punkt; `scan_check` HK1) — **Karten-Stapel** (`gsBuildWidgetStack`): `wisdom-card` immer eingeblendet (leer ohne
   Bauernregel?), dreht alle 8 s ohne Pause-Knopf, `gsRenderWochenrueckblick` doppelt gerufen
   (nachgesehen: Tagesplan und erster Aufbau rendern dieselben Daten — kein Fehler).
6. ✅ v33.61 (`scan_check` HP1) — STATUS „N4": Hinweis auf der Startseite, wenn alle Pläne veraltet sind.
   Dabei: eine Pflanze mit `"sow_date": null` machte aus einem Plan einen Plan von 1970 (Kachel und
   Vorlage) — jetzt eine Jahresregel (`_gsPlanJahr`) für Kachel, Vorlage und Startseite.
7. ✅ v33.61 (`scan_check` HF1) — **„Wusstest du?" vom Server:** nur die ersten 30 von 192
   Fakten, Wochenfakten in jeder Woche, nur „<" escaped. Offen bleibt die Frage, ob die eigene
   Wochenliste (`WEEKLY_SEASONAL_FACTS`, nach `gsGetKW`) und die Server-Fakten EINE Auswahl sein
   sollen — heute ersetzt der Server die Liste, sobald er antwortet (so gewollt: „Supabase-Daily-
   Content überschreibt Hardcoded"). Der Inhaltsfehler „4342 Pflanzenarten" → Brett `2026-11-16-397d`.
8. ✅ v33.164 (`sync_check` „Klemmt · der echte Weg“, „Klemmt · der echte Start“) — **Fehlalarm zur Sicherung:** „2 Änderungen sind seit über 24 Stunden nicht
   gesichert“ stand bei jedem neuen Konto und bei jeder Rückkehr nach mehr als einem Tag, und die Zeile blieb, als alles oben war. Jetzt zählt das Alter der ältesten
   offenen Änderung, erst wenn der Server in dieser Sitzung etwas abgelehnt hat, und die Zeile geht mit dem Stand. 10 Gegenproben, jede einzeln rot.
9. ✅ v33.165 (`nutzersicht_check` E25, E25b) — **Standort unbekannt:** Die App fragte hinter Startbild und Anmeldebildschirm und danach bei jedem Wechsel auf die Startseite; das Band
   „Standort nicht ermittelt“ lag im Scanner über Auslöser und Galerie und bei Lina über dem Eingabefeld, „Erlauben“ tat bei gesperrtem Standort nichts, ✕ hielt nicht, und
   ein gesetzter Ort nahm es nicht weg. Jetzt: gefragt wird auf der Startseite und je Start einmal, das Band wohnt dort, führt zu „Mein Standort“ und geht mit dem Ort.
   Den falschen Satz „ausschliesslich lokal“ in diesem Fenster hat v33.170 ersetzt (Wortlaut: Fernando, 25.12.2026; `nutzersicht_check` E31).
10. ✅ v33.170 (`atelier_check`) — **„Von innen gesehen“ im Gartenwissen:** Pflanze und Pilz in 3D, vom Baum bis zur Membran, an der Licht eingefangen und Sauerstoff frei wird, vom Hut bis zur Spore, die
    abgeschossen wird. Fünfzehn Ansichten zum Drehen, Antippen und Hineingehen, sechs Reisen, fünf Sprachen, jede Aussage belegt. Geladen wird erst beim Öffnen. Nächster Schritt: Fernandos Eindruck auf dem Telefon.

## Gegnerische Prüfung (16.11.2026, Pakete 7891b1d..d030e40)

Sechs Befunde, alle nachgemessen und behoben (Einzelheiten STATUS, Eintrag 16.11.): eine Antwort nach
dem Abmelden (Lina zeigte und spiegelte sie, der Scanner speicherte sie unter dem nächsten Konto —
Fehlerklasse `2026-11-16-89ee`, Regel `_gsPerson`, CLAUDE.md §3.6); Linas Spiegel trug die Zeit des
Zeichnens; „Jetzt sammeln" mit Petersilie (Schierling) und dem Lärchen-Röhrling (ein Pilz als „baum");
die Menü-Suche ungetrimmt und mit Arten bei Menüwörtern; eine Prüfung auf eine Option, die niemand liest
(`rolle`); die Kartenreihe vergass die zuletzt gezeigte Karte. **Gelernt:** zwei der Prüffälle (HS3,
L9) waren grün, weil sie die Regel der App kopierten bzw. ihre Eingabe schon die Antwort enthielt —
Brett `c699`. Wer hier einen Fall baut, misst mit eigenem Massstab und realistischen Zeiten.

## Nebenfunde (nicht in den vier Funktionen)

- ✅ v33.71 — Das Lexikon (Wissen) schreibt `DB.length` (4'337 Einträge) unter „Arten" — CLAUDE.md §1
  verlangt `gsArtenZahlen()` (3'136 Arten). Gefunden 16.11.2026, gemessen und aufs Brett gelegt als
  `2026-11-16-4d79` (auch der Kopf-Chip des Wissen-Tabs, „Essbar" und „Giftig" mit eigenen Regeln);
  behoben 19.11. als Home 3.
- Standort-Fenster ohne Standort: im Dunkelmodus 1,51:1 (fest heller Kasten, kippende Schrift)
  → Brett `2026-11-16-a082`.
- Der Lärchen-Röhrling (T039, *Suillus grevillei*) steht als `baum` in der Artenliste, dieselbe Art
  fünfmal als `pilz` — Datenkorrektur für die Daten-Seite (Brett `2026-11-16-09f5`); die App erkennt
  ihn seit v33.61 trotzdem als Pilz (`_gsIstPilz`, über die Gattung).
- 18 KI-Wege ausserhalb der vier Funktionen warten auf eine Antwort, ohne danach die Person zu prüfen
  (Fehlerklasse `2026-11-16-89ee`, Liste dort).
- Nach „Alternative wählen" bleibt in `user_scans` die Zeile mit dem Namen der KI stehen
  (die Tabelle erlaubt kein Update). Dieses Gerät blendet sie über `ki_name` aus; ein zweites
  Gerät zeigt die erste Bestimmung. Ein Ersatz (neue Zeile mit demselben Foto anlegen, alte
  löschen — `DELETE` eigener Zeilen ist erlaubt) wäre der nächste Schritt. Ausgearbeitet und
  gemessen (RLS live: SELECT/INSERT/DELETE eigener Zeilen, kein UPDATE; 116 Zeilen von 4 Konten)
  als Brett-Idee `2026-11-16-34d2` — bewusst nicht gebaut, solange kaum jemand zwei Geräte nutzt.

## Reihenfolge

Scanner 1–3 und Lina 1–3 zuerst (jemand verliert Arbeit oder liest etwas Falsches), dann
Suche 1–4, dann Home. Ausgeliefert wird einzeln: jede Auslieferung ändert `GS_VERSION`,
`GS_RELEASES` und `sw.js`.

**Stand 19.11.2026 (nach Scanner 4 und Home 3):** in den vier Funktionen ist nur noch offen, was nicht
an dieser Sitzung hängt — Scanner 9 (der Abo-Zähler fürs Scannen, eine Entscheidung über
Pläne und Zahlung: Brett 2e3a) und der Pilz-Eintrag im Scan-Verlauf (Scanner 11, erst nach der
Datenseite: Brett a24a). Home 3 ist behoben (Wissen-Tab, Brett 4d79). Ein echtes
Abbrechen der KI-Anfrage (statt ihre Folge zu verwerfen) braucht ein Signal in `callAI` /
`callVisionAI` — Brett-Idee 8186, bei der Sitzung „KI-Modelle".
