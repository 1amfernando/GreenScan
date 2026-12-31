#!/bin/bash
# baut neu und misst: Notfallsätze (still = Lücke), harmlose (laut = Fehlalarm), Zusatz
cd /tmp/claude-0/s/470543910103/scratchpad/r9; export LC_ALL=C.UTF-8
python3 bau.py >/dev/null || exit 1
sed -n '/^var _gsAmLeibCache/,/^}/p' neu/index.html > pruef.js; node --check pruef.js || exit 1
for f in notfall notfall2 harmlos harmlos2 harmlos3 e1; do node ../r8/stufe.js neu $f.txt > neu_$f.out & done; wait
for f in notfall notfall2; do awk -v f=$f '!/^#/ && NF{n++; if($1!="dringend"){m++; q=q "\n   " $0}} END{print "== " f ": laut " n-m "/" n q}' neu_$f.out; done
for f in harmlos harmlos2 harmlos3; do awk -v f=$f '!/^#/ && NF{n++; if($1!="keiner"){m++; q=q "\n   " $0}} END{print "== " f ": still " n-m "/" n q}' neu_$f.out; done
echo "== e1, still:"; grep "^keiner\|^hinweis" neu_e1.out
