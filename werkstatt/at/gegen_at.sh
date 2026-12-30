#!/bin/bash
# gegen_at.sh [parallel] [schalter …] — Gegenproben „Von innen gesehen“: je Schalter ohne die Regel bauen und den Fall fahren, der sie misst → $S/at/gegen_at.txt
S=@@WERKSTATT@@; P=${1:-1}; shift; A=$S/at/gegen_at.txt; : > $A; N="$*"; [ -n "$N" ] || N="bauplan bildweg blattbild frei gewollt heil kachelbild kehrt nicht regler unten wasser zurueck"
eine() { S=@@WERKSTATT@@; n=$1; d=$S/gp/at_$n; rm -rf "${S:?}/gp/at_$n"; mkdir -p $d; for e in $(ls -A $S/at3); do case "$e" in index.html|scripts|.git) ;; *) ln -s "$S/at3/$e" "$d/$e" ;; esac; done
  mkdir -p $d/scripts; for f in $S/at3/scripts/*; do b=$(basename "$f"); [ "$b" = node_modules ] || cp -r "$f" "$d/scripts/$b"; done; ln -s $S/rn/scripts/node_modules $d/scripts/node_modules
  cp $S/at/basis/index.html $d/index.html; python3 -W ignore $S/at/at_patch.py $d ohne=$n > $d/patch.txt 2>&1 || { echo "PATCH FEHLT $n $(tail -1 $d/patch.txt)" >> $S/at/gegen_at.txt; return; }
  node $S/kzq/syntax.js $d/index.html > /dev/null 2>&1 || { echo "PARST NICHT $n" >> $S/at/gegen_at.txt; return; }
  k=AT80; case $n in regler) k=AT80,AT81;; zurueck) k=AT81,AT84;; kehrt) k=AT84;; frei) k=AT83;; bildweg|kachelbild) k=AT82;; gewollt) k=AT83;; esac; ( cd $d && timeout 280 node scripts/atelier_check.js app fall=$k > aus.txt 2>&1 ); r=$(grep -c "^  !!  AT8" $d/aus.txt); g=$(grep -c "^  ok  AT8" $d/aus.txt)
  echo "$([ $r -gt 0 ] && echo rot || { [ $g -gt 0 ] && echo GRUEN || echo KLEMMT; }) $n: $k $(grep -A1 '^  !!  AT8' $d/aus.txt | grep -v '^  !!\|^--' | cut -c1-260 | tr '\n' ' ')" >> $S/at/gegen_at.txt; rm -rf "${S:?}/gp/at_$n"; }
export -f eine; echo $N | tr ' ' '\n' | xargs -P $P -I{} bash -c 'eine {}'; echo "FERTIG $(date -u +%H:%M:%S)" >> $A
