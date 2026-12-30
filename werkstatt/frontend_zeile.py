# STATUS §1 Frontend-Zeile aus der echten index.html nachziehen. Aufruf: python3 frontend_zeile.py <arbeitsbaum> <vXX.YY>
import io, re, sys
wt, v = sys.argv[1], sys.argv[2]
h = io.open(wt + '/index.html', encoding='utf-8').read(); zeilen = h.count('\n'); by = len(h.encode('utf-8'))
st = io.open(wt + '/STATUS.md', encoding='utf-8').read()
fz = re.search(r"- \*\*Frontend:\*\* `index\.html` \*\*[0-9']+ Zeilen / rund [0-9,]+ MB\*\* \(gezählt mit `wc -l` auf v33\.\d+, [0-9.]+, [0-9']+ Bytes", st)
assert fz, 'Frontend-Zeile'
fmt = lambda n: format(n, ',').replace(',', "'")
neu = "- **Frontend:** `index.html` **%s Zeilen / rund %s MB** (gezählt mit `wc -l` auf %s, %s, %s Bytes" % (fmt(zeilen), str(round(by / 1e6, 1)).replace('.', ','), v, __import__('os').environ.get('DATUM') or __import__('datetime').date.today().strftime('%d.%m.%Y'), fmt(by))
io.open(wt + '/STATUS.md', 'w', encoding='utf-8', newline='').write(st[:fz.start()] + neu + st[fz.end():])
print(neu)
