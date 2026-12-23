### 2026-12-22 (giftlinie-huflattich) - v33.128: Huflattich und Natternkopf nicht essbar; Perlpilz-Name ohne Zusage

**Auftrag:** Koordination 2 (Brett 3ba5, „überall nicht essbar“, Borretsch bleibt) und Brett f82001e0; Koordinator: eigenes Paket, Giftlinie, gestapelt auf #419 (v33.127).
- **Huflattich (Tussilago farfara):** P016 und H033 `edible` true → false, `uses`/`warning` ohne Verwendungsvorschlag („nicht essen“); K222 und W472 standen schon auf false. **Natternkopf (Echium vulgare):** P118 `edible` true → false, `toxic` false → true (`tox` 2 stand schon), `uses` „Nicht zum Verzehr“; W089 und K066 schon false. `tox` nirgends gesenkt. **Quelle:** eigenes Wissen, nicht geprüft (beide Arten tragen Pyrrolizidinalkaloide; die Warnungen standen schon in den Einträgen).
- **PI446** „Perlpilz (Essbar)“ → „Rötender Perlpilz“: ein Name mit Zusage bei einer roh giftigen Art. Gemessen: ein Name „Perlpilz“ hätte PI446 über `deduplicateDB` (gleicher Name UND Binomen wie F015) aus der Liste entfernt — deshalb ein anderer Name. `desc` „ROCH KOCHEN“ → „Roh giftig – nur gut gekocht essen!“.
- **Namen mit Aussage:** über alle 4'570 Einträge nur „Perlpilz (Essbar)“ mit einer Klammer-Zusage; „Giftiger Häubling“ und „Giftiger Wasserschierling“ sind Namen der Art selbst und bleiben. Neuer Fall in `robust_check` „Giftlinie · Daten“ (Huflattich/Natternkopf nie essbar, kein Name mit Klammer-Aussage; Gegenprobe im Fall).
- **Gemessen gegen `main` b558277 (die #420-Texte auf main unverändert; geändert nur P016, H033, P118, PI446):** `_gsSammelSicher` je Eintrag, `_gsVerwechslungsArt` je Binom, `_gsFundArt().sammelbar` je Name, `_gsRezeptWarnung` über 524 Rezepte: 0 Kipper; `gsIstEssbar`: genau 3 Einträge von essbar auf nicht essbar (P016, H033, P118); `_gsArtAnzeige`: 5 Einträge vorsichtiger (die drei plus W089 und K066 über die Art-Gruppe: `toxic` true); keine Id verloren; Lina-Treffer „Huflattich“ und „Natternkopf“: nur noch „nicht essbar“, Perlpilz unverändert.
- `data/plants.v1.js?v=18`, Prüfsumme in `robust_check`.

**Offen:** nichts.
**Nicht geprüft:** keine Fachperson; Pyrrolizidinalkaloide nach eigenem Wissen, keine Quelle abgerufen.
