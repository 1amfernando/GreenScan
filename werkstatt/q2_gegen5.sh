#!/bin/bash
# q2_gegen.sh [parallel] [namen] — Gegenproben des Quiz-Pakets 2: je Rückbau eine Seite, nur die sieben Fälle. Ergebnis: $S/q2_gegen.txt
S=@@WERKSTATT@@; P=${1:-3}; A=$S/q2_gegen.txt; : > $A; B=$S/q2g; rm -rf "${S:?}/q2g"; mkdir -p $B
N="${2:-ort orttext saison verrat dreh zeichen zwilling ausweg battle karteileiche gruppe ueben still merker karte blinken sofort profil archiv halt ALT}"
eine() { S=@@WERKSTATT@@; n=$1; d=$S/q2g/$n; mkdir -p $d/scripts; for e in $(ls -A $S/jn5); do case "$e" in index.html|scripts|.git) ;; *) ln -s $S/jn5/$e $d/$e ;; esac; done; cp $S/jn5/scripts/*.js $S/jn5/scripts/*.json $d/scripts/ 2>/dev/null; ln -sfn $S/rn/scripts/node_modules $d/scripts/node_modules
  git -C $S/jn5 show HEAD~3:index.html > $d/index.html; if [ $n != ALT ]; then python3 $S/q2_patch.py $d ohne=$n > $d/patch.txt 2>&1 || { echo "$n · PATCH FEHLT $(tail -1 $d/patch.txt)" >> $S/q2_gegen.txt; return; }; fi
  MAX=9 timeout 170 node $S/qzp/einfall_quiz.js $d "Eine Frage, eine richtige|^Battle|Ueben. bucht|EINEN Schreiber|zaehlt im Profil|NIE auf einem fehlenden|372 Tagen|Rhabarber, Kartoffel" > $d/aus.txt 2>&1; g=$(grep -c "^  ok " $d/aus.txt); r=$(grep -c "^  !! " $d/aus.txt); echo "$n · $g grün $r rot · $(grep '^ *→' $d/aus.txt | grep -v SQL | cut -c1-260 | tr '\n' ' ')" >> $S/q2_gegen.txt; }
export -f eine; echo $N | tr ' ' '\n' | xargs -P $P -I{} bash -c 'eine {}'; echo FERTIG >> $A
