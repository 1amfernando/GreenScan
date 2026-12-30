# pf_fall.py <worktree> — hängt den Fall an die Liste WEGE von save_check (vor dem Saatgut)
import io, sys
P = sys.argv[1].rstrip('/') + '/scripts/save_check.js'; c = io.open(P, encoding='utf-8').read(); f = io.open('@@WERKSTATT@@/pf/pf_fall.js', encoding='utf-8').read()
if 'Neue Pflanze nach dem Bearbeiten' not in c:
    a = "  {\n    name: 'Saatgut (Name, Menge, Ablaufdatum)',\n"; assert c.count(a) == 1; c = c.replace(a, f + a)
    io.open(P, 'w', encoding='utf-8').write(c)
print('ok')
