# zt_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Tasten heissen, was sie tun) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-tasten-namen.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUZ; . $S/jan_ers.sh
python3 $S/zt_patch.py $W >/dev/null; python3 $S/zt_fall.py $W >/dev/null; ers
git add index.html scripts/a11y_check.js scripts/contrast_check.js
git commit -q -m "Tasten heissen, was sie tun, und zwei Zeichen sind wieder zu sehen

Das ✕ im Gartentagebuch löscht einen Eintrag und hiess für Bildschirmleser „Schliessen“, der Pfeil zum Abschicken „Weiter“. Das ✕ am Giess-Hinweis war weiss auf fast weiss.

- Ein vorhandener Titel gewinnt gegen den geratenen Namen; das ✕ im Tagebuch und die vier Pfeile haben den richtigen.
- \`a11y_check\` fragt, ob der Name zur Handlung passt; \`contrast_check\` misst auch Tasten, die nur ein Zeichen tragen (3 zu 1). $GP Gegenproben rot.$ENDE"
python3 $S/texte_zt.py $W "$GP" >/dev/null; ers; mv $ST $S/status_zt.md
python3 $S/nummer_zt.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Tasten heissen, was sie tun

- Bildschirmleser lesen den richtigen Namen vor, zwei Zeichen haben wieder Kontrast.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_zt.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, Tasten heissen, was sie tun$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/a11y_check.js scripts/contrast_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
