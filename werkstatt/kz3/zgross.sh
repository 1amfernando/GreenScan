#!/bin/bash
# zgross.sh — beide Stände: 3 × 700 gemischte, 3 × 1500 einzelne Zustände; zwei Browser zugleich (Platzsperre in seite_l.sh)
S=@@WERKSTATT@@; W=${1:-neu}
for s in 21 22 23; do for v in $W; do h=$([ $v = neu ] && echo index || echo main); p=$([ $v = neu ] && echo n || echo a); EIN=0 $S/kz3/zufall.sh $s 700 $S/kz3/w/$h.html $S/kz3/z/$p$s.json & EIN=1 $S/kz3/zufall.sh $s 1500 $S/kz3/w/$h.html $S/kz3/z/${p}9$s.json & wait; done; done; echo FERTIG
