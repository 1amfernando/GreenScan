#!/bin/bash
# bank.sh <Arbeitskopie> <Ausgabeordner> <prüfstand[:filter]> …  — nacheinander, je Datei ein Protokoll
W=$1; A=$2; shift 2; cd $W; mkdir -p $A
for x in "$@"; do n=${x%%:*}; f=${x#*:}; [ "$f" = "$x" ] && f=""
  t=$(date +%s); timeout 1500 node scripts/$n.js $f > "$A/$n${f:+_$f}.txt" 2>&1; e=$?
  echo "$n $f → Exit $e, $(( $(date +%s) - t )) s" >> $A/_fertig_$$.txt
done
echo ENDE >> $A/_fertig_$$.txt
