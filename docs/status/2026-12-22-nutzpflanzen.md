### 2026-12-22 (nutzpflanzen) - v33.121: 17 essbare Nutzpflanzen (7 Gemüse, 10 Obst) und subcat für G036–G041

**Auftrag:** Fernando „Ja, essbare“ (22.12.2026) auf die Frage, ob essbare Nutzpflanzen in die Artenliste dürfen; „Kategorisiere sie alle … durchdacht und sauber“. Gestapelt auf den Kopf von #409 (218a710), ohne eigenen Bump (die Nummer vergibt der Koordinator beim Einreihen; `?v=16`).
- **17 neue Arten**, alle `edible:true` nur über eine ausdrückliche Id-Liste in `scan_check` AD2 (G042–G048, BA454–BA459, BA461–BA464; BA460 Taybeere gestrichen, Binomen kollidierte), Stufe < 3, `src:'ergaenzung-2026-12'`, `care` kurz, kein `waterFrequency`, keine Lux-Werte, Warnsatz bei jeder: Physalis/Tomatillo Stufe 1 (unreife Teile), Avocado Stufe 1 (Haustiere), Feuerbohne Stufe 0 wie Buschbohne G007 („ROH GIFTIG – Phasin … 10 Min. kochen“), Papaya (nur reife Früchte, Milchsaft nicht), Süsskartoffel (verschimmelte Knollen).
- **Kategorien:** Gemüse `cat:'gemuese'` mit `subcat` (wurzel, blatt, frucht, huelsenfrucht), Obst `cat:'baum'` wie der Bestand; G036–G038 `kohl`, G039–G040 `huelsenfrucht`, G041 `blatt` (bisher ohne). Nur diese sechs Bestandszeilen ändern sich (nur `subcat`).
- **Gemessen:** Namen gegen den Bestand (kein Name gleicht einer giftigen Art), Pomelo gegen Grapefruit/Citrus (nichts, alle 13 Citrus-Einträge Stufe 0), Zählung 4'552 → 4'569 Einträge, 3'351 → 3'368 Arten (`gsArtenZahlen`).
- **Prüfstand:** `scan_check` AD2 erlaubt `edible:true` nur für die Id-Liste (nie über cat), Stufe < 3, Warnsatz, Gemüse mit subcat; HS6 zwang Kaki/Feijoa/Pomelo auf Beschreibungen ohne Frucht-Wort (Vorbild Kumquat).
- `data/plants.v1.js?v=16`, Prüfsumme in `robust_check`.

**Offen:** nichts.
**Nicht geprüft:** keine Fachperson; Erntemonate nach allgemeinem Wissen, nicht abgerufen; Pomelo nicht gegen eine Sortenliste, nur gegen den Bestand.
