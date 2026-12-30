# ob_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Offline-Schild) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-offline-schild.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUO; . $S/jan_ers.sh
python3 $S/ob_patch.py $W >/dev/null; python3 $S/ob_fall.py $W >/dev/null; ers
git add index.html scripts/nutzersicht_check.js scripts/contrast_check.js
git commit -q -m "Offline-Schild: steht in der Kopfleiste statt auf der Glocke, dem Menü und dem Schliessen

- Das Schild ist ein Teil der Kopfleiste. Bei 320 px bleibt nur das Zeichen, das Wort rutscht in die verborgene zweite Zeile. Weisse Schrift hat mindestens 5,7 zu 1.
- Sein Fenster sagt, was ohne Netz geht und was aufs Hochladen wartet. „Letzte Sync“ war die Zeit des letzten Rezepte-Abrufs und ist weg.
- \`gsSyncStatusText\`: ohne Empfang „Offline“ statt „Nicht eingeloggt“, \`canPush\` fragt auch nach dem Netz.
- \`nutzersicht_check\` E29 stellt Netz und Warteschlange und misst drei Breiten in drei Lagen; $GP Gegenproben rot.$ENDE"
python3 $S/texte_ob.py $W "$GP" >/dev/null; ers; mv $ST $S/status_ob.md
python3 $S/nummer_ob.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Ohne Empfang sind alle Knöpfe wieder frei

- Das Schild „Offline“ steht in der Kopfleiste und sagt beim Antippen, was ohne Netz geht.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_ob.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, das Offline-Schild steht in der Kopfleiste$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/nutzersicht_check.js scripts/contrast_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
