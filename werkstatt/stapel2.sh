#!/bin/bash
# stapel2.sh <worktree> <tt.mm.jjjj> [erste-nummer=174] [basis=Kopf von #487] — lokaler Probestapel auf der Basis: Quiz → Kartei → Platzhalter Formular-Fix (kommt von der Austausch-Runde) → Sorte. Nichts wird gepusht
set -e
S=@@WERKSTATT@@; W=$1; export DATUM=$2; N=${3:-174}; export BB=f71ef62e14b8fa61ca8a790fd5ee169f90e466f0; B0=$(git -C $W rev-parse --verify "${4:-00811357d6634e003960b57b6acb8cffa4cd901f}^{commit}")
kopf() { git -C $W rev-parse HEAD; }
bash $S/q1_commit.sh $((N-1)) $N $B0 65 $W > $S/m4/st_q1.txt 2>&1 || { tail -5 $S/m4/st_q1.txt; exit 1; }; echo "Quiz    v33.$N $(kopf)"
B=$(kopf); bash $S/kz3/t/kz_commit.sh $N $((N+1)) $B 143 $W > $S/m4/st_kz.txt 2>&1 || { tail -5 $S/m4/st_kz.txt; exit 1; }; echo "Kartei  v33.$((N+1)) $(kopf)"
cd $W; python3 $S/pf/pf_patch.py $W > /dev/null; python3 $S/pf/pf_fall.py $W > /dev/null; sed -i "s/v33\.NEUP/v33.$((N+1))/g" index.html scripts/save_check.js; git add index.html scripts/save_check.js
git commit -q -m "[CF-Pages-Skip] LOKAL, nie pushen: Platzhalter fuer den Formular-Fix der Austausch-Runde (#489)"; echo "Platzhalter $(kopf)"
B=$(kopf); bash $S/sn/t/so_commit.sh $((N+1)) $((N+2)) $B 53 $W > $S/m4/st_so.txt 2>&1 || { tail -5 $S/m4/st_so.txt; exit 1; }; echo "Sorte   v33.$((N+2)) $(kopf)"
