# Lese-Prüfung zu PR #376 · Pflanzen-Stimme (erste Scheibe)

Stand 08.12.2026, Koordinator. Geprüft wurde Kopf `7d6afa7` (Basis main `2c44e01`) in drei Blickwinkeln (Logik und Aussage · Projekt-Regeln · Wirkung und Zusammenspiel), je wichtigem Fund zwei Skeptiker, die ihn widerlegen sollten; die Funde stammen aus herausgeschnittenen Funktionsrümpfen, die in node mit gestellten Geräten, Regeln und Werten liefen. **Bestätigt** heisst: beide Skeptiker haben ihn nachgestellt und nicht widerlegen können (Ausnahmen stehen dabei).

Bereits in den Köpfen `4134453`, `2a3d4a7` und `71d137b` behoben (Sitzung): Zurück/Escape/z-index (s3, W8), roher Wert `k` im onclick (s4, P1), beide Prüfskripte in `pruefstaende.sh` (s5, P2).

**Zusammenhang der Hauptfunde:** `gsPflanzenStimmeLage` verdichtet alle Regeln zu EINEM Zustand und wirft dabei weg, welche Messgrösse (Rolle), wie alt der Wert ist und warum eine Regel nicht prüfbar war. Daraus folgen L1/s1/W1 (Schnellfragen erfinden oder leugnen), L2/s2/W2 (Alter), L3, L4/s10, L5/W3.


## Blickwinkel: logik

Die Pflanze sagt in mehreren Fällen etwas, das die Messwerte nicht hergeben. Belegt habe ich das mit Funktionsrümpfen, die ich aus /tmp/claude-0/pr376/index.html herausgeschnitten und in node mit gestellten Geräten, Regeln und Werten ausgeführt habe (Skript: /tmp/claude-0/-home-user-GreenScan/9d4769cd-ce83-5418-93bc-c7e53b49f93e/scratchpad/t.js). Es gibt zwei Blocker. Erstens behaupten die Schnellfragen Wasser und Licht bei den Zuständen "gut" und "teilweise" etwas über Erde und Licht, ohne dass es dafür eine Regel oder einen Wert gibt (Zeilen 42472 und 42478). Zweitens ergibt auch eine 30 Tage alte Messung noch "Mir geht es gut", weil das Alter des Werts nirgends geprüft wird. Die gemeinsame Ursache ist die Bauweise: gsPflanzenStimmeLage (Zeile 42434) fasst alles zu EINEM Zustand zusammen und verwirft dabei, welche Messgrösse (Rolle) geprüft wurde, wie alt der Wert ist und warum eine Regel nicht prüfbar war. Deshalb widersprechen sich Zustand und Schnellfrage in beide Richtungen: Die Pflanze erfindet Feuchte und Licht, oder sie sagt "ich habe keinen Feuchte-Sensor", obwohl einer misst. Beide neuen Prüfstände messen die Vorlage, nicht die Ware. stimme_check.js ruft weder gsPflanzenStimmeLage noch _gsStimmeAntwort auf. Die Prüfung "keine neue Nachricht" in stimme_browser_check.js zählt immer 0 gegen 0. Geprüft und in Ordnung: Der Wetterdienst wird nicht mitgezählt (Zeile 29941 filtert kind 'weather'). Der Vergleich mit dem letzten Eintrag von=pflanze bleibt auch nach einer Schnellfrage richtig, weil die Antwort z trägt. Der Deckel von 40 Einträgen hält die Länge und lässt den letzten Pflanzen-Eintrag stehen (Lauf mit 45 Frage-Antwort-Paaren: Länge 40, letzter Eintrag z44). Ops gibt es real nur below, above und stale (gsRegelAnlegen, Zeile 29866). Der Knopf "Stimme" sitzt nur im Tagebuch von myPlants. onclick und HTML sind überall escaped (_gsOcStr, escHtml).


### L1 · blocker · BESTÄTIGT

**Schnellfrage Wasser/Licht erfindet bei gut/teilweise Feuchte und Licht, die nie gemessen wurden**

- Ort: index.html:42472 (_gsStimmeAntwort wasser), :42478 (licht), :42434-42445 (gsPflanzenStimmeLage), :42461-42465 (gsStimmeUrteil, Rückgabe gut/teilweise)
- Skeptiker: bestätigt (blocker), bestätigt (blocker)
- Beleg: Probelauf mit den echten Rümpfen. Fall A: Gerät mit nur EINER Regel air_temp below 3, Wert 15 -> zustand 'gut'. Wasser -> 'Im Moment nicht, meine Erde ist feucht genug.', Licht -> 'Mein Licht passt.' Fall H: nur eine Feuchte-Regel erfüllt -> Licht -> 'Mein Licht passt.' Fall K: Feuchte-Regel ohne plausible Werte (grund 'keine plausiblen Werte für soil_moisture') plus air_temp erfüllt -> 'teilweise' -> Wasser -> 'Im Moment nicht, meine Erde ist feucht genug.' Die Zweige 'gut' || 'teilweise' in Zeile 42472 und 42478 fragen nie, ob es eine Regel oder einen Wert für die gefragte Messgrösse gibt.
- Szenario: Die Person hat an ihrem Gerät nur eine Lufttemperatur-Regel (z.B. Frostwarnung). Sie fragt 'Brauchst du Wasser?' und liest 'meine Erde ist feucht genug'. Sie giesst nicht, und die Pflanze vertrocknet. Im Fall K ist die Feuchte-Regel sogar ausdrücklich nicht prüfbar, und die Pflanze bestätigt die Feuchte trotzdem. Das widerspricht dem Kopfkommentar 'Nie eine Zahl, die nicht gemessen wurde' (Zeile 42411) und der Grundregel der Anzeige ('muss sagen können, woher sie es weiss').
- Vorschlag: gsPflanzenStimmeLage soll je Rolle (wasser, licht, luft) einen eigenen Teilzustand liefern: verletzt (mit Richtung), erfuellt, nicht_pruefbar, keine_regel. Die Schnellfragen antworten nur aus dem Teilzustand ihrer Rolle. 'Erde feucht genug' gibt es nur bei einer erfüllten Feuchte-Regel, sonst 'Dazu habe ich keine Regel/keinen Wert'. Das gilt ebenso für 'Mein Licht passt'. Das Urteil 'gut' muss sagen, WORAUF es sich stützt, z.B. 'Soweit ich messe: Feuchte, Licht ok'.


### L2 · blocker · BESTÄTIGT

**Alter der Messung zählt nicht: ein 30 Tage alter Wert ergibt 'Mir geht es gut'; Stale-Regel wird übersprungen**

- Ort: index.html:42438 (if (z.op === 'stale') return;), :42435 (_gsPflanzeGeraete filtert weder status 'lost' noch 'paused'), gsRegelnPruefen :29889-29934 (kein Altersfenster in der Zeile 'letzter = werte[werte.length-1]')
- Skeptiker: bestätigt (blocker), bestätigt (blocker)
- Beleg: Fall B: Gerät status 'lost', einziger plausibler Wert Feuchte 55 % vor 30 Tagen, Regel soil_moisture below 20 -> gsRegelnPruefen sagt 'erfuellt' (grund 'zuletzt 55 u um 2026-11-08...'), die Stimme sagt 'Mir geht es gut.', Wasser -> 'meine Erde ist feucht genug', Licht -> 'Mein Licht passt'. gsRegelnPruefen prüft das Alter des Werts nirgends. Die einzige Regel, die Schweigen erkennt (op 'stale'), wird in Zeile 42438 verworfen, sie zählt weder als verletzt noch als unklar. Fall I: nur eine verletzte Stale-Regel (Gerät seit 5 Tagen still) -> 'Mein Sensor meldet noch nichts Brauchbares.' statt 'Mein Sensor schweigt seit 5 Tagen'. Bei einem Handgerät ('manual') ist stale immer nicht_pruefbar (kein Meldeintervall), dort gibt es gar keine Alterskontrolle.
- Szenario: Der Sensor fällt aus oder die Batterie ist leer, oder die Person hat vor Wochen einmal von Hand gemessen. Die Pflanze sagt jede Woche in der Gegenwartsform 'Mir geht es gut' und 'meine Erde ist feucht genug', obwohl das Gerät auf 'lost' steht. Die Pflanze verspricht damit eine Gegenwart, die sie nicht kennt.
- Vorschlag: gsRegelnPruefen soll den Zeitstempel des letzten plausiblen Werts im Rückgabeobjekt mitliefern (z.B. e.wert_ts, e.alter_min). Die Stimme zählt einen Wert nur als gemessen, wenn er jünger ist als eine benannte Grenze (z.B. 3 x Meldeintervall, bei Handgeräten ein fester Tageswert). Sonst gilt der Zustand 'veraltet' mit dem Satz 'Mein letzter Wert ist von vor N Tagen.' Eine verletzte Stale-Regel und status 'lost'/'paused' werden zu 'Mein Sensor schweigt', statt übersprungen zu werden.


### L3 · wichtig · BESTÄTIGT

**Ein einziger Zustand verdeckt die anderen Messgrössen: die Schnellfrage verneint vorhandene Sensoren und widerspricht der Lage**

- Ort: index.html:42473 und 42479 (Rückgabe 'ich habe keinen Feuchte-Sensor' / 'ich messe mein Licht nicht'), :42436-42443 (Prioritätsliste, alles auf einen Zustand reduziert)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Fall D: Lichtregel verletzt (0 lux), Feuchte-Regel erfüllt (50 %) -> zustand 'zu_wenig_licht'. Wasser -> 'Das kann ich nicht sagen, ich habe keinen Feuchte-Sensor.' Fall E: Feuchte verletzt (10 %), Licht-Regel erfüllt (9000 lux) -> Licht -> 'Das kann ich nicht sagen, ich messe mein Licht nicht.' Fall F: nur Batterie-Regel verletzt -> Wasser und Licht verneinen jeweils den Sensor. Dieselben Regeln zeigen im Mess-Dashboard 'erfuellt' mit dem Wert.
- Szenario: Die Person sieht im Messwerte-Dashboard die Feuchte mit 50 %, fragt dann die Pflanze 'Brauchst du Wasser?' und liest 'ich habe keinen Feuchte-Sensor'. Das ist eine falsche Aussage über das Gerät und macht die Stimme unglaubwürdig. Ursache ist die Priorisierung in gsStimmeUrteil: sie gibt nur den schlimmsten Zustand zurück, die Teilantworten gehen verloren.
- Vorschlag: Wie bei L1: Teilzustände je Rolle behalten. Die Antwort auf die Frage zur anderen Rolle nennt deren echten Zustand ('Meine Erde ist feucht genug: 50 %, vor 3 Min' bei erfüllter Regel) und sagt 'keine Regel' oder 'kein Wert' nur dann, wenn es wirklich so ist.


