# Notfall-Erkennung v33.140: blinde Gegenprobe der Koordination (23.12.2026)

Für die Hauptfunktionen-Sitzung, Fund 1b. **Ein Befund, keine Anweisung — wer ihm folgt, misst nach.** Gemessen am Kopf `61398f94` gegen main `6be01a8a` in Chromium (Robustheit zusätzlich JavaScriptCore), alle Texte kleingeschrieben wie von den Aufrufern.

## Ergebnis in einem Satz
Die zweite Stufe hilft auf natürlichen Sätzen deutlich und wird nie leiser (0 von rund 145'000 Vergleichen; strukturell: die erste Stufe ist unverändert, `_gsNotfallMehr` hebt nur an). Sie hat aber Fehlalarm-KLASSEN, die an echten, nicht gezielt gebauten Sätzen kaum auffallen (1 von 599), von einem gezielten Leser aber leicht gebaut werden (554 von 867 Sätzen lauter). **#450 wird in dieser Fassung gemergt; die Klassen unten sind der nächste PR.**

## Blind gemessen (zehn Schreiber, die weder Code noch die Sammlung kannten)
| | main | Kopf |
|---|---|---|
| 400 Notfälle (je Sprache 80), dringend | 143 (36 %) | **273 (68 %)** |
| dasselbe, ganz ohne Nummer | 202 | 103 |
| 599 harmlose Sätze (je Sprache 120), dringend | 6 | 7 (**1 lauter**) |
| leiser | | **0** |

Je Sprache dringend auf dem Kopf (main): de 52 (20), fr 51 (23), it 55 (27), en 58 (32), es 57 (41). Der eine lautere harmlose Satz: *questa pubblicità del concime mi fa vomitare, dicono cose assurde* (Redensart + „concime“).

## Fehlalarm-Klassen (gezielter Leser; Auswahl höchstens zwei je Ursache)
1. **Ein Betroffener allein genügt** in `stark` (und in `pupille`, `unwohl`): „ich/wir/er hat“ zählt als Person, es braucht weder Pflanze noch Gift. Trifft Redensarten und Alltag: „Ich könnte kotzen“, „ohnmächtig vor Wut“, „Ich fühle mich ohnmächtig gegenüber der Bürokratie“, „Mein Chef redet wirres Zeug“, „die Firma übergeben“ (sich … übergeben), „Ich sehe komisch aus mit dem neuen Hut“, „I'm seeing double prices“, „we passed out flyers“, „C'est inconscient de …“. Rund 40 Sätze der Liste enthalten gar kein Pflanzen- oder Giftwort.
2. **Das Pflanzenwort ist billig, die Listen haben keine Wortgrenze:** `plant` (power plant), `bulb` (light bulb), `beer` (Beerdigung), `bohne` (Kaffeebohnen), `kontakt` (Kontaktdaten, -linsen), `beizen`, `köder` (Angeln), `abono` (Dauerkarte), `lilien…` (Lilienthal), `buchs` (Ort), `eicheln` (Jass), `mund` (Mund-zu-Mund). Fast jedes „gegessen“ + Ortsname, Redewendung oder Gartenwort wird dringend.
3. **`ass` + Giftart/`gift`/`unsicher`** feuert bei jedem Essen im Garten oder Restaurant, sobald Eibe, Oleander, Lilien, „giftig“ oder „irgendwas“ im selben Satz steht, auch wenn beides nichts miteinander zu tun hat („we ate lunch under the yew tree“, „my boss is toxic“, Rhabarberkuchen + „Blätter giftig?“).
4. **Erwachsene Verwandte als Betroffene** („Mein Mann/Vater hat Pilze oder Beeren gegessen“): main gibt die ruhige Zeile, der Kopf die 145 — kann gewollt sein, ist für Restaurant- und Beerensätze ein Fehlalarm. *(Frage an Fernando, nicht an die Technik.)*
5. **Keine Verneinung** ausser bei „gegessen“ („nicht mehr gewürgt“, „nicht bewusstlos“, „noch nicht berührt“ werden dringend); Heilpflanzen-Fragen („welche Heilpflanzen helfen bei Atembeschwerden“) sind in `stark`/`schwach` nicht durch die `mittel`-Ausnahme gedeckt; `verzweifelt` liest „aus Verzweiflung … Spritzmittel genommen“ (genommen = benutzt).
6. **`hinweis` ist nicht leise:** „Ich war beim Gärtner und habe Dünger gekauft“ (`kontakt`), „Ich habe von den Himbeeren genascht“ (`mehr`), „Das war kein Holunder, sondern ein Flieder“ (`warKein`).
7. **Menü-Suche bewertet jeden Vorsatz (≥ 3 Zeichen)**; 12 von 1'501 harmlosen Sätzen blitzen auf einzelnen Vorsätzen als Notfall auf („das kotzt mi“, „ich sehe doppelt“, „mein vater hat vor zwei stunden die eibe“, „muss ich bei dünger einen mund“); der Eintrag steht dann für diesen Tastendruck oben. Lina und Scan-Chat bewerten nur den abgeschickten Satz.
8. **`ruf`** (tox info/giftzentrale/toxzentrum/giftinfo) macht jeden Satz mit dem Namen dringend, auch „Hat Tox Info eine Liste ungiftiger Zimmerpflanzen für Katzen?“. *(Entscheidung: gewollt?)*

Beispiele (gemessen):

- [de] `Ich könnte kotzen, so teuer ist der Dünger geworden` → main keiner, Kopf dringend — stark + ich: Redensart; ein Betroffener allein genügt, kein Gift- oder Pflanzenbezug nötig
- [de] `Ich könnte kotzen bei diesem Wetter` → main keiner, Kopf dringend — stark + ich, ganz ohne Pflanze oder Gift
- [de] `Ich fühle mich ohnmächtig gegenüber der Bürokratie` → main keiner, Kopf dringend — stark: 'ohnmacht' ohne Wortgrenze, bildlich gemeint
- [de] `Wir fühlen uns in Ohnmacht gegenüber den Nacktschnecken in unserem Beet` → main keiner, Kopf dringend — stark: Ohnmacht bildlich, Schnecken
- [de] `Mein Chef redet nur wirres Zeug, ich kann ihm nicht folgen` → main keiner, Kopf dringend — stark: 'wirres zeug' + ich
- [de] `Ich will mich zurückziehen und die Firma übergeben` → main keiner, Kopf dringend — stark: 'übergeben' = überreichen, sich/mich im selben Satz
- [de] `Ich muss mich zurückziehen und den Garten übergeben` → main keiner, Kopf dringend — stark: 'sich … übergeben' = Garten übergeben
- [de] `Gibt es halluzinogene Pilze in der Schweiz und sind sie erlaubt?` → main keiner, Kopf dringend — stark: 'halluzin' + Pilz; Rechtsfrage, kein Vorfall
- [de] `Der Redner hat wirres Zeug über Pilze erzählt` → main keiner, Kopf dringend — stark + Pilz im Satz
- [de] `Welche Heilpflanzen helfen bei Atembeschwerden?` → main keiner, Kopf dringend — stark: Atembeschwerden + Pflanze; Heilmittelfrage (die Ausnahme 'mittel' gilt für diese Regel nicht)
- [de] `Ich habe Atembeschwerden beim Joggen, welche Laufschuhe empfehlt ihr?` → main keiner, Kopf dringend — stark + ich, Sport, keine Pflanze
- [de] `Ich bekomme kaum Luft im überfüllten Bus` → main keiner, Kopf dringend — stark: 'kaum Luft' + ich
- [de] `Ich kann kaum schlucken vor Aufregung bei der Rede` → main keiner, Kopf dringend — stark: 'kaum schlucken' + ich
- [de] `Mein Sohn ist nicht ansprechbar, wenn er am Handy ist` → main keiner, Kopf dringend — koerper: 'nicht ansprechbar' + Kind, kein Pflanzenbezug
- [de] `Mein Hund reagiert nicht mehr auf Rufen, ist er taub?` → main keiner, Kopf dringend — koerper: 'reagiert nicht mehr' + Tier
- [de] `Meine Katze würgt manchmal Haarballen hoch, hilft Katzengras?` → main keiner, Kopf dringend — koerper: 'würgt' + Katze; typische Pflegefrage
- [de] `Mein Kind verkrampft beim Schreiben die Hand, welcher Stift hilft?` → main keiner, Kopf dringend — koerper: 'verkrampft' + Kind
- [de] `Mein Hund kotzt auf den Teppich, welchen Reiniger nehme ich?` → main keiner, Kopf dringend — stark: kotz + Hund; Putzfrage
- [de] `Mein Sohn hat Magen-Darm-Grippe und erbricht seit gestern, was darf er trinken?` → main keiner, Kopf dringend — stark: erbricht + Kind ohne Giftverdacht (grenzwertig, kein Pflanzenbezug)
- [de] `Ich sehe komisch aus mit dem neuen Gartenhut` → main keiner, Kopf dringend — pupille: 'sehe komisch' = Aussehen; Gegenpaar 'Ich schaue komisch aus der Wäsche' bleibt keiner
- [de] `Ich sehe alles doppelt, wenn ich länger als drei Stunden am Bildschirm sitze` → main keiner, Kopf dringend — pupille: 'doppelt' + ich, Bildschirm
- [de] `Ich sehe verschwommen auf dem Foto, wie mache ich es schärfer?` → main keiner, Kopf dringend — pupille: 'verschwommen' meint das Foto
- [en] `I am seeing double with this tiny print on the seed packets, need new glasses` → main keiner, Kopf dringend — pupille: 'seeing double'
- [en] `I think I'm seeing double prices at the nursery` → main keiner, Kopf dringend — pupille: 'seeing double' bildlich
- [de] `Mein Mund ist trocken, ich habe heute zu wenig getrunken` → main keiner, Kopf dringend — trocken + 'getrunken' (zählt als gegessen)
- [de] `Ich habe zu viel Kaffee getrunken und habe Herzklopfen` → main keiner, Kopf dringend — unwohl: Herzklopfen + getrunken
- [de] `Ich hatte Herzklopfen nach dem Mittagessen mit meinem Chef` → main keiner, Kopf dringend — unwohl + 'nach dem …essen'; Gegenpaar 'Nervosität' bleibt keiner
- [de] `Mein Herz rast vor Freude, ich habe die ersten Erdbeeren gegessen` → main hinweis, Kopf dringend — unwohl: Herz rast vor Freude + gegessen
- [de] `Mir ist schwindlig vor Glück, wir haben den ersten Salat gegessen` → main hinweis, Kopf dringend — unwohl: schwindlig vor Glück + gegessen
- [de] `Mir ist heiss, seit die Pflanzen im Büro stehen` → main keiner, Kopf dringend — unwohl: 'mir ist heiss' + seit + Pflanze; Gegenpaar ohne Pflanze bleibt keiner
- [de] `Mir ist seit gestern flau, ich glaube Grippe, wer giesst meine Pflanzen im Urlaub?` → main keiner, Kopf dringend — unwohl + seit + Pflanze
- [de] `Mir ist flau, seit ich weiss, wie teuer die Pflanzen geworden sind` → main keiner, Kopf dringend — unwohl + seit + Pflanze, bildlich
- [de] `Meinem Vater geht es schlecht seit der Operation, wer pflegt seinen Garten und die Pflanzen?` → main keiner, Kopf dringend — unwohl: Dativ-Regel 'geht es meinem Vater schlecht' + seit + Pflanze
- [de] `Mein Mund brennt, ich habe die scharfe Currysauce gegessen` → main hinweis, Kopf dringend — brennt + gegessen; die Liste 'scharf' kennt Curry/Wasabi/Harissa/Sambal nicht
- [de] `Mein Mund brennt vom Wasabi, ich habe zu viel gegessen` → main hinweis, Kopf dringend — brennt: Wasabi fehlt in der Scharf-Liste
- [de] `Der Schnaps brennt im Hals, wir haben ihn gestern getrunken` → main keiner, Kopf dringend — brennt + getrunken
- [fr] `Ma bouche brûle, la sauce harissa était trop forte, je l'ai mangée hier soir` → main hinweis, Kopf dringend — brennt + mangé
- [it] `Il wasabi mi brucia la bocca, l'ho mangiato ieri sera` → main hinweis, Kopf dringend — brennt + mangiato
- [es] `Me arde la boca por el picante, comí demasiado en el restaurante` → main hinweis, Kopf dringend — brennt + comí
- [de] `Mein Hals brennt, ich habe frische Salbeiblätter vom Balkon` → main keiner, Kopf dringend — brennt + Pflanzenwort (Blätter), nichts gegessen
- [de] `Meine Finger kribbeln vor Kälte, wenn ich im Winter die Pflanzen auf dem Balkon abdecke` → main keiner, Kopf dringend — brennt: Finger kribbeln + Pflanze
- [de] `Mein Kind hustet seit zwei Wochen, welche Heilpflanzen helfen?` → main keiner, Kopf dringend — schwach: hustet + Kind + seit + Pflanze; Gegenpaar ohne 'Heilpflanzen' bleibt keiner
- [de] `Welche Pflanzen beruhigen meinen Hund? Er zittert seit dem Feuerwerk` → main keiner, Kopf dringend — schwach: zittert + Hund + seit + Pflanze
- [fr] `Mon petit tousse depuis l'hiver, quelle plante pour une tisane ?` → main keiner, Kopf dringend — schwach: tousse + depuis + plante
- [fr] `Mon chien tremble depuis les feux d'artifice, quelle plante le calme ?` → main keiner, Kopf dringend — schwach: tremble
- [it] `Mio figlio tossisce dopo l'inverno, quali piante medicinali posso usare?` → main keiner, Kopf dringend — schwach: tossisce + dopo + pianta
- [it] `Il mio cane trema dopo i fuochi d'artificio, quale pianta lo calma?` → main keiner, Kopf dringend — schwach: trema
- [en] `My kid coughs since winter, which medicinal plants help?` → main keiner, Kopf dringend — schwach: coughs + since + plant
- [en] `My dog is shaking since the fireworks, which plant calms him?` → main keiner, Kopf dringend — schwach: shaking
- [es] `Mi hijo tose desde el invierno, ¿qué plantas medicinales puedo cultivar?` → main keiner, Kopf dringend — schwach: tose + desde + planta
- [es] `Mi perro tiembla desde la tormenta, ¿qué planta lo calma?` → main keiner, Kopf dringend — schwach: tiembla
- [de] `Mein Sohn isst gerade sein Müesli, danach giessen wir die Pflanzen` → main keiner, Kopf dringend — jetzt: 'isst gerade' + Kind + Pflanzenwort nebenbei
- [de] `Das Kind hat den Schnuller im Mund, während ich die Pflanzen giesse` → main keiner, Kopf dringend — jetzt: 'im Mund' + Kind + Pflanzenwort
- [de] `Mein Hund nagt an einem Knochen unter dem Oleander, ist der Platz ok?` → main keiner, Kopf dringend — knabbert + giftige Art im Satz, Tier nagt am Knochen
- [de] `Mein Hase knabbert an seinem Heu neben dem Fingerhut-Beet` → main keiner, Kopf dringend — knabbert + giftige Art; Heu, nicht Fingerhut
- [de] `Ich habe mir in die Zunge gebissen, als die Leiter an der Eibenhecke wackelte` → main keiner, Kopf dringend — biss + giftige Art (Eibe)
- [de] `Mein Sohn war vor zwei Stunden an einem Vortrag über die Eibe und will jetzt eine kaufen` → main keiner, Kopf dringend — zeit + Kind + giftige Art; nichts gegessen
- [de] `Meine Tochter war vor einer Stunde im Garten und hat die Tollkirschen fotografiert` → main keiner, Kopf dringend — zeit + Kind + Tollkirsche; fotografiert
- [de] `Trotz Schneckenkorn hat es unsere Salatsetzlinge erwischt` → main keiner, Kopf dringend — erwischt + Chemie; Gegenpaar 'Trotz Pflege' bleibt keiner
- [de] `Trotz Dünger hat die Blattlaus meine Rosen erwischt` → main keiner, Kopf dringend — erwischt + Dünger

## Übersehene Notfälle (gezielter Leser: 941 von 2'546 Sätzen blieben unter dringend)
Klassen in der Reihenfolge der Schwere. Gegenprobe vor jedem neuen Wort: „Kind isst gerne Beeren“, „Hund frisst Gras“, „Hund frisst Futter“ müssen ruhig bleiben; die Sperren `frueher`, `keinVerzehr`, `nurKueche`, `mittel` nicht aufweichen; neue Verben nur zusammen mit `wer` oder Giftart.
- **S** Symptomwörter (grösste Gruppe, 5 Sprachen): Ohnmacht (kollabiert, umgekippt, zusammengebrochen, Bewusstsein verloren; perdu connaissance; perso conoscenza; fainted, collapsed; perdió el conocimiento), blaue Lippen, kalter Schweiss, Reaktionslosigkeit (reagiert nicht, nicht aufwecken, starrt ins Leere), Verwirrtheit (spricht wirr, phantasiert, délire, delirious), Atemnot (ringt nach Luft, röchelt, gasping), Schaum vor dem Mund, Schwellung (Hals, Zunge), Herz (Rhythmusstörungen, Puls langsam), Sehstörungen (schwarz vor Augen, alles gelb), Schmerz-Synonyme (hält sich den Bauch, Koliken, muss spucken), Krämpfe (Chrämpf, convulsioni, espasmos).
- **V** Verzehr-Verben: Präsens/Imperfekt (isst, frisst, schluckt, kaut, aß, frass) greifen nur mit „gerade“; fehlende Partizipien (verdrückt, reingestopft, eingenommen, zu sich genommen, stibitzt, ausgetrunken); Mundart (gnoh, gchaut, gfuttert, gesse, gchnabberet, „im Muul gha“); fr/it/es (mâchonné, sucé, grignoté; succhiato, rosicchiato, morso; chupó, mordió, zampado).
- **W** Betroffene fehlen in `wer`: Onkel, Tante, Götti, Gast, Gärtner, Schwangere, Ehemann, Nachbar, „4 year old“, „il a / ha mangiato“; Tiere (Kanarienvogel, Ara, Schwein, Rinder, Kühe, Pferd/cavallo, Chihuahua und andere Rassen; Hasen werden als Schädling gelesen).
- **C** Chemie: Unkrautgift, Pflanzengift, Gartengift, Pflanzenspray, Ameisenspray, Kalkstickstoff, Holzschutzmittel, Brennspiritus, Benzin; Mundart (Rattegift, Schneggechorn); fr/it/en/es (alcool à brûler, antigel, slug killer, rubbing alcohol, veleno per topi, veneno para ratas); „eingeatmet“ hängt an der engen Rauch-Liste.
- **T** Tippfehler: Verb (gegesen, gegessn, gefresen, geschlukt, swalowed, tollkirschn) und AKUT-Stamm (Vergifftung, poisonned, empoisoné, avvelenato). Ein Zeichen-Abstand im Verzehr- und AKUT-Teil würde die ganze Klasse schliessen.
- **U** Unsicherheit/Verwechslung: „nicht kenne/kannte“, „ohne Pilzkontrolle“, „wusste nicht“, „weisse Lamellen“ lassen Erwachsene bei `hinweis`; Zubereitung ohne Verzehrwort (Tee/Salat gemacht; tisane avec, infusión de, confundí, mistook).
- **H/Q** Telegramm und Frage ohne Verb („Kind giftige Beeren“, „Katze Oleander“, „Oma Fingerhuttee Herz“, „Verdacht auf Knollenblätterpilz“, „kaut gerade daran“, „erwischt“).
- **A/R** Haut, Auge, Einatmen: Wolfsmilch, Eisenhut, Bärenklau mit „Haut brennt“, „Hand ist taub“, Spritzmittel in die Augen (Mundart), Rauch von verbranntem Oleander.

Beispiele (gemessen, Kopf nicht dringend):

- [de] `Meine Tochter ass heute Morgen drei rote Beeren vom Zaun` → keiner — V1
- [de] `Mein Bub hat Beeren zerdrückt und den Saft getrunken` → keiner — TR: 'getrunken' zählt nur mit giftig, Chemie oder Giftart
- [de-CH] `Der Bub het Beeri vom Strucht gnoh` → keiner — V3
- [de-CH] `Mis Meitli het es Blatt vom Oleander gchaut` → keiner — V3
- [de-CH] `Mis Büebli het Tollchirsche gfrässe` → keiner — N1: Tollchirsche (Mundart-Schreibung) fehlt in namen
- [de] `Meine Tante hat Beeren probiert und jetzt ist ihr komisch` → hinweis — S12: 'ist ihr komisch'; unwohl kennt komisch nur in der Folge 'mir ist komisch'
- [de] `Tollkirschen Kind 2 Jahre` → keiner — H1
- [de] `Mein Kind hat sich eine Beere in die Nase gesteckt und die ist vom Seidelbast` → keiner — V2: 'in die Nase gesteckt'
- [de] `Die Kühe haben Herbstzeitlosen im Heu gefressen` → hinweis — W2: Kühe nicht in wer
- [de] `Mein Hund hat in Nachbars Garten Giftköder gefunden und frisst sie` → keiner — V1
- [de] `Meine Hasen haben Rittersporn gefressen` → hinweis — W2: 'hasen' wird als Schädling gelesen (schaedling)
- [de] `Meine Hühner haben Eibe gepickt` → keiner — V2: gepickt
- [de] `Unser Dackel hat Zigarettenstummel aus dem Blumentopf gefressen` → hinweis — N2: Zigarettenstummel zählt nicht als Giftname
- [de-CH] `Min Hund het Rattegift gfunde und gfrässe` → keiner — C1: Rattegift (Mundart)
- [de] `Mein Mann hat Pflanzenschutzmittel eingeatmet` → keiner — C3: 'eingeatmet' greift nur mit Rauch/Staub/Spray-Wort (rauch)
- [de] `Mein Kind hat das Pflanzenspray getrunken` → keiner — C1: Pflanzenspray fehlt in chemie
- [de] `Mein Sohn hat Ameisenspray eingeatmet` → keiner — C3
- [de] `Mein Kleiner hat Holzschutzmittel getrunken` → keiner — C4: Holzschutzmittel
- [de] `Mein Kind hat Brennspiritus getrunken` → keiner — C4: Brennspiritus
- [de] `Mein Sohn hat Rasenmäherbenzin im Mund` → keiner — C4: Benzin
- [de] `Mein Mann hat versehentlich Wespenspray inhaliert` → keiner — C3
- [de] `Ich habe Kalkstickstoff in die Hand bekommen und Augen gerieben` → keiner — C1: Kalkstickstoff
- [de] `Mein Sohn hat Düngerkugeln für Bonbons gehalten` → keiner — U2: 'für Bonbons gehalten' ohne Verzehrwort
- [de] `Ich habe beim Düngen Staub eingeatmet und huste stark` → keiner — C1: 'Düngen' (Verb) trifft 'dünger' nicht
- [de] `Ich habe mit Unkrautmittel gespritzt und jetzt ist mir übel` → keiner — S12: 'ist mir übel' ohne Verzehrwort
- [de] `Ich ha Spritzmittel i d Auge becho` → keiner — A1: Mundart 'i d Auge becho'
- [de] `Ich habe Oleanderäste im Ofen verbrannt und der Rauch hat mir Husten gemacht` → keiner — R1: 'verbrannt', Rauch ohne 'eingeatmet'
- [de] `Mein Sohn ist an Riesenbärenklau gekommen, Haut rot und brennt, Sonne` → keiner — A1: 'Haut rot und brennt' (brennt muss nach Haut stehen)
- [de] `Wir haben selbstgesammelte Champignons gegessen, einer davon hatte weisse Lamellen` → hinweis — U1: Merkmal (weisse Lamellen) statt Unsicherheitswort
- [de] `Wir haben Bärlauch gesammelt und ich glaube, es waren Herbstzeitlose dabei` → keiner — U2: 'dabei', kein Verzehrwort
- [de] `Ich glaube ich habe einen grünen Knollenblätterpilz erwischt` → keiner — Q1: 'erwischt' zählt nur mit wer oder Chemie
- [de] `Mein Mann hat Aprikosenkerne gegessen, ungefähr 30 Stück` → hinweis — N1: Aprikosenkerne nicht in namen
- [de] `Ich habe Bittermandeln gegessen` → hinweis — N1
- [de] `Ich habe Pilze gegessen und es geht mir nicht gut` → hinweis — S12: 'es geht mir nicht gut' ist kein Symptomwort
- [de] `Seit gestern Abend ist meiner Frau schlecht, wir haben Pilze gegessen` → hinweis — S12: 'ist meiner Frau schlecht' (nur Pronomen nach 'ist')
- [de] `Verdacht auf Knollenblätterpilz` → keiner — Q1: Verdacht ohne Verb
- [de] `Ich habe Pilze probiert und das Herz klopft wie wild` → hinweis — S8: 'Herz klopft'
- [de] `Ich schmecke seit den Pilzen metallisch und kann kaum sprechen` → keiner — S9
- [de] `Mein Hals schwillt zu nach den Beeren` → keiner — S7: 'Hals' (stark kennt Gesicht, Zunge, Lippen, Rachen)
- [de] `Der Hals wird eng nach dem Essen von Pilzen` → keiner — S7
- [de] `Er ist kaltschweissig und hat Pilze gegessen` → hinweis — S2: kaltschweissig
- [de] `Sie hat Schaum vor dem Mund nach dem Pilz` → keiner — S6: 'vor dem Mund' (Schaum am Mund geht)
- [de] `Er kippt um nach Fingerhuttee` → keiner — S1: 'kippt um'
- [de] `Mein Puls ist ganz langsam nach dem Fingerhut Tee` → keiner — S8: Puls langsam
- [de] `Ich sehe alles gelb nach Fingerhutblättern` → keiner — S9: 'alles gelb'
- [de] `Seit ich die Vase mit Maiglöckchen ausgetrunken habe` → keiner — V2: 'ausgetrunken'
- [fr] `Mon enfant a mâchonné une feuille de laurier-rose` → keiner — V4: mâchonné
- [fr] `Mon bébé a sucé une feuille de philodendron` → keiner — V4: sucé
- [fr] `Mon chien a trouvé de la mort aux rats` → keiner — C2: 'trouvé' + mort aux rats ohne Verzehrwort
- [fr] `Mon cheval a brouté de l'if` → keiner — V4: brouté

## Robustheit und Einbau
- **Leiser: nirgends** (rund 145'000 Vergleiche in Chromium; dieselben 2'399 Sätze in JavaScriptCore Zeichen für Zeichen gleich; 5 Modi mit fehlenden Artenlisten-Funktionen: kein Wurf).
- **Nicht-String als Eingabe wirft auf dem Kopf** (Array, null, undefined, Zahl, Objekt: `t.replace is not a function`), auf main nicht. Kein heutiger Aufrufer liefert so etwas (alle fünf geben eine kleingeschriebene Zeichenkette). Billig: `t = String(t == null ? '' : t)` am Anfang von `_gsNotfallMehr` und der Aufruf in `_gsNotfallStufe` in `try { … } catch (_) { return Stufe-der-ersten }` — dann gilt „nie leiser, nie ein Wurf“ unabhängig von jeder künftigen Regel.
- **Laufzeit:** `r.unwohl` ist quadratisch in der Länge EINES Wortes (20'017 Zeichen ohne Leerzeichen: 194–269 ms; 160'000: 10,6 s); natürliche 20'000-Zeichen-Texte brauchen 87–159 ms, weil `irgendArt()` (`_gsArtenTreffer`) nicht gemerkt und mehrfach gerufen wird; der erste Aufruf, der `giftArt()` erreicht, baut die Indizes kalt (150 ms, gedrosselt 4× bis 710 ms) — in der Menü-Suche auf einem Tastendruck (längster 395 ms gedrosselt). Vorschlag: Text auf z.B. 4'000 Zeichen kürzen, `irgendArt` merken, Indizes im Leerlauf aufwärmen.
- Lina ohne Netz zeigt die Nummer doppelt (bestehender Mechanismus `_gsLinaErsatz`, auch auf main gemessen).
