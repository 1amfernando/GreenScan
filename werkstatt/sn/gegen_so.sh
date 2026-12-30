#!/bin/bash
# gegen_so.sh [parallel] [schalter …] — Gegenproben „Sorte 1“: je Schalter ohne die Regel bauen und NUR den Fall fahren, der sie misst. Ergebnis: $S/sn/gegen_so.txt
S=@@WERKSTATT@@; P=${1:-1}; shift; A=$S/sn/gegen_so.txt; : > $A
N="$*"; [ -n "$N" ] || N="$(mkdir -p $S/sn/l && cp $S/sn/basis/index.html $S/sn/l/index.html && python3 -W ignore $S/sn/so_patch.py $S/sn/l --liste | tail -1)"
eine() { S=@@WERKSTATT@@; n=$1; d=$S/sn/g/$n; [ "$n" = _ ] && exit 0; mkdir -p $d; cp $S/sn/basis/index.html $d/index.html
  declare -A V=( [altkreuzung]=11 [altmarke]=11 [altnurwarnung]=11 [alttox]=11 [artzitat]=1 [beleg]=9 [beschreibung]=1 [chat]=8 [chatbedingt]=8 [chatentwarnung]=8 [chip]=7 [dieselbesorte]=5 [export]=5 [formaendern]=5 [formfeld]=5 [formhinter]=7 [formleer]=5 [formlesen]=5 [formneu]=5 [ganzesbinom]=5 [gartensorte]=5 [gattungskarte]=3 [gattungsorte]=7 [gattungszahl]=3 [gegenprobe]=11 [gelernte]=9 [grossesuche]=5 [karte]=2 [kartei]=3 [karteiki]=7 [lateinisch]=1 [leser]=1 [lina]=8 [linaalt]=8 [linaentwarnung]=8 [linawahl]=10 [nachfragen]=5 [nurentwarnung]=2 [personfrage]=5 [pflanze]=5 [pflanzenkarte]=5 [pflanzensuche]=5 [plakette]=2 [platzhalter]=1 [prompt]=6 [sortebereinigt]=7 [sorteda]=7 [sortedaweit]=11 [suchtext]=5 [vergleich]=3 [verlauf]=7 [zusage]=1 [zweisorten]=1 )
  python3 -W ignore $S/sn/so_patch.py $d ohne=$n$([ $n = alttox ] && echo ,altnurwarnung) > $d/patch.txt 2>&1 || { echo "PATCH FEHLT $n $(tail -1 $d/patch.txt)" >> $S/sn/gegen_so.txt; return; }
  node $S/kzq/syntax.js $d/index.html > $d/syntax.txt 2>&1 || { echo "PARST NICHT $n" >> $S/sn/gegen_so.txt; return; }
  k=${V[$n]:-0}; m="^SO$k "; [ $k = 0 ] && m='^SO'
  rm -rf "${S:?}/gp/sn_$n"; timeout 280 bash $S/einfall.sh scan sn_$n $S/sng $d/index.html "$m" > $d/aus.txt 2>&1; g=$(grep -c "^ *ok " $d/aus.txt); r=$(grep -c "^ *!! " $d/aus.txt)
  w=$([ $r -gt 0 ] && echo rot || { [ $g -gt 0 ] && echo GRUEN || echo KLEMMT; }); echo "$w $n: SO$k $(grep '→' $d/aus.txt | cut -c1-260 | tr '\n' ' ')" >> $S/sn/gegen_so.txt; rm -rf "${S:?}/gp/sn_$n"; }
export -f eine; echo $N | tr ' ' '\n' | xargs -P $P -I{} bash -c 'eine {}'; echo "FERTIG $(date -u +%H:%M:%S)" >> $A
