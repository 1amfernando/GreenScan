#!/bin/bash
# pool.sh <arbeitsbaum> <outdir> — alle berührten Prüfstände, höchstens drei gleichzeitig; sensor_check in drei Teilen
S=@@WERKSTATT@@; W=$1; O=$2; mkdir -p $O; rm -f $O/*.txt; export S W O
eins() { a=$1; t0=$(date +%s); case $a in
  sensorA) timeout 1200 bash $S/einfall_lang.sh sensor p_a_$$ $W $W/index.html '^(?!Lina (1[0-9]|2[0-9]|3[0-9]))' > $O/$a.txt 2>&1;;
  sensorB) timeout 1200 bash $S/einfall_lang.sh sensor p_b_$$ $W $W/index.html '^Lina (1[0-9]|2[2-9]|3[0-9]|21 )' > $O/$a.txt 2>&1;;
  sensorC) timeout 1200 bash $S/einfall_lang.sh sensor p_c_$$ $W $W/index.html '^Lina (20|21[a-z])' > $O/$a.txt 2>&1;;
  *) (cd $W && timeout 1300 node scripts/${a}_check.js) > $O/$a.txt 2>&1;; esac; e=$?
  echo "$a: EXIT $e · ok $(grep -c '^  ok' $O/$a.txt) rot $(grep -c '^  !!' $O/$a.txt) · $(( $(date +%s) - t0 )) s"; }
export -f eins
printf '%s\n' ${3:-austausch scan sensorB sensorA robust sensorC nutzersicht statik i18n} | xargs -P ${4:-2} -I{} bash -c 'eins {}'
echo ALLE FERTIG
