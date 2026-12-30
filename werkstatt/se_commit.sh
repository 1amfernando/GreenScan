# se_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Senioren-Modus) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-senioren-modus.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUT; . $S/jan_ers.sh
python3 $S/se_patch.py $W >/dev/null; python3 $S/se_fall.py $W >/dev/null; ers
git add index.html scripts/nutzersicht_check.js scripts/atelier/app_faelle.js
git commit -q -m "Senioren-Modus: Die Schrift wird wirklich grösser, Tasten bleiben rund

Der Schalter verspricht „Grössere Schrift, grössere Tasten & mehr Kontrast“. Grösser wurde eine von 561 Textstellen, und Tasten wurden nur höher.

- Nur Stilregeln unter \`body.senior\`: die acht Schriftgrössen, Zeichen-Tasten auch in die Breite, umbrechende Namen und Aufgaben, Menü in drei und Zahlen in zwei Spalten.
- Infokarte, Kartei und 3D-Atelier haben eigene feste Grössen; sie wachsen mit. Die Dateien in \`assets/atelier/1/\` sind unverändert.
- Ohne den Modus unverändert: Jede der 30 neuen Stilregeln beginnt mit \`body.senior\`, keine alte fehlt.
- \`nutzersicht_check\` E30 misst jede Textstelle in 18 Ansichten mit und ohne den Modus, \`atelier_check\` AT72 das Atelier; $GP Gegenproben rot.$ENDE"
python3 $S/texte_se.py $W "$GP" >/dev/null; ers; mv $ST $S/status_se.md
python3 $S/nummer_se.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/ATELIER.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Der Senioren-Modus macht die Schrift jetzt wirklich grösser

- Mit eingeschaltetem Modus ist die Schrift in der ganzen App grösser, ohne ihn ändert sich nichts.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_se.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, der Senioren-Modus hält sein Versprechen$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/nutzersicht_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
