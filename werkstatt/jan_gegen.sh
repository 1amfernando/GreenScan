# jan_gegen.sh <paket: ob|su|bz|bd> <parallel> — alle Gegenproben EINES Januar-Pakets auf seinem eigenen Kopf ($S/jw_<paket>); Ergebnis $S/jan_gegen_<paket>.txt
export S=@@WERKSTATT@@; export P=$1; export W=$S/jw_$P; export D=$S/jg_$P; rm -rf $D; mkdir -p $D; A=$S/jan_gegen_$P.txt; : > $A
vor() { git -C $W log --format='%H %s' -8 | grep '\[CF-Pages-Skip\]' | sed -n 2p | cut -d' ' -f1; }   # der Kopf des Pakets davor
BASIS=$(vor); echo "Basis $(git -C $W log --format='%h %s' -1 $BASIS | cut -c1-90)" >> $A
patch_ohne() { mkdir -p $D/w_$1; git -C $W show $BASIS:index.html > $D/w_$1/index.html; python3 $S/${P}_patch.py $D/w_$1 $([ -n "$2" ] && echo ohne=$2) > $D/$1.bau 2>&1 && mv $D/w_$1/index.html $D/$1.html || echo "$1: Aufbau geht nicht" >> $A; rm -rf $D/w_$1; }
ersetzt() { python3 - $D/$1.html "$2" "$3" <<'PY' || echo "$1: Stelle fehlt" >> $A
import io,sys
p,a,b=sys.argv[1:4]; t=io.open(p,encoding='utf-8').read(); assert t.count(a)==1,(t.count(a),a[:80]); io.open(p,'w',encoding='utf-8').write(t.replace(a,b))
PY
}
case $P in
 ob) export SU=nutzersicht RX='^E29'; git -C $W show $BASIS:index.html > $D/alt.html; for o in ort farbe rest fenster zeile; do patch_ohne $o $o; done;;
 su) export SU=scan RX='^SU(8|14|15|16|17) '; git -C $W show $BASIS:index.html > $D/alt.html; cp $W/index.html $D/quelle.txt; python3 $S/gp_su.py alle $D/quelle.txt $D >> $A 2>&1; for f in $D/gpsu_*.html; do mv $f $D/$(basename $f | sed 's/gpsu_//'); done; rm -f $D/quelle.txt;;
 bz) export SU=scan RX='^SU(8|16|18) '; git -C $W show $BASIS:index.html > $D/alt.html; for o in eigen viele mitte un voll stamm gruppe gift lesart; do patch_ohne $o $o; done; patch_ohne fremd; ersetzt fremd 'if (kl >= 500 && kl < 740 && ' 'if ((kl === 500 || kl === 600 || kl === 700) && ';;
 bd) export SU=nutzersicht RX='^E27 '; git -C $W show $BASIS:index.html > $D/alt.html; for o in battle ios abo ort einzeln sekunden abmelden; do patch_ohne $o $o; done
     patch_ohne zaehlt; ersetzt zaehlt 'if (o && banner.contains(o)) rest--;' 'rest--;'; patch_ohne zuletzt; ersetzt zuletzt '#gs-baender > :not(:first-child){' '#gs-baender > :not(:last-child){'; patch_ohne battlebleibt; ersetzt battlebleibt 'if (k) k.remove(); _gsBattleClearPersist(); }' 'if (k) k.remove(); }';;
esac
cp $W/index.html $D/00_neu.html
eins() { local n=$1; bash $S/einfall.sh $SU jg_${P}_$n $W $D/$n.html "$RX" > $D/$n.txt 2>&1; echo "$n · $(grep -c '^  ok' $D/$n.txt) grün $(grep -c '^  !!' $D/$n.txt) rot · $(grep '→' $D/$n.txt | head -1 | tr -s ' ' | cut -c1-230)" >> $S/jan_gegen_$P.txt; rm -rf $S/gp/jg_${P}_$n; }
export -f eins; ls $D/*.html | xargs -n1 basename | sed 's/.html//' | xargs -P $2 -I{} bash -c 'eins {}'; rm -f $D/*.html; echo FERTIG >> $A
