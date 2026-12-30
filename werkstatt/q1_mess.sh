#!/bin/bash
# q1_mess.sh — Matrix und Tage zum Quiz-Paket 1 auf dem Bau in $S/q1n gegen den Stand davor (QB, Vorgabe HEAD~3). Ergebnis: $S/q1m/
S=@@WERKSTATT@@; A=$S/q1m; mkdir -p $A; rm -f $A/stand.txt; B=$S/q1b
if [ ! -d $B ]; then mkdir -p $B; for e in $(ls -A $S/q1n); do case "$e" in index.html|.git) ;; *) ln -s $S/q1n/$e $B/$e ;; esac; done; fi; git -C $S/q1n show ${QB:-HEAD~3}:index.html > $B/index.html
MAX=6 timeout 115 node $S/qzp/einfall_quiz.js $S/q1n "Wertung folgt|jede gepruefte Art|372 Tagen|auf jedem Geraet|wie bisher nicht|Rhabarber, Kartoffel" > $A/faelle.txt 2>&1; echo "faelle $?" >> $A/stand.txt
timeout 200 node $S/q1p/matrix1.js $B $A/m_alt.json > $A/m_alt.txt 2>&1; echo "alt $?" >> $A/stand.txt
timeout 200 node $S/q1p/matrix1.js $S/q1n $A/m_neu.json > $A/m_neu.txt 2>&1; echo "neu $?" >> $A/stand.txt
node $S/q1p/auswert.js $A/m_alt.json $A/m_neu.json > $A/matrix.txt 2>&1; echo "auswert $?" >> $A/stand.txt
for w in b:$B n:$S/q1n; do timeout 200 bash $S/kzr/seite_l.sh ${w#*:} $S/q1p/fuelltage.js > $A/tage_${w%%:*}.txt 2>&1; echo "tage ${w%%:*} $?" >> $A/stand.txt; done
for w in b:$B n:$S/q1n; do timeout 200 bash $S/kzr/seite_l.sh ${w#*:} $S/q1p/gift_nennt.js > $A/gn_${w%%:*}.txt 2>&1; echo "giftnennt ${w%%:*} $?" >> $A/stand.txt; done; cmp $A/gn_b.txt $A/gn_n.txt > /dev/null && echo "giftnennt gleich" >> $A/stand.txt || echo "giftnennt ANDERS" >> $A/stand.txt
timeout 300 node $S/q1p/battle_gleich.js $B $S/q1n > $A/battle.txt 2>&1; echo "battle $?" >> $A/stand.txt
echo FERTIG >> $A/stand.txt
