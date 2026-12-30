# jan_bau.sh <worktree> <basis volle ID> <version der Basis> — baut die sechs Januar-Pakete hintereinander; bricht beim ersten Fehler ab
S=@@WERKSTATT@@; W=$1; B=$2; V=$3; export DATUM=${DATUM:-05.01.2027}; : > $S/jan_bau.txt
paket() { # name gegenproben
  local p=$1 g=$2 n=$((V+1)); local z=$S/jan_bau_$p.txt
  bash $S/${p}_commit.sh $V $n $B $g $W > $z 2>&1 || { echo "FEHLER $p" | tee -a $S/jan_bau.txt; tail -n 12 $z; exit 1; }
  B=$(git -C $W rev-parse HEAD); echo "$p v33.$n $B $(git -C $W log --format=%s -1 | cut -c1-90)" | tee -a $S/jan_bau.txt; V=$n
}
paket sm 5; paket ob 6; paket se 14; paket su 34; paket bz 9; paket bd 10; paket zt 6
echo FERTIG | tee -a $S/jan_bau.txt
