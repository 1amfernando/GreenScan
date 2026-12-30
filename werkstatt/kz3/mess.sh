#!/bin/bash
# mess.sh — Kartei-Zuordnung: Stand davor (Kopf von #487) gegen neu. Ergebnis: $S/kz3m/
S=@@WERKSTATT@@; A=$S/kz3m; rm -f $A/stand.txt; for w in b n; do mkdir -p $A/$w; for e in $(ls -A $S/kz3g); do case "$e" in index.html|.git) ;; *) ln -sfn $S/kz3g/$e $A/$w/$e ;; esac; done; done; cp $S/dzfw/index.html $A/b/index.html; cp $S/kz3/w/index.html $A/n/index.html
timeout 120 bash $S/kzr/seite_l.sh $A/n $S/kz3/paare.js $A/n/index.html > $A/paare_roh.txt 2>&1; python3 -I - "$A" <<'PY'
import json,io,sys
A=sys.argv[1]; r=json.loads(io.open(A+'/paare_roh.txt',encoding='utf-8').read().strip().splitlines()[-1]); r=json.loads(r) if isinstance(r,str) else r
json.dump(r['l'],io.open(A+'/tafel_paare.json','w',encoding='utf-8'),ensure_ascii=False); print(len(r['l']),'Paare, ohne Eintrag',r['ohne'][:5])
PY
echo "paare $?" >> $A/stand.txt
for t in 0 1; do (timeout 400 node $S/kzp/matrix3.js $A/b $A/alt_$t.json $t/2 > $A/alt_$t.txt 2>&1; echo "alt $t $?" >> $A/stand.txt) & (timeout 400 node $S/kzp/matrix3.js $A/n $A/neu_$t.json $t/2 > $A/neu_$t.txt 2>&1; echo "neu $t $?" >> $A/stand.txt) & wait; node $S/kzp/auswert.js $A/alt_$t.json $A/neu_$t.json > $A/ausw_$t.txt 2>&1; done
for w in b n; do (timeout 200 node $S/gat/alltag.js $A/$w > $A/alltag_$w.txt 2>&1; timeout 200 node $S/gat/lernen.js $A/$w > $A/lernen_$w.txt 2>&1; echo "alltag/lernen $w $?" >> $A/stand.txt) & done; wait
for t in 0 1; do (timeout 400 node $S/kzp/ansicht.js $A/b $A/n $A/ansicht_$t.json $t/2 > $A/ansicht_$t.txt 2>&1; echo "ansicht $t $?" >> $A/stand.txt) & done; wait
for t in 0 1; do (timeout 500 node $S/kzp/lina_vetter.js $A/n $t/2 $A/lina_$t.json > $A/lina_$t.txt 2>&1; echo "lina $t $?" >> $A/stand.txt) & done; wait
echo FERTIG >> $A/stand.txt
