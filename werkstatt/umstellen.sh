#!/bin/bash
# umstellen.sh <paket> <kopf> — stellt Arbeitsbaum und Grundstand der Gegenproben auf einen neu gebauten Stand um. kopf = letzter Commit des Pakets („Status: …“)
#   paket: quiz-1 kartei sorte atelier quiz-2 · ob su bz bd (Januar, jan_gegen.sh) · sm se zt (Januar, eigener Baum ohne_<paket>: HEAD ohne das Paket, Dateien mit ihm)
S=@@WERKSTATT@@; P=$1; K=$(git -C $S/repo rev-parse --verify "$2^{commit}") || exit 1; NM=$S/rn/scripts/node_modules
setz() { git -C $S/$1 checkout -q -- . && git -C $S/$1 reset -q --hard $K && echo "$1 steht auf $(git -C $S/$1 log -1 --format='%h %s' | cut -c1-90)"; }
grund() { mkdir -p "$(dirname "$S/$1")"; git -C $S/repo show $K~$2:index.html > $S/$1 && echo "Grundstand $1 = $(git -C $S/repo log -1 --format='%h %s' $K~$2 | cut -c1-80)"; }
case $P in
  quiz-1) setz q1n ;;
  kartei) setz kz3k; grund kz3/basis/index.html 3 ;;
  sorte) setz sng; grund sn/basis/index.html 5 ;;
  atelier) setz at3; grund at/basis/index.html 3 ;;
  quiz-2) setz jn5 ;;
  ob|su|bz|bd) setz jw_$P ;;
  sm|se|zt) B=$S/ohne_$P; [ -d $B ] || { git -C $S/repo worktree add -q -B werk/ohne_$P $B $K~3 && ln -sfn $NM $B/scripts/node_modules; }
    git -C $B reset -q --hard $K~3; git -C $B checkout -q $K -- . && git -C $B reset -q; echo "ohne_$P: HEAD $(git -C $B log -1 --format='%h %s' | cut -c1-80), Dateien mit dem Paket" ;;
  *) sed -n '2,3p' "$0"; exit 1 ;;
esac
