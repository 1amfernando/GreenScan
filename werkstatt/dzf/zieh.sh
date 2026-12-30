#!/bin/bash
# zieh.sh <worktree> <N> <JJJJ-MM-TT> <tt.mm.jjjj> <main-ref> — nach dem Merge des Vorgängers: 1 · Nummer umstellen, 2 · main einziehen, 3 · Zahlen nachziehen ([CF-Pages-Skip]). Kein Push.
set -o pipefail; S=@@WERKSTATT@@; W=$1; N=$2; ISO=$3; TAG=$4; M=$5; cd $W || exit 1
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
[ -z "$(git status --porcelain | grep -v '^??')" ] || { echo "Arbeitsbaum nicht sauber"; exit 1; }
python3 $S/dzf/gl14_fix.py $W && git add scripts/_scan_weg.js && git commit -q -m "scan_check GL14: Die kurze Wartefrist gilt nur für ihre eigene Lage

Eine Lage stellt die Frist auf 120 ms und stellte sie nicht zurück. Unter Last lief sie in den Lagen danach ab, und der Fall wurde rot, ohne dass am Code etwas falsch war. Nachgestellt mit 200 ms Verzögerung: rot ohne, grün mit dieser Zeile.$ENDE" || exit 1
node scripts/_bump.js --von v33.173 --nach v33.$N --datum $ISO --basis f71ef62e14b8fa61ca8a790fd5ee169f90e466f0 | tail -6 || exit 1
python3 $S/dzf/nummer_dz.py $W 173 $N ed6f84103d4a0fa3f1a6f1476d4998e7b686a500 $TAG || exit 1
git add -u && git commit -q -m "v33.$N: Nummer umgestellt (bisher v33.173), Vorgänger kommt gleich dazu$ENDE" || exit 1
git merge --no-commit --no-ff $M > $S/dzf/zieh_merge.txt 2>&1; tail -8 $S/dzf/zieh_merge.txt
python3 $S/dzf/zieh_loesen.py $W $N || { echo "Konflikte von Hand lösen, dann ab hier weiter"; exit 2; }
grep -rn "^<<<<<<<\|^>>>>>>>" index.html sw.js STATUS.md docs scripts/*.js | head
node $S/kzq/syntax.js index.html || { echo "index.html parst nicht"; exit 3; }
git add -u; node scripts/_bump.js --von v33.$N --nach v33.$N --datum $ISO --basis f71ef62e14b8fa61ca8a790fd5ee169f90e466f0 | tail -6 || exit 3
git add -u; git commit -q -m "main (v33.$((N-1))) eingezogen$ENDE" || exit 1
DATUM=$TAG python3 $S/frontend_zeile.py $W v33.$N; git add STATUS.md; git commit -q -m "[CF-Pages-Skip] v33.$N: Zahlen nachgezogen$ENDE"
git log --oneline -5 | cut -c1-120; git status --short | head -5; echo "Kopf $(git rev-parse HEAD)"
