#!/bin/bash
# seite_l.sh <repo> <ausdruck.js> [html] — lädt die App ohne Netz mit der Beispielperson und wertet den Rumpf der Datei in der Seite aus. Höchstens zwei Browser gleichzeitig.
S=@@WERKSTATT@@
for n in $(seq 1 300); do
  for i in 1 2; do
    exec 9>"$S/kzr/slots/$i"
    if flock -n 9; then timeout 110 node $S/seite.js "$@" 2>&1 | grep -v "agent-proxy\|open-meteo\|If a host\|Use the Read tool"; r=${PIPESTATUS[0]}; flock -u 9; exit $r; fi
  done
  sleep 1
done
echo "kein freier Platz"; exit 9
