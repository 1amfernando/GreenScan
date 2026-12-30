# sm_gegen3.sh <arbeitsbaum> <stück…> — Gegenproben zu „schmale Telefone"; „neu" = alles drin
S=@@WERKSTATT@@; W=$1; shift
for o in "$@"; do git -C $W checkout -q -- .; python3 $S/sm_fall.py $W >/dev/null || { echo "FALL FEHLT $o"; continue; }
  if [ $o = neu ] || [ $o = regel ]; then python3 $S/sm_patch.py $W >/dev/null; else python3 $S/sm_patch.py $W ohne=$o >/dev/null; fi || { echo "PATCH FEHLT $o"; continue; }
  r=$(cd $W && timeout 200 node scripts/touch_check.js 2>&1); echo "$o · Exit $? · $(echo "$r" | grep "hinausragen" | grep -o "[0-9]*$") Stellen · $(echo "$r" | grep geoeffnet | grep -o "geoeffnet: [0-9]*") · $(echo "$r" | grep "px draussen" | head -3 | cut -c1-110 | tr -s ' ' | tr '\n' '|')"; done; echo FERTIG
