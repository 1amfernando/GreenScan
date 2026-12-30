#!/bin/bash
# zufall.sh <saat> <anzahl> <html> <ziel.json>
S=@@WERKSTATT@@; f=$S/kz3/z/_z_$(basename $4 .json).js
python3 - "$1" "$2" "$f" <<'PY'
import io,sys
S='@@WERKSTATT@@/kz3/'; t=io.open(S+'zufall_roh.js',encoding='utf-8').read()
import os
t=t.replace('__EIN__',os.environ.get('EIN','0')).replace('__SAAT__',sys.argv[1]).replace('__ANZ__',sys.argv[2]).replace('__ALT__',io.open(S+'alt.json',encoding='utf-8').read()); io.open(sys.argv[3],'w',encoding='utf-8').write(t)
PY
bash $S/kzr/seite_l.sh $S/kz3g $f $3 > $4 2>&1
