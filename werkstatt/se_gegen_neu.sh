#!/bin/bash
# se_gegen_neu.sh — alle Gegenproben zum Senioren-Modus auf dem Stand von $W (HEAD = ohne Paket, Prüfstände aus dem Arbeitsbaum); drei nebeneinander
export S=@@WERKSTATT@@ W=${1:-@@WERKSTATT@@/jse} L=@@WERKSTATT@@/se_gegen_jan.txt; : > $L
eins() { x=$1; T=$S/se_tmp_$x; rm -rf $T; mkdir -p $T; git -C $W show HEAD:index.html > $T/index.html
  if [ "$x" != alt ] && [ "$x" != alt_at ]; then python3 $S/se_patch.py $T ohne=${x%_at} >/dev/null || { echo "$x · PATCH FEHLT" >> $L; return; }; fi
  case $x in
    atelier|alt_at) D=$S/gp/se_at_$x; rm -rf $D; mkdir -p $D; for e in $(ls -A $W); do case "$e" in index.html|.git) ;; *) ln -s $W/$e $D/$e;; esac; done; rm -f $D/scripts; cp -r $W/scripts $D/scripts 2>/dev/null; cp $T/index.html $D/index.html
      o=$(cd $D && timeout 200 node scripts/atelier_check.js app fall=AT72 2>&1 | grep -v agent-proxy | grep -A1 "AT72 ·" | tr '\n' ' ' | cut -c1-1200); k=$(echo "$o" | grep -c '^ *!!'); echo "$x · kaputt=$k · $(echo "$o" | sed 's/.*vorher//' | cut -c1-420)" >> $L;;
    *) cp $T/index.html $W/_gp_se_$x.html; o=$(timeout 200 bash $S/einfall.sh nutzersicht gp_se_$x $W $W/_gp_se_$x.html '^E30' 2>&1 | tail -4 | tr '\n' ' ' | cut -c1-1200); rm -f $W/_gp_se_$x.html
      echo "$x · $(echo "$o" | grep -o 'ENDE kaputt=[0-9]*' | sed 's/ENDE //') · $(echo "$o" | sed 's/.*→//' | cut -c1-420)" >> $L;;
  esac; rm -rf $T; }
export -f eins; printf '%s\n' alt schrift leiste breite form umbruch menue scanner reiter zahlen karte lina atelier alt_at | xargs -P ${P:-1} -I{} bash -c 'eins {}'; echo FERTIG >> $L
