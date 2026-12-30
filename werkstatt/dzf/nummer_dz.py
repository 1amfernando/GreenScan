# nummer_dz.py <worktree> <alt> <neu> <basis> [tt.mm.jjjj] — nach _bump.js: „bis v33.<alt-1>“ in den eigenen Zeilen auf <neu-1>, Datum der Release-Notiz
import io, re, subprocess, sys
W, ALT, NEU, BASIS = sys.argv[1].rstrip('/'), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
TAG = sys.argv[5] if len(sys.argv) > 5 else None
def git(*a): return subprocess.run(['git', '-C', W] + list(a), capture_output=True, text=True, check=True).stdout
dateien = [p for p in git('diff', '--name-only', BASIS, '--').split('\n') if p and not p.startswith('docs/austausch/eintraege/') and p != 'data/releases.v1.js']
va, vn = 'v33.%d' % (ALT - 1), 'v33.%d' % (NEU - 1); n = 0; je = {}
for p in dateien:
    eigene = set()
    for z in git('diff', '-U0', BASIS, '--', p).split('\n'):
        m = re.match(r'@@ -\S+ \+(\d+)(?:,(\d+))? @@', z)
        if m: a, l = int(m.group(1)), int(m.group(2) or 1); eigene.update(range(a, a + l))
    t = io.open(W + '/' + p, encoding='utf-8', newline='').read().split('\n'); k = 0
    for i in eigene:
        if i - 1 < len(t):
            neu = re.sub(re.escape(va) + r'(?!\d)', vn, t[i - 1])
            if neu != t[i - 1]: k += len(re.findall(re.escape(va) + r'(?!\d)', t[i - 1])); t[i - 1] = neu
    if k: io.open(W + '/' + p, 'w', encoding='utf-8', newline='').write('\n'.join(t)); je[p] = k; n += k
print(n, 'Nennungen von', va, '→', vn, je)
if TAG:
    p = W + '/index.html'; t = io.open(p, encoding='utf-8', newline='').read(); i = t.index('window.GS_RELEASES = ['); j = t.index("date:", i)
    m = re.compile(r"date:\s*'([^']*)'").match(t, j); print('Datum der Notiz:', m.group(1), '→', TAG); t = t[:m.start(1)] + TAG + t[m.end(1):]; io.open(p, 'w', encoding='utf-8', newline='').write(t)
