# jan_prtext.sh <worktree> [name=text …] — füllt die fünf Januar-PR-Texte aus jan_bau.txt, sb*.txt, jan_gegen_*.txt und den Commits; Rest als name=text (suiten1 … suiten5, kontrast)
S=@@WERKSTATT@@; python3 - "$S" "$@" <<'PY'
import sys, subprocess, re, io, os
S, W = sys.argv[1:3]; arg = dict(a.split('=', 1) for a in sys.argv[3:])
bau = [l.split() for l in io.open(S + '/jan_bau.txt', encoding='utf-8') if re.match(r'^(sm|ob|se|su|bz|bd|zt|gm) v33', l)]
kopf = {b[0]: (b[1][4:], b[2]) for b in bau}; reihe = [b[0] for b in bau]
def git(*a): return subprocess.run(['git', '-C', W] + list(a), capture_output=True, text=True).stdout.strip()
def vor(p): i = reihe.index(p); return kopf[reihe[i - 1]][1] if i else git('rev-parse', kopf[p][1] + '~3')
def tab(*pakete):
    z = ['| Commit | Paket | Inhalt |', '|---|---|---|']
    for p in pakete:
        for l in git('log', '--reverse', '--format=%h %s', vor(p) + '..' + kopf[p][1]).split('\n'):
            h, t = l.split(' ', 1); z.append('| `%s` | v33.%s | %s |' % (h, kopf[p][0], t))
    return '\n'.join(z)
def gp(p, mit_alt=False):   # nur gemessene Zahlen: jede Zeile mit mindestens einem roten Fall
    z = [l for l in io.open(S + '/jan_gegen_%s.txt' % p, encoding='utf-8', errors='replace') if ' rot' in l and not l.startswith('00_neu')]
    assert io.open(S + '/jan_gegen_%s.txt' % p, encoding='utf-8', errors='replace').read().rstrip().endswith('FERTIG'), p
    rot = [l for l in z if not re.search(r' 0 rot', l) and (mit_alt or not l.startswith('alt'))]; gr = [l.split(' ')[0] for l in z if re.search(r' 0 rot', l)]
    if gr: print('ACHTUNG', p, 'grün:', gr)
    return str(len(rot))
def fuell(n, d):
    t = io.open(S + '/pr_text_%s.md' % n, encoding='utf-8').read()
    for a, b in d.items(): assert a in t, a; t = t.replace(a, b)
    rest = sorted(set(re.findall(r'@@\w+@@', t))); io.open(S + '/pr_text_%s_fertig.md' % n, 'w', encoding='utf-8').write(t); print(n, len(t), 'Zeichen', '· offen: ' + ', '.join(rest) if rest else '· vollständig')
def su(i): return arg.get('suiten%d' % i, '@@SUITEN@@')
fuell('jan1', {'@@SM@@': kopf['sm'][0], '@@OB@@': kopf['ob'][0], '@@COMMITS@@': tab('sm', 'ob'), '@@SUITEN@@': su(1)})
zeilen = []
for b in ('320', '360', '412'):
    t = io.open(S + '/sb%s.txt' % b, encoding='utf-8').read(); m = re.search(r'^%s px hell: Text (\d+) · grösser (\d+) · unter 12 px (\d+) · mehr Zeilen (\d+) · Text ragt neu (\d+) .*?Tasten (\d+), ragen neu (\d+)' % b, t, re.M)
    zeilen.append('| %s px | ' % b + ' | '.join(m.groups()) + ' |')
fuell('jan2', {'@@SE@@': kopf['se'][0], '@@COMMITS@@': tab('se'), '@@BREITEN@@': '\n'.join(zeilen), '@@KONTRAST@@': arg.get('kontrast', '@@KONTRAST@@'), '@@GP@@': '14', '@@SUITEN@@': su(2)})
fuell('jan3', {'@@SU@@': kopf['su'][0], '@@BZ@@': kopf['bz'][0], '@@COMMITS@@': tab('su', 'bz'), '@@GP_SU@@': gp('su'), '@@GP_BZ@@': gp('bz'), '@@SUITEN@@': su(3)})
fuell('jan4', {'@@BD@@': kopf['bd'][0], '@@COMMITS@@': tab('bd'), '@@GP_BD@@': gp('bd'), '@@SUITEN@@': su(4)})
if 'zt' in kopf: fuell('jan5', {'@@ZT@@': kopf['zt'][0], '@@COMMITS@@': tab('zt'), '@@GP_ZT@@': '6', '@@SUITEN@@': su(5)})
PY
