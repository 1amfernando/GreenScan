# su_commit.sh <alt> <neu> <basis> <rueckbauten> <worktree> — baut v33.<neu> (Suche 13: Alltagswörter und Schweizer Namen) auf <basis> als drei Commits neu
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-24-suche-alltag.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUS; . $S/jan_ers.sh
python3 $S/su_patch.py $W >/dev/null; python3 $S/su_fall.py $W 99 107 63.2 >/dev/null; ers
git add index.html scripts/scan_check.js
git commit -q -m "Suche: Alltagswörter, Mehrzahl und Schweizer Namen finden die gemeinte Art

„Rosen“ zeigte zuerst den Rosenkohl, „Eiche“ das Eichenmoos, und von 111 Schweizer Wörtern fanden 60 nichts. Die Rangfolge kannte nur
„fängt so an“.

- \`_gsSucheWortklasse\`: Ein Wort, das ganz im Namen steht, kommt vor der Zusammensetzung. „Gurkenbaum“ zählt mit, wenn „Gurke“ in der Liste steht.
- \`_gsSucheEinzahl\`: Die Mehrzahl findet ihre Einzahl. \`GS_SUCHE_GRUNDWORT\`: „Bohne“ zeigt Buschbohnen vor Bohnenkraut.
- \`GS_SUCHE_SCHWEIZ\`: 87 Schweizer Wörter, nur für die Suche. \`GS_SYNONYMS\` bleibt, wie es ist, denn die liest auch der Abgleich eines Scans.
- \`_gsSucheKlang\`: Mundart zählt als ähnlicher Name. Dort steht die giftige Art vor der essbaren, und die Suche nach Vertippern läuft weiter.
- Die Statuszeile sagt „gesucht als …“, nur bei einem ganz getippten Schweizer Wort.
- Zuoberst steht die gemeinte Art bei 56 statt 37 von 60 (Mehrzahl), 77 statt 71 von 80 (Einzahl) und 101 statt 34 von 111 (Schweiz).
- \`scan_check\` SU8 kennt die neue Reihenfolge, SU14 bis SU17 sind neu; $GP Gegenproben rot.$ENDE"
python3 $S/texte_su.py $W "$GP" >/dev/null; ers; mv $ST $S/status_su.md
python3 $S/nummer_su.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Die Suche versteht Alltagswörter und Schweizer Namen

- „Rosen“, „Bohnen“ und „Eiche“ zeigen zuerst die Pflanze selbst.
- „Zucchetti“, „Kabis“ und „Baumnuss“ finden ihre Art, auch Mundart wie „Sunneblueme“.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_su.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, die Suche versteht Alltagswörter und Schweizer Namen$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/scan_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