### L4 · wichtig · BESTÄTIGT

**'Sensor liefert nichts / habe keinen Sensor' wird aus der Regelliste abgeleitet, nicht aus dem Gerät (fehlende Regel, for_minutes)**

- Ort: index.html:42457 (default-Satz), :42440-42443 (unklar-Zählung ohne Unterscheidung), :42473/42479; gsRegelnPruefen :29921-29925 (nicht_pruefbar bei for_minutes)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Fall G: Gerät mit plausiblem Feuchte-Wert 50, aber keine Regel -> 'nicht_geprueft' -> 'Mein Sensor meldet noch nichts Brauchbares.' und Wasser 'ich habe keinen Feuchte-Sensor'. Fall C: Feuchte 5 % bei Schwelle 20, Regel mit for_minutes 60, erst 10 Min -> nicht_pruefbar (grund 'erst seit 10 Min unter der Schwelle') -> Stimme 'nicht_geprueft': 'Mein Sensor meldet noch nichts Brauchbares.' und 'ich habe keinen Feuchte-Sensor'. Ist daneben eine andere Regel erfüllt, wird daraus 'teilweise': 'Bisher ist alles in Ordnung', obwohl die Erde gerade deutlich unter der Schwelle liegt. gsRegelnPruefen vermischt unter 'nicht_pruefbar' zwei Dinge: keine plausiblen Werte und Schwelle verletzt, aber noch nicht lange genug.
- Szenario: Die Person hat einen Sensor angekoppelt, aber noch keine Regel: die Pflanze sagt, ihr Sensor melde nichts, obwohl die Werte im Dashboard stehen. Oder die Erde ist gerade sehr trocken, die Regel wartet nur auf ihre 60 Minuten, und die Pflanze sagt 'alles in Ordnung' bzw. 'kein Sensor'.
- Vorschlag: gsRegelnPruefen liefert den Grund als Kennung mit (z.B. e.art = 'ohne_werte' | 'zu_kurz'). Die Stimme zählt 'zu_kurz' als 'Wert liegt gerade ausserhalb, Regel wartet noch' und nie als 'gut'. Fehlt jede Regel, sagt sie 'Ich habe keine Regel, an der ich mich messen kann', nicht 'Sensor meldet nichts'. Der Satz über den Sensor kommt aus gsMesswerte bzw. capabilities.metrics des Geräts.


### L5 · wichtig · BESTÄTIGT

**Regeln, die für etwas anderes angelegt sind, werden zur Pflanzenaussage: Licht 'below' nachts, 14-Tage-Hoch als 'zu viel Wasser'**

- Ort: index.html:42424-42425 (Abbildung metric/op -> Zustand); Vorlagen gsSchwellwertVorlagen :30151ff. (light below lightMin 'artenliste', soil_moisture above 14-Tage-Hoch 'verlauf')
- Skeptiker: bestätigt (klein), bestätigt (wichtig)
- Beleg: Fall D: Lichtregel below 2000 lux, Wert 0 (Nacht, min_valid ist 0) -> 'zu_wenig_licht', Antwort 'Mir fehlt Licht. Stell mich heller.' Die App schlägt diese Regel selbst als Vorlage vor (gsSchwellwertVorlagen: add({metric:'light', op:'below', threshold: art.lightMin ...})). Dasselbe Werkzeug erzeugt für JEDE Katalog-Grösse ausser rain und battery Tief und Hoch aus dem eigenen 14-Tage-Verlauf (Zeilen 30179-30180), also auch soil_moisture above <bisheriges Maximum>. Stimme bildet jedes soil_moisture-above-Verletzt auf 'zu_viel_wasser' ('Lass die Erde erst abtrocknen') ab. gsRegelnPruefen kennt weder Tageszeit noch den Zweck der Regel.
- Szenario: Jeden Abend schlägt das Licht unter die Artenlisten-Schwelle: die Pflanze meldet 'Mir fehlt Licht', jeden Morgen wieder 'Mir geht es gut'. Das ergibt zwei Verlauf-Einträge am Tag und verdrängt bei Deckel 40 nach rund 20 Tagen jede ältere Aussage. Nach kräftigem Giessen liegt die Feuchte über dem bisherigen 14-Tage-Hoch: 'zu viel Wasser', obwohl es ein Giesserfolg ist.
- Vorschlag: Licht-'below' nur werten, wenn der Wert aus der Tageszeit stammt (z.B. nur 10-16 Uhr lokal) oder die Regel for_minutes über einen Tag hat; sonst 'nicht prüfbar (Nacht)'. Regeln mit Herkunft 'verlauf' (Anomalie-Regeln) nicht auf Bedürfnisse abbilden. Dafür der Regel beim Anlegen eine Rolle mitgeben (Pflanzen-Bedürfnis vs. Hinweis).


### T1 · wichtig · BESTÄTIGT

**stimme_check.js misst die Vorlage: weder die Lage-Rechnung noch die Antworten werden ausgeführt**

- Ort: scripts/stimme_check.js:10-14 (nur gsStimmeUrteil und _gsStimmeSatz werden herausgezogen), :27-37 (Eingaben von Hand gebaut), :41-45
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: ausziehen() liefert nur die zwei reinen Funktionen. Aufgerufen wird gsStimmeUrteil mit selbst gebauten Zahlen (urteil([], 1, 2, 0) usw.). gsPflanzenStimmeLage (stale überspringen, unklar zählen, Geräteauswahl) und _gsStimmeAntwort (Zeilen 42467-42482, wo L1 und L3 liegen) kommen im Prüfstand nicht vor. Die Zeile 'gut behauptet nichts Falsches' (Kommentar Zeile 4 ff. und Zeile 41) misst nur 'neun verschiedene Sätze' (Set.size) und 'keinen Sensor' im Satz; dass 'Mir geht es gut' wahr ist, wird nirgends geprüft. Dieselbe Eingabe wie in meinen Läufen A, B, G und K macht ihn nicht rot.
- Szenario: Der Prüfstand bleibt grün, obwohl L1-L4 mit den echten Funktionen reproduzierbar sind. Das ist die Klasse 'Fall mit der Antwort in der Eingabe' aus CLAUDE.md §4a.2/v33.00.
- Vorschlag: Die Rechnung mit gesetzten Geräten, Regeln und Werten durchfahren (wie mein Skript): gsRegelnPruefen und gsPflanzenStimmeLage mit Stubs, danach jede Schnellfrage in jedem Zustand. Gegenproben: nur Luft-Regel + Frage Wasser darf nie 'feucht genug' sagen, alter Wert nie 'gut', Stale-Regel verletzt nie 'gut', Feuchte-Regel erfüllt + Licht verletzt nie 'ich habe keinen Feuchte-Sensor'.


### T2 · wichtig · BESTÄTIGT

**stimme_browser_check.js: die Prüfung 'keine neue Nachricht' ist leer (zählt 'Giess' im Satz mit 'giess'); nur ein Zustand, nur eine Regel**

