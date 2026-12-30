# bd_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Bänder der Startseite) auf <basis> als drei Commits; setzt v33.165 (Standort) voraus
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-24-baender.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUD; . $S/jan_ers.sh
python3 $S/bd_patch.py $W >/dev/null; python3 $S/bd_fall.py $W >/dev/null; ers
git add index.html scripts/nutzersicht_check.js scripts/contrast_check.js
git commit -q -m "Startseite: Bänder, die etwas anbieten, liegen nicht mehr über Scanner und Lina

„App auf Home-Bildschirm“ (iPhone, nach einer halben Minute, bis zum ✕), „Battle fortsetzen?“ und das Band zum Probeabo hingen am <body>: im Scanner auf dem Auslöser (29 bis
43 %), bei Lina auf dem Ende der Antwort.

- \`_gsBand(el)\`: ein Kasten auf der Startseite für alle vier Bänder, auch für den Standort-Hinweis. Kommen mehrere, steht das erste da; ist es weg, kommt das nächste.
- Das Band zum Probeabo geht nach zwölf Sekunden, in denen man es sieht. Auf einem anderen Bildschirm läuft die Zeit nicht.
- Beim Abmelden gehen die Bänder mit, und mit ihnen das angefangene Battle aus \`sessionStorage\`. Bis jetzt bot die App es der nächsten Person am selben Gerät an.
- Texte, Knöpfe, Farben und der Zeitpunkt, zu dem sie kommen, sind gleich.
- \`nutzersicht_check\` E27, $GP Gegenproben rot.$ENDE"
python3 $S/texte_bd.py $W "$GP" >/dev/null; ers; mv $ST $S/status_bd.md
python3 $S/nummer_bd.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Hinweise verdecken den Scanner und Lina nicht mehr

- App installieren (iPhone), Battle fortsetzen, Probeabo und Standort stehen auf der Startseite, einer nach dem anderen.
- Beim Abmelden geht ein angefangenes Battle mit.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_bd.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, Bänder liegen nicht mehr über Scanner und Lina$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/nutzersicht_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
