# pr_fuell.sh <worktree> <vorlage.md> <marke> <nummer, z. B. 174> <gegenproben> <zahl der commits> <suitenliste> <ziel.md> [kopf=HEAD] — füllt eine PR-Vorlage (Q1, KZ, SO, AT, Q2) mit den Commits des Pakets; kopf = letzter Commit des Pakets
S=@@WERKSTATT@@; cd $1 || exit 1; K=$(git rev-parse --verify "${9:-HEAD}^{commit}") || exit 1; git log --format='| `%h` | %s |' -$6 $K | tac > $S/pr_commits.txt
KUERZER=$(git diff --numstat $K~$6 $K -- index.html | awk '{print $2-$1}')   # Zeilen, die index.html verliert (nur Quiz 2 nennt sie)
python3 - "$2" "$3" "$4" "$5" "$7" "$8" "$S/pr_commits.txt" "$KUERZER" <<'PY'
import sys, re
v, marke, nr, gp, su, ziel, cf, kuerzer = sys.argv[1:]
assert re.fullmatch(r'\d+', nr), 'nur die Zahl hinter v33., z. B. 174'
t = open(v, encoding='utf-8').read(); c = '| Commit | Was |\n|---|---|\n' + open(cf, encoding='utf-8').read().strip()
c = c.replace('[CF-Pages-Skip] ', '')
for a, b in [('@@%s@@' % marke, nr), ('@@COMMITS@@', c), ('@@GP_%s@@' % marke, gp), ('@@SUITEN@@', su)]:
    assert t.count(a) >= 1, a; t = t.replace(a, b)
if '@@KUERZER@@' in t: assert int(kuerzer) > 0, kuerzer; t = t.replace('@@KUERZER@@', kuerzer)
rest = re.findall(r'@@\w+@@|⟨[^⟩]*⟩|v33\.NEU\w', t); assert not rest, rest
open(ziel, 'w', encoding='utf-8').write(t); print(len(t), 'Zeichen')
PY
