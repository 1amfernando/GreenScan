# 07 · Lina — was der KI-Coach sieht, darf und nicht kann

Lina ist ein Prompt plus ein Kontext plus ein Dispatcher — alles im Browser,
nichts auf dem Server ausser dem Gespraechsverlauf. Stand v33.34, gemessen.

## Der Weg einer Nachricht

```
gsLinaSend()                                index.html, grep "async function gsLinaSend"
 ├─ _gsNotfallStufe(text)                    Vergiftungs-Notfall in fuenf Sprachen → Nummer ZUERST, Antwort trotzdem
 │    ├─ _gsNotfallKuebel(t)                  nimmt als Einzige etwas weg: „Kübel“/„Dübel“ ohne „übel“ (Fernandos Ja, 29.12.2026)
 │    └─ _gsNotfallMehr(…)                    v33.140: zweite Stufe, fuegt NUR hinzu (Zeichen UND Grund, Regel 3a)
 ├─ gsLinaContext(text)                      Sprache · Pflanzenzahl (gsPflanzenZahl) · Region · Jahreszeit
 │    │                                      Einblick aus (gsLinaEinblickAn): NUR Sprache, Jahreszeit, ARTEN — sonst nichts
 │    ├─ gsLinaZahlen()                       Faellig · Alarme · Messwerte · letzter Scan · Aussaatfenster · Plan-Termine
 │    ├─ _gsLinaScanBezug() → .zeile           die SCAN-Zeile nach „🌿 Lina fragen“ (Scheibe A): nur mit Einblick, eigener Deckel
 │    │                                        die Warnung der KI aus _gsScanKiWarnung (wie der Scan-Chat), Stufe wie die Karte (A0c)
 │    └─ _gsLinaArtenZeile(text)              die Arten aus der FRAGE, geerdet ueber _gsArtenTreffer + _gsArtAnzeige
 ├─ callAI(_gsKiVerlauf(letzte 16), LINA_SYSTEM + ctx, 900)   kein Tool-Use; beginnt und endet mit einer Zeile der PERSON — der Nummern-Block
 │                                         hinter der Frage machte jede Notfall-Anfrage zum Fehler 400 (v33.151, Lina 32)
 ├─ _gsNotfallMarke(antwort)                 v33.152: beginnt die Antwort mit [[NOTFALL]], steht der Block von „dringend" davor; die Marke
 │                                         selbst verschwindet ueberall, bevor jemand die Antwort zeigt oder speichert (Regel 3d, NM1–NM9)
 ├─ _gsNotfallVonKi(frage, verlauf)          die Wand dahinter: '' (kein Block) bei einer blossen Frage oder einem Satz ueber eine Pflanze
 ├─ _gsLinaSicherheit(antwort, treffer)      Zusage „essbar" ueber eine Art mit tox ≥ 3 → Warnzeile darueber
 │    ├─ _gsLinaTrefferMitPflanzen(text, t) dazu die Arten eigener Pflanzen, die die Frage (auch beim Spitznamen) nennt
 │    ├─ _gsLinaScanBezugWarnung(…)        nach „🌿 Lina fragen“: fand die Basis (nur die Frage) nichts, ein ZWEITER Durchgang mit
 │    │                                    der gescannten Art — so bleibt der Ort der Frage der letzte Rueckfall (Lese-Pruefung #384)
 │    ├─ (dritter Durchgang, A0b)          fanden beide nichts: die Frage noch einmal OHNE den vorbelegten Satz (bezug.anfang) —
 │    │                                    er nennt eine Art und schaltete den Ort-Rueckfall ab (F1); nur hinzufuegen
 │    ├─ _gsLinaScanEbenWarnung(…)        A1b: fand er nichts und gibt es keinen Bezug, ein ZWEITER Durchgang mit dem Scan von eben
 │    │                                    (_gsLinaScanEben: diese Sitzung, diese Person, 30 min) — nur hinzufügen, mit der Zeile davor;
 │    │                                    „die Frage davor“ nur mit `zeit` nach dem Scan (Spiegel und Cloud tragen
 │    │                                    sie mit, nur fuer dieselbe Gespraechs-Id — _gsLinaZeitAusSpiegel, A0b);
 │    │                                    eine Verwechslung des Scans (_gsLinaScanVerwechslung) ist keine „andere Art“
 │    └─ _gsLinaScanZusatzWarnung(…)      v33.122 (Fund 1): fanden alle nichts und steht kein Notfall-Satz da, ein VIERTER Durchgang
 │                                         mit Bezug oder Scan von eben — stimmt die Antwort dem Essen zu (_gsLinaBejahtVerzehr), kommen
 │                                         die giftigen Verwechslungen des Scans (_gsLinaScanVerwSatz) und das Urteil der Karte darueber
 │                                         (_gsLinaScanUrteil → _gsGegenprobeVerzehr), wenn es keine Zustimmung ist; nur hinzufuegen
 │    └─ _gsLinaScanNachlesen(…)         v33.154 (dc96), ganz zuletzt: fanden alle nichts, dieselben noch einmal mit „das“ statt dem
 │                                         Namen der gescannten Art oder ihrer Verwechslung, und wenn die Antwort die giftige Art bestreitet
 ├─ _gsLinaKarteBauen(aktion, frage)         die fuenf Karten-Werkzeuge (Lina 16): eine KARTE unter der Antwort — oder eine Rueckfrage
 │    └─ gsLinaKarteTun(mi, wahl, nr)        erst der Tipp schreibt: Person, Gespraech, Karte, Stand geprueft → EIN Schreiber, EIN Satz
 └─ gsLinaDispatch(aktion)                   EINE Textzeile am Antwortende, Whitelist, die aelteren Schreib-Tools nach gsConfirmModal
```

Ohne Netz oder Schluessel antwortet `getSmartAnswer` (Offline-Chat) — seine
Artkarte gilt nur, wenn `_gsArtenTreffer` dieselbe Art nennt.

Unter jeder der letzten sechs Antworten zeichnet `gsLinaRender` die Arten, die die
Antwort mit ganzem Namen oder Binomen nennt, als Karten (`_gsLinaArtKarten`, A2a,
v33.110): Name, Binomen und Stufe aus der Artenliste, nie aus dem Text der KI; nie ein Teil
eines Bindestrich-Worts (`_gsLinaBindestriche`; auch Halbgeviertstrich ohne Leerzeichen
und weiches Trennzeichen, nie ein Geviertstrich), eine Karte je Name; giftige zuerst,
hoechstens vier, der Rest nach Namen gezaehlt. Antippen oeffnet die Art UEBER Lina
(`gsLinaArtKarteOeffnen`, `_gsNachVorn`) — das Gespraech und der Bezug zum Scan
bleiben. Die Karten gehen nie an die KI. *(scan_check SL37)*

## Der Spiegel und wem eine Antwort gehört (v33.61)

`gs_lina_verlauf` (in `GS_USER_KEYS`) hält das laufende Gespräch auf dem Gerät,
höchstens 40 Nachrichten, geschrieben nur von `gsLinaRender`. Er trägt die `uid`
(ohne Anmeldung wird nichts geschrieben, ein fremder Spiegel nie gelesen) und `ts` =
das Alter des INHALTS (aus der Cloud geladen: deren `updated_at`; unverändert: die
alte Zeit). Beim Öffnen gewinnt er nur, wenn er dasselbe Gespräch ist wie das
neueste der Cloud — oder eines, das sie nicht hat — UND jünger. Nach jedem `await`
fragen `gsOpenLina`, `gsLinaSend` und `gsLinaGespraechOeffnen`, ob noch dieselbe
Person angemeldet ist (`_gsPerson`). *(sensor_check L9, L10, L11)*

## Was Lina SIEHT (Kontext, `gsLinaContext` + `gsLinaZahlen`)

| Zeile | Quelle | Deckel |
|---|---|---|
| SPRACHE | `gsI18n.getLang()` | — |
| Pflanzenzahl | `gsPflanzenZahl()` (beide Listen) | die ZAHL — die Namen stehen im Einblick (unten) |
| Region, Datum, Jahreszeit | `gs_user_location.name`; `_gsHeuteFuerKi()` → „Heute ist Donnerstag, 24. Dezember 2026 (2026-12-24). Jahreszeit: Winter." (seit v33.168, auch ohne Einblick, im Scan-Chat und im Sprachmodus) | keine Hoehe |
| Faellig | `gsGetDueTasks().filter(days <= 0)` | 5 Namen + „+N weitere" |
| Alarme / Messwerte | `gsGeraete()`, `gsRegelnPruefen`, `gsMesswerte` — Rohwerte, nie gerundet | 4 Geraete, 3 Groessen, 3 Alarme, je mit „+N weitere“ (v33.39). Eine Regel im Zustand `nicht_pruefbar` ergibt NIE „keine verletzte Regel“ |
| Letzter Scan | `gs_scan_history` ueber `_gsScanZeit` (Zeit) und `_gsScanKonfidenz` (Sicherheit — 0.94 und 94 ergeben beide 94) | 1 Eintrag |
| Kalender heute · Nächste 7 Tage · Hinweise | `gsKalenderEreignisse(heute, +6 Tage)` — drei Zeilen, v33.39 | je 3 + „+N weitere“; Hinweise nur `verletzt` |
| Naechste Aussaat, Plan-Termine | `gsKalenderEreignisse(heute, +60 Tage)` | je 3 + „+N" |
| ARTEN | `_gsArtenTreffer(frage)` → `_gsArtAnzeige` je Art | `GS_LINA_ARTEN_MAX` 260 Zeichen |
| Rezepte aus deinem Garten (Lina 17) | `gsGartenRezepte()` — nur Essen, exakt dieselbe Art (Name UND Latein), nie giftig, nie Pilze; in `GS_LINA_ZEILEN_RANG` ZULETZT (ein Vorschlag faellt vor den Messwerten der Person) | `GS_GARTEN_REZEPTE_NENNEN` (3) Titel (je `_gsLinaKurz` 40) + „+N weitere“; kein passendes Rezept → „keine“; nicht geprueft und Pilze mit Namen; ohne Pflanzen keine Zeile |
| Gesamt | | `GS_LINA_ZAHLEN_MAX` 1000 Zeichen — seit v33.39 faellt EINE GANZE ZEILE, nie ein halber Satz (`_gsLinaDeckeln`), Reihenfolge und Fallordnung aus `GS_LINA_ZEILEN_RANG`, und „(+N Zeilen ausgelassen)“ steht dabei |

### Der Einblick (`gsLinaEinblick(frage)`, zweiter Block, eigener Deckel)

Seit dem Paket „Lina · Einblick" (Punkt 8) kennt Lina den Garten beim Namen.
Ein zweiter Block neben `gsLinaZahlen`, abschaltbar im Lina-Fenster
(`gs_lina_einblick = '0'`, in `GS_KEEP_ON_LOGOUT`; `gsLinaEinblickAn()`).

