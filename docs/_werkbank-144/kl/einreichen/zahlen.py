#!/usr/bin/env python3
# zahlen.py <Arbeitskopie> <v33.NNN> <JJJJ-MM-TT> — STATUS.md §1 nach dem Bump: Version, Zeilen, Bytes (gemessen)
import sys, re, os
W, V, D = sys.argv[1:4]; b = open(os.path.join(W, 'index.html'), 'rb').read(); z = b.count(b'\n'); n = lambda x: format(x, ',').replace(',', "'"); TT = '.'.join(reversed(D.split('-')))
q = os.path.join(W, 'STATUS.md'); t = open(q, encoding='utf8').read()
t, a = re.subn(r"(- \*\*Version:\*\* `)v\d+\.\d+(` \(Client; [^)]*\) · SW-Cache `gs-)v\d+\.\d+(`)", r'\g<1>' + V + r'\g<2>' + V + r'\3', t)
t, c = re.subn(r"(- \*\*Frontend:\*\* `index\.html` \*\*)[\d']+( Zeilen / rund )[\d,]+( MB\*\* \(gezählt mit `wc -l` auf )v\d+\.\d+, [\d.]+, [\d']+( Bytes)", lambda m: m[1] + n(z) + m[2] + ('%.1f' % (len(b) / 1e6)).replace('.', ',') + m[3] + V + ', ' + TT + ', ' + n(len(b)) + m[4], t)
assert a == 1 and c == 1, (a, c); open(q, 'w', encoding='utf8').write(t); print(V, n(z), 'Zeilen', n(len(b)), 'Bytes')