- Ort: scripts/stimme_browser_check.js:49 (anzahl(..., 'Giess')), :30-38 (Fall 1: genau eine Regel)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Der Satz zu zu_wenig_wasser heisst 'Ich habe zu wenig Wasser. Bitte giess mich.' (kleines g, Zeile 42450). Ich habe nachgezählt: 'Giess' kommt in dem Satz 0 mal vor, auch in einer verdoppelten Fassung (Lauf: erster 0, zweiter 0). Die Bedingung `anzahl(zweiter) === anzahl(erster)` ist also immer wahr, auch wenn das zweite Öffnen die Nachricht doppelt schreibt. Ausserdem stellt Fall 1 nur EINE Feuchte-Regel her, deren Antwort die Frage 'Brauchst du Wasser?' direkt beantwortet. Weder der Zustand 'gut'/'teilweise', noch die Licht-Frage, noch mehrere Regeln, ein altes oder ein Wert mit for_minutes kommen im Browserlauf vor.
- Szenario: Ein Fehler, der die Nachricht bei jedem Öffnen wiederholt, wird nicht gesehen. Und alle Fälle, in denen die Pflanze etwas Falsches sagt (L1-L4), bleiben ungeprüft: die Eingabe enthält die richtige Antwort schon.
- Vorschlag: Die Zahl der Blasen zählen (querySelectorAll im #stimme-verlauf) oder den Verlauf aus localStorage lesen, nicht Wörter im Fliesstext. Weitere Fälle: nur Luft-Regel + Frage Wasser/Licht, Feuchte erfüllt + Licht verletzt, alter Wert, Gerät mit Werten ohne Regel, for_minutes. Dazu der Gegenfall 'Zustand ändert sich -> zweite Blase'.


### Kleinere Funde (nicht von Skeptikern geprüft)

- **L6** (klein) Hart codierte Messgrössen im Frontend (verletzt OEKOSYSTEM-V1 §9 Regel 1); unbekannte Grössen werden der Pflanze zugeschrieben — Ort: index.html:42424-42426; docs/OEKOSYSTEM-V1.md:87 und :348; scripts/sensor_check.js:14 — Beleg: Der Code enthält `if (v.metric === 'soil_moisture')`, `v.metric === 'light'`, `air_humidity`, `air_temp`. docs/OEKOSYSTEM-V1.md §9 Regel 1 verbietet genau die Form: 'Kein `if (metric === …)` im Frontend. Alles aus dem Katalog'. Im Index sind die drei Stellen die einzigen `.metric === '…'`-Vergleiche; die Literale in gsGiessBestaetigung sind Argumente, keine Vergleiche. Fall F: battery below 20 (Gerät, nicht Pflanze) -> 'unbekannt' -> 'Mit einem Messwert stimmt etwas nicht, aber ich kann es nicht — Vorschlag: Eine Rolle je Katalog-Eintrag (z.B. Spalte/Feld 'role': wasser | licht | luft | geraet | sonst) oder eine benannte Tabelle GS_STIMME_ROLLE. Geräte-Grössen (battery) aus der Pflanzenaussage ausnehmen und als 'Mein Sensor braucht Strom' sagen, wenn gewünscht.

- **L7** (klein) Pflanzen-Id '__proto__' verschluckt den Verlauf lautlos; Schreiben meldet Erfolg — Ort: index.html:42460-42466 (_gsStimmeAlle / _gsStimmeVerlauf / _gsStimmeSchreiben: o[pid] auf einem normalen Objekt) — Beleg: Fall L: _gsStimmeSchreiben('__proto__', [...]) liefert true, gespeichert wird '{}', _gsStimmeVerlauf('__proto__') liefert []. Eine Id '__proto__' besteht _gsIdSicher (Zeichen [A-Za-z0-9_\-:.], höchstens 128), kann also über einen Backup-Import (Sieb) ankommen. CLAUDE.md §3.6 verlangt für einen Nachschlag mit Schlüssel aus fremder Hand _gsNachschlag (hasOwnProperty). — Vorschlag: Ein Objekt ohne Prototyp (Object.create(null)) oder Map-ähnliche Ablage, oder die Verläufe als Liste mit pid-Feld. Mindestens Object.prototype.hasOwnProperty beim Lesen und Schreiben und einen Abbruch bei verbotenen Schlüsseln.

- **L8** (klein) Verlauf: der Text hängt an 'geraete', der Vergleich nur an z; Verlauf ist 'Zustand beim Öffnen', kein Zustandsverlauf — Ort: index.html:42457 (default-Satz hängt an geraete), :42491 (letzte.z !== lage.zustand), :42488-42489 — Beleg: _gsStimmeSatz gibt für 'nicht_geprueft' zwei verschiedene Sätze ('Ich habe keinen Sensor...' bei geraete = 0, 'Mein Sensor meldet noch nichts Brauchbares' sonst), aber gsPflanzenStimmeOeffnen schreibt nur, wenn sich z ändert. Koppelt die Person nach dem ersten Öffnen ein Gerät ohne Werte und Regeln, bleibt z 'nicht_geprueft': die einzige Blase im Verlauf sagt weiter 'Ich habe keinen Sensor'. Ausserdem schreibt die Pflanze nur beim Öffnen des Fensters: wird die Erde dienstags trocken und mittwoch — Vorschlag: Der Vergleich nimmt (z, geraete>0) bzw. den fertigen Text statt nur z. In der Oberfläche steht, dass die Pflanze nur beim Öffnen 'spricht'. Gegen die Chronik-Erwartung hilft ein Zeitstempel je Blase.

- **L9** (klein) Schreibfehler (Speicher voll): Frage und Antwort werden berechnet, aber nicht angezeigt — Ort: index.html:42525-42532 (gsPflanzenStimmeFragen), :42491-42494 (gsPflanzenStimmeOeffnen), :42512 (_gsStimmeRender liest aus dem Speicher) — Beleg: Bei _gsStimmeSchreiben === false mutiert v nur im Arbeitsspeicher; _gsStimmeRender(pid) liest danach den Verlauf aus dem localStorage und zeigt den alten Stand. Die Person bekommt einen Toast 'Antwort wurde nicht gesichert', sieht die Antwort aber nicht. Der Wrapper zeigt ausserdem selbst einen Hinweis, also zwei Meldungen. — Vorschlag: Bei einem Schreibfehler die Blasen aus v rendern (nur im Fenster, ungespeichert) und einen Satz dazu sagen.

- **L10** (info) Verwaiste Einträge nach dem Löschen einer Pflanze; Speicher wächst je Pflanze bis 40 Einträge — Ort: index.html:42417 (GS_STIMME_KEY), :90429 (GS_USER_KEYS) — Beleg: Der Schlüssel gs_pflanzen_stimme steht nur an zwei Stellen im Quelltext (42417 und 90429). Beim Löschen einer Pflanze wird er nicht angefasst. Er bleibt bis zum Abmelden bestehen. Gespeichert wird je Eintrag Zeit, von, z und der ganze übersetzte Satz (rund 150 Zeichen), bei 40 Einträgen also rund 6 KB je Pflanze, die die Stimme einmal geöffnet hat. Die Sätze sind beim Schreiben in der damaligen Sprache fixiert (_gsSatz) und werden nach einem Sprachwechsel nicht neu übersetzt (Mischsprache im Ver — Vorschlag: Verlauf beim Löschen der Pflanze mitnehmen oder beim Öffnen auf bekannte Pflanzen-Ids beschneiden; statt des Textes nur z und den Zeitpunkt speichern und den Satz beim Anzeigen bilden.

- **L11** (info) Erreichbarkeit: nur myPlants, keine Gartenliste (info), aber _gsPflanzeFinden/_gsPflanzeGeraete würden Beet-Geräte allen Pflanzungen zuschreiben — Ort: index.html:42484-42486 (gsPflanzenStimmeOeffnen nimmt _gsPflanzeFinden), openPlantDiary (myPlants.find), :29938-29942 (_gsPflanzeGeraete) — Beleg: Der Knopf sitzt nur in openPlantDiary, das myPlants.find nutzt; myPlants tragen kein gardenId, und kein anderer Aufrufer von gsPflanzenStimmeOeffnen existiert. gsPflanzenStimmeOeffnen selbst fände über _gsPflanzeFinden auch eine Pflanzung aus gs_plantings (Zeile 30556ff.); für sie zählt _gsPflanzeGeraete auch Geräte mit nur garden_id des Beets mit. Der Wetterdienst ist mit kind 'weather' ausgenommen (Zeile 29941), ein Gerät hat genau ein plant_id. — Vorschlag: Bei Ausdehnung auf Pflanzungen eine Formulierung wählen, die den Messort nennt ('Mein Beet hat...'), nicht die Ich-Form der einzelnen Pflanze.


## Blickwinkel: regeln

Blickwinkel Projekt-Regeln, nur lesend (Arbeitsbaum /tmp/claude-0/pr376). Eingesetzt wurden herausgeschnittene Funktionsrümpfe in node, die Suchfunktion `_onclick_suche.js` auf dem Diff, und eigene Einmal-Skripte im Scratchpad, die die echte App mit `scripts/_seed.js` laden (keine Prüfstände).

Empfehlung: nicht einreihen, bevor s1 behoben ist. Die Schnellfragen „Brauchst du Wasser?" und „Wie ist dein Licht?" antworten aus einem einzigen Gesamtzustand. Bei einer Pflanze mit nur einem Thermometer sagt sie so „meine Erde ist feucht genug". Der Rest sind Regelverstösse mit kleinem Fix: s3 (Zurück-Knopf, Escape, Dialog-Aria), s4 (onclick-Wert `k` roh, `sicherheit_check` 92_onclick wird rot), s5 (beide neuen Prüfstände fehlen in `pruefstaende.sh`, `austausch_check` B1 wird rot, CI läuft sie nie) und s8 (die drei Schnellfragen stehen nicht im Übersetzer-Sammler).

Was in Ordnung ist:
- Der Rückgabewert von `localStorage.setItem` wird richtig gelesen (`!== false`).
- Der Schlüssel steht in `GS_USER_KEYS` und nicht in `GS_KEEP_ON_LOGOUT`.
- Das Abmelden räumt den Schlüssel. Der User-Wechsel-Zweig läuft über dasselbe `gsClearUserDataKeys`, Probe: Schlüssel danach `null`. Ein anderes Konto sieht den Verlauf daher nicht.
- `pid` geht über `_gsOcStr`, der Name und die Sätze über `escHtml`.
- Die Sätze in `_gsStimmeSatz` und `_gsStimmeAntwort` werden vom Übersetzer-Sammler gefunden.
- Farben stehen nur auf Variablen, alle benutzten CSS-Variablen sind definiert.
- Alle Knöpfe im Dialog sind 34 bis 44 px hoch (Probe).
- Das Layout bei 320 px bricht nicht (kein Überlapp, kein Seitenscroll), nur der Titel wird eng (s9).

Zu den zwei offenen Entscheidungen (Detail in s6):
- Blob: nein.
- Löschen mit der Pflanze: nicht an einer Löschstelle. Aufräumen beim Schreiben gegen die Menge der bekannten Ids aus `myPlants`, `plantings` und `deadPlants`.


### s1 · blocker · BESTÄTIGT

**Schnellfragen antworten aus dem Gesamtzustand statt aus der gefragten Messgrösse: falsche Aussagen über Wasser und Licht**

- Ort: index.html:42467-42482 (_gsStimmeAntwort), 42434-42446 (gsPflanzenStimmeLage liefert nur EINEN Zustand), 42420-42433 (gsStimmeUrteil)
- Skeptiker: bestätigt (blocker), bestätigt (blocker)
- Beleg: Probe mit den echten Funktionen (gsGeraetAnlegen, gsRegelAnlegen, gsMesswertEintragen, gsPflanzenStimmeFragen):
(a) Nur ein Thermometer mit Regel air_temp unter 5, Wert 21: wasser antwortet 'Im Moment nicht, meine Erde ist feucht genug.', licht antwortet 'Mein Licht passt.' Bodenfeuchte und Licht wurden nie gemessen.
(b) Feuchte 55 % (Regel erfüllt) plus Lichtregel verletzt: wasser antwortet 'Das kann ich nicht sagen, ich habe keinen Feuchte-Sensor.' Der Sensor existiert.
(c) Feuchte 14 % unter Schwelle 20, Regel 'für 60 Min', erst 10 Min unter der Schwelle, dazu ein erfülltes Thermometer: Lage = 'teilweise', Antwort 'Bisher ist alles in Ordnung …' und 'Im Moment nicht, meine Erde ist feucht genug.' Die Erde liegt bereits unter der Schwelle.
Reine Funktion in node: _gsStimmeAntwort('wasser','gut',1) liefert 'Im Moment nicht, meine Erde ist feucht genug.'. Zustand 'zu_viel_licht' mit der Wasserfrage liefert 'ich habe keinen Feuchte-Sensor'.
Regel: CLAUDE.md §4a 'lieber keine Angabe als eine erfundene' und 'eine Anzeige, die etwas behauptet, muss sagen können, woher sie es weiss'.
- Szenario: Die Person koppelt ein Thermometer und eine Regel, fragt 'Brauchst du Wasser?' und liest, die Erde sei feucht genug. Sie giesst nicht, die Pflanze vertrocknet. Umgekehrt behauptet die Pflanze bei zwei Sensoren, sie habe keinen Feuchte-Sensor, obwohl sie einen hat. Das ist der Normalweg, sobald zwei Regeln an einer Pflanze hängen.
- Vorschlag: gsPflanzenStimmeLage liefert je Messgrösse einen eigenen Zustand (soil_moisture, light, Luft): erfüllt, zu wenig, zu viel, noch nicht prüfbar (mit 'seit N Min'), keine Regel, kein Sensor. _gsStimmeAntwort liest nur den Zustand der gefragten Grösse. Ohne Regel oder Sensor für diese Grösse heisst es 'Das kann ich nicht sagen'. Der Satz 'Mir geht es gut' wird zu 'Alle N Regeln sind erfüllt'. Die Schnellfragen in stimme_check mit gemischten Lagen prüfen (Wasserfrage bei Lichtverletzung, Wasserfrage nur mit Thermometer, Regel mit for_minutes).


### s2 · wichtig · BESTÄTIGT

**Alter des Messwerts wird nie geprüft: ein 40 Tage alter Wert wird als Zustand von jetzt gesagt**

- Ort: index.html:42434-42446 (die 'stale'-Regel wird in Zeile 42438 bewusst übersprungen), 42447 (_gsStimmeSatz), gsRegelnPruefen:29889 (nimmt den letzten plausiblen Wert ohne Altersgrenze)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Probe: Handmessung soil_moisture 12 % mit Zeitstempel vor 40 Tagen, Regel unter 20: Lage = zu_wenig_wasser, die Pflanze sagt 'Ich habe zu wenig Wasser. Bitte giess mich.' Kein Wort zum Alter. Das 'grund' der Regelprüfung zeigt nur '13:47' ohne Datum. Die Antwort 'Im Moment nicht …' (s1) behauptet Aktualität zusätzlich ausdrücklich. gsMesswerte (29395) filtert nur über optionale von/bis.
- Szenario: Stufe-0-Nutzer trägt vor einem Monat einmal Feuchte 12 % von Hand ein. Seither steht im Dialog dauerhaft 'Bitte giess mich', auch wenn gegossen wurde. Ein totes Funk-Gerät meldet für immer 'Mir geht es gut'. CLAUDE.md §4a/§7.1: eine Anzeige sagt Quelle und Alter.
- Vorschlag: Alter des letzten plausiblen Werts je Messgrösse in die Lage aufnehmen. Über einer Schwelle (z. B. 3 × Meldeintervall, bei 'manual' 24 h) kommt der Zustand 'veraltet' mit dem Satz 'Mein letzter Messwert ist von vor N Tagen'. Die stale-Regel nicht überspringen, sondern in diesen Zustand einrechnen. Die Messzeit gehört in den Verlauf-Eintrag.


### s3 · wichtig · BESTÄTIGT

**Dialog 'plant-stimme-modal' ist nicht in der Zurück-/Escape-Familie: Back und Escape schliessen das Tagebuch darunter, nicht die Stimme**

- Ort: index.html:42496-42510 (Dialog am body ohne gsRegisterOverlay), GS_DISMISSIBLE_OVERLAYS:27724 (nur 'plant-diary-modal'), gsZurueck:27770
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Probe im Browser: Tagebuch und Stimme offen: _gsZurueckSchichten() = ['plant-diary-modal:99998']. gsZurueck() gibt 'overlay' zurück, danach Tagebuch weg und Stimme noch da. Das zweite gsZurueck() gibt 'app' zurück, Stimme weiter sichtbar. Escape: Tagebuch zu, Stimme bleibt. Stimme allein offen: 0 Schichten, gsZurueck()='app'. Nach switchTab('map') bleibt der Dialog stehen. Kein role, aria-modal, aria-label, der Fokus bleibt auf BODY (nach dem Öffnen document.activeElement = BODY). MainActivity.onBackPressed (android/src/.../MainActivity.java:333) verlässt die App, wenn canGoBack falsch ist. CLAUDE.md §4d: 'Wer ein weiteres baut, trägt es ein'.
- Szenario: In der Android-Hülle drückt die Person Zurück, um die Stimme zu schliessen: das Tagebuch verschwindet, die Stimme bleibt. Der zweite Druck beendet die ganze App. In der PWA bleibt das Fenster nach Tab-Wechsel oder Benachrichtigungs-Sprung über der neuen Ansicht liegen. Mit Screenreader wird der Dialog nicht als Dialog angekündigt, der Fokus liegt dahinter.
- Vorschlag: Direkt nach createElement gsRegisterOverlay(m) aufrufen (setzt .gs-dyn-overlay und das Schliessen per Tipp auf den Rand, räumt bei switchTab und Abmelden ab). Nicht nur den Namen in GS_DISMISSIBLE_OVERLAYS eintragen: bei gleichem z-index 99998 gewinnt in gsZurueck die erste Schicht, und .gs-dyn-overlay kommt vor der Liste, nur gsRegisterOverlay bringt also die Stimme nach vorn. Dazu role="dialog", aria-modal="true", aria-label und gsTrapFocus/gsReleaseFocusTrap wie in gsFotoAnsicht. Nebeneffekt: der Dialog wird beim Abmelden entfernt statt nur per display:none versteckt (Probe: nach gsClearUserDataKeys steht er mit dem Text noch im DOM).


### s4 · wichtig · BESTÄTIGT

**Roher Wert 'k' in einem onclick-String: 92_onclick (Suche) wird rot**

- Ort: index.html:42506
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Suche aus scripts/sicherheit/_onclick_suche.js, gerechnet auf dem Arbeitsbaum: Stellen mit Klasse c im Handler = 1 (Z.42506, Ausdruck 'k'). Auf origin/main sind es 0 (279 Stellen mit Klasse b). Der Fall 'Suche' in 92_onclick.js meldet bei c.length > 0 rot. Die Klasse-a-Ausnahme in _onclick_suche.js gilt nur für Zahlen (i, idx, Number(…)). CLAUDE.md §3.6: 'die erste Fassung hielt k und tag für Zähler, beides sind Schlüssel aus Daten'. Funktional harmlos, denn k stammt aus der Konstante _GS_STIMME_FRAGEN.
- Szenario: sicherheit_check ist ein Tor und schlägt rot an, bevor der PR einreihbar ist. Wird die Fragenliste später aus Daten gebaut, wäre die Stelle ein echter Ausbruch aus dem JS-String.
- Vorschlag: '\',\'' + _gsOcStr(k) + '\')' (oder _gsIdSicher(k)). Eine Zeile.


### s5 · wichtig · BESTÄTIGT

**Beide neuen Prüfstände stehen nicht in pruefstaende.sh: austausch_check B1 rot, CI fährt sie nie**

- Ort: scripts/stimme_check.js, scripts/stimme_browser_check.js, scripts/pruefstaende.sh, STATUS.md §1
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: grep -c 'stimme_check\|stimme_browser_check' scripts/pruefstaende.sh = 0. austausch_check.js:190 meldet jeden scripts/*_check.(js|py) ohne run-Zeile ('läuft weder lokal noch in der CI mit'). Die run-Zeilen-Zahl und die Prüfstände-Zahl in STATUS §1 stimmen danach ebenfalls nicht. Zusätzlich kappt stimme_browser_check das Netz nicht (kein page.route; CLAUDE.md §4d 'zwei Maschinen, zwei Apps'). stimme_check hat keine Gegenprobe, und die Fälle aus s1 bis s3 sind in keinem der beiden abgedeckt (die Wasserantwort wird nur bei zu_wenig_wasser geprüft).
- Szenario: Der PR geht mit rotem austausch_check durch oder wird blockiert. Und die Fälle laufen nie, obwohl s1 genau dort hätte auffallen sollen.
- Vorschlag: Zwei run-Zeilen (stimme, stimme_browser) in pruefstaende.sh, STATUS §1 nachziehen. Im Browser-Prüfstand page.route für alles ausser file:. Fälle für s1 (Wasserfrage nur mit Thermometer, mit Feuchte ok plus Licht verletzt, for_minutes), s2, s3 (gsZurueck schliesst die Stimme) und eine Gegenprobe pro Regel.


### s10 · wichtig · BESTÄTIGT

**Sensor mit Messwerten, aber ohne Regel: Pflanze behauptet 'Mein Sensor meldet noch nichts Brauchbares'**

- Ort: index.html:42420-42433 (Zweig '!erfuellt' → nicht_geprueft), 42456-42458 (Satz mit geraete>0)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Probe: Gerät an der Pflanze, Messwert Bodenfeuchte 55 % eingetragen, keine Regel: Lage {zustand:'nicht_geprueft', geraete:1, erfuellt:0, unklar:0}, Text 'Mein Sensor meldet noch nichts Brauchbares.', obwohl gsMesswerte(...).length = 1 und der plausible Wert im Dashboard steht. Die Stimme kennt nur Regeln und kann Messwert und Regel nicht unterscheiden. Dasselbe gilt für ein Gerät, an dem nur eine stale-Regel hängt (wird übersprungen).
- Szenario: Direkt nach dem Koppeln eines Geräts, wo Regeln optional sind, sagt die Pflanze dem Nutzer, sein Sensor liefere nichts. Das ist eine falsche Aussage über den Zustand der Messkette.
- Vorschlag: Eigener Zustand 'ohne_regel' (Gerät und Wert da, aber keine Regel): 'Ich habe Messwerte, aber keine Regel, nach der ich mich beurteilen kann.' Der Satz 'noch nichts Brauchbares' nur, wenn tatsächlich kein plausibler Wert vorliegt. Gehört zur Umstellung auf Zustände je Messgrösse aus s1.


### Kleinere Funde (nicht von Skeptikern geprüft)

- **s6** (klein) Verlauf bleibt als Karteileiche, wenn die Pflanze entfernt wird; Empfehlung zu Blob und Löschen — Ort: index.html:42460-42465, Löschstellen deletePlant:42762, moveToCemetery:45320, restoreFromCemetery, Rückbau-Pfade 39976/42381/96728 — Beleg: Probe: Verlauf für p1 angelegt, myPlants entfernt und savePlantsToStorage() gerufen: Schlüssel 'p1' steht weiter in gs_pflanzen_stimme. Keine Räumung, kein Deckel über die Zahl der Pflanzen (nur 40 Einträge je Pflanze). Es gibt mindestens sechs Stellen, die myPlants entfernen. moveToCemetery schiebt in deadPlants, restoreFromCemetery bringt dieselbe Id zurück. Räumen beim Lesen ist die Vorlage im Repo (gsTrainingLaden, 'Karteileiche'). Der Konto-Wechsel ist geschlossen (Probe: nach gsClearUserDa — Vorschlag: Räumung in _gsStimmeSchreiben wie oben beschrieben. Im Dialog einmal sagen 'nur auf diesem Gerät'. CLAUDE.md §3.3 um eine Zeile für gs_pflanzen_stimme ergänzen, ebenso STATUS und GS_RELEASES im Einreihungs-Schritt.

- **s7** (klein) Speicher voll: Dialog zeigt weder Nachricht noch Antwort, nur den Toast 'nicht gesichert' — Ort: index.html:42484-42495, 42512-42524 (_gsStimmeRender liest nur aus dem Speicher), 42525-42535 — Beleg: Probe mit setItem=false für den Schlüssel: nach gsPflanzenStimmeOeffnen steht 'Noch nichts gesagt.', nach gsPflanzenStimmeFragen('wie') ebenfalls 'Noch nichts gesagt.', dazu die zwei Toasts 'Speicher voll — die Nachricht der Pflanze wurde nicht gesichert.' und '… die Antwort wurde nicht gesichert.'. Der Rückgabewert wird richtig gelesen (§3.5 erfüllt), aber die berechnete Antwort geht verloren. — Vorschlag: _gsStimmeRender mit der Liste im Arbeitsspeicher aufrufen (v) statt aus dem Speicher zu lesen. Der Toast sagt dann nur, dass der Verlauf nicht gesichert ist.

- **s8** (klein) Die drei Schnellfragen fehlen im Übersetzer-Sammler; gespeicherte Sätze bleiben in der Sprache des Schreibmoments — Ort: index.html:42483 (_GS_STIMME_FRAGEN), 42506 (_gsSatz(_GS_STIMME_FRAGEN[k])), 42493/42530 (text wird übersetzt gespeichert), Knopf 42601 (title, Aufschrift) — Beleg: gsI18nMeldungenAusQuelltext(index.html) in node gerechnet: NICHT gesammelt 'Wie geht es dir?', 'Brauchst du Wasser?', 'Wie ist dein Licht?' und title 'Was sagt die Pflanze?'. Gesammelt sind alle 9 Sätze aus _gsStimmeSatz und alle aus _gsStimmeAntwort sowie die Toasts. Der Sammler greift nur ein erstes Argument als Literal (re1, index.html:17619); hier steht der Satz als Objektwert und geht über eine Variable in _gsSatz. In fr, it, en und es stehen die Fragen deshalb deutsch. Der Verlauf speicher — Vorschlag: Die Fragen als Literal im Aufruf: label: _gsSatz('Wie geht es dir?') je Frage, oder ein switch wie in _gsStimmeSatz. Im Verlauf nur z und frage speichern und den Satz beim Zeichnen mit _gsStimmeSatz(e.z, …) bzw. _gsSatz(frage) bilden.

- **s9** (klein) Tagebuch-Kopfzeile bei 320 px: Titel wird auf 75 px gequetscht und läuft über vier Zeilen — Ort: index.html:42601 (neuer Knopf, flex-shrink:0, neben '📸 Verlauf' und '✕') — Beleg: Gemessen in Chromium, Pflanze 'Basilikum': 320 px mit Stimme-Knopf: Titelkasten 75 px breit, Textzeile 84 px hoch (Teilrechtecke [20,76,4,75], vier Zeilen); ohne den Knopf 168 px und 42 px (zwei Zeilen). Bei 360 px zwei Zeilen statt einer. Kein Überlapp mit den Knöpfen (Titel rechts 93, erster Knopf links 101) und kein horizontaler Seitenscroll (documentElement.scrollWidth=320). Knopf 85×30, Verlauf 80×28. — Vorschlag: Kopfzeile flex-wrap:wrap oder den Stimme-Knopf als reines Symbol 🗣️ mit aria-label="Was sagt die Pflanze?" (title wird nicht übersetzt gesammelt). Alternativ Stimme und Verlauf in eine zweite Zeile unter dem Titel.

- **s11** (klein) _gsStimmeRender wirft bei einem null-Eintrag im gespeicherten Verlauf — Ort: index.html:42512-42524 (e.von ohne Schutz), _gsStimmeVerlauf:42461 — Beleg: Probe: gs_pflanzen_stimme = {p1:[null,{…}]} → gsPflanzenStimmeOeffnen wirft 'Cannot read properties of null (reading von)'. gsPflanzenStimmeOeffnen schützt dieselbe Liste selbst mit 'e && e.von' (Z.42490), _gsStimmeRender nicht. Nur bei beschädigtem Speicher erreichbar (der Schlüssel liegt in keinem Backup oder Blob). — Vorschlag: In _gsStimmeVerlauf filtern: .filter(function(e){ return e && typeof e === 'object'; }). Optional die Ablage mit Object.create(null) bzw. hasOwnProperty führen.


## Blickwinkel: wirkung

Blickwinkel Wirkung und Zusammenspiel, PR 376 (v33.98 plus Merge 7d6afa7), nur lesend. Die Stimme kann etwas Falsches sagen. Sie rechnet aus EINEM Zustandswert und zählt dabei jede erfüllte Regel mit, auch Batterie, Regen und Lufttemperatur. Sie schaut nie aufs Alter des Messwerts. Eine verletzte stale-Regel wirft sie ausdrücklich weg. Ich habe die echten Funktionen aus index.html herausgeschnitten und mit gestellten Regeln und Messwerten in node laufen lassen. Ergebnis: Eine Batterie-Regel, die erfüllt ist, ergibt "Mir geht es gut." und auf "Brauchst du Wasser?" die Antwort "Im Moment nicht, meine Erde ist feucht genug." Ein 30 Tage alter Feuchtewert ergibt dasselbe, ein seit 10 Tagen stummer Sensor ebenso. Sind Feuchte UND Licht verletzt, sagt sie auf "Wie ist dein Licht?" "ich messe mein Licht nicht". Dazu kommen zwei CI-Rotstände, die ich nachgerechnet habe. sicherheit_check 92_onclick Fall 1 meldet Z.42506 (`k` roh im onclick). austausch_check B1 meldet beide neuen *_check-Dateien als nicht in pruefstaende.sh, außerdem steht in STATUS.md §1 noch "48" statt 50. Die Stimme erreicht nur Pflanzen aus "Meine Pflanzen" mit direktem plant_id-Gerät. Garten-Geräte und Pflanzungen kommen nie an. "Von sich aus" ist falsch beschrieben: Es gibt keinen Hintergrundlauf und keine Benachrichtigung, und die Zeit im Verlauf ist die Öffnungszeit. Grün bleiben nach meiner Lesung robust_check C2, storage_check, wiring_check, i18n_check, nutzersicht_check E5, versprechen_check, sync_check und speicher_check. Das ist am Quelltext geprüft, die Playwright-Läufe habe ich nicht gefahren.


### W1 · blocker · BESTÄTIGT

**Antworten behaupten Feuchte/Licht, ohne dass eine passende Messung existiert (und leugnen sie, wo sie existiert)**

- Ort: /tmp/claude-0/pr376/index.html:42420-42432 (gsStimmeUrteil), 42434-42445 (gsPflanzenStimmeLage), 42467-42481 (_gsStimmeAntwort, bes. Z.42472 und 42478)
- Skeptiker: bestätigt (blocker), bestätigt (blocker)
- Beleg: gsPflanzenStimmeLage zählt JEDE erfüllte Regel als erfuellt, ohne nach Messgröße zu fragen. Das Urteil ist ein einziger Enum-Wert. Mit den echten Funktionen in node (scratchpad t1.js/t2.js, _gsPflanzeGeraete und gsRegelnPruefen gestellt, bei t2 die echte gsRegelnPruefen): (A) nur Regel battery below 15, erfüllt -> Zustand 'gut' -> 'Mir geht es gut.', Frage Wasser: 'Im Moment nicht, meine Erde ist feucht genug.', Frage Licht: 'Mein Licht passt.' (B) dasselbe mit nur air_temp erfüllt. (E)/(3) Feuchte-Regel nicht prüfbar (for_minutes, Wert 10 % < Schwelle 20) plus erfüllte Batterie-Regel -> 'teilweise' -> Wasser-Antwort 'meine Erde ist feucht genug'. Umgekehrt (7): Feuchte UND Licht verletzt -> Zustand 'zu_wenig_wasser' -> Frage Licht: 'Das kann ich nicht sagen, ich messe mein Licht nicht.' (F/G/I/J): Frage Wasser bei Zustand schlechte_luft/zu_wenig_licht/unbekannt -> 'ich habe keinen Feuchte-Sensor', auch wenn eine Feuchte-Regel erfüllt ist.
- Szenario: Person hat am Gerät nur eine Batterie- oder Lufttemperatur-Regel (oder eine Feuchte-Regel, die wegen for_minutes/ohne plausiblen Wert nicht prüfbar ist). Sie tippt 'Brauchst du Wasser?' und liest 'Im Moment nicht, meine Erde ist feucht genug.' Die Erde kann staubtrocken sein. Das ist eine Aussage über den Zustand der Pflanze ohne Messung. Das Projekt hat diese Klasse schon zweimal als Fehler benannt (v33.36 'Keine Daten ist nicht keine Gefahr', v33.47 'niemand widerspricht ist nicht niemand konnte etwas sagen').
- Vorschlag: Zustand je Bereich führen (wasser, licht, luft, sonstiges), jeweils verletzt / erfüllt / nicht prüfbar / keine Regel. Die Antworten und 'Mir geht es gut' lesen nur ihren eigenen Bereich. 'Feucht genug' nur, wenn mindestens eine soil_moisture-Regel erfüllt ist und keine verletzt oder offen. Sonst 'Dazu habe ich keine Messung.' Batterie, Tankstand, Regen und pH zählen weder zu 'gut' noch zu 'teilweise'. Der Satz 'ich messe X nicht' kommt nur, wenn für X wirklich keine Regel und kein Wert da ist. stimme_check braucht je einen Fall pro Verwechslung (battery-only, nicht prüfbar plus Batterie, zwei Verstöße).


### W2 · blocker · BESTÄTIGT

**Alter des Messwerts und stumme Sensoren werden ignoriert: 'Mir geht es gut' über einen 30 Tage alten Wert**

- Ort: /tmp/claude-0/pr376/index.html:42438 ('if (z.op === \'stale\') return;'), gsRegelnPruefen 29889-29937 (kein Altersvergleich ausser op stale)
- Skeptiker: bestätigt (blocker), bestätigt (wichtig)
- Beleg: gsRegelnPruefen nimmt den letzten plausiblen Wert ohne Altersgrenze (29921, 'letzter = werte[werte.length - 1]'). Die Stimme wirft das Ergebnis der stale-Regel (verletzt = Sensor schweigt) mit 'return' weg. Mit der echten gsRegelnPruefen in node (t2.js): Fall 1, Feuchte 45 % vor 30 Tagen, Regel below 20 -> 'gut', 'Mir geht es gut.', Wasser: 'Im Moment nicht, meine Erde ist feucht genug.' Fall 6, Sensor mit interval_s 900 seit 10 Tagen still, stale-Regel verletzt, status 'lost' -> trotzdem 'gut'. Zum Vergleich: gsLinaZahlen (index.html:~29290 ff. im Lina-Block) schreibt 'letzter Wert vor N h' und 'N Regeln nicht prüfbar — keine Aussage'. Die Stimme tut beides nicht.
- Szenario: Der häufigste Fall ist ein Gerät von Hand (kind manual): man trägt alle paar Wochen einen Wert ein. Danach sagt die Pflanze monatelang 'Mir geht es gut' und 'feucht genug', 'im Moment'. Ein ausgefallener Sensor (Batterie leer, status 'lost') ändert nichts.
- Vorschlag: Alter je Regel mitführen (gsRegelnPruefen liefert Zeit nur im Text grund; ein Feld alter_min oder ts ergänzen). Über einer Grenze (z. B. 3 x interval_s bei Sensoren, ein fester Wert wie 48 h bei Hand-Geräten, als benannte Konstante mit Quelle) ist die Regel für die Stimme 'veraltet' und zählt wie nicht prüfbar. Eine verletzte stale-Regel macht den Zustand zu 'Mein Sensor schweigt seit N Tagen' statt zu 'gut'. Jeder Zustandssatz nennt Wert und Zeit ('zuletzt 12 % vor 3 Std.') wie gsRegelnPruefen es im grund tut.


### W3 · wichtig · BESTÄTIGT

**Licht-Regel zu wenig Licht kippt jeden Abend: 'Mir fehlt Licht. Stell mich heller.' um 0 lux**

- Ort: /tmp/claude-0/pr376/index.html:42425 (Zuordnung light below -> zu_wenig_licht), 30151-30180 (gsSchwellwertVorlagen: light below lightMin aus der Artenliste), 30479-30483 (_gsMwRegelAusFormular setzt kein for_minutes)
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: gsRegelnPruefen kennt keine Tageszeit. gsSchwellwertVorlagen schlägt aus der Artenliste 'light below <lightMin> lux' vor, die Regel entsteht mit for_minutes 0 (gsRegelAnlegen 29870, das Formular reicht keine Dauer durch). Mit der echten gsRegelnPruefen (t2.js, Fall 2): Regel light below 2500, letzter Wert 0 lux -> Zustand 'zu_wenig_licht', Satz 'Mir fehlt Licht. Stell mich heller.'
- Szenario: Person mit Lichtsensor übernimmt die Artenlisten-Vorlage. Abends oder nachts geöffnet, ist der letzte Wert 0 lux, und die Pflanze bittet um mehr Licht. Am nächsten Morgen steht 'gut' im Verlauf, weil der Zustand wechselt. Der Verlauf zeichnet damit den Tagesgang des Sensors nach, nicht die Pflanze.
- Vorschlag: Licht-Urteil nur für Werte in einem Tagesfenster rechnen (Sonnenstand/Tageslicht aus bekannten Daten, sonst 'nicht prüfbar' mit Grund 'dunkel') oder eine Mindestdauer verlangen. Bis dahin 'zu_wenig_licht' nicht aus einem einzelnen Wert ableiten. Der Satz sollte die Zahl nennen ('zuletzt 0 lux um 22:10').


### W4 · wichtig · NICHT BESTÄTIGT

**Stimme ist eine dritte Rechnung neben Tagesplan/Kalender/Alarm und widerspricht ihnen nach Erledigen, Verschieben und Regen**

- Ort: /tmp/claude-0/pr376/index.html:42434-42445 (gsPflanzenStimmeLage); Gegenstellen: 10470 und 10605 (Erledigen löscht vorgezogenAuf), 29983-29985 (gsSensorAufgabenAbgleich), 31247-31254 (R2 Regen übernimmt das Giessen), 30188 ff. (gsGiessBestaetigung), 31136-31143 (Kalender-Alarm)
- Skeptiker: nicht bestätigt (kein_fund), nicht bestätigt (kein_fund)
- Beleg: Der Tagesplan hängt 'Giessen' über vorgezogenAuf an die verletzte Regel, aber Erledigen (gsQuickDone, 10470/10605) löscht vorgezogenAuf, und die Verschiebung der Person gewinnt (getDaysUntilDue). Die Stimme liest nur gsRegelnPruefen. Sie kennt weder lastDone noch snoozedUntil noch gsGiessBestaetigung noch das Wetter (R2: 'Regen übernimmt: N mm bis jetzt'). gsSensorAlarmeMelden und sensor-push melden nur Regeln mit action notify und mit Cooldown, die Stimme nimmt jede Aktion. Bei Hand-Messwerten bleibt die Regel bis zur nächsten Eingabe verletzt.
- Szenario: Die Person giesst und hakt in 'Heute zu tun' ab. Der Tagesplan ist leer. Sie öffnet die Stimme: 'Ich habe zu wenig Wasser. Bitte giess mich.' Gleiches nach 'Verschieben' oder nach 8 mm Regen draußen (Kalender sagt 'Regen übernimmt'). Das ist die Klasse v32.87 'zwei Rechnungen für dieselbe Frage'.
- Vorschlag: Die Stimme ruft dieselbe Rechnung wie der Tagesplan, statt eine eigene zu führen. Sie liest den Aufgaben-Zustand der Pflanze (_gsTaskDays(p.tasks.water)) und gsGiessBestaetigung mit, und eine Messung, die älter ist als das letzte Giessen, ergibt 'seit dem Giessen kein neuer Wert' statt 'Bitte giess mich'. kalender_check/sensor_check brauchen einen Fall 'Erledigt, dann Stimme'.

- Gegenstimme: W4 ist als Fund nicht haltbar. Die Gegenstellen, die er selbst nennt, belegen das Gegenteil.

1. Es ist keine dritte Rechnung. Die Stimme ruft gsRegelnPruefen (index.html:42437). Dasselbe tun das Dashboard (30331), der Kalender-Alarm (31138), Linas Kontext (93600), gsSensorAufgabenAbgleich (29963) und gsSensorAlarmeMelden (30025). Die Stimme ist der sechste Leser derselben Funktion. Sie rechnet nur Messgrösse auf Satz um (gsStimmeUrteil). Die Frage "Wie ist der Sensorzustand?" hat also genau eine Antwort.

2. Der Kalender-Alarm widerspricht der Stimme nicht (31136-31143). Er nimmt jede verletzte Regel von heute, ohne Aktionsfilter und ohne lastDone, snoozedUntil oder Giessen-Bestätigung. Nach Erledigen oder Verschieben bleibt dort "⚠️ Gerät: Bodenfeuchte unter X" stehen, genau wie bei der Stimme. Dasselbe gilt für Dashboard und Lina. Nur der Tagesplan schweigt. Ich habe getDaysUntilDue a

- Gegenstimme: W4 ist als formuliert nicht haltbar. Die Beobachtung stimmt, die Deutung als „dritte Rechnung, die widerspricht" nicht. Ein kleiner Rest bleibt, aber das ist ein anderer Fund. Alle Zeilen beziehen sich auf /tmp/claude-0/pr376/index.html.

**Was stimmt.** gsPflanzenStimmeLage (42434-42445) liest weder p.tasks noch lastDone, snoozedUntil, gsGiessBestaetigung oder das Wetter. Mit node auf den herausgeschnittenen getDaysUntilDue gerechnet: Nach dem Erledigen (lastDone jetzt, vorgezogenAuf Mitternacht heute) liefert der Tagesplan 7 Tage. Nach einer Verschiebung um 2 Tage liefert er 2. Die Stimme sagt bei unverändert trockener Messung weiter „Bitte giess mich".

**Widerlegt: „dritte Rechnung".**
- Die Stimme rechnet nichts selbst. Sie ruft dieselbe einzige Regelprüfung gsRegelnPruefen auf wie der Kalender-Alarm (31136-31143), gsSensorAufgabenAbgleich (29952 ff.) und gsSensorAlarmeMelden (30018


### W5 · wichtig · BESTÄTIGT

**Pflegeanweisung 'Bitte giess mich' aus einer beliebigen Schwelle der Person, ohne Herkunft und ohne Bezug zur Art**

- Ort: /tmp/claude-0/pr376/index.html:42450 (Satz zu_wenig_wasser), 42434-42445 (keine Art-/Pflanzendaten gelesen), 30151-30180 (Vorlage 'verlauf' = eigenes 14-Tage-Tief)
- Skeptiker: bestätigt (klein), bestätigt (klein)
- Beleg: In den Funktionen der Stimme kommen weder p.water noch _gsArtZuPflanze noch Kulturdaten vor (nur Regeln und Zustände). Eine Feuchte-Schwelle kommt nie aus Artendaten (Kommentar bei gsSchwellwertVorlagen: 'NIE eine Feuchte-Schwelle aus Artendaten'), sie ist die Zahl der Person oder ihr eigenes 14-Tage-Tief ('verlauf'-Vorlage, op below, threshold = min). Der Satz übernimmt Regeltext, Wert und Zeit nicht, obwohl gsRegelnPruefen sie als e.text und e.grund schon liefert. CLAUDE.md §4a.3: 'eine Anzeige, die etwas behauptet, muss sagen können, woher sie es weiß'.
- Szenario: Ein Kaktus mit Feuchte-Regel 'unter 12 %' (= 14-Tage-Tief der eigenen Messung): der erste Wert 11 % ergibt 'Ich habe zu wenig Wasser. Bitte giess mich.' Das ist ein Imperativ in Ich-Form, der nach Pflanzenstimme klingt und auf einer Schwelle ohne jede Art-Grundlage beruht. Die Person liest ein Urteil der Pflanze, nicht 'deine Regel ist verletzt'.
- Vorschlag: Den Satz als Aussage über die Regel formulieren und die Quelle zeigen: 'Meine Feuchte (Gerät X) lag zuletzt bei 11 %, unter deiner Schwelle von 12 % (heute 08:15).' Imperative ('Bitte giess mich') nur, wenn die Aufgabe auch im Tagesplan fällig ist (siehe W4). Wenn die Art in der Artenliste/p.water einen Wasserbedarf nennt, der der Regel klar widerspricht (Sukkulente), einen Hinweis statt einer Bitte zeigen oder gar nichts behaupten.


### W6 · wichtig · BESTÄTIGT

**Stimme ist nur für 'Meine Pflanzen' mit direktem plant_id-Gerät erreichbar: Garten-Geräte und Pflanzungen sind tot**

- Ort: /tmp/claude-0/pr376/index.html:42538 (openPlantDiary: myPlants.find), 42601 (einziger Einstieg), 29941 (_gsPflanzeGeraete: Garten-Zweig braucht p.gardenId), 30304 (Formular bietet auch Pflanzungen und Gärten an), 80314-80321 (gardenId nur an Pflanzungen)
- Skeptiker: bestätigt (klein), nicht bestätigt (info)
- Beleg: gsPflanzenStimmeOeffnen und gsPflanzenStimmeFragen nutzen _gsPflanzeFinden (beide Listen), aber der einzige Aufruf steht in openPlantDiary, das nur myPlants kennt (der Kommentar bei Z.30980 sagt es ausdrücklich: 'openPlantDiary kennt nur Meine Pflanzen'). myPlants tragen kein gardenId (grep: gardenId nur an Pflanzungen), der Garten-Zweig von _gsPflanzeGeraete trifft also nie. node (t2.js, Fall 5): myPlant ohne gardenId bei Garten-Gerät -> 0 Geräte, Pflanzung mit gardenId -> 1. Das Gerätformular zeigt als Beispiel 'Hochbeet Nord' und bietet beim Gerät 'Garten' und 'Pflanze (Garten)' an. Kein Gartentagebuch (openGartenTagebuch 10756) und kein Foto-Verlauf hat den Knopf.
- Szenario: Wer einen Bodensensor an ein Hochbeet oder an eine Pflanzung koppelt (der typische Fall), findet nirgends eine Stimme. Wer nur 'Meine Pflanzen' mit plant_id nutzt, sieht sie. Der halbe Code (Pflanzungen, Garten-Geräte) ist unerreichbar, und die Beschreibung 'die Pflanze spricht' stimmt für die meisten Sensor-Setups nicht.
- Vorschlag: Den Einstieg auch an der Pflanzung (openPlantingDetail) und an der Pflanzenkarte der Garten-Ansicht anbieten, oder die erste Scheibe ehrlich auf 'Meine Pflanzen' begrenzen und _gsPflanzeGeraete im Stimme-Pfad auf plant_id einschränken. Dazu ein Fall in stimme_browser_check mit Pflanzung.

- Gegenstimme: Die Tatsachen stimmen, der Fund als "wichtig" nicht. Selbst nachgestellt (node-Auszug des Praedikats aus index.html:29941): ein myPlant ohne gardenId findet ein Garten-Geraet nicht (0), eine Pflanzung mit gardenId findet es (1). Es gibt auch nur den einen Einstieg (index.html:42601 in openPlantDiary, das nur myPlants kennt), und openPlantingDetail (80492) hat keinen Stimme-Knopf. Das ist aber eine Umfangsgrenze, kein Fehler. (1) Der Code nennt sich selbst "erste Scheibe" (42413), und der Browser-Pruefstand prueft ausdruecklich nur "Meine Pflanzen". Der zweite Vorschlag des Funds, "die erste Scheibe ehrlich auf 'Meine Pflanzen' begrenzen", beschreibt also schon den Ist-Zustand. (2) Die Person liest nichts Falsches. Bei einem myPlant ohne Geraet sagt die Pflanze "Ich habe keinen Sensor ..." (_gsStimmeSatz, default-Zweig), und das stimmt fuer diese Pflanze. myPlants haben nirgends ein garde


### W7 · wichtig · BESTÄTIGT

**'Die Pflanze spricht von sich aus' ist falsch beschrieben: nur beim Öffnen, Verlauf ohne Zeit, keine Benachrichtigung**

- Ort: /tmp/claude-0/pr376/index.html:42484-42494 (gsPflanzenStimmeOeffnen), 42512-42523 (_gsStimmeRender)
- Skeptiker: bestätigt (klein), nicht bestätigt (kein_fund)
- Beleg: Einziger Schreiber des Verlaufs sind gsPflanzenStimmeOeffnen und gsPflanzenStimmeFragen (grep nach gs_pflanzen_stimme/_gsStimme*/gsPflanzenStimme: keine anderen Aufrufer, auch keiner in gsNotif, sensor-push oder gsSensorAlarmeMelden). ts ist der Zeitpunkt des Öffnens ('new Date().toISOString()'), nicht der Zustandswechsel, und _gsStimmeRender zeigt nur e.text, keine Zeit. Die Kommentare sagen 'Die Pflanze spricht von sich aus nur, wenn sich ihr Zustand geaendert hat'.
- Szenario: Wechselt der Zustand gut -> trocken -> gut zwischen zwei Öffnungen, steht nichts im Verlauf. Wechselt er vor 5 Tagen und die Person öffnet heute, liest sie 'Ich habe zu wenig Wasser' ohne Datum. Sensor-Alarm, Push und Tagesplan melden denselben Zustand, die Stimme nie. 'Von sich aus' hieße: ohne dass die Person schaut. Das passiert hier nicht.
- Vorschlag: Die Beschreibung (Kommentar und Release-Text) auf 'antwortet, wenn du fragst' ändern. Wer 'von sich aus' will, muss an die Stelle hängen, die Zustandswechsel sieht (gsSensorAufgabenAbgleich / Eintragsweg), mit dem Messzeitpunkt statt der Öffnungszeit, und das Datum im Verlauf anzeigen. Dazu die Doppel-Frage klären: gleiche Meldung wie sensor_alert oder Verlinkung dorthin, nicht eine zweite.

- Gegenstimme: Die Tatsachen im Beleg stimmen, aber der Schluss "falsch beschrieben, wichtig" trägt nicht.

Bestätigt habe ich:
- Die einzigen Schreiber des Verlaufs sind gsPflanzenStimmeOeffnen (index.html:42484) und gsPflanzenStimmeFragen (:42525). Der einzige Aufrufer ist der Knopf in openPlantDiary (:42601). Eine Suche im ganzen Repo findet `gs_pflanzen_stimme`, `gsPflanzenStimme` und `gsStimmeUrteil` nur in index.html und den zwei neuen Prüfständen. Weder sw.js noch supabase/functions noch gsSensorAlarmeMelden (:30018) oder gsSensorAufgabenAbgleich (:29952) rufen etwas davon auf.
- `ts` ist `new Date().toISOString()` beim Öffnen (:42492), und _gsStimmeRender zeigt nur `e.text` (:42512-42523). Per node nachgespielt: gut → trocken → gut zwischen zwei Öffnungen lässt keinen Eintrag zurück. Ein Wechsel vor 5 Tagen bekommt die Öffnungszeit als Stempel.

Dagegen spricht:
1. Der Wortlaut ist wahr. Das ei


### W8 · wichtig · BESTÄTIGT

**Stimme-Fenster ist keine Schicht der Zurück-Regel: Android-Zurück/Escape schließt das Tagebuch DARUNTER**

- Ort: /tmp/claude-0/pr376/index.html:42484-42510 (Fenster am body, ohne Klasse gs-dyn-overlay, nicht in GS_DISMISSIBLE_OVERLAYS 27724), gsZurueck / _gsZurueckSchichten 27925-27970
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: _gsZurueckSchichten sammelt .gs-dyn-overlay, die Ids aus GS_DISMISSIBLE_OVERLAYS (enthält 'plant-diary-modal', nicht 'plant-stimme-modal'), .modal-overlay.open und GS_VOLLBILD_OVERLAYS. Das Stimme-Fenster ist keine davon. Beide Fenster haben z-index 99998. Mit beiden offen ist die einzige Schicht das Tagebuch, und gsZurueck schließt dieses (_gsCloseOverlayGracefully -> gsDismissOverlay). Der zweite Druck findet keine Schicht mehr und liefert auf der Startseite 'app'. Nur aus dem Quelltext gelesen, nicht im Browser gefahren. CLAUDE.md §4d nennt das als Regel ('Ein Fenster, das nicht über openModal läuft, ist für jede Regel unsichtbar … trägt es ein'). Kein Prüfstand zwingt die Eintragung für dynamische Dialoge, der Fehler bleibt also grün.
- Szenario: Android-App, Person tippt Stimme, dann Zurück: das Tagebuch verschwindet, die Stimme bleibt stehen. Beim zweiten Zurück verlässt sie die App, während die Stimme noch zu sehen ist. Ebenso räumt switchTab das Fenster nicht ab (gsDismissOrphanOverlays kennt es nicht). Abmelden räumt es nur über den allgemeinen Sweep (_gsAbmeldenFenster, display:none), es bleibt im DOM.
- Vorschlag: 'plant-stimme-modal' in GS_DISMISSIBLE_OVERLAYS aufnehmen (und einen Schließen-Knopf mit data-gs-close geben), oder das Fenster mit gsRegisterOverlay anmelden, wie die Foto-Ansicht (gsFotoAnsicht). android_check/offline-Fall: Zurück schließt zuerst die Stimme.


### P1 · wichtig · BESTÄTIGT

**sicherheit_check 92_onclick Fall 1 wird rot: 'k' roh in einem onclick-String**

- Ort: /tmp/claude-0/pr376/index.html:42506 ('\',\'' + k + '\')')
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Selbst ausgeführt: require('./scripts/sicherheit/_onclick_suche.js'), dieselbe Suche wie 92_onclick (nurSkript, ohneChangelog, finde, klasse) auf index.html. PR-Stand: 1 verbotene Stelle im Handler, 'Z.42506 sq "k"'. origin/main: 0. Die Regel ZAHL erkennt nur i, j, idx, index, Number(...), parseInt(...), .length. CLAUDE.md §3.6 nennt genau diesen Fehler: 'die erste Fassung hielt k und tag für Zähler, beides sind Schlüssel aus Daten.' k stammt hier aus Object.keys(_GS_STIMME_FRAGEN), ist also tatsächlich harmlos. Der Prüfstand urteilt nach Bauform.
- Szenario: CI läuft auf dem PR, 92_onclick 'Suche · im ganzen index.html steht kein Wert mit HTML-Escape allein (oder roh) in einem JS-String' meldet '1 Stellen: Z.42506 k' und färbt sicherheit_check rot.
- Vorschlag: '\',\'' + _gsOcStr(k) + '\')' schreiben. Das kostet nichts und hält die Regel ein (alternativ einen Index statt des Schlüssels übergeben).


### P2 · wichtig · BESTÄTIGT

**austausch_check B1 wird rot: die zwei neuen *_check-Dateien stehen nicht in pruefstaende.sh, STATUS §1 zählt 48**

- Ort: /tmp/claude-0/pr376/scripts/austausch_check.js:187-196, scripts/pruefstaende.sh, STATUS.md:19508
- Skeptiker: bestätigt (wichtig), bestätigt (wichtig)
- Beleg: Nachgerechnet mit der Regex aus runZeilen und der Schleife aus B1: 'B1 rot: stimme_browser_check.js' und 'B1 rot: stimme_check.js' (kein 'stimme' in pruefstaende.sh). ZAHLEN prüft zusätzlich STATUS §1: dort steht '**48** `*_check` in `scripts/`', gemessen sind jetzt 50 (ls scripts/*_check.* | wc -l = 50), die run-Zeilen stehen auf 48. Der PR ändert weder pruefstaende.sh noch STATUS.md.
- Szenario: CI fährt austausch_check -> B1 rot. Trägt man nur die zwei run-Zeilen nach, ist B1 wegen STATUS-Zahlen (50 Dateien, 50 run-Zeilen) weiter rot, bis STATUS.md §1 beide Zahlen nachzieht.
- Vorschlag: run-Zeilen für stimme_check (reines Node) und stimme_browser_check (Playwright) in pruefstaende.sh ergänzen, STATUS.md §1 auf 50 / 'fährt **alle 50**' ziehen, STATUS-Eintrag mit 'Offen:'/'Nicht geprüft:' (dort auch W1/W2 nennen).


### Kleinere Funde (nicht von Skeptikern geprüft)

- **K1** (klein) Kein Gerät (der Normalfall): ehrlicher Satz, aber Sackgasse ohne Weg zu 'Gerät koppeln', plus ein gespeicherter Eintrag je Pflanze — Ort: /tmp/claude-0/pr376/index.html:42457, 42484-42498; Weg: gsMesswerteOeffnen 30281, MENU_ITEMS 61115 — Beleg: Ohne Gerät ist der Zustand 'nicht_geprueft', der Satz 'Ich habe keinen Sensor, deshalb weiss ich nicht, wie es mir geht.', und die drei Schnellfragen antworten 'Das kann ich nicht sagen, ich habe keinen Feuchte-Sensor.' / 'ich messe mein Licht nicht.' Das Fenster enthält keinen Knopf und keinen Hinweis auf gsMesswerteOeffnen ('Messwerte' / 'Gerät anlegen', Kalender 31605 und Menü 61115 kennen den Weg). Der Satz erwähnt auch nicht, dass ein Gerät 'von Hand' reicht (mw_untertitel: 'bis der erste S — Vorschlag: Im Leerzustand einen Knopf 'Messwerte öffnen / Gerät anlegen' (gsMesswerteOeffnen) und einen Satz, dass auch Handmessungen zählen. Für Pflanzen ohne Gerät keinen Verlaufseintrag schreiben (der Zustand ist nicht 'gesagt', sondern 'nichts da').

- **K2** (klein) Voller Speicher: die berechnete Antwort wird nicht angezeigt, und der Rettungsweg ist in speicher_check nicht eingetragen; Verlauf verwaist nach Löschen — Ort: /tmp/claude-0/pr376/index.html:42462-42465, 42493, 42510, 42512-42523, 42525-42533; deletePlant 42763 ff. — Beleg: _gsStimmeSchreiben prüft korrekt '!== false' (CLAUDE.md §3.5). Bei false kommt nur der Toast, danach liest _gsStimmeRender aus dem Speicher (_gsStimmeVerlauf -> safeGetItem), nicht aus der lokalen Liste v. Die neue Nachricht beziehungsweise Frage und Antwort erscheinen nie, 'Noch nichts gesagt.' bleibt stehen. In scripts/speicher_check.js (grep) steht kein Fall für den Weg, der die Regel verlangt ('Wer einen neuen Rettungsweg baut, trägt ihn dort ein'). deletePlant und der Friedhof räumen gs_pfl — Vorschlag: Bei false die Antwort aus v rendern (der Verlauf der Sitzung bleibt sichtbar) und den Toast behalten. Einen Fall in speicher_check eintragen (Schreibversuch im Protokoll sehen). Beim Löschen einer Pflanze den Verlauf mitnehmen.

- **K3** (klein) Gerätezustand wird der Pflanze in den Mund gelegt: Batterie/Tankstand/Bodentemperatur/Regen -> 'Mit einem Messwert stimmt etwas nicht'; Frost -> 'Die Luft passt mir nicht' — Ort: /tmp/claude-0/pr376/index.html:42420-42432, 42456 — Beleg: gsStimmeUrteil kennt nur soil_moisture, light, air_humidity, air_temp. Jede andere verletzte Regel gibt 'unbekannt' ('Mit einem Messwert stimmt etwas nicht, aber ich kann es nicht genauer einordnen.'). Das gilt auch für battery below 20 (Gerät), water_level (Tank), soil_temp below (Vorlage 'Keimung ab X °C' aus Kulturdaten) und rain. Node: Fall C und D. air_temp (auch ein Frost-Alarm) und air_humidity werden beide 'Die Luft um mich passt mir gerade nicht.' — Vorschlag: Geräte-Größen (battery, water_level) als Gerätehinweis führen ('Batterie von Gerät X schwach'), nicht als Pflanzenzustand. Bei air_temp die Zahl und die Richtung nennen ('zu kalt'/'zu warm').

- **K4** (klein) Die drei Schnellfragen sind für fr/it/en nicht übersetzbar, und der Verlauf speichert fertigen Text — Ort: /tmp/claude-0/pr376/index.html:42483, 42506, 42527, 42530; Sammler gsI18nMeldungenAusQuelltext 17606 — Beleg: Der Sammler liest nur Literale als ERSTES Argument von _gsSatz/gsToast/... (re1). Die Fragen stehen in einem Objekt (_GS_STIMME_FRAGEN) und gehen als Variable in _gsSatz(_GS_STIMME_FRAGEN[k]); ihre Phrasen werden nie eingesammelt. Die Sätze in _gsStimmeSatz/_gsStimmeAntwort sind Literale und werden gefunden. Verlauf: gespeichert wird e.text, der übersetzte Satz zum Zeitpunkt. Nach einem Sprachwechsel stehen alte Zeilen in der alten Sprache. i18n_check bleibt grün (das erste Argument der gsToast- — Vorschlag: Die Fragen als _gsSatz('Wie geht es dir?') mit Literal an der Aufrufstelle schreiben. Im Verlauf den Zustand (z) speichern und den Text beim Zeichnen bilden.

- **K5** (klein) Die neuen Prüfstände decken W1 bis W3 nicht ab; ein Absturz von stimme_browser_check ist nur eine Warnung — Ort: /tmp/claude-0/pr376/scripts/stimme_check.js:20-47, scripts/stimme_browser_check.js:76-80, scripts/pruefstaende.sh (rc 2) — Beleg: stimme_check ruft gsStimmeUrteil mit erfuellt/unklar als nackten Zahlen und kennt weder Messgrößen noch das Alter, _gsStimmeAntwort und gsPflanzenStimmeLage werden gar nicht geprüft (13 grün, selbst gelaufen). stimme_browser_check prüft nur Feuchte unter Schwelle und 'ohne Sensor'. Er endet bei einer Ausnahme mit process.exit(2), und pruefstaende.sh zählt Exit 2 als 'nicht prüfbar' (Warnung), nicht als rot. — Vorschlag: Fälle: nur Batterie-Regel, alter Wert, stumme stale-Regel, zwei Verstöße, Nacht, nach Erledigen. Bei einer Ausnahme Exit 1.

- **I1** (info) Lina: dieselben Regeln, aber Lina nennt Alter und 'nicht prüfbar', die Stimme nicht; Verlauf nicht im Kontext — Ort: /tmp/claude-0/pr376/index.html: gsLinaZahlen (Block 'Alarme:' / 'letzter Wert vor N h'), unverändert durch den Diff — Beleg: gsLinaZahlen schreibt je Gerät 'letzter Wert vor N h' und bei offenen Regeln 'keine Aussage über verletzte Regeln'. Der Diff berührt weder gsLinaZahlen noch gsLinaContext. Das Verlauf-Objekt ist für Lina unsichtbar. — Vorschlag: Nach W2 reicht es, wenn beide dieselbe Altersgrenze benutzen (eine Konstante, die gsLinaZahlen und die Stimme teilen).

- **I2** (info) Rechenzeit: ein Neuaufbau pro Öffnen und pro Frage, unkritisch — Ort: /tmp/claude-0/pr376/index.html:29889-29937, 29600 ff. (gsMesswerte), 42434-42445 — Beleg: gsRegelnPruefen ruft je Regel gsMesswerte, das den ganzen Blob gs_messwerte (Deckel GS_MESSWERTE_MAX 2000) neu parst, filtert und sortiert. Gemessen in node mit 2000 künstlichen Einträgen (299 KB JSON): 1,2 ms je Abfrage. 10 Geräte x 4 Regeln = 40 Abfragen = 47 ms am Desktop, auf einem Mittelklasse-Telefon grob das Vier- bis Sechsfache (Schätzung, nicht gemessen). Je Pflanze zählen nur ihre eigenen Geräte, also meist 1 bis 3. Dasselbe Muster nutzen Dashboard, Kalender und Lina. — Vorschlag: Keine Änderung nötig. Wenn W2 die Altersrechnung in gsRegelnPruefen verlegt, dort gleich einmal je Gerät parsen.

- **I3** (info) Was ich am Quelltext geprüft habe und NICHT rot wird — Ort: scripts/robust_check.js (C2), storage_check.js, wiring_check.js, i18n_check.js, nutzersicht_check.js (E5), versprechen_check.js, sync_check.js, speicher_check.js, sensor_check.js, kalender_check.js — Beleg: robust_check C2: jede neue Funktion hat einen Aufrufer (onclick-Strings und window.-Zuweisungen zählen zusätzlich). storage_check: 'gs_pflanzen_stimme' steht in GS_USER_KEYS (Z.90429) und als Literal im Quelltext (E), kein Eintrag in GS_KEEP_ON_LOGOUT, damit A bis D grün. wiring_check Richtung 1/2/3: onclick-Ziele existieren, 'plant-stimme-modal' wird über m.id = erzeugt, 'stimme-verlauf' über id="…", der Öffner hat einen Parameter und wird nicht aufgerufen. i18n_check: kein Fragment ('gsToast(_ — Vorschlag: Der Koordinator fährt sicherheit_check (92_onclick) und austausch_check (B1) als die zwei erwarteten Rotstände.
