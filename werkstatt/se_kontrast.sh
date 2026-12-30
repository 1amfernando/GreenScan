# se_kontrast.sh <worktree> — contrast_check mit eingeschaltetem Senioren-Modus (die Klasse sitzt von Anfang an und bleibt)
S=@@WERKSTATT@@; W=$1; python3 - "$W" <<'PY'
import sys, io
W = sys.argv[1]; t = io.open(W + '/index.html', encoding='utf-8').read(); i = t.rindex('</body>')
t = t[:i] + '<script>(function(){var an=function(){if(!document.body.classList.contains("senior"))document.body.classList.add("senior");};an();new MutationObserver(an).observe(document.body,{attributes:true,attributeFilter:["class"]});})();</script>' + t[i:]
io.open(W + '/_neu_senior.html', 'w', encoding='utf-8').write(t); print('ok')
PY
cd $W && node scripts/contrast_check.js $W/_neu_senior.html > $S/se_kontrast.txt 2>&1; echo "EXIT $?" >> $S/se_kontrast.txt; rm -f $W/_neu_senior.html
