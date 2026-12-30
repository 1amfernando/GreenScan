#!/bin/bash
# einfall_c.sh <name> <arbeitsbaum> <index.html> — nur die Blöcke NACH der Liste FAELLE von scan_check (S1, S2, NL, A0 …), die Liste selbst wird übersprungen
S=@@WERKSTATT@@; WT=$(cd "$2" && pwd); H=$(readlink -f "$3"); d=$S/gp/$1; rm -rf "${S:?}/gp/$1"; mkdir -p "$d/scripts"
for e in $(ls -A $WT); do case "$e" in index.html|scripts|.git|_vorher*.html) ;; *) ln -s "$WT/$e" "$d/$e" ;; esac; done
cp "$H" "$d/index.html"; for f in $WT/scripts/*; do b=$(basename "$f"); [ "$b" = node_modules ] || cp -r "$f" "$d/scripts/$b"; done
ln -s $S/rn/scripts/node_modules "$d/scripts/node_modules"
python3 - "$d/scripts/scan_check.js" <<'PY'
import io, sys
p = sys.argv[1]; t = io.open(p, encoding='utf-8').read(); a = "  for (const f of FAELLE) {\n"; assert t.count(a) == 1
io.open(p, 'w', encoding='utf-8').write(t.replace(a, a + "    if (f) continue;\n"))
PY
cd "$d" && timeout 900 node scripts/scan_check.js > "$d/aus.txt" 2>&1; grep -E "^ +!! |→" "$d/aus.txt" | cut -c1-700; grep -c "^ *ok " "$d/aus.txt"; tail -3 "$d/aus.txt" | cut -c1-300; echo FERTIG
