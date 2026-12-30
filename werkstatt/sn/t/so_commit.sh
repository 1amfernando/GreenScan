# so_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> („Sorte 1“) auf <basis>: S1 Anzeige und Kartei · S3 Fall Abgleich · S2 Anweisung an die KI · Nummern und Texte · Status
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-29-sorte-1.md; F=scripts/_scan_sorte.js
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git symbolic-ref -q HEAD >/dev/null || { echo "kein benannter Zweig"; exit 1; }
git checkout -q -- . ; rm -f $ST $F; git reset -q --hard $B
PL=NEUO; . $S/jan_ers.sh
python3 $S/sn/so_patch.py $W ohne=prompt >/dev/null; python3 $S/sn/so_fall.py $W SO1,SO2,SO3,SO5,SO7,SO8,SO9,SO10,SO11 >/dev/null; ers; git add index.html scripts/scan_check.js scripts/sicherheit/92_onclick.js $F
git commit -q -m "Sorte (S1): auf der Ergebniskarte, in der Kartei und im Feld „Sorte“ der eigenen Pflanze

- \`_gsSorteAus(latin)\` liest die Sorte hinter dem Artnamen, in Anführung oder nach „cv.“. Kein neuer Speicher.
- Ergebniskarte: „Sorte laut KI: …“. Unter „Ungiftig“ steht „Angaben gelten für die Art, nicht für die Sorte.“, statt „Essbar · Ja“ „nur die Art geprüft“. Unter einer Warnung steht der Satz nie.
- Kartei: je Sorte eine Karte, gezählt als eine Art. Warnt die KI bei der Sorte, warnt die Karte.
- „Meine Pflanzen“: Das Formular hat das Feld „Sorte“ (\`variety\`), wie im Garten schon. Name und Latein bleiben die der Art, darum finden Gift-Gegenprobe, Rezepte, Ernte, Aussaat und Lina die Pflanze wie jede andere. Karte, Suche, CSV-Export und Linas Rückfrage nennen die Sorte.
- „Andere Möglichkeiten“: Die Giftmarke hängt an Gattung und Art, gleich was dahinter steht. Eine Sorte heisst dort nie „essbar“, und die Gegenprobe stimmt ihr nicht zu.
- Lina und der Scan-Chat lesen hinter „nicht giftig“ und „essbar“ den Zusatz „(nur die Art geprüft)“, nie hinter einer Warnung. Der gespeicherte Scan in der Galerie sagt bei einer Sorte nicht mehr „Essbar“.
- Hat die Person die Art schon und nennt nur eine der beiden Pflanzen eine Sorte, fragt die App.
- Gelernt wird die Art. Nennt der Fund nur Gattung und Sorte, ist jede Sorte ein eigener Eintrag (\`_gsLatWort\` vergleicht die ganze Sorte).
- Berührt: \`showScanResult\` (drei Stellen), \`openScanHistoryDetail\` (eine Zeile), \`_gsKarteiOrt\`, \`_gsKarteiKarte\`, \`_gsKarteiMarke\`, \`_gsLatWort\`, \`_gsBelegAusScan\`, \`_gsAltTox\`, \`_gsAltMarke\`, \`_gsGegenprobeVerzehr\`, \`_gsScanLinaZeile\`, \`_gsScanChatGift\`, \`gsAddScanToMyPlants\`, \`gsAddScanToGarden\`, \`editPlant\`, \`savePlant\`, \`gsNewPlantCard\`, \`gsFilterPlants\`, \`performSearch\`, \`gsExportPlantsCSV\`, \`_gsLinaPflanzeMerkmal\`. \`analyzeImage\`, \`_gsScanPruefwerk\`, \`gsMatchScanToDb\` und \`_gsLinaSicherheit\` sind unverändert.$ENDE"
python3 $S/sn/so_fall.py $W SO1,SO2,SO3,SO4,SO5,SO7,SO8,SO9,SO10,SO11 >/dev/null; ers; git add $F
git commit -q -m "Sorte (S3): Sie bleibt durch Cloud, leeres Gerät und Backup (Fall SO4)

Der lateinische Name reist schon überall mit. Der Fall hält es fest und prüft, dass weder Markup noch eine Steuermarke in der Sorte wirken. Keine Migration.$ENDE"
git show $B:index.html > index.html; python3 $S/sn/so_patch.py $W >/dev/null; python3 $S/sn/so_fall.py $W >/dev/null; ers; git add index.html $F
git commit -q -m "Sorte (S2): eine Zeile in der Anweisung an die KI

Der Name bleibt der Name der Art. Die Sorte steht in einfachen Anführungszeichen hinter dem lateinischen Namen, und nur, wenn sie sicher erkennbar ist. Kein neues Feld im JSON. SO6 liest das Beispiel aus der Anweisung mit demselben Leser wie die App. $GP Gegenproben rot.$ENDE"
python3 $S/sn/t/texte_so.py $W "$GP" >/dev/null; ers; mv $ST $S/sn/t/status_so.md
python3 $S/sn/t/nummer_so.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/sn/t/bump.txt 2>&1 || { cat $S/sn/t/bump.txt; exit 1; }; tail -2 $S/sn/t/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Die Sorte steht dabei

- Erkennt der Scanner eine Sorte wie „Thai Constellation“, steht sie auf der Ergebniskarte, bekommt eine eigene Karteikarte und kommt ins Feld „Sorte“ deiner Pflanze.
- Giftigkeit und Essbarkeit gelten für die Art. Bei einer Sorte steht das direkt daneben.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht in den drei Commits davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/sn/t/status_so.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, die Sorte steht dabei$ENDE"
git log --format='%h %s' -6; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/_scan_sorte.js scripts/scan_check.js docs/memory docs/HAUPTFUNKTIONEN.md docs/CLAUDE-TAGEBUCH.md | head -3; git rev-parse HEAD HEAD^{tree}