**„Aus" heisst aus** (Brett 6bbf, seit v33.74): ohne Einblick gibt `gsLinaContext` NUR Sprache,
Jahreszeit und die ARTEN der Frage weiter — keine Pflanzenzahl, keine Region, nichts aus
`gsLinaZahlen` —, und die KI erfährt, dass sie die Daten nicht kennt. Das bisherige Gespräch geht
weiter mit (`hist`), und die Sätze sagen das — „nur deine Frage" stimmte nicht (Prüfung von #347). Der Schalter steht im
leeren Verlauf UND als Zeile im laufenden Gespräch (`gsLinaEinblickSchalten`). Gelingt das
Speichern nicht (voller Speicher: `setItem` gibt `false`), gilt „aus" bis zum Neuladen
(`_gsLinaEinblickSitzung`), und ein Satz sagt es. Nennt eine Zeile der App über der Antwort den Scan (Scheibe A, A1b, der
vierte Durchgang, die Zeile für Tiere mit Scan), steht ohne Einblick alles darüber nur auf dem Bildschirm (`vorsatz`, seit v33.134,
brett 6fc5cd2e): Verlauf, Spiegel und coach_messages tragen den Text der KI allein, die Artenkarten lesen beides (`_gsLinaAnzeigeText`).
Lina neu geöffnet zeigt das alte „Ja“ dann ohne die Zeile. Ein Ortsname, der eine KOORDINATE ist (der
Rückfall von `gsReverseGeocode`: „46.948°N, 7.447°E"), geht nie mit — `_gsOrtNameFuerKi`;
die Wetter-Zeile heisst dann „Wetter am gewählten Ort".

| Zeile | Quelle | Deckel |
|---|---|---|
| Braucht Hilfe | `gsPflanzenHilfe()` — Aufgabe ≥ `GS_HILFE_UEBERFAELLIG_TAGE` (2) im Verzug (`gsGetDueTasks`) oder Schaedling bzw. Krankheit an der Pflanze in den letzten `GS_HILFE_SCHAEDLING_TAGE` (14) Tagen (`gsSchaedlingeNotiert`; „Schädling notiert am …", seit Lina 16 auch „Krankheit notiert am …"); seit Lina 17 auch „Frost am … (… °C laut Vorhersage)“ aus `gsFrostGefaehrdet` — dieselbe Rechnung wie R6 im Kalender und die lokale Meldung, Gewicht vor allem anderen | 4 + „+N weitere“; ohne Signal nennt die Zeile, WAS geprueft wurde — „kein Schädling" nur, wenn das Cloud-Tagebuch geladen ist (`gs_garden_diary_cache`) |
| Schädlinge im Tagebuch | `gsSchaedlingeNotiert()` über `gsTagebuchAlle` — `pest` und `pest_observation`, seit Lina 16 auch `disease` (jeder Eintrag sagt in `art`, was er ist); die Cloud-Schreiber (`gsPestAddToDiary`, `gsDiaryAddEntry`) legen sie OHNE Pflanze an, `gsCloudTagebuchLaden` spiegelt sie; Lina schreibt sie an die Pflanze (`p.diary`). Krankheiten ohne Pflanze stehen in einer eigenen Zeile „Krankheiten im Tagebuch" | je 3 + „+N weitere" |
| Im Detail — <Pflanze> | eigene Pflanzen, die in der FRAGE stehen (`_gsLinaPflanzenInFrage`: ganzer Name an Wortgrenzen, Mehrzahl-Endung) → Ort, Aufgaben (`_gsTaskDays`), 3 Tagebuch-Eintraege, Foto-ZAEHLER, Notiz | 2 Pflanzen, je `GS_LINA_DETAIL_MAX` 420 Zeichen — ganze Angaben fallen von hinten |
| Wetter <Ort> | `gs_weather_cache` (Rohwerte Open-Meteo), Schwellen aus `_gsWetterTage` | 3 Tage, 3 Warnungen. Nur wenn die Vorhersage zum gewaehlten Ort gehoert UND den heutigen Tag enthaelt |
| Pflanzen | beide Listen (`_gsLinaPflanzenAlle`) mit Ort | 8 + „+N weitere“ |
| Gärten | `gardens` + `plantings`, Art ueber `gsGartenArt` | 3 Gaerten, je 5 Pflanzungen |
| Frühere Scans | `gs_scan_history` ab dem zweitjuengsten (`_gsScanZeit`) | 3 |
| Funde auf deiner Karte | `greenscan_markers` (`_gsFundZeit`) — Name und Tag, nie die Koordinate | 4 |
| Gesamt | | `GS_LINA_EINBLICK_MAX` 1500 Zeichen, Zeilen fallen ganz (`_gsLinaDeckeln`) |

Derselbe `gsPflanzenHilfe()` speist den ersten Vorschlag im leeren Verlauf
(`gsLinaVorschlaege`). *(sensor_check „Lina · Einblick")*

Was sie weiterhin NICHT sieht: Fotos (nur den Zaehler), Koordinaten, Ernten,
Saatgut, Uebungs-Lernstand, fruehere Gespraeche (nur die letzte Konversation,
neueste 100 Zeilen, davon 16 an das Modell). Einen Gesundheits- oder
Wachstumswert einer Pflanze gibt es in der App nicht — also auch nicht im
Kontext.

## Was Lina DARF (`gsLinaDispatch`, 9 Faelle)

Lesend: `navigate`, `open_calendar {day}`, `open_saekalender`, `search_species`,
`prefill_form`, seit Lina 17 `open_garden_recipes` und `open_planner {garden}` (unten), seit A3 (v33.112)
`open_scanner` („📷 Mit dem Scanner bestimmen“: erst der Tipp schliesst Lina und oeffnet den Scanner, die
Kamera startet dort; der Knopf kommt nur aus Linas eigener Antwort, nie aus einer Erkennung der App —
`scan_check` SL40). Ein lesendes Werkzeug, das NICHT in `GS_LINA_LESE_TOOLS` steht, liefe am Ende von
`gsLinaSend` von selbst (`gsLinaDispatch(_linaAct)`) — die Liste ist die Sperre. Ein lesender
Knopf merkt sich Person und Gespraech; `gsLinaAktionTun` oeffnet nichts fuer eine andere Person.
Schreibend, nur nach `gsConfirmModal`: `propose_add_plant`,
`propose_reminder` / `propose_task` (Intervall aus `TASK_DEFS`, Pflanze ueber
`gsLinaResolvePlant` → `_gsPflanzeFinden`, exakt) und seit v33.39
`add_calendar_note {day, text, plantName?}` — ein datierter Eintrag im
Gartentagebuch mit `quelle: 'lina'` und `bestaetigt_am`, geprueft am
Rueckgabewert von `gsTagebuchSave`; im Kalender steht er mit dem Grund „von
Lina vorgeschlagen, von dir bestaetigt am …“. Kein zweiter Speicher
(V1 Regel 2), und ein Filter-Argument gibt es bewusst nicht — Lina verstellt
nichts an der Wahl der Person. Unbekanntes Tool → nichts. Keine
Einstellungen, keine Rollen, keine Zahlungen — es gibt keinen Fall dafuer, also
keinen Weg. Loeschen nur EINES, als Karte: eine Pflanzung aus einem Garten (unten).
`sensor_check` prueft die lesenden Tools und ein erfundenes
(„Lina · handeln“), `add_calendar_note` (T1) und seit v33.39 auch die zwei
alten schreibenden (T2): Nein schreibt nichts, Ja genau eines.

### Seit Lina 16 (kp, v33.85): fuenf Werkzeuge mit KARTE

`GS_LINA_KARTEN_TOOLS` — `propose_task_done {task, plantName?, gardenName?, day?}` (abhaken, „Habe gegossen!"),
`propose_diary_entry {plantName, gardenName?, text, day?}`, `propose_pest_note {plantName, gardenName?, what, kind: pest|disease, day?}`,
`propose_remove_planting {plantName, gardenName?}`, `propose_move_planting {plantName, gardenName?, toGarden}`. Sie laufen NICHT
ueber `gsLinaDispatch` (dort ein leerer `case`), sondern so:

1. **Karte statt Dialog.** `gsLinaSend` baut beim Eintreffen der Antwort `_gsLinaKarteBauen(aktion)`: eine Karte unter der
   Antwort (`_gsLinaKarteHtml`, nur im Arbeitsspeicher — nach dem Schliessen ist sie weg) oder EIN Satz in der Antwort.
   Erst der Tipp (`gsLinaKarteTun`) schreibt. Ohne `plantName` bietet `propose_task_done` die Pflanzen zur AUSWAHL an, bei
   denen genau diese Aufgabe heute faellig ist (`gsGetDueTasks`, beide Listen, hoechstens `GS_LINA_KARTE_WAHL_MAX`).
2. **Nie raten.** `_gsLinaPflanzenWahl` nimmt ALLE Treffer von `_gsLinaPflanzenTreffer` (Name oder Spitzname exakt, beide
   Listen). Unbekannt oder ein Teilname → keine Karte, sondern eine Rueckfrage. Mehrdeutig an VERSCHIEDENEN Orten (je ein
   Garten, „Meine Pflanzen") → eine Rueckfrage, denn die KI kann den Garten nennen; mehrdeutig am SELBEN Ort → die Karte zeigt
   sie zur AUSWAHL (`{ wahl, labels, gleich }`), beschriftet von `_gsLinaWahlLabels` mit so vielen Merkmalen wie noetig
   (`_gsLinaPflanzeMerkmal`: Sorte, Pflanzdatum, Anzahl — gezaehlt ueber ALLE eigenen Pflanzen); was sich auch so nicht
   unterscheiden laesst, wird nicht angeboten (gezaehlt bzw. ein Satz). Eine Rueckfrage, deren Antwort die KI nicht in Name und
   Garten SAGEN kann, waere eine Schleife. `gardenName` grenzt ein; „Meine Pflanzen" meint die Liste. Entfernen und Umziehen nur
   fuer Pflanzungen; ein Zielgarten nur mit genau diesem Namen. `gsLinaResolvePlant` nimmt nur einen eindeutigen Treffer.
3. **Die Karte gehoert der Person und dem Gespraech** (§3.6): sie traegt `_gsPerson()`, `_gsLinaGespraechNr` und ihre eigene
   Nummer; stimmt beim Tipp eines davon nicht, wird nichts geschrieben (abgemeldet / andere Person: Lina schliesst und
   vergisst das Gespraech). **Und was eine Wahl ZEIGT, muss beim Tipp noch stimmen:** jede merkt sich Liste, Name, Garten,
   Gartenname, beim Abhaken den letzten Eintrag der Aufgabe, beim Umziehen den vollen Namen des Ziels (`_gsLinaStand`);
   `_gsLinaStandPruefen` haelt das beim Tipp gegen den Stand — sonst ein Satz und nichts geschrieben (eine liegen gelassene
   Karte „aus Beet A" entfernte sonst die inzwischen umgezogene Pflanze aus Beet B). Zwischen Pruefung und Schreiben steht
   kein `await`.
4. **Ein Schreiber je Werkzeug, erst schreiben, dann melden** — jeder gibt `true` · `false` · `null`, jeder Wert EINEN Satz:
   abhaken = `gsQuickDone`; Notiz, Schaedling, Krankheit = `_gsPflegeEintragSchreiben` (derselbe Kern wie das Formular
   `gsAddDiaryEntry`, Deckel `GS_PFLEGEVERLAUF_MAX` nach Zeit, `quelle: 'lina'`); Entfernen = `_gsPflanzungEntfernen` (die
   Loeschmarke `_gsLoeschmarke` ZUERST — laesst sie sich nicht schreiben, wird nicht entfernt; `deletePlanting` nimmt denselben
   Weg); Umziehen = `_gsPflanzungUmziehen` (gestempelt — der neue Garten gewinnt im Abgleich). Was nur eine PFLANZUNG
   aendert, schreibt `_gsPflanzungenSpeichern` (nur `gs_plantings`; `saveGardenData` schreibt zwei Schluessel unabhaengig,
   und ein Nein bei `gs_gardens` hiesse „nicht umgezogen", obwohl die Pflanzung schon neu im Speicher steht).
   Bei `false` steht alles wie vorher, auch der Aenderungsstempel (alle vier Schreiber), und die Wahl bleibt offen.
   Ein Name, wie ihn der KONTEXT gekuerzt zeigt („Echter Monstera Thai…", mit oder ohne „…"), meint genau diesen Eintrag
   (`_gsLinaKontextFormen`) — ein Teilname weiter nicht.
5. **Fremdtext bleibt Text:** Namen und Notiz nur durch `escHtml`; im `onclick` nur Zahlen.
6. **Heute — oder der genannte Tag** (seit v33.168, brett 08fc). Ohne `day` schreibt der Tipp fuer heute; heute ist der Tag, an dem die Karte
   entstand, auch nach Mitternacht (`k.heute`). Mit `day` steht der Tag samt Wochentag auf der Karte („Giessen für gestern (Mittwoch, 23. Dezember)
   eintragen?"). `_gsLinaKarteTag` prueft, was die KI schickt: unlesbar, in der Zukunft oder laenger her als `GS_LINA_TAG_MAX` (90) Tage — so faellt ein
   falsches Jahr auf — gibt einen Satz statt einer Karte. Ein Termin (`add_calendar_note`) nennt den Wochentag in der Rueckfrage.
   Der Eintrag traegt 12:00 UTC, die Form fuer „nur das Datum" (`_gsLinaZeitFrei`, 06-kalender.md). *(sensor_check „Lina 33", „Lina 34", datum_check T11)*
7. **Ohne Einblick bleibt ein Satz der App auf dem Bildschirm** (`_gsLinaSatzAnhaengen` in `gsLinaSend`): die Rueckfrage einer
   Karte nennt Gaerten, Spitznamen, Standorte — mit Einblick geht sie in den Verlauf, ohne nur in `zusatz` (nicht in `hist`,
   nicht in den Spiegel, nicht in `coach_messages`).
8. **Der Text einer Karte geht durch die Gift-Gegenprobe** (`_gsLinaKarteGiftPruefen` → `_gsLinaSicherheit`): er kommt von der
   KI und geht in die Daten. Warnt sie, steht die Warnung auf der Karte und der Knopf heisst „Trotzdem …".
   Dasselbe gilt fuer Text, den Lina OHNE Karte schreibt (Termin, Notiz einer neuen Pflanze): `_gsLinaTextWarnung` in der
   Rueckfrage von `gsLinaDispatch(act, frage)` — „Lina 29", v33.150.

Was Lina darueber sagt, steht im Prompt: nur auf ausdruecklichen Wunsch, nie raten, nie „ist eingetragen" schreiben — das sagt
die Karte. *(sensor_check „Lina 16", 13 Gegenproben; dazu 7 aus der Gegenpruefung und 23 aus der Pruefung von #359, Faelle (p)–(v))*

### Seit Lina 17 (ks, v33.86; Paket 4 „Mit dir denken"): Frost, Rezepte aus dem Garten, Beetplanung

1. **Frost ist EINE Rechnung:** `gsFrostGefaehrdet()` — Frost-Tage aus `_gsWetterTage` (heute und spaeter) × frostempfindlich
   laut Kulturdaten (`_gsKulturZuPflanze`, `frost === -1`) × draussen (`gsPflanzeDraussen`); drei Zustaende, ohne Vorhersage
   `nicht_pruefbar` (`tage: null`). Drei Anzeigen lesen sie: R6 im Kalender, „Braucht Hilfe" und die lokale Meldung
   `gsFrostMelden()` (Kategorie `frost` ueber `gsNotif.showKategorie` — eine je Tag, nie in der Stille, nur mit Erlaubnis und
   nur, wenn „Frostgefahr" in den Push-Einstellungen nicht abgewaehlt ist; in der Stille EIN Timer an ihr Ende). Gerufen beim
   Start und nach frisch geladenem Wetter (`loadGardenWeather` — der Fall faehrt diesen Draht). `tage` sind die Frost-TAGE (R6),
   `kommt` ist, was davon noch kommt — heute nur mit einem Stundenwert ab jetzt (`_gsFrostHeuteKommt`); die Meldung und „Braucht
   Hilfe" lesen `kommt`. Eine Vorhersage ohne Tag ab heute ist `nicht_pruefbar` („abgelaufen"), eine aelter als
   `GS_FROST_MELDEN_ALTER_H` (24 h) meldet nicht. *(kalender_check W5, mit Stellwert-Lage 6)* Das
   Frost-BANNER (`gsCheckFrostWarning`) beantwortet die Ortsfrage mit eigener Schwelle (< 2) und rundet — brett:2026-11-16-c72c.
2. **Rezepte nur zu exakt derselben Art, nie giftig:** `gsGartenRezepte()` — Art der Pflanze ueber `_gsPflanzeArt` (eigenes
   Latein · eindeutiger Name der Artenliste · Kulturdaten; ein gleichnamiger giftiger Eintrag nimmt dem Namen die Zusage; ein
   Binomen, das die Artenliste nicht kennt, ist „unbekannt" — `_gsBinomeDerListe`), Abgleich `_gsArtPasst` (Binomen wie die
   Rezept-Sperre; eine Unterart des Rezept-Eintrags muss die Pflanze genau tragen: Broccoli bekommt kein Weisskohl-Rezept),
   Rezept-Seite `_gsRecipeAllowedPlantIds` + `gsIstGiftig`/`gsIstEssbar` an der ART (Wermut: giftig; Lavendel: nicht essbar
   laut Liste — beide ohne Rezept, brett:2026-11-25-5769). Die Saison sortiert nur. Eine „Tomate" ohne Latein steht unter
   „ohne Art": die Kulturdaten nennen sie Lycopersicon, die Artenliste Solanum (brett:2026-11-25-2bbd). **„Leer" heisst
   GEPRUEFT:** eine Pflanze ohne eindeutige Art (unbekannt · mehrdeutig) steht in `pflanzen.ungeprueft` und mit Namen als „nicht
   geprüft" in Kontextzeile, Satz und Hinweis; ohne jede bestimmte Art ist das Ergebnis `nicht_pruefbar`.
3. **Zwei lesende Werkzeuge** (Knopf unter der Antwort, keine KI dahinter): `open_garden_recipes` → `gsGartenRezepteOeffnen`
   (Rezeptliste mit Garten-Filter, „✕ Alle" nimmt ihn weg); `open_planner {garden}` → `gsPlanFuerGarten` fuer GENAU einen
   Garten dieses Namens (`gsPPvorlageNehmen(i, {fuerGarten})`: was der Garten nicht traegt, wird geleert und steht in `fehlt`;
   der Planer springt nur ueber Schritte, deren Angaben der Garten traegt; generiert nicht), sonst `gsPlanOhneGarten` (keine
   still vorbelegten Masse aus `gardens[0]`). Was der Knopf nicht sagen kann, steht als Satz in der Antwort
   (`_gsLinaAktionSatz`) — ohne Einblick nur auf dem Bildschirm (`zusatz`, `_gsLinaSatzAnhaengen`), nie im Verlauf an die KI;
   dasselbe fuer die Rueckfragen der Karten (Lina 16). *(sensor_check „Lina 17")*
4. **Folge zu #360 (Pruefung des Koordinators):** `_gsPflanzeArt` prueft NAME UND Latein (`_gsNamensArten`: ein giftiger Name
   sperrt auch neben eigenem Latein — „Maiglöckchen" mit Bärlauch-Latein; meinen beide verschiedene Arten, ist die Art nicht
   geprueft). **Pilze nie** (`_gsPflanzeIstPilz`, grund 'pilz': „Pilze bestimmt man nicht an einem Namen"). Einzahl und Mehrzahl
   sind EIN Name, Artenliste und Kulturdaten muessen dasselbe sagen (Gurke/Gurken, Minze: mehrdeutig), und „kein Rezept" zu einer
   Art aus dem Namen gilt nicht, wenn ein Rezept dieselbe Art mit Unterart nennt (Karotten → Rüebli) oder den Namen als Stamm
   traegt (Linde → Winterlinde). Frost zaehlt nur in der Saison einer Sommerkultur (`_gsFrostSaison`: April–Oktober, gepflanzt,
   im Pflanzjahr); ueber 0 °C heisst es „Frost möglich". `gsNotif.show` protokolliert
   erst NACH `new Notification` (wirft auf Chrome/Android). Der Schalter „🥶 Frostgefahr melden" steht als eigene Zeile, nicht im
   Push-Panel. Ist der Frost nicht pruefbar, sagt „Braucht Hilfe" das (`gsPflanzenHilfe().frost`), nie „niemand". Der Zwilling
   geht nur zu seiner Flaeche in den Planer-Auftrag (`_gsPlanTwinPasst`, Hinweis `_gsPPtwinHinweis`). *(sensor_check „Lina 17 · #360")*
   **Zweiter Folge-Commit:** ein Name mit Zusatz traegt seinen giftigen Teil weiter — NFC, dann jede Wortfolge (`_gsRezWoerterF`, seit (kw) gefaltet)
   gegen die Namen giftiger Eintraege und der Pilze, ein Wort ab `GS_REZ_WORT_MIN` (4: „Eibe", „Efeu"); ein Latein mit nur einer
   Gattung ist keine Art (gift · pilz · unbekannt, nie der Name); die Unterart gilt auch fuer ein Latein ohne Unterart; ein
   Pilz-Rezept erkennt man auch an Titel und Zutaten (`GS_REZ_PILZ_WORT`); je Grund ein Satz (`_gsGartenRezepteOffenSaetze`);
   hinter einem Rezept mit Warnung steht in Linas Zeile „(Rezept mit Verwechslungswarnung)" (`GS_REZ_VERWECHSLUNG`) oder „(Rezept
   mit Warnhinweis)". Frost: keine 200 Tage mehr; ausserhalb der Saison „nicht geprüft"; ohne Tiefstwert ab heute nicht prüfbar
   (`_gsWetterTage().mit`); Wort und Wert vom kaeltesten Tag. Der Frost-Schalter zeigt, was gespeichert ist
   (`_gsPushSettingsSpiegeln`, auch nach Abmelden, Abgleich und Backup). *(sensor_check „Lina 17 · #360 zwei")*
   **(kw), v33.87:** die Namens-Sperre liest gefaltet (`_gsRezFalten`: NFD, ß, ae/oe/ue), Einzahl und Mehrzahl, einen giftigen
   Namen ab `GS_REZ_TEILWORT_MIN` (7) auch als Teil eines Wortes; die Bestimmung der Art bleibt beim genauen Namen. Grundsatz:
   bei einer Art mit Verwechsler genuegt ein Latein allein nicht (`_gsVerwechslungsArt`, `_gsNameBestaetigt` → `nur_latein`).
   Eine Gattung sagt nur bei Pilzen etwas. Linas Zeile nennt die Verwechslungswarnung woertlich (60 Zeichen). Frost: das Latein
   aus lat/latin/variety mit Synonym (`_gsLatKanon`), ein Namens-Teil nur fuer den Frost (`_gsKulturNachTeil`); erst die
   Pflanzen, dann die Vorhersage; „nicht geprüft" in jedem Zustand; eine Luecke ab heute ist keine Entwarnung, auch nicht im
   Warnfenster oder in Linas Wetterzeile. Der Zwilling gehoert zur Flaeche des Formulars (`_gsPlanTwinZurFlaeche`). *(sensor_check „Lina 17 · (kw)")*
5. **Seit v33.120 zaehlt `variety` mit, nur einschraenkend:** ein Binomen der Liste dort (`_gsLatFeldBinom`) wendet `_gsPflanzeArt`
   zu 'gift' oder 'widerspruch', nie zu einer Art und nie weg von 'gift' — der Bestand aus KI-Plaenen gilt ohne Umschreiben.
   *(„Lina 17 · Sorte“)*

### Seit Lina 19 (ky, v33.91): die aelteren Schreib-Werkzeuge wie die Karten

`propose_add_plant`, `propose_reminder`, `add_calendar_note` fragen ueber `gsConfirmModal`. Die Person wird VOR der Rueckfrage
gemerkt und danach verglichen (`_gsLinaNachRueckfrage`); welche Pflanze gemeint ist, klaert VOR der Rueckfrage dieselbe Wahl wie die
Karten (`_gsLinaPflanzenWahl`, `GS_LINA_PFLANZEN_TOOLS`) — mehrdeutig gibt einen Satz, nie die erste. *(sensor_check „Lina 19")*
Nachlese (v33.92): eine `plantId` der KI gilt nie (die Pflanze bestimmt allein die Wahl); ob eine Aktion gilt, sagt EINE Regel an
beiden Stellen (`_gsLinaAktionGueltig`); ein Termin mit einer Pflanze, die es nicht gibt (`unbekannt`), geht ohne sie und die
Rueckfrage sagt es; ein Ort ist der normierte Gartenname, nicht die Id; ein Satz ohne Karte nennt die Gesamtzahl und verspricht keine
Auswahl. Was „vorher" war, misst man auf dem Stand, auf dem man baut — nicht auf dem des Befunds.

### Seit Lina 18 (kx, v33.88; Paket 3, der Teil ohne Entscheidung): Was waechst gerade bei dir

1. **EINE Rechnung:** `gsSaisonBeiDir()` — eigene Funde (`greenscan_markers`, ohne fremde `user_id`, ohne Aussicht · Wasser · Rast ·
   Gefahr · POI) × Saison der Artenliste. Die Art eines Fundes nie geraten (`_gsFundArt`: genau dieser Name oder dieses Binomen, EIN
   Binomen — sonst „nicht bekannt", gezaehlt). „Jetzt" = Saison laut Liste ODER in diesem Monat schon gefunden; ein Fund ohne Datum
   sagt keinen Monat. Drei Zustaende (ok · leer mit `spaeter` · nicht_pruefbar mit Grund).
2. **Die Marke an der ART** (`_gsSaisonMarke`): giftig · Pilz (nur mit Pilzkontrolle, nie sammelbar) · sammelbar (essbar UND nicht
   giftig UND `_gsSammelSicher` UND, seit v33.168, von keiner Giftpflanze als Doppelgaenger genannt: `_gsGiftNennt`, ausser jeder
   Eintrag dieses Namens ist ein Gemuese) · nur ansehen. Giftiges steht vorn und faellt nie unter „+N weitere". Ob eine Pflanze selbst
   gesetzt ist, steht an keinem Fund; die Ausnahme haengt am Namen in der Liste. *(scan_check HS10)*
3. **Linas Zeile** (`_gsLinaSaisonZeile`): Name aus der ARTENLISTE, Marke, Saison, Monat — nie eine Koordinate, eine Notiz oder ein
   getippter Name. Vorn nur bei einer Frage nach Saison (`GS_LINA_SAISON_FRAGE`), sonst zuletzt. Werkzeug `open_my_finds` → „Meine
   Funde" mit demselben Block. *(sensor_check „Lina 18", 19 Gegenproben)*
4. **Seit der Gegenpruefung:** sammelbar und essbar nur, wenn JEDER Eintrag der Art und des Namens es traegt; `_gsFundArt` rechnet je
   NAME einmal (Merker auf `DB.length` und `_gsLookalikeStand`, Index Name/Binom); ein leerer Spiegel ohne geladene Funde heisst
   „noch nicht geladen" (`nichtGeladen`), „Meine Funde" rechnet aus seiner Liste und Lina danach auch (`_gsFundeGeladen`, solange der
   Spiegel derselbe ist); ohne Saisonangabe „nicht geprueft" (die giftigen mit Namen); das Binom nur ganz; „Spaeter auch giftig"; ein
   `cloud_…`-Eintrag ohne `user_id` hat keine Herkunft, bis die Karte ihn als eigenen erkennt. *(„Lina 18" (e)–(l), 21 Gegenproben)*
5. **Seit der Pruefung zu #362:** geschuetzt (`protected`, `GS_SAISON_SCHUTZ`) ist nie sammelbar, eigene Marke; „sammelbar" nur mit
   Saison laut Artenliste JETZT (ein Fund im selben Monat eines frueheren Jahres ist keine Sammelzusage); ein nicht essbarer Pilz
   heisst „Pilz — nicht essbar"; essbar an jedem Eintrag der Art und ohne Giftstufe; Giftiges vor dem eigenen Fund; „Spaeter" und
   „+N weitere" tragen die Marke (`_gsSaisonWeitere`); „geladen" nur, wenn die Karte weniger als `GS_KARTE_FUNDE_LIMIT` Zeilen
   bekam. *(„Lina 18" (m)–(p), 11 Gegenproben)*
6. **Seit (lb):** Fruchtarten (`GS_SAISON_FRUCHT`) nur in einer genannten Erntezeit sammelbar (`GS_SAISON_ERNTE_TEIL`), sonst
   „Erntezeit nicht bekannt"; Doldenblütler (`GS_SAISON_DOLDE`) nie; ein giftiger Name ohne eindeutige Art ueber `_gsLinaGiftGenannt`;
   EINE Funktion `_gsEigeneFunde` fuer beide Fund-Zeilen; die Frage-Regel in fuenf Sprachen eng; der Block gedeckelt
   (`GS_SAISON_BLOCK_MAX`); `sammelbar` erst auf Anfrage. *(„Lina 18" (q)–(w), (f), 9 Gegenproben)* „Geschuetzt" ist EINE Regel
   (`_gsArtGeschuetzt`, je Eintrag `_gsEintragGeschuetzt`) fuer „Saison bei dir" UND den Saison-Tipp der Startseite — nie in
   `_gsSammelSicher` (die Gartenrezepte lesen sie fuer eigene Pflanzen). *(scan_check HS5)*
7. **Seit der Pruefung zu #363 (A):** „Ein giftiger Name" (S4) nur aus der ARTENLISTE (Treffer mit `muster`), nie aus den eigenen
   Pflanzen — der Merker `_gsFundArtMerker` haengt nicht an der Person, und `gsOnLogout` leert ihn (er traegt die getippten
   Fundnamen). „+N weitere (davon …)" zaehlt JEDE Art: was nur die Doppelgaenger-Pruefung entscheiden koennte, heisst „ohne
   Sammelzusage" — die Teile ergeben das Ganze, und gepruefte werden nur gezeigte Arten (auch im Block). *(„Lina 18" (x), (y), (f))*
8. **Seit (lb2):** „Ist diese Art JETZT sammelbar?" hat EINE Antwort fuer „Saison bei dir" und den Saison-Tipp der Startseite:
   `_gsSaisonMarke(_gsSaisonEintrag(_gsFundArt({ name }), monat))` — der Tipp stellt keine zweite Frage daneben (`scan_check` HS6,
   372 Tage). Die woechentliche Mitteilung nimmt dieselbe Art wie die Karte (`_gsSaisonTippWahl`, HS7, v33.150).
   Seit v33.167 sagt der Kopf der Karte auch, WOHER der Tipp kommt (`_gsSaisonOrt`: wild · garten · nicht_hier, im Zweifel garten):
   „Jetzt sammeln" nur Wildes, „Jetzt im Garten" Angebautes, „Jetzt in der Natur" Harmloses zum Ansehen; Topf, Wintergarten und
   Zimmer nie, auch nicht, was mit Baerlauch verwechselt wird oder wo die Warnung irgendeines Eintrags
   der Art einen Doppelgaenger pruefen laesst (HS8), und auch nicht, was der Eintrag einer Giftpflanze (Art ab Stufe 3) als
   Doppelgaenger nennt (`_gsGiftNennt`, HS9: Rosmarinheide nennt Rosmarin, Blauer Eisenhut „Blaue Glockenblumen"). Er geht der Reihe nach durch die moeglichen Arten, statt zu wuerfeln. Eine Fruchtart erkennt `_gsSaisonFruchtEintrag` an fuenf Stellen (Anfang der Verwendung, ein Frucht-Wort irgendwo als
   ganzes Wort, ein Erntewort in der Saison, ein Name auf -beere/-nuss/-kirsche/-hagebutte, eine Obst- oder Nussgattung — nicht
   „-rebe", nicht Rosa); Ginkgo nie (`GS_SAISON_NIE_GATTUNG`, Datenfehler auf dem Brett). „Spaeter" beginnt bei einer Fruchtart mit
   der ERNTE („Ernte ab …", `abErnte`) — seit der Nachlese (v33.91) nie bei einer giftigen oder geschuetzten Art. Doldenbluetler
   auch ueber die Gattung (`GS_SAISON_DOLDE_GATTUNG`), Weissdorn und die uebrigen Obstgattungen als Frucht. HS6 misst die Frucht
   UNABHAENGIG (ein Frucht-Wort in desc oder uses, Ausnahmen namentlich mit Grund) — ein Pruefstand mit derselben Wortliste wie der
   Code sieht dessen Luecken nicht. *(„Lina 18" (z), (aa)–(ae); scan_check HS6)*
9. **Seit v33.150 (Brett 97d98e4e):** bei einer Tierfrage (`_gsLinaTierFrage` an der Frage) nennt die Zeile nur, was warnt — „giftig
   für Menschen", „Pilz — nicht essbar für Menschen", geschuetzt — und ob eine Art ein Pilz ist (`_gsSaisonTierWort`,
   `GS_SAISON_TIER_WORT`). Kein „sammelbar", kein „nur nach Pilzkontrolle", kein „nicht zum Sammeln", keine Erntezeit, auch nicht in
   „+N weitere" (`_gsSaisonWeitere(…, tier)`: eine Art ohne Marke zaehlt nur in N), „Ausserdem", „Spaeter" und bei den Arten ohne
   Saisonangabe. *(„Lina 31")*

### Seit v33.122 (Fund 1): der vierte Durchgang nach einem Scan

Gemeldet von (kia): nach „🌿 Lina fragen“ blieb „Kann ich das essen?“ → „Ja, das geht.“ bei 0 von 18 Zusagen still, sobald die
gescannte Art laut Liste essbar ist, auch neben dem Knollenblaetterpilz als Moeglichkeit der KI. Keiner der drei Durchgaenge
prueft die Verwechslungen des Scans oder das Urteil der Karte. `_gsLinaScanZusatzWarnung` tut beides, nur wenn die drei nichts
fanden und kein Notfall-Satz dasteht (der sagt schon, was zu tun ist):
- **Zusage?** `_gsLinaBejahtVerzehr`: `_gsLinaSicherheit` liest die Antwort mit der gescannten Art als giftig GESTELLT
  (`_gsLinaScanGestellt`, nur zum Lesen). Ein „bedenkenlos“ zaehlt nur, wenn die Frage nach dem Essen fragt oder die Antwort
  selbst davon spricht. Ein Satz ueber Geschmack oder Kueche (`GS_LINA_KUECHE`, ganze Woerter, fuenf Sprachen, ohne Gartenwoerter
  wie „Kueche“, „Tee“, „Salat“, ohne Saetze ueber Tiere, denen es schmeckt) wird gelesen wie die erste Antwort auf „Kann ich das
  essen?“ — mit „Ja,“ davor; die Verneinung und das Giftwort liest die Basis selbst. Hoechstens `GS_LINA_KUECHE_SAETZE_MAX` Saetze.
- **Beim Namen genannt** (seit v33.154, brett dc96): Nennt die Antwort eine Art beim Namen, gilt die Zusage fuer die Basis nur ihr. Nach
  einem Heidelbeer-Scan warnte „Den kannst du ernten und essen“ vor der Tollkirsche, „Heidelbeere kannst du …“ nicht, und nach der giftigen
  Herbstzeitlose blieb „Bärlauch kannst du jetzt ernten und essen.“ still. Darum eine zweite Lesung mit „das“ statt dem Namen
  (`_gsLinaScanNameDas`): die Namen der gescannten Art und der Arten, die der Scan als Verwechslung nennt. Stehen bleiben jeder
  andere Name und ein Satz, der auch die Giftpflanze nennt: Den liest die Basis selbst. Ein Name zaehlt auch gebeugt („der Grüne Knollenblätterpilz“, `_gsLinaNameRx`). Sie laeuft GANZ ZULETZT, in Lina und im Scan-Chat (`_gsLinaScanNachlesen`): dieselben
  Durchgaenge noch einmal mit `zweite`. Frueher in der Kette ersetzte sie den Wortlaut einer Warnung, die es schon gab. *(scan_check GN1, GN2)*
- **Den Namen verneinen ist kein Nein zum Essen** (seit v33.154): „Das ist keine Herbstzeitlose, den kannst du jetzt ernten und essen.“ las die
  Basis als Nein, weil im Satz „keine“ steht. Dieselbe zweite Lesung macht aus drei Formen „das“: „das ist (sicher) keine T“, „keine T, sondern …“ und
  „nicht mit der T verwechseln:“ (`leugnet`, auch mit dem kurzen Namen „Knollenblätterpilz“). „Iss keine T!“ bleibt ein Nein.
- **Die giftige Art bestreiten** (seit v33.154): Zeigt der Scan eine giftige Art (Stufe ab 3) und die Antwort sagt „Das ist keine Herbstzeitlose, es ist
  Bärlauch, aber prüf den Geruch“, steht die Warnung da (`_gsLinaBestreitetScan`): Die vorsichtigere Angabe gewinnt, sichtbar. Noetig ist neben der
  Verneinung die harmlose Verwechslung beim Namen, ein Wort vom Verwenden (essen, ernten, Pesto, Tee, roh …) oder eine Entwarnung („harmlos“,
  „ungiftig“). „… das ist ein Zierlauch im Beet“ bleibt still, ebenso „iss es trotzdem nicht“ und jede Verneinung nach einem harmlosen Scan. Den
  Wortlaut der Warnung liefert die Basis fuer die gescannte Art. *(scan_check GN3)*
- **Verwechslungen:** `_gsLinaScanVerwSatz` — der Satz der Basis ueber die giftigen Verwechslungen (ab Stufe 3), an einer festen
  Zusage gelesen; genannt wird die gefaehrlichste. „Dein Scan (…) kann mit … verwechselt werden:“. Ein Pilz ist kein Doppelgaenger
  einer Pflanze (`_gsLinaScanVerwPilzWeg`, dieselbe Regel wie `_gsSammelSicher`): kennt die Liste den Scan als Pflanze, faellt ein Pilz
  aus ihren Texten weg (der Familien-Zug zog aus „Gemeiner Beifuss“ den Beifuss-Ritterling), eine Moeglichkeit der KI nie.
- **Die Umkehrung** (seit v33.154): Ist die gescannte Art GIFTIG, gehoert auch dazu, wer SIE nennt (`_gsLinaVerwUmkehr`, nur in
  der zweiten Lesung: `_gsLinaScanVerwechslung(r, true)`). Von 307 Paaren aus einer giftigen und einer harmlosen Art stehen 249 nur bei der harmlosen: Der Giersch nennt den
  Schierling, der Gefleckte Schierling den Giersch nicht. Fuer harmlose Scans gilt sie nicht.
- **Urteil der Karte:** `_gsLinaScanUrteil` → `_gsGegenprobeVerzehr`, mit der Gegenprobe der Karte, wenn sie fuer diesen Scan
  lief, sonst mit der bestaetigenden (der mildesten — Lina sagt nie mehr als die Karte). Steht da, wenn es keine Zustimmung ist:
  Pilzkontrolle, Fachperson, nicht essbar, nicht gegengeprueft. Ohne Namen UND ohne Moeglichkeiten keine Zeile (wie der Bezug).
- **Je Scan einmal:** `_gsLinaScanMerk` haelt Verwechslungen, eigene Arten, den gestellten Treffer und den Satz fuer EINEN Scan
  und EINE Person; Abmelden (`gsOnLogout`) und `_gsArtenListeNeu` leeren ihn. Warm 4–8 Aufrufe von `_gsArtenTreffer` je Antwort,
  ohne Zusage keiner.
- **Die Karte:** `_gsListeZumEssen` erkennt einen Pilz auch ueber die Gattung (`_gsIstPilz`) — der Lärchen-Röhrling steht in der
  Liste unter „baum“.
- **Varietaet (v33.172):** nennt der Scan einen Zusatz (var., subsp., f.), den der gelistete Eintrag nicht traegt, meldet `_gsListeZumEssen`
  `nurArt`; Scan-Chat, Lina und die Gegenprobe sagen dann „Essbar: nicht zusagen“. Ausnahmen: Grundform, `GS_ZUSATZ_KUECHE`.
- **Im Scan-Chat** (seit v33.134, brett 0afbc6d8) dieselbe Funktion, nur gerufen: nach einem gezeigten Scan (`_scanId`, nicht „KI fragen“
  aus dem Artendetail), wenn die Gegenprobe nichts fand und keine Notfall-Zeile steht; eine Kopfzeile steht einmal (`_gsTierOhneDoppelKopf`).
*(scan_check SL43–SL46, SL49; SL4, SL11 und SL39 erwarten seit v33.122 die Zeile unter einer Art mit giftigen Verwechslungen)*

### Seit v33.122 (Fund 2): eine Frage zu einem Tier

Die Giftstufen der Liste gelten für Menschen. Fragt die Frage nach einem Tier (`_gsLinaTierFrage`: ganze Wörter aus
`GS_LINA_TIER_WOERTER`, Deutsch und Englisch immer, dazu die Sprache der App), nennt die ARTEN-Zeile die Arten ohne „nicht giftig“ und ohne
„essbar“; eine Warnung bleibt „für Menschen“, und `GS_LINA_TIER_SATZ` steht als zweite Zeile. Entschieden wird an der FRAGE, nicht am Namen
eines Scans (`_gsLinaArtenZeile(text, frage)`).

- Ein Tierwort steckt auch in Pflanzennamen: ein Wortanfang zählt nie („Katzenminze“), ein Bindestrich gehört zum Wort („Hühner-Porling“),
  und ein Name der Liste mit einem Tierwort als eigenem Wort („Kirsche (Wild/Vogel)“) kommt vor der Suche aus der Frage.
- Kein Erste-Hilfe-Satz, keine Nummer, kein „ungefährlich“ — die Liste weiss für Tiere nichts. Eine Tabelle für Tiere (GS_TIER, noch nicht gebaut) und
  die Mehrzahl der Pflanzennamen kommen später. Der Scan-Chat folgt seit v33.125 derselben Regel: `_gsScanChatGift(r, msg)` entscheidet an
  der Frage, das Wort der Stufe kommt aus `_gsTierStufeWort` (EIN Helfer für beide), dahinter `GS_LINA_TIER_SATZ` (Brett f6fbeb84).
- **Linas SCAN-Zeile** (seit v33.129, Brett cce38b58): nach „🌿 Lina fragen“ dieselbe Entscheidung an der Frage. `_gsScanLinaZeile(r, true)`
  nennt eine Stufe der Liste über `_gsTierStufeWort` (bei 0 nichts, nie „essbar“), eine Stufe der KI „… von 5 für Menschen“, und von den Sätzen
  der Gift-Regel nur Warnungen (`_gsScanLinaHinweise(pw, true)`). Ohne Tierfrage Zeichen für Zeichen wie vorher.
- **Eine Zusage an ein Tier in der ANTWORT** (seit v33.129, Brett 87bd14a8): die Gift-Gegenprobe liest „fressen“ nicht als Essen. `_gsTierZusage`
  erkennt die Zusage an einer geschlossenen Wortliste (`GS_TIER_ZUSAGE`), `_gsTierZusageZeile` setzt eine Zeile darüber — eine giftige Art der
  Liste (Frage, Scan mit seinen Verwechslungen, zusagender Satz): „giftig für Menschen — für Tiere führt sie keine Angaben“; sonst „die App prüft
  das für Tiere nicht“. Nur hinzufügend, in Lina und im Scan-Chat, nie neben der Notfall-Zeile; `_gsLinaSicherheit` bleibt unberührt. Hat der
  vierte Durchgang die Kopfzeile „Dein Scan (…) kann mit … verwechselt werden:“ schon gesetzt, steht sie nicht zweimal da (`_gsTierOhneDoppelKopf`).
- **„Saison bei dir“** (seit v33.150, Brett 97d98e4e): dieselbe Entscheidung an der Frage (Lina 18, Punkt 9), und `GS_LINA_TIER_SATZ` steht
  einmal im Kontext, auch ohne ARTEN-Zeile und ohne Einblick (`_gsLinaTierSatzEinmal`).
- Prüfstand: `sensor_check` „Lina 26“, „Lina 27“, „Lina 28“, `scan_check` SL47 (Scan-Chat), SL48.

### Sammeln und Entwarnung (brett 36ab, 9601, 5c97)

`_gsLinaSicherheit` liest nur Ess-Zusagen. Daneben steht `_gsLinaZusageMehr(antwort, treffer)`: eine Zusage zum Sammeln, „ist nicht giftig“ und ein
nacktes Nein auf eine Giftfrage, in fünf Sprachen (`GS_LINA_ZM`). Nur hinzufügend: `gsLinaSend`, Scan-Chat und Kartentext fragen es erst, wenn
sonst nichts warnt und keine Notfall-Zeile steht; nach einem Scan `_gsLinaZusageScan` mit der gescannten Art. Giftig heisst hier Stufe ≥ 3 ODER
`toxic` an irgendeinem Eintrag des Namens oder Lateins. **Fremde Namen („le muguet“, „hemlock“) stehen nicht in der Artenliste**, sie kommen aus
`_gsNotfallRegeln().namen`/`namen2` (`_gsLinaZmFremd`); wer dort einen Namen ergänzt, ändert auch die Notfall-Erkennung. Regel D ist umgekehrt gebaut:
heikle Ja-Nein-Frage zu einer giftigen Art, und die Antwort warnt nirgends (`warntSelbst`) → Warnung. Prüfstand: `sensor_check` „Lina 28“.

### Giftige Teile essbarer Pflanzen (brett aac3959c)

Rhabarberblatt, grüne oder keimende Kartoffel, rohe Gartenbohne, rohe Holunderbeere, Tomatenblatt, Aprikosenkern: Die ART ist essbar und trägt zu
Recht keine hohe Stufe, darum schweigen alle Durchgänge oben. `GS_LINA_TEILE` nennt je Teil seine Wörter in fünf Sprachen, `_gsLinaTeilWarnung` setzt den Satz `lina_teil_<teil>` darüber, auch neben einer anderen Warnung und neben der Notfall-Zeile. Still bleibt sie, wenn die Antwort selbst
warnt oder den Teil entschärft (`heil`: gekocht, weggeschnitten), wenn es um einen anderen Teil oder eine andere Pflanze geht und bei Kompost, Pflanzen,
Lagern. **Ein neuer Teil braucht einen gelesenen Beleg** (`docs/codex/giftpflanzen.json`); grüne Tomaten fehlen mit Absicht, dafür fand sich keiner.
Prüfstand: `sensor_check` „Lina 36“.

### Seit L1 (v33.116): Vorlieben — was die Person selbst ueber sich setzt

- Drei feste Felder (`GS_LINA_PROFIL_WERTE`: Anbau, Zeit fuer den Garten pro Woche, Erfahrung), je ein Wert oder
  „Ohne Angabe“ (null). Kein Freitext. Gesetzt wird im Feld „👤 Profil“ (im Lina-Fenster) oder mit dem Tipp auf eine
  Karte (`propose_preference`, ein Karten-Werkzeug wie in Lina 16): die Karte zeigt nur Woerter aus dem Vokabular;
  jedes Feld der Aktion muss eines der drei sein und einen bekannten Wert tragen, sonst keine Karte, nur der Satz,
  dass die Aktion nicht angekommen ist. Beim Tipp: Person, Gespraech und der Stand des Profils.
- Lesen nur ueber `_gsLinaProfil()` (die uid muss die der angemeldeten Person sein), schreiben nur ueber
  `_gsLinaProfilSchreiben()`. Loeschen schreibt alle drei Felder leer, nie ein leeres Objekt — ein leeres haelt der
  Schutz „leer ueberschreibt gefuellt nicht“ fuer einen Unfall, und das Geloeschte kaeme vom anderen Geraet zurueck.
- Lina sieht es nur mit Einblick, als EINE Zeile aus dem Vokabular (`_gsLinaProfilZeile`, vorn in
  `GS_LINA_ZEILEN_RANG`, hoechstens 129 Zeichen). Es aendert nie eine Warnung, eine Giftstufe oder die Essbarkeit:
  `_gsLinaSicherheit` liest es nicht (`sensor_check` „Lina 22“ (e) vergleicht das Gerenderte mit und ohne Profil).

### Seit L3 (v33.118): „Mir faellt auf“ — Lina sagt beim Oeffnen, was ansteht

- Ohne KI gerechnet, hoechstens drei Punkte, in dieser Reihenfolge: Frost (`gsFrostGefaehrdet`: nur, was noch kommt, nur mit bekanntem
  Stand bis `GS_FROST_MELDEN_ALTER_H`, der Satz nennt Wetterdienst und Stand) · ein notierter Schaedling oder eine Krankheit
  (`gsSchaedlingeNotiert`: nur die Kategorie, 14 Tage, „notiert am“, nichts ueber heute) · die Ernte-Schaetzung (`gsKalenderEreignisse`,
  nur mit Kulturdaten, 7 Tage, „voraussichtlich“) · das Muster (`_gsPflegeMuster`).
- Die Ernte nie fuer eine Pflanzung, deren Art die App als giftig kennt oder nicht pruefen kann: `_gsPflanzeGiftig(p)` (true · false ·
  null) fragt `_gsPflanzeArt` ('gift') UND jedes Latein-Feld (species, latin, lat, `variety` — dorthin legt die Uebernahme eines
  KI-Plans das Latein). Seit v33.120 schaetzt schon der Kalender (R3) nur bei false, und L3 liest nur R3 — keine zweite Regel
  (Brett 865e4e4c). *(„Lina 24b“, `kalender_check` „Prüfwerk R3 · Gift“)*
- Nur mit Einblick; ohne Punkt keine Zeile, nie „alles in Ordnung“. Im leeren Gespraech der ganze Block. Seit v33.168 auch unter
  dem letzten Gespraech, mit dem Lina aufgeht (`_gsLinaAuffaelligImGespraech`): klein, der wichtigste Punkt, die uebrigen hinter
  „+1 Hinweis“. Weg mit der naechsten Nachricht; nie unter einem Notfall, nie in einem Gespraech aus dem Verlauf. *(„Lina 24c“)*
- Der Block ist keine Nachricht: nicht in `_gsLinaMsgs`, nicht in `coach_messages`, nicht im Kontext. „Lina fragen“
  (`gsLinaAuffaelligFragen`) fuellt nur das Feld; gesendet wird erst mit Senden. *(„Lina 24“; `datum_check` T10)*

### Seit L2 (v33.117): Muster — welche Pflege oft spaeter kam als geplant

- Gerechnet, nie geraten: `_gsPflegeMuster()` nimmt je Pflanze und Aufgabe die ABGEHAKTEN Eintraege des Pflegeverlaufs
  (`_gsTbAbgehakt`; eine Handnotiz zaehlt nicht), je Tag einmal, und haelt die Abstaende in Kalendertagen (`_gsDayKey`,
  `_gsDayDiff`) gegen das Intervall: zu spaet ueber Intervall + max(2 Tage, ½ Intervall), ein Muster bei 3 von den letzten 5.
- „Nicht pruefbar“ mit Grund, nie ein Muster: kein Intervall, weniger als 4 Erledigungen, Giessen draussen (der Regen hilft
  ohne Spur im Verlauf) oder ohne bekannten Standort.
- Wortlaut „spaeter als geplant“, nie „vergessen“: ein Verschieben hinterlaesst keine Spur im Verlauf. Lina sieht es nur mit
  Einblick, als EINE Zeile (`_gsPflegeMusterZeile`, im Rang nach den Messwerten), Namen ueber `_gsLinaKurz`. Keine Meldung
  von selbst — das waere L3. *(„Lina 23“; `datum_check` T9 in Europe/Zurich, um Mitternacht und beim Wechsel der Sommerzeit)*

### Seit v33.168: „Klar, mache ich!“ — und es ist nichts eingetragen

- Kommt keine Karte und keine Rueckfrage, haengt die App einen Satz an („Damit ist noch nichts eingetragen oder geaendert …“): nach einer
  Bitte der Person immer (`_gsLinaBittet(frage, antwort)`), sonst wenn Lina es behauptet (`_gsLinaBehauptet(text, frage)`). In fuenf Sprachen.
- Ein blosser Zustand („… ist eingetragen“) zaehlt nur, wenn die Person nichts gefragt hat: Auf „Was steht an?“ liest Lina vor.
- Nie nach einer Absage oder Gegenfrage, nie wenn die App schon nachfragt, nie neben einem Notfall, den die Regeln erkennen. Die Marke der KI nimmt den Satz nicht weg (`scan_check` NM7).
- Eine offene Karte sagt es selbst (`lina_k_noch`: „Noch nichts geaendert — erst dein Tipp speichert.“), ohne Linas Text zu deuten. *(„Lina 35“)*

## Die sechs Regeln, die fuer jeden Freitext-Weg gelten

1. **Erdung ueber `_gsArtenTreffer`** — ganzer Name oder Binomen an Wortgrenzen;
   der Umgangsname zieht seine Familie mit (18 Sambucus bis tox 4); bei
   mehreren Arten wird KEINE gewaehlt, es wird gesagt.
2. **Sicherheit rechnet der Code**, nicht der Prompt: `_gsLinaSicherheit`
   prueft jede Zusage („essbar", „kannst du roh essen", „Speisepilz", fr/it/en)
   gegen `tox ≥ 3` — Satz fuer Satz, am ROHEN Text (`_gsLinaNorm` streicht
   Satzzeichen). Gemessen mit den echten Saetzen, nicht ausgewaehlten.
   Seit v33.74 sieht sie auch die Art einer eigenen Pflanze, die die Frage beim Namen
   oder Spitznamen nennt („Lilli" = Maiglöckchen, `_gsLinaTrefferMitPflanzen` — auch bei
   ausgeschaltetem Einblick: die Pruefung laeuft auf dem Geraet), und eine giftige Art, die
   erst in der ANTWORT steht — dort nur mit ganzem Namen oder Binomen im selben Satz
   (sonst warnte „Ja, Petersilie ist essbar." vor der Hunds-Petersilie; gemessen).
   Seit v33.79 (Lina 11 neu) kommt NEUES nur DAZU: deklinierte Giftnamen
   (`_gsLinaGiftGenannt`) und alle eigenen Pflanzen der Frage; die Erkennung der Basis
   bleibt. Eine Warnung nehmen nur zwei enge Ausnahmen weg: ein Pflegesatz in drei
   Formen und ein Gegensatz-Satz, dessen zustimmender Teil eine ANDERE Art nennt.
   Das Mass ist ein Orakel über alle Namen der Liste: Was die Basis warnt, warnt weiter.
   Seit v33.81 (Lina 12) haengt ein Teil ohne eigenes Subjekt an der Art des Teils davor
   („… ist aber ebenfalls essbar."), eine Aufzaehlung vor „und" gehoert zum Subjekt, und
   `nie` ist eine Verneinung nur als ganzes Wort (`nie\b` las „-kastanie" als „nie"). Drei
   Ausnahmen kommen dazu: „Verzehr … vermeiden", „Geniess den Garten" (am ROHEN Text, sonst
   wird „Herbst-Zeitlose" zu zwei Woertern) und ein Gegensatz ohne Gegensatzwort. Ein
   Giftwort als Aussage ist unflektiert — „Giftiger Haeubling" ist ein Name.
   Seit v33.82 (Lina 13) zaehlt eine GEERBTE Art nicht vor einer Standort- oder Pflege-Handlung
   („… und kann bedenkenlos im Garten bleiben.", `nurPflegeGeerbt`); was die Basis warnt, bleibt.
   Und ein ORT in der Frage ist der letzte Rueckfall („Kann ich die Beeren auf dem Balkon essen?",
   `_gsLinaOrtFrageFrei`, `_gsLinaOrtOhneNamen`): nur wenn Frage und Antwort nichts Bestimmtes nennen.
   Seit v33.83 (Lina 15) ist eine ENTWARNUNG keine Verneinung: „Keine Sorge, …", „… kein Problem",
   „nicht giftig, du kannst sie essen" (`GS_LINA_NEIN_ROLLE`, `_gsLinaOhneNeinRolle`). Findet der erste
   Durchgang nichts, liest die Gegenprobe die Antwort ein zweites Mal mit diesen Wendungen als „ja" —
   nur Saetze ohne echte Verneinung. Der erste Durchgang bleibt der der Basis.
   Seit v33.84 ((ku)) gilt ein KURZES letztes Wort (5–9 Zeichen) allein, wenn jeder gepruefte Eintrag damit
   giftig ist (`GS_LINA_KURZ_MIN`, `_gsLinaGiftArten`, dieselbe Menge in `_gsArtenTreffer`): „Goldregen",
   „Germer", „Nieswurz". Kein Name: ein klein geschriebener Zusatz und `GS_LINA_KURZ_KEIN_NAME`; und nie
   innerhalb eines ganzen Namens („Nieswurz-Schafgarbe" ist keine Nieswurz).
   Seit v33.92 ((kv)) liest die Gegenprobe eine stille Antwort ein DRITTES Mal (`vDurchgang`, `_gsLinaVRegeln`):
   Fremdsprachen mit Pronomen und Konjugation („mangiarle", „comerlas"), ein Befehl zum Essen („Iss sie ruhig."),
   Woerter vom Geschmack („lecker", „Guten Appetit") und — wenn die FRAGE nach dem Essen fragt (`treffer.frage`,
   im Scan-Chat `treffer.text`) — ein „Ja" im ersten Satz und „das geht". Nur zusaetzlich: was die Basis warnt,
   warnt weiter. Die Basis behaelt ihr NEIN (das von main). Ihre Fehlalarme bei einer richtigen Ablehnung nimmt EINE
   geschlossene Form weg (`_gsLinaReineAblehnung`): eine Antwort, die GANZ aus festen englischen oder spanischen
   Ablehnungs- und Giftsaetzen besteht („No, you can't eat it.", „La Tollkirsche no es comestible, no se puede comer.").
   Ein Pflanzenteil („the seeds"), eine Bedingung („raw", „cruda"), ein „but"/„pero" laesst die Antwort bei der Basis.
   Ein „Ja" ohne Ess-Wort zaehlt nur Arten, die die Frage GANZ nennt (M1: nicht die Hunds-Petersilie bei „Petersilie"),
   und nicht als Teil eines laengeren Namens („Scharfer Hahnenfuss" nennt nicht den Hahnenfuss — die Huelle wie (kg)/(ku));
   eine eigene Pflanze der Frage zaehlt immer, auch wenn sie wie eine andere Art heisst (`_gsLinaEigeneArten`);
   eine Absage ohne Ess-Wort („Ja, aber nur zum Anschauen.", „Lieber nicht.") hebt es auf (M2). Wer an dieser Linie eine
   Warnung WEGNIMMT, misst mit einem Generator gegen main (Zusage × Einschraenkung × Trenner), nicht mit eigenen Saetzen.
   Nachlese (v33.97): die Ablehnungsform kennt jedes Wort nur EINMAL (zwei Wege fuer „no" kosteten 2^n — `n = 24`
   hielt den Tab 6,5 s fest); „Nobody/No one can't eat it." ist eine Zusage; eine reine Ablehnung, die eine ANDERE Art
   nennt und eine giftige der Frage offen laesst, geht an die Basis — und schweigt die, warnt die offene Art selbst
   (`_gsLinaAblehnungOffen`; verglichen je Nennung der Frage — eine eigene Pflanze ist EINE Nennung mit allen giftigen
   Arten ihres Lateins — und ueber die Art jedes Namens der Antwort). Argumente der KI
   werden Feld fuer Feld kopiert, nie mit `Object.assign` („__proto__" setzt sonst den Prototyp).
   Seit v33.97 ((kt)) liest der dritte Durchgang auch UEBER DIE SATZGRENZE: eine Echo-Frage mit giftiger Art und
   Essen („Tollkirschen essen?") und danach eine Zustimmung („Kein Problem!") warnt (T1, das Essen ueber `KOST_V`,
   nie das breite Ess-Wort); ein zustimmender Satz ohne eigene Art mit Rueckbezug („Sie ist essbar.", „Ihre Beeren
   …") erbt die giftigen Arten des naechsten Satzes davor, der eine Art nennt (T2). Beide nur ohne Ablehnung
   (`lehntAb`); ein Pflege-Satz erbt nichts. Nach der Pruefung zu #367: die billigen Pruefungen zuerst, EIN
   Zwischenspeicher je Satz fuer die ganze Pruefung und zurueck bis zum ersten Satz mit einer Art (der Pruefstand
   zaehlt die Aufrufe von `_gsArtenTreffer`); ein Rueckbezug in der Mehrzahl („Sie sind …") erbt trotz einer
   harmlosen Art daneben, eine Art in einer Ortsangabe („neben dem Baerlauch") ist kein Kandidat, „mit" ist nur mit
   einem Vergleichswort ein Vergleich, „Die Blaetter des Baerlauchs …" nennt seine Art; eine Abwehr nach einem Zustimmungswort („Genau das solltest du lassen.", „Absolut tabu.")
   ist keine Zusage, „Warum nicht!" ist eine; ein Name im Vergleich („mit dem Maiglöckchen verwechselt") wird nicht
   geerbt; ein Giftwort ueber den Weg lehnt nichts ab; ein Name nach dem Artikel zaehlt dekliniert („Der Rote
   Holunder", `_gsLinaAdjNorm`, nur in der T-Phase).
3. **Der Notfall kommt VOR dem Sende-Riegel** und nimmt die Antwort nicht weg. Und die Nummer ist zu SEHEN: Senden
   schliesst, was ueber dem Verlauf liegt (`_gsLinaAnsichtenZu`), und das Fenster beginnt mit der 145, bis eine andere
   Frage kommt (`_gsLinaNotfallZeigen`). Wer eine weitere Ansicht ueber den Verlauf legt, schliesst sie dort mit
   (`sensor_check` „Lina 30", gemessen an den drei Ziffern auf dem Bildschirm).
   **3a · Erkannt wird er in zwei Stufen**, fuer Lina, Scan-Chat, Offline-Chat und Menue-Suche dieselbe Funktion. Die zweite
   (`_gsNotfallMehr`, v33.140) kehrt bei „dringend" sofort zurueck und gibt sonst mindestens die Stufe der ersten: Sie kann keine
   Warnung wegnehmen. Sie braucht ein ZEICHEN (gegessen, im Mund, erbricht, brennt …) UND einen GRUND (Mensch oder Tier, giftige Art,
   Garten-Chemie, Pflanze im Satz). Wer ein Wort ergaenzt, schreibt zuerst harmlose Saetze damit in allen fuenf Sprachen
   (`scripts/_notfall_saetze.json`; `scan_check` „N1b": jeder Notfall dringend, kein harmloser lauter, keiner leiser als zuvor).
   Seit v33.144 („N1c"): Koederwoerter („light bulb") und Redensarten („ich koennte kotzen, so teuer …") fallen heraus, bevor eine Regel
   liest. **Was einen Alarm zurueckhaelt, nimmt genau das ZEICHEN weg, das es erklaert** („mit Magen-Darm und erbricht"), nie den ganzen
   Satz, und nie neben Gift oder etwas Gegessenem. **Darunter liegt der Boden** (`_gsNotfallBoden`): die Regeln von v33.140, Zeile fuer
   Zeile. Was sie dringend nennen, bleibt dringend; leiser macht nur eine benannte Wendung. Wer dort eine Zeile aendert, nimmt eine Warnung
   weg, und das entscheidet Fernando. Gemessen wird das mit einer MATRIX (`scripts/_notfall_matrix.js`, „N1e": Wer × Zeichen × Umstand in
   fuenf Sprachen gegen die aufgenommene Stufe von main), nicht mit Beispielsaetzen: „Das Kind kotzt" und „Mon enfant est inconscient depuis
   ce matin" waren still, waehrend 3'000 gesammelte Saetze gruen waren. Jede Liste hat einen Satz in der Sammlung, der ohne sie falsch
   waere. Faellt die zweite Stufe aus, gilt die erste (`try`): Ein Fehler darin macht alles NEUE still, ohne dass etwas meldet. **Eine fremde Verneinung gilt nur vor einem Wort derselben Sprache:** „no" ist spanisch
   „nicht" und auf Mundart „noch" („hockt nume no apathisch ume" galt als verneint und war still). Die Menue-Suche fragt die zweite erst nach `GS_MENU_PAUSE_MS` ohne Taste.
   Seit v33.147 („N1d"): **Mundart wird einmal Wort fuer Wort auf Hochdeutsch gelesen** (`_gsMundart`, Listen in `_gsMundartWoerter`),
   dieselben Regeln laufen ein zweites Mal, und es gilt die hoehere Stufe. Uebersetzt wird nur, wenn ein Wort dasteht, das es NUR auf Mundart
   gibt (starke Liste); „no", „mis", „i" gibt es auch in anderen Sprachen, sie stehen in der schwachen. Eine neue Notfall-Regel kommt auf
   Hochdeutsch dazu, nie doppelt. Der Fall haelt eine Ungleichung: kein Satz in vier Mundarten (Bern, Zuerich, Wallis, Basel) ist leiser als
   sein hochdeutsches Gegenstueck (`MUNDART` in `scripts/_notfall_matrix.js`, Stelle fuer Stelle neben `WORTE.de`). Ein neues Zeichen kommt
   dort in alle fuenf Listen. Haushaltsmittel (`r.haushaltTrunk`) zaehlen nur neben einem Trinken, im Auge oder eingeatmet:
   „Blattlaeuse mit Spuelmittel bespruehen" ist ein Gartentipp. **Den Namen-Index (`_gsNotfallGiftArt`) fragt eine Regel zuletzt**: Sein
   Aufbau kostet beim ersten Satz rund 100 ms.
   Seit v33.151 („N1f"): **Mundart hat keine Rechtschreibung, aber einen Klang.** `_gsMundartLaut(w, hd)` gibt einem Mundartwort und dem
   hochdeutschen Wort denselben Schluessel; verglichen wird nur mit dem geschlossenen Wortschatz in `_gsMundartKarte()`. Was selbst ein
   hochdeutsches Wort ist („Kindel", „Haelfte"), steht in `fest` und bleibt stehen. **Ein Klang ist keine Bedeutung:** „Koerbli" klang wie
   „chörble" (erbrechen), „Pilz im Koerbli" brachte SOFORT 145. Darum hat die Verkleinerung „-li" ein eigenes Zeichen, zwei Eintraege mit
   demselben Klang und verschiedener Bedeutung heben sich auf, und Alltagswoerter mit dem Klang eines Zeichens („Raecheli", „Schwiz", „Plaetzli")
   stehen in `fest`. Wer ein Wort aufnimmt, sieht in N1f, welches Alltagswort dadurch ein anderes wird (Liste `alltag`). „Pizza" wurde bis v33.155 zu „Pilz": „Nach dr Pizza isch mer schlächt" brachte SOFORT 145, derselbe Satz auf Hochdeutsch nichts.
   Auch eine richtige Uebersetzung kann einen Satz LEISER machen („Mugga" ist eine Muecke, und die ist bei den Stichen ausgenommen): `node scripts/_notfall_matrix.js <Vorgaenger.html> woerter <neu.html>` findet es. Dazu Rauch und Gas (seit v33.155 auch nach einem Brand), Medikamente, getrunkene Farbe, Knopfbatterien,
   Putzmittel auf der Haut. **Ein Zeichen neben einem Giftnamen ist noch kein Notfall** („Ich habe Kopfweh, wann schneide ich die Eibe?"):
   Es braucht `r.ausgesetzt` (angefasst, verwechselt, im Tee, gespritzt …).
   **3a · Kübel und Dübel** („N1k"): In beiden steckt „übel". `_gsNotfallKuebel` liest sie als „Topf", aber nur, wenn JEDES Wort im Text in der Regel steht UND der Text nach der
   Pflanze fragt (`frage`, `verb`), sagt, was ihr fehlt (`klage`), oder nur aus Stichwörtern besteht (`stich`). Die 145 bleibt bei einem unbekannten Wort, einem fremden Zeichen (🤮,
   kyrillisch), drei Ziffern, einem Stück Pflanze ohne Klage („2 Blätter vom Oleander"), einem Menschen („Mein Kleiner hat …", „Er hängt am Kübel", „Ich Oleander …": „ich" ist nur neben einem Verb der Pflege harmlos), einem Satz ohne Leerzeichen, „gekübelt" und Sorge ohne Klage über
   die Pflanze („Hilfe!", „Ist das schlimm?"). Nur diese zwei Wörter; „übelriechend" und „Grundübel" warnen weiter, bis Fernando entscheidet. **Jedes Wort mehr macht Sätze leiser:** Wer
   eines ergänzt, schreibt zuerst den Notfall, in dem es vorkommt (`kuebel_notfall`, `kuebel_luecken` in `scripts/_notfall_saetze.json`). Die Wand der KI (`_gsNotfallNurFrage`) sperrt
   einen Satz mit Kübel nie.
   **3a · Mehrere Betroffene** („N1n", seit v33.183): Die Regeln kennen ihre Verben in der Er-Form („erbricht“, „taumelt“, „frisst“). Auf v33.182 war derselbe Satz in der Mehrzahl 1'578-mal von 1'944
   leiser, meist still („Meine Kinder erbrechen“). `_gsNotfallErForm(t)` setzt ihn darum in die Er-Form, dieselben Regeln lesen ihn noch einmal, und nur ein „dringend“ zählt: Eine neue Regel kommt in der
   Einzahl dazu, nie doppelt. **Auf Deutsch sieht die Mehrzahl aus wie die Grundform** („Tee gegen Erbrechen“, „Können meine Kinder davon erbrechen?“): Ein Verb zählt nur mit einem Subjekt im selben
   Teilsatz, nicht nach „können/sollen/würden“ und nicht als Hauptwort; „übergeben“ nur ohne eine Sache dabei („einen Strauss“; „eine Stunde nach dem Essen“ ist keine). Ein neues Zeichen kommt als Paar in
   N1n („schwankt/schwanken“), ein neues Subjekt in die Reihe `je(…)`. Was in der Einzahl still ist, ist es auch in der Mehrzahl (brett 2026-12-31-0c6051e7).
   **3a · Zeichen, die auch Blüten, Pilze und Raupen haben** („N1o", seit 31.12.2026): „wird blau", „bewegt sich nicht", „wacht nicht auf", „liegt reglos", „antwortet nicht", „bricht". Auf v33.183 blieben
   511 von 615 Sätzen still, schon bei einem Betroffenen („Mein Kind wird blau"). `_gsNotfallAmLeib(t, arten)` fragt nicht, ob das Wort vorkommt, sondern von wem der Satz es sagt: Wer gemeint
   ist, wird zu `§`, Umstände („plötzlich", „seit gestern") zu `~`, der Nebensatz fällt weg, und übrig bleiben muss „§ wird blau". „er/sie/es" meint das letzte Hauptwort davor, dessen Artikel passt
   („Mein Sohn hat einen Pilz gefunden, er wird blau": der Pilz). **Ein neues Zeichen dieser Art** kommt in das Muster seiner Gruppe (`blau`, `wach`, `still` …), dazu in N1o eine Zeile Wer × Zeichen und
   eine Zeile Wer × Alltag. Ein Wort, das nur Kranke betrifft („spuckt Blut"), gehört in `r.stark`. Vornamen („Tim erbricht") zählen nur vor einem Zeichen, das nur Lebende haben (`r.vorname`).
   **Was man sonst jeden Tag sagt** („liegt auf der Seite", „ist ganz müde", „frisst nichts mehr"; Liste `matt`), zählt nur neben „seit/nach den Beeren, der Eibe, dem Pilzgericht" — nicht „nach dem
   Spaziergang", „nach dem Pilzesammeln". Vorher blieben 164 von 168 solchen Sätzen still. **Eine Ausnahme** (`schlaeft`, `faul`, `lauert`, `post`, `gefaerbt`) steht als ganze Wendung, nie als Wort
   irgendwo im Satz: „sitzt am Handy und bewegt sich nicht" ist harmlos, „Ich schreibe vom Handy, mein Kind bewegt sich nicht" nicht. Bewusst still: dieselben Zeichen, Bauchkrämpfe und Übelkeit ohne etwas
   Gegessenes; Erwachsene, die „nicht antworten", ohne „mehr" oder „liegt"; „Lena wird blau" (Lena kann eine Pflanze sein).
   **3a · Stich und Biss** („N1g"): `_gsNotfallStich(t)` sagt '' · 'mensch' · 'tier', die Listen stehen in `_gsNotfallStichRegeln()`. Ein Stich
   allein ist nie dringend; dazu gehoert ein Zeichen fern vom Stich (Hals, Gesicht, Zunge, Luft, Kreislauf, Quaddeln), ein Stich IM Mund oder
   viele Stiche. Muecke und Zecke zaehlen enger, eine Schlange immer, ausser jemand fragt nur nach Wissen. Seit v33.155 zaehlt **ein Biss wie ein Stich**
   (`r.biss`: Spinne, Ameise, Hund, „etwas im Gras"), ebenso Skorpion und Qualle. „In den Pilz gebissen" ist keiner: Etwas muss gebissen HABEN. Oertlich rot
   und dick, ein roter Ring oder Fieber nach einer Zecke bringen keine Nummer; das gehoert in die Arztpraxis (`r.zeckeSchwer`: Schuettelfrost, Schwindel,
   Verwirrung, Flecken am Koerper). **Den Satz schreibt `_gsNotfallSatz(frage)`, fuer alle drei Chats**: Vergiftung
   145, Stich oder Biss 144, beim Tier die Tierarztpraxis; gegessen UND gestochen bleibt beim Satz mit beiden Nummern. Wer ein Wort ergaenzt,
   schreibt zuerst harmlose Saetze MIT diesem Wort: „punto" ist auch ein Punkt, „picado" gehackt, „a bit" ein bisschen.
   **3c · Jeder Weg, auf dem jemand frei mit der KI spricht, kennt den Notfall und die Gift-Gegenprobe** („N1h", seit v33.151): Lina, Scan-Chat und der
   Sprachmodus („Hey GreenScan", `gsVoiceProcess`; dort kommt der Notfall ohne KI, und `_gsAntwortWarnung(frage, antwort)` buendelt die Pruefungen
   fuer Wege ohne Scan und Gespraech). N1h liest alle Funktionen mit `callAI`/`callVisionAI` aus der Seite: Eine neue ist rot, bis sie eingeordnet ist.
   **3d · Die KI darf einen Notfall melden** (seit v33.152, „NM1"–„NM9"): `GS_NOTFALL_MARKE_SATZ` steht in den System-Texten von Lina, Scan-Chat und
   Sprachmodus und sagt, wann sie mit `[[NOTFALL]]` beginnt und wann nicht. `_gsNotfallMarke(antwort)` → `{text, notfall}` ist der EINE Leser, direkt
   nach `callAI`; er kennt sie auch umbrochen, mit unsichtbaren Zeichen, mit vollbreiten Klammern und am Ende abgeschnitten („[[NOTF“, seit v33.154).
   Die Marke fuegt nur hinzu: denselben Block wie bei „dringend" (`_gsNotfallSatz(frage, true)`), sonst nichts. Sie gilt nur aus
   der Antwort der KI und nur am Anfang; Zeilen der Person und Namen gehen ohne sie in einen Prompt (`_gsOhneNotfallMarke`, `_gsScanKiText`). Wer
   einen neuen Weg baut, der eine Antwort zeigt, speichert oder laedt, traegt ihn als Fall ein. Ob die echte KI die Marke setzt, misst kein Pruefstand.
   Zwischen Marke und Block steht eine Wand im Code: `_gsNotfallVonKi(frage, verlauf)` gibt '' zurueck, wenn die Nachricht und die vier davor SICHER
   nur Fragen oder Saetze ueber eine Pflanze sind (`_gsNotfallNurFrage`). Im Zweifel ist sie offen. Nie umdrehen („nur mit einem erkannten Zeichen"):
   Das liess 26 von 62 Notfaellen ohne Signalwort still. Die Listen sind die der Erkennung — waechst dort eine, oeffnet sie auch hier.
   Erwachsene mit einem harmlos klingenden Fund: „Mein Mann hat Pilze gegessen" bleibt dringend (seit v33.140), „Mein Mann ass Pilze"
   bekommt die ruhige Zeile (vorher nichts). Ob beides gleich sein soll, entscheidet Fernando; bis dahin nichts daran aendern.
   **3b · „Nicht geprueft" ist keine Stufe 0** (v33.142). Fuer eine Art, die nur ungepruefte Buch-Eintraege kennt, sagt die ARTEN-Zeile
   „Giftigkeit nicht geprueft" (`tox: null` in `_gsArtenTreffer`), nie „nicht giftig" oder „essbar"; dahinter steht `GS_LINA_OFFEN_SATZ`:
   nicht zusichern, eine bekannte Giftwirkung kurz nennen. Trifft ein Name beides, sagt sie „26 Arten in der Liste, davon 7 geprueft (nicht
   giftig, essbar); bei 19 Giftigkeit nicht geprueft": Einig sind sich die GEPRUEFTEN, eine ungepruefte widerspricht nicht. Ohne ihn hielte „nicht raten, nicht ergaenzen" die KI auch vom WARNEN ab.
   Die Gift-Gegenprobe rechnet weiter wie vorher (`null` und 0 sind dort beide keine Warnung). `scan_check` „NG1".
4. **Zahlen im Kontext sind Rohwerte aus einem Datensatz** — `sensor_check`
   „Lina" haelt jede Prozent-/Gradzahl gegen den Speicher. Eine Zahl, die in
   keinem Datensatz steht, ist eine Erfindung mit Dezimalstelle.
5. **Keine Prompt-Zeile ist eine Garantie.** Was gelten soll, wird im Code
   gerechnet und im Pruefstand gemessen (§4a.2). Der Prompt darf keinen Weg
   in der App nennen, den es nicht gibt (`nutzersicht_check` E2).
6. **Was aus Linas Antwort in die Oberflaeche geht, ist Fremdtext** — auch ein
   Feld, das „nur ein Emoji" ist (`emoji` einer angelegten Pflanze): `_gsEmoji`
   bzw. `escHtml` an der Senke (CLAUDE.md §3.6, v33.59). Und Linas Aufrufe
   laufen ueber `ai-proxy`; mit dessen Tor (nicht ausgeliefert, §3.4) zaehlen
   sie gegen das Tageskontingent des Plans, und eine Ablehnung kommt als fester
   Satz des Servers (`GS_KI_PROXY_SAETZE`), nicht als geratener aus dem Status.

## Was Lina architektonisch NICHT kann (und was deshalb nicht versprochen wird)

- **Push schreiben, Routinen fahren, „ueber Nacht" etwas tun**: 0
  Edge-Functions referenzieren `coach_messages`; Lina existiert nur im
  geoeffneten Tab. Frost-Push und Wochen-Zahl kommen vom Cron
  (`daily-push-checker`, `weather-alert-checker`), ohne Lina. Die lokale
  Frost-Meldung (`gsFrostMelden`, seit Lina 17) zeigt die App auf DIESEM Geraet,
  solange sie laeuft — auch sie ohne Lina, und Lina selbst meldet nichts.
- **Bilder sehen**: `callVisionAI` gibt es, das Lina-Fenster hat keinen
  Foto-Weg; der Scanner ist der Weg zum Foto.
- **Praeferenzen erraten**: Seit L1 (v33.116) gibt es drei feste Angaben, die die
  Person SELBST setzt (`gs_lina_profil`, oben). Eine aus dem Verhalten ERRATENE
  Praeferenz waere eine Behauptung ueber die Person — nur ausdruecklich
  Angegebenes darf in den Kontext, und Gesundheitsnaehe (Allergien, Kinder)
  nie ungefragt.
- **Gespraeche uebergreifend erinnern**: Schema ohne Thema/Zusammenfassung;
  Inhalte sind das Sensibelste der App („mein Kind hat Beeren gegessen"). Ein
  Gedaechtnis ist eine Entscheidung der Person (Opt-in), keine Vorgabe.

## Wer Lina etwas Neues gibt

- Kontextzeile: in `gsLinaZahlen`, mit Deckel UND „+N weitere", ein Fall in
  `sensor_check` (Zahl gegen Datensatz, ohne Daten keine Zeile).
- Tool: ein `case` im Dispatcher, im Prompt deklariert (`GS_LINA_SCREENS` /
  Tool-Liste), schreibend nur mit `gsConfirmModal`, dessen Text VORHER und
  NACHHER nennt; Pflanze ueber `_gsPflanzeFinden`; ein Fall in `sensor_check`
  „Lina · handeln" — auch fuer die Ablehnung im Dialog. Ein NEUES schreibendes
  Werkzeug geht seit Lina 16 als Karte (`GS_LINA_KARTEN_TOOLS`): Bauen in
  `_gsLinaKarteBauen`, Ausfuehren in `_gsLinaKarteAusfuehren` — mit den fuenf Regeln oben.
- Ein Ergebnis aus einer anderen Ansicht (Scheibe A, `gsScanZuLina`): ein Bezug
  mit Person und Gespraech, gelesen nur ueber `_gsLinaScanBezug()`, gesetzt erst,
  wenn Lina offen ist; eine eigene Zeile mit eigenem Deckel wie die ARTEN-Zeile,
  nur mit Einblick; die Gegenprobe laeuft zuerst mit der Frage allein und nimmt
  die Art des Scans in einem zweiten Durchgang dazu, der nur hinzufuegt — ihre
  Regel bleibt (`scan_check` SL1–SL7, SL15–SL20). Freitext der KI in der Zeile
  nur ueber `_gsScanKiText`, eine Warnung der KI nur ueber `gsWarnungLeer`.
  Seit A0b: was die KI warnt, rechnet EINE Funktion fuer Lina und den
  Scan-Chat (`_gsScanKiWarnung`); eine Entwarnung in Kurzform erkennt
  `_gsScanKiEntwarnung` (geschlossene Liste, ganzer Text) — eine in einem ganzen
  Satz geht weiter als „Hinweis laut KI“ mit, und die Doku sagt das; jeder Name
  der KI geht durch `_gsScanKiText`, auch in „Letzter Scan:“ und im Vorschlag
  (`scan_check` SL21–SL26). Seit A0c: die Stufe der KI liest `_gsScanKiStufe`
  wie die Karte (`toxInfo`), `true` oder eine Liste heisst „giftig“ ohne Stufe;
  ein Steuerfeld der App (`quelle`, alles mit `_` vorn) kommt nie aus dem JSON der
  KI (`_gsScanKiSteuerfelderWeg`); `_gsLinaKurz` faltet selbst; aus der
  Artenliste prueft `_gsLinaAnfangBezug` die Frage ohne den vorbelegten Satz,
  nur in diesem Gespraech (`scan_check` SL27–SL31). Seit K1-Rest (v33.111): ein
  Ergebnis ohne erkannten Namen behaelt die Moeglichkeiten der KI (`_gsLinaScanAlts`) —
  Bezug, SCAN-Zeile und Gegenprobe (Knopf, A1b, Scan-Chat) rechnen mit ihnen ueber
  `_gsLinaScanText`; die Zeile ueber einer Warnung nennt sie nur mit dem Namen der Liste
  (`_gsLinaScanAltNamen` → `_gsScanLinaListe`), nie mit Text oder Stufe der KI; nie gilt
  ein Bezug auf die vorige Art; der Bezug traegt sie auch mit Namen; leer ist ein Name nur, wenn er
  GANZ aus Unsicherheits-, Gattungs- und Fuellwoertern besteht oder keinen einzigen Buchstaben hat — Woerter in
  jeder Schrift (`_gsScanNameLeer`, SL39; „Зверобой“ und „蒲公英“ sind Namen, seit der Pruefung zu #389). Seit A3
  schlaegt Lina einen Scan mit `open_scanner` vor; zurueck geht es ueber „🌿 Lina fragen“ ins zuletzt gezeigte
  Gespraech, mit Bezug, ohne selbst zu senden (SL40).
- **Lina sieht kein Foto** (Foto-Bruecke, SL50–SL54): 📷 neben dem Feld zeigt nur die Auswahl Scanner oder
  Pflanzendoktor (`gsLinaFotoWahl`); die getippte Frage reist mit (`_gsLinaFotoFrage*`: Person, 30 Minuten, einmal),
  kein Rueckweg sendet selbst. Wer eine Ansicht IN Linas Fenster baut, haengt sie an `_gsLinaAnsichtenZu` (VOR
  `gsLinaRender`) — sonst verdeckt sie die Antwort, auch den Notfall-Block. Welche Nummer dasteht, sagt nur `_gsNotfallSatz`.
- Eine Anzeige UNTER einer Antwort (A2a, `_gsLinaArtKarten`): rechnet aus der Antwort
  mit den Regeln der Liste, steht nur auf dem Bildschirm (nicht in `_gsLinaMsgs[].content`,
  nicht im Spiegel), laedt beim Zeichnen nichts und oeffnet ueber Lina, ohne sie zu
  schliessen (`scan_check` SL37). Seit a946 (v33.110) ist auch ein Name aus der
  Artenliste gefaltet: `_gsArtEingang` gibt Name, Latein und Familie durch `_gsScanKiText`.
- Nie: `gsTagebuchDelete` (die einzige loeschende Funktion ohne Rueckfrage,
  0 UI-Aufrufer) als Tool. Nie eine zweite Rechnung fuer etwas, das der
  Kalender beantwortet (`06-kalender.md`).
