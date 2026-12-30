### 2026-12-30 (arten-pruefung) - 9'660 neue Arten, jede gegen Fachlisten abgeglichen: 358 giftig, 381 Vorsicht, 292 als Nahrung oder ungiftig genannt, 8'629 ohne Angabe

Fernando, 29.12.2026: „zuerst möchte ich alle arten samt prüfungen haben. Sehr effizient und sparsam.“ `data/arten-mehr.v1.js?v=3`
(212 KB gezippt) ersetzt Paket 1 und trägt alle bestätigten Arten aus `docs/arten-fehlend.json` ausser 2'177 Kleinpilzen (Rost,
Mehltau), 44 Arten, die im Scan einen heutigen Treffer verdrängen, und den 26 aus `docs/giftpilze-paket.json`.

- **Abgleich statt Einzelprüfung:** Agroscope TPPT, EFSA-Kompendium, Kew-Nutzpflanzen, NC State, DGfM-Listen, über GBIF-Namen samt Synonymen. Jeder Treffer steht mit Quelle in `docs/arten-pruefung.json`.
- **Regeln:** Alle Arten bleiben ungeprüft, nie essbar, nie im Quiz. Eine Stufe gibt es nur, wo eine Liste „giftig“ sagt. „Als Nahrung genannt“ ist keine Entwarnung und wird Vorsicht, sobald die Gattung Giftarten ab Stufe 3 hat. Kew „PO“ allein (auch Gift für Insekten) ist nur Vorsicht.
- **Ohne Angabe** heisst: die Artseite sagt „Unsere Fachlisten sagen nichts zur Giftigkeit. Das heisst nicht, dass sie ungiftig ist.“ Für Moose, Flechten und Algen gibt es keine Liste.
- **Namen:** ohne belegten deutschen Namen steht Latein, auch wo wir einen Vorschlag haben.
- **Zwei Nebenwirkungen behoben:** „Wegerich“ zog den giftigen Wegerich-Hahnenfuss mit (der Spitzwegerich warnte falsch), und unter „Ähnliche Arten“ verdrängten neue Arten die beschriebenen. `_gsLinaNorm` merkt sich gefaltete Namen: Artensuche im Text 23 ms bei 14'230 Einträgen, vorher 12 ms bei 4'570.
- **Lina und Notfall:** die 358 giftigen Arten zählen in Linas Gift-Gegenprobe mit ganzem Namen und Binomen (nicht über das letzte Wort allein). „Vergissmeinnicht“ galt als Verneinung, der Satz blieb ohne Warnung; behoben. Ein Vorfilter hält die Notfall-Erkennung bei 3 ms je Satz (ohne ihn 70). 184 essbare Namen der gepflegten Liste: keiner neu laut, keiner leiser.
- **Rot in der CI, behoben:** Die Sojabohne ist wieder draussen: Agroscope nennt sie roh stark giftig, im KI-Planer ist sie eine Kultur. Ob sie giftig oder mit Vorsicht hineinkommt, entscheidet ein Mensch. Neue Arten stehen in der Suche hinter den gepflegten derselben Stufe („weisser pilz“ fand den Knollenblätterpilz nicht mehr). „Beifuss“ in einem Verwechslungstext zieht keine neue Art mit (der Estragon warnte vor dem Einjährigen Beifuss, und die Pfefferminze verlor über die Polei-Minze ihre Rezepte). Die Teil-Karten im 3D-Modell nennen auch bei einer neuen Art die Giftstufe.
- **Bestehende Liste:** 50 Einträge auf Stufe 0, die Agroscope giftig nennt, davon 19 als essbar. Nichts daran geändert, gemeldet an Gift-Lina.

**Tempo (30.12., 14:10 UTC):** Die Auffüllung machte `_gsArtenTreffer` dreimal so langsam (6 → 15 bis 25 ms je Text), `sensor_check` lief in der CI 35 bis 46 statt 9 bis 15 Minuten und einmal ins Zeitlimit (75 min). Ein Wortverzeichnis (`_gsMehrWort`) sucht die neuen Arten jetzt direkt heraus: wieder 6 ms. 6'178 Texte mit der Fassung davor verglichen, 0 Unterschiede.

**Mit v33.176 zusammengeführt (30.12.):** Der Gelbe Hornmohn (`Glaucium flavum`) ist draussen, die Liste führt ihn jetzt selbst als giftig (`Papaver flavum`). Das Wortverzeichnis leert `_gsArtenListeNeu` (S2-11, AM1 hatten es gemeldet); den eigenen Vorfilter der Gift-Gegenprobe ersetzt der aus v33.176 (`_gsLinaKann`).

**Offen:** brett:2026-12-30-bec7f62c, brett:2026-12-29-61a33054 — S0, „push frei“, die Artenzahl. Fernando hat dieses Paket am 30.12.2026 freigegeben (ohne die 23 Giftpilze)
**Nicht geprüft:** jede Art einzeln durch eine Fachperson; die 1'683 vorgeschlagenen deutschen Namen; ein echtes Telefon
