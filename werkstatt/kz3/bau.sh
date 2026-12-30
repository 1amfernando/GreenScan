#!/bin/bash
# bau.sh [schalter] [ziel] — setzt den Patch zusammen und baut ihn auf dem Kopf von #487
S=@@WERKSTATT@@; Z=${2:-$S/kz3/w}; mkdir -p $Z
cat $S/kz3/kopf.py $S/kz3/karte.py $S/kz3/rest.py > $S/kz3/patch.py; cp $S/dzfw/index.html $Z/index.html
python3 -W ignore $S/kz3/patch.py $Z ${1:+ohne=$1} | tail -1 && node $S/kzq/syntax.js $Z/index.html
