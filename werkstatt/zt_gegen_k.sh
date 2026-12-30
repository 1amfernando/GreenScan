# zt_gegen_k.sh <worktree> — Kontrast je Teil, jeder Filter allein (Tabs ODER Fenster)
S=@@WERKSTATT@@; W=$1; cd $W; : > $S/zt_gegen_k.txt; cp index.html $S/zt_index_voll.html
bau() { git show HEAD:index.html > $S/zt_bau_index.html; mkdir -p $S/zt_bau; cp $S/zt_bau_index.html $S/zt_bau/index.html; python3 $S/zt_patch.py $S/zt_bau ohne=$1 > /dev/null; cp $S/zt_bau/index.html _gp_zt_$1.html; }
lauf() { local n=$1 f=$2; shift 2; env "$@" node scripts/contrast_check.js $W/$f > $S/zt_k_$n.txt 2>&1; local e=$?; echo "$n · EXIT $e · $(grep 'Textstellen unter AA' $S/zt_k_$n.txt | tr -s ' =' | tr '\n' ' ') · $(grep '!!' $S/zt_k_$n.txt | head -2 | tr -s ' ' | tr '\n' ' ' | cut -c1-260)" >> $S/zt_gegen_k.txt; }
cp index.html _gp_zt_alles.html; for x in banner tagebuch herz; do bau $x; done
lauf alles_garten _gp_zt_alles.html GS_KONTRAST_TABS=garden; lauf banner _gp_zt_banner.html GS_KONTRAST_TABS=garden
lauf alles_rezepte _gp_zt_alles.html GS_KONTRAST_TABS=recipes; lauf herz _gp_zt_herz.html GS_KONTRAST_TABS=recipes
lauf alles_tagebuch _gp_zt_alles.html GS_KONTRAST_NUR=openGartenTagebuch; lauf tagebuch _gp_zt_tagebuch.html GS_KONTRAST_NUR=openGartenTagebuch
rm -f _gp_zt_*.html; echo FERTIG >> $S/zt_gegen_k.txt
