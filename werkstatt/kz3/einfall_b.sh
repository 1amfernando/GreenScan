#!/bin/bash
# einfall_b.sh <name> <arbeitsbaum> <index.html> <regex> — wie einfall.sh für scan_check, hört aber beim ersten roten Fall auf (für Gegenproben)
S=@@WERKSTATT@@; WT=$(cd "$2" && pwd); d=$S/gp/$1; rm -rf "${S:?}/gp/$1"; mkdir -p "$d/scripts"
for e in $(ls -A $WT); do case "$e" in index.html|scripts|.git|_vorher*.html) ;; *) ln -s "$WT/$e" "$d/$e" ;; esac; done
cp "$3" "$d/index.html"; for f in $WT/scripts/*; do b=$(basename "$f"); [ "$b" = node_modules ] || cp -r "$f" "$d/scripts/$b"; done
ln -s $S/rn/scripts/node_modules "$d/scripts/node_modules"
python3 - "$d/scripts/scan_check.js" "$4" <<'PY'
import io, sys, json
p = sys.argv[1]; t = io.open(p, encoding='utf-8').read(); rx = json.dumps(sys.argv[2])
a = "  for (const f of FAELLE) {\n"; assert t.count(a) == 1, t.count(a)
i = t.index(a); j = t.index("\n  }\n", i) + 5
blk = t[i:j].replace(a, a + "    if (kaputt || !(new RegExp(" + rx + ")).test(f.name)) continue;\n")
t = t[:i] + blk + "  console.log('ENDE kaputt=' + kaputt); process.exit(kaputt ? 1 : 0);\n" + t[j:]
io.open(p, 'w', encoding='utf-8').write(t)
PY
cd "$d" && timeout 300 node scripts/scan_check.js 2>&1 | grep -v "^$" | grep -E "^ +(ok|!!) |→|ENDE|rror" | cut -c1-900
