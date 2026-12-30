# zieh_loesen.py <worktree> <N> — Konflikte beim Einziehen von main lösen: Marker und Zahlen nach uns, Release-Einträge beide (unserer zuerst), alles andere bleibt stehen und wird gemeldet
import io, re, subprocess, sys
W, N = sys.argv[1].rstrip('/'), sys.argv[2]
def git(*a): return subprocess.run(['git', '-C', W] + list(a), capture_output=True, text=True).stdout
offen = [p for p in git('diff', '--name-only', '--diff-filter=U').split('\n') if p]; rest = 0; eintraege = False
for p in offen:
    t = io.open(W + '/' + p, encoding='utf-8', newline='').read()
    def los(m):
        global rest
        a, b = m.group(1), m.group(2)
        ein = lambda x: re.sub(r'v?33\.\d+(\.\d{8})?', 'V', x).strip()
        if p in ('index.html', 'sw.js') and ein(a) == ein(b): print('  %s: Marker nach uns: %s' % (p, a.strip()[:80])); return a
        if p == 'index.html' and "v: 'v33." in a and "v: 'v33." in b: global eintraege; eintraege = True; print('  %s: Release-Einträge: erst unserer, ihrer kommt danach dazu' % p); return a
        if p == 'STATUS.md' and a.count('\n') == b.count('\n') == 1: print('  STATUS.md: Zeile nach uns: %s' % a.strip()[:90]); return a
        rest += 1; print('!! %s: von Hand:\n<<<\n%s===\n%s>>>' % (p, a[:1500], b[:1500])); return m.group(0)
    t = re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', los, t, flags=re.S)
    if eintraege and p == 'index.html':   # ihre Einträge aus ihrer Fassung holen, ganz, und hinter unseren stellen
        rx = re.compile(r"^  \{\n    v: '(v33\.\d+)'.*?^  \},?\n", re.S | re.M); ihre = git('show', ':3:index.html')
        teil = lambda x: x[x.index('window.GS_RELEASES = ['):x.index('\n];', x.index('window.GS_RELEASES = ['))]
        wir = [m.group(1) for m in rx.finditer(teil(t))]; neu = [m.group(0) for m in rx.finditer(teil(ihre)) if m.group(1) not in wir and int(m.group(1)[4:]) > int(wir[1][4:])]
        i = t.index('window.GS_RELEASES = ['); m = rx.search(t, i); t = t[:m.end()] + ''.join(neu) + t[m.end():]; print('  dazu: ' + ', '.join(re.search("v33\\.\\d+", x).group(0) for x in neu))
    io.open(W + '/' + p, 'w', encoding='utf-8', newline='').write(t)
print('Dateien mit Konflikt:', offen, '· von Hand offen:', rest); sys.exit(1 if rest else 0)
