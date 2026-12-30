# pool_neu.sh <worktree> <name> <parallel> <suite…> — startet pool_l.sh im Hintergrund mit eigenem Log
S=@@WERKSTATT@@; W=$1; N=$2; P=$3; shift 3
rm -rf $S/pool_$N; mkdir -p $S/pool_$N; nohup bash $S/pool_l.sh $W $S/pool_$N "$*" $P > $S/pool_$N.log 2>&1 &
echo "gestartet: $*"
