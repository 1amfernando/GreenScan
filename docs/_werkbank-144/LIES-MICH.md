# Werkbank „zuerst 144, daneben 145“ (Brett 2026-12-31-1e875c38) — unfertig, Stand 31.12.2026

Nur eine Sicherung. Nichts davon wird ausgeliefert, nichts davon ist geprüft genug für `main`.

**Zurückholen:** `git archive <dieser Commit> docs/_werkbank-144 | tar x`. Die Ordner `r8`, `r9`, `r10`, `kl`
gehören nebeneinander in den Arbeitsordner der Sitzung; in Werkzeugen und `r10/dateien.txt` stehen absolute Pfade.

**Paket 1** (Notruf auch bei „spuckt Blut“, „wird blau“, „wacht nicht auf“) ist fertig auf diesem Zweig (`d3c84a6e`).
`r9/ein/` = Release-Eintrag und PR-Text dazu, die Nummer fehlt noch.

**Paket 2** baut auf Paket 1 auf:

- `r10/teile10.py` = alle Änderungen an `index.html` als Ersetzungen · `r10/fall10.py` = Prüffall N1p (`scan_check`) und E24 (`nutzersicht_check`)
- `r10/app/` und `r10/neu/` neu anlegen: je `git archive HEAD | tar x`; dann `python3 bau10.py` → `neu/index.html`
- `sc_basis.js`, `ns_basis.js` = `git show HEAD:scripts/scan_check.js` bzw. `nutzersicht_check.js`; dann `python3 fall10.py sc_basis.js sc_neu.js ns_basis.js ns_neu.js`
- `node still10.js neu` nennt jeden Satz, der noch rot ist · `node wen10.js app neu aus.json $(cat dateien.txt) harm10.txt` vergleicht alt und neu

**Gemessen mit dieser Regel** (vor den letzten Testsätzen): 960 Sätze nennen zuerst die 144 und daneben die 145, 34 Sätze behalten
die 145 zuerst. 9'881 Vergleichssätze: keiner leiser, keiner verliert die 145, 32 lauter (alles echte Notfälle wie „Mama atmet nicht mehr“).

**Noch rot** (steht schon im Test, die Regel fehlt):

- ohne Nummer: „Mein Sohn schnappt nur noch nach Luft“ · „Meine Frau hat Mühe mit dem Atmen“ · „Meine Tochter hat Mühe zu atmen“ ·
  „Mein Mann hat Probleme beim Atmen“ · „Mein Kind hört immer wieder auf zu atmen“ · „Mein Kind atmet unregelmässig“ ·
  „Meine Oma ist nicht richtig bei Bewusstsein“ · „Mein Mann ist nicht mehr zu wecken“ · „Mein Kollege ist zusammengeklappt“ ·
  „Mein Mann liegt auf dem Küchenboden und gibt keine Antwort“ · „Mi hijo respira con dificultad“ · „Üses Meitli atmet fasch nümm“ · „De Chlii hät en Krampfaafall“
- 145 statt 144 zuerst: „Mein Kind atmet unregelmässig“ · „Mein Mann ist nicht mehr zu wecken“ · „Kind isst Oleander und bricht zusammen“ ·
  „Ma fille a avalé des baies et elle ne respire presque plus“ · „My toddler ate berries and is barely breathing“ · „De Chlii hät en Krampfaafall“
- 144 zuerst, obwohl die 145 richtig wäre: „Mein Sohn hat Epilepsie und hat eine Beere gegessen“ · „Der Hund von meinem Bruder atmet nicht mehr“

**Bewusste Grenze:** ein Vorname vor „atmet nicht“ bleibt still, denn „Tim atmet nicht“ klingt wie „Orchidee atmet nicht“.

**Danach:** E24 rot auf `app` und grün auf `neu` · jeden Teil einzeln zurückbauen · die berührten Prüfstände ganz · Fenster hell und dunkel ·
Tagebuch §7.1, `docs/memory/07-lina.md`, Status, Brett-Eintrag schliessen.

**Quellen** (nur Zusammenfassungen der Suche, Seiten nicht geöffnet): Tox Info Suisse, Merkblatt „Erste Hilfe“ (bewusstlos, Atem- oder
Kreislaufstillstand: zuerst 144, für die Vergiftung 145) · Stadt Zürich, medizinischer Notfall · Helsana, häufigste Notfälle · CSS, Erste Hilfe (Krampfanfall: 144).
