#!/bin/bash
# zlauf.sh <anzahl> <saat…> — je Saat ein Lauf auf neu und main, zwei zugleich
S=@@WERKSTATT@@; n=$1; shift
for s in "$@"; do $S/kz3/zufall.sh $s $n $S/kz3/w/index.html $S/kz3/z/n$s.json & $S/kz3/zufall.sh $s $n $S/kz3/w/main.html $S/kz3/z/a$s.json & wait; done; echo FERTIG
