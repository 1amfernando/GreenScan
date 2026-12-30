# zt_gegen.sh <worktree> — je Teil ohne das Paket: a11y (Name der Taste) muss rot werden. Den Kontrast der Zeichen misst zt_gegen_k.sh
S=@@WERKSTATT@@; W=$1; cd $W; : > $S/zt_gegen.txt; cp index.html $S/zt_index_voll.html
bau() { git show HEAD:index.html > index.html; python3 $S/zt_patch.py $W ohne=$1 > /dev/null; cp index.html _gp_zt_$1.html; cp $S/zt_index_voll.html index.html; }
for x in alles titel senden loeschen; do if [ $x = alles ]; then cp $S/zt_index_voll.html _gp_zt_alles.html; else bau $x; fi; bash $S/zt_alt.sh $W _gp_zt_$x.html $S/zt_g_$x.txt > /dev/null; echo "a11y $x · $(tail -n 1 $S/zt_g_$x.txt) · $(grep -A3 'nicht sagt' $S/zt_g_$x.txt | tr -s ' ' | tr '\n' ' ' | cut -c1-220)" >> $S/zt_gegen.txt; done
rm -f _gp_zt_*.html; echo FERTIG >> $S/zt_gegen.txt
