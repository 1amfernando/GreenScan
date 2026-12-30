#!/bin/bash
# zlaufn.sh <anzahl> <saat a> <saat b> — nur der neue Stand, zwei Saaten zugleich (main liegt schon da)
S=@@WERKSTATT@@; n=$1; shift; for s in "$@"; do $S/kz3/zufall.sh $s $n $S/kz3/w/index.html $S/kz3/z/n$s.json & done; wait; echo FERTIG
