### 2026-12-23 v33.139 — Pilz-Rezepte garen mindestens 15 Minuten, jeder essbare Pilz nennt die Pilzkontrolle, gefährliche Einträge der Datenbank erscheinen nicht mehr

**Anlass:** Zweites Gegenlesen der Texte aus v33.126. Zwei unabhängige Leser fanden Rezepte mit rohen Steinpilzen und viele mit zu kurzer Garzeit.
Danach wurden alle 46 Pilz-Rezepte einzeln gelesen und nachgerechnet, dann die Rezepte, Heilmittel, Tagesfakten und Quizfragen der Datenbank.

**Regel und Quellen:**
- „Deshalb sollte jede Pilzmahlzeit mindestens 15 Minuten gekocht werden“ ([BfR 27/2026](https://www.bfr.bund.de/presseinformation/pilze-verwechslungen-koennen-toedlich-enden-2026/)).
- **20 Minuten** für Parasol, Safranschirmling (beide: nur der Hut), Perlpilz, Hexenröhrling und Rotstieliger Ledertäubling, Hallimasch 5 Minuten vorkochen und das
  Wasser weggiessen: Schweizer Verordnung über Lebensmittel pflanzlicher Herkunft
  ([VLpH, SR 817.022.17, Anhang 4, Stand 1.1.2026](https://www.fedlex.admin.ch/eli/cc/2017/181/de#annex_4)), ebenso: keine geschlossenen Eier vom Kaiserling. Morcheln 20 Minuten ([Tox Info Suisse](https://www.toxinfo.ch/customer/files/1193/Morcheln-Merkblatt_DE_2026_06_05.pdf)).
- Vorsichtshalber ebenfalls 20 Minuten, ohne eigene Quelle: gemischte Pilze, Brauner Ledertäubling, Fuchsiger Trichterling.
- Keine rohen Pilze ([BLV](https://www.blv.admin.ch/de/speisepilze)). Empfehlungsliste der Pilzkontrolleure
  ([VAPKO, September 2023](https://www.vapko.ch/phocadownload/public/TOUS/09_2023%20Empfehlungsliste%20VAPKO.pdf)).
- Kräuter und Knoblauch in Öl: Botulismus, nicht auf Vorrat ([BfR](https://www.bfr.bund.de/cm/349/self-made-herbal-oils-and-vegetables-marinated-in-oil-conceal-health-risks.pdf)).
- Bärlauch: jedes Blatt einzeln prüfen, der Geruch beweist nichts ([BfR](https://www.bfr.bund.de/presseinformation/baerlauch-verwechslungen-fuehren-haeufig-zu-vergiftungen/)).
- Eibe statt Fichte oder Tanne: junge Triebe sehen ähnlich aus, tödlich ([BfR](https://www.bfr.bund.de/bfr-giftgarten/europaeische-eibe/)).

**Rezepte (`index.html`):**
- 38 von 46 Pilz-Rezepten garten die Pilze zu kurz oder nannten keine Zeit. Fünf davon liessen die Pilze ungekocht (zweimal Carpaccio, Tatar,
  Steinpilz-Pesto, Steinpilz-Butter). Jetzt garen 45 mindestens 15 Minuten, Morcheln, Parasol und gemischte Pilze 20; das Trocknen nennt die Zeit für danach. Jede
  Warnung sagt „nie roh“ und nennt die Zeit. In Quiche und Tarte garen die Pilze zuerst in der Pfanne, der Ofen zählt nicht mit. Morcheln-Wasser kommt weg.
- Das Steinpilz-Risotto wollte giftige Pilze am Blauen beim Schnitt erkennen. Weder Blauen noch Porenfarbe beweist etwas; der Satz ist weg.
- Pilze in Öl und Essig gehören in den Kühlschrank; „6 Monate dunkel gelagert“ ist weg. Zwölf Pestos nennen die Botulismus-Gefahr.

**Rezept-Speicher (`_gsRecipeOverlayDefaults`):** `saveRecipe` schrieb immer den ganzen Bestand auf das Gerät, und die gespeicherte Fassung gewann. Wer je ein
Rezept bearbeitet hatte, sah weiter den Parasol mit „je 3 Min.“. Ein eingebautes Rezept kommt jetzt immer aus der App. Was jemand selbst geändert hat, bleibt (Feld
`geaendert`, das `saveRecipe` seit v33.139 schreibt; frühere Änderungen erkennt der Lader an `likes: 0`), die Warnung kommt auch dann aus der App.

**Artenseite:** `_gsPilzSatz`, die Zeit rechnet `_gsPilzMinuten` (auch für die Rezepte und das Register der Datenbank). Bei jedem Pilz, den die App als essbar zeigt (362), steht, wie lange er garen muss und dass ihn die
Pilzkontrolle prüfen soll. Bei 160 davon stand dort kein brauchbarer Hinweis, auch beim Steinpilz nicht. Nennt die Warnung der Art schon eine genügend lange Zeit, gilt sie. Acht Pilze stehen in der Liste als
essbar, die Seite zeigt sie wegen einer strengeren Angabe zur selben Art nicht so; dort steht der Satz nicht (F020, F047, F125, F130, F274, F280, F282, PI_K008).

**Notrufnummer:** 329 Artenseiten zeigen den Giftkasten, auf 319 davon fehlte die Nummer: Hatte die Art eine eigene Warnung, stand diese anstelle von „Nicht essen. Bei Vergiftung: Tox Info Suisse 145“.
Jetzt steht der Satz zusätzlich da, ausser die Warnung nennt 145 selbst. Bei den Giftstufen 1 und 2 bleibt es bei der eigenen Warnung; 466 dieser Seiten nennen die Nummer nicht (75 davon Pilze).

**Scanner und Wochenfakt:** Die Vorlage für die KI des Pflanzen-Scanners trennt Bärlauch und Maiglöckchen jetzt am eigenen Stiel und an der Blattunterseite statt am Knoblauchgeruch. Beim Giersch (Woche 10)
heissen Schierling und Hundspetersilie „tödlich giftig“ statt „giftig“.

**Artenliste (`data/plants.v1.js`), 240 Einträge (175 Pilze, 65 Pflanzen), nur Texte:** 82 essbare Pilze nannten den giftigen Doppelgänger nicht in
der Warnung, zehn rieten zum Rohessen. Fichte und Tanne nannten die tödliche Eibe nicht, bei Doldenblütlern hiess der tödliche Schierling nur
„giftig“, Bärlauch nannte den Geruch als Merkmal (39 Stellen in Artenliste und Rezepten; jetzt „eigener Stiel, Unterseite matt; der Geruch beweist nichts“). **Zwillinge:** Viele Arten stehen mehrmals in der Liste, und 48 Einträge nannten die Verwechslung nicht
oder nicht als tödlich, vor der ein anderer Eintrag derselben Art warnt (Pfifferling, Champignon, Riesenbovist, Perlpilz, Schafgarbe, Dill, Fenchel, Heidelbeere, Enzian). Jetzt warnen beide. Zwei Sätze brachen mitten drin ab und sind zu Ende geschrieben (Heidelbeere X316, Wiesen-Champignon X309). Ausgenommen sind gekaufte Topf- und Gemüsepflanzen (Dill HP241, Fenchel HP243 und G034). `edible`, `tox`, `protected`, Name und lateinischer Name sind unverändert.

**Quiz:** neun Fragen der App, vier davon mit zwei richtigen Antworten.

**Rezepte und Heilmittel aus der Datenbank (`GS_WOLKE_ARTEN`, `_gsWolkeGesperrt`, `_gsPilzRezeptHinweis`):** Gelesen am 23.12.2026: 232 Rezepte,
198 Heilmittel, 103 Pilz-Rezepte und 278 Pilze im Register, alles Entwürfe ohne Gegenlesen. Die Datenbank ist nicht verändert, die App schützt davor:
- Vierzehn gefährliche Einträge werden nicht mehr angezeigt (fünf Rezepte, neun Heilmittel): Saft der Alpenveilchen-Knolle als
  Nasentropfen, Besenginster-Tee fürs Herz, Zaunrüben-Salbe, Marmelade aus Maiglöckchen-Früchten, Wiesenkerbel-Butter ohne ein Wort zum Schierling,
  Mistel und Arnika zum Einnehmen, Öle mit Kräutern zum Einnehmen. Das gilt auch für die Wissenssuche, mit und ohne Netz, und für Einträge, die ein Gerät schon gespeichert hat. Direkt nach dem ersten Start ist
  der Wissens-Speicher des Geräts noch leer; dann sperrt `GS_WOLKE_WEG` dieselben vierzehn nach Kennung. Ist ein Text in der Datenbank berichtigt, gehört seine Kennung aus dieser Liste.
- Die App lädt je Tabelle die 200 neusten Einträge. Von den 385, die danach in der Liste stehen, tragen jetzt 209 die Warnung der Artenliste zu ihren Pflanzen (über Titel, Zutaten und das Feld
  `species_refs`); bisher war es keiner. Zu 69 weiteren nennt die Liste kein Risiko, die übrigen 107 nennen keine Art der Liste oder gekauftes Gemüse (Kürbissuppe, Knoblauch, Karotte). In den Texten der Datenbank fehlte die Warnung so: Acht Bärlauch-Rezepte nannten die Herbstzeitlose nicht, dreizehn mit
  Doldenblütlern den Schierling nicht, drei mit Fichten- oder Tannenspitzen die Eibe nicht, zwölf mit Huflattich, Beinwell oder Pestwurz die
  leberschädigenden Pyrrolizidine nicht, zehn Pestos nicht den Botulismus.
- 101 von 103 Pilz-Rezepten warnten nicht vor rohen Pilzen. Achtzehn garen sie gar nicht: Zehn davon (Morchel-Butter, sieben Fermente, Pilze in Öl,
  Luzerner Pilz-Fondue) stehen nicht mehr in der Liste, acht trocknen nur und bleiben. Auch eine Pilzsuppe mit Rosskastanien ist weg. Jedes Rezept nennt jetzt
  Garzeit und Pilzkontrolle, bei Hallimasch das Vorkochen, bei Parasol nur den Hut. Neun Speisepilze im Register rieten zum Rohessen, auch in den vier
  Übersetzungen: dieser Text entfällt.

**Tagesfakten und Tagesquiz aus der Datenbank (`_gsTagesGefahr`):** Alle 204 Tagesfakten und 250 Quizfragen sind gelesen, jede Beanstandung ein zweites Mal geprüft.
96 Fakten haben einen Fehler (21 gefährlich, 61 falsch, 14 ohne Beleg) und 121 Fragen (46 gefährlich, 48 falsch, 21 ohne Beleg, 6 mit zwei richtigen Antworten). Die App lässt alle
weg, die gefährlich sind: 21 Fakten und 46 Fragen nach Kennung (`GS_TAGES_WEG`), dazu alles, was an festen Wörtern als gefährlich erkennbar ist (heute eine Frage mehr, und jede
künftige), zum Beispiel der Geruch als sicheres Merkmal beim Bärlauch. Ist ein Text in der Datenbank berichtigt, gehört seine Kennung aus der Liste.
Die übrigen 75 Fakten und 74 Fragen kann nur die Datenbank ausblenden; eine umkehrbare Anweisung dafür liegt beim Betreiber.

**Prüffälle:** `robust_check` „Gefahrentexte“ rechnet die Garzeit jedes Pilz-Rezepts aus seinen Schritten nach und verlangt, dass Einträge derselben Art gleich
streng warnen und kein Satz mitten drin abbricht. „Rezepte aus der Datenbank“ stellt Einträge und Pilz-Rezepte und prüft, was die App daraus macht. „Rezepte · ein eingebautes Rezept kommt immer aus
der App“ legt eine alte Fassung in den Speicher. Alle drei sind auf v33.135 rot.

**Erledigt:** brett:2026-11-11-2069 (der Satz der Heidelbeere brach ab) und brett:2026-12-23-d051ed6f (drei Nebenhinweise, die mit den Warnungen aus v33.126 weggefallen waren: Möhre,
Zweisporiger Champignon, Riesenchampignon)
**Offen:** brett:2026-12-23-6f1a0b08 (Pilz-Namen, die zu einer anderen Art gehören), brett:2026-12-22-6f1a0b07 (Regel nach Gattung für die übrigen Speisepilze und Kräuter: nicht hier, eigener PR),
brett:2026-12-23-6f1a0b09 (die Texte in der Datenbank selbst)
**Nicht geprüft:** ob eine Pilzfachperson die Sätze so unterschreibt; die übrigen Wissens-Tabellen der Datenbank (Heilpflanzen, Haltbarmachen,
Zimmerpflanzen)
