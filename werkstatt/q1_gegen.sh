#!/bin/bash
# q1_gegen.sh [parallel] [namen] — Gegenproben des Quiz-Pakets 1: je Rückbau eine Seite, nur die vier Fälle. Ergebnis: $S/q1_gegen.txt
S=@@WERKSTATT@@; export QW=${QW:-$S/q1n} QB=${QB:-HEAD~3}; P=${1:-3}; A=$S/q1_gegen.txt; : > $A; B=$S/q1g; rm -rf $B; mkdir -p $B
N="${2:-$(grep -oE "(reg|aus)\('[a-z0-9]+'" $S/q1_patch.py | grep -oE "'[a-z0-9]+'" | tr -d "'" | sort -u | tr '\n' ' ') ALT}"
eine() { S=@@WERKSTATT@@; n=$1; d=$S/q1g/$n; mkdir -p $d/scripts; for e in $(ls -A $QW); do case "$e" in index.html|scripts|.git) ;; *) ln -s $QW/$e $d/$e ;; esac; done; cp $QW/scripts/*.js $QW/scripts/*.json $d/scripts/ 2>/dev/null; ln -sfn $QW/scripts/node_modules $d/scripts/node_modules
  git -C $QW show $QB:index.html > $d/index.html; if [ $n != ALT ]; then python3 $S/q1_patch.py $d ohne=$n > $d/patch.txt 2>&1 || { echo "$n · PATCH FEHLT $(tail -1 $d/patch.txt)" >> $S/q1_gegen.txt; return; }; fi
  MAX=6 timeout 110 node $S/qzp/einfall_quiz.js $d "Wertung folgt|jede gepruefte Art|372 Tagen|auf jedem Geraet|wie bisher nicht|Rhabarber, Kartoffel|Was niemand geprueft hat" > $d/aus.txt 2>&1; g=$(grep -c "^  ok " $d/aus.txt); r=$(grep -c "^  !! " $d/aus.txt); echo "$n · $g grün $r rot · $(grep '^ *→' $d/aus.txt | grep -v SQL | cut -c1-260 | tr '\n' ' ')" >> $S/q1_gegen.txt; }
export -f eine; echo $N | tr ' ' '\n' | xargs -P $P -I{} bash -c 'eine {}'; echo FERTIG >> $A
