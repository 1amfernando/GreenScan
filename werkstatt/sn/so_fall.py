# so_fall.py <worktree> [SO1,SO2,…] — legt scripts/_scan_sorte.js mit den genannten Fällen an (Vorgabe: alle) und hängt die Datei an scan_check
import io, re, sys
S = '@@WERKSTATT@@/sn/'; W = sys.argv[1].rstrip('/') + '/'; nur = sys.argv[2].split(',') if len(sys.argv) > 2 else None
t = io.open(S + 'faelle_so.js', encoding='utf-8').read(); kopf, rest = t.split('exports.faelle = [\n', 1); rest = rest[:rest.rindex('];')]
stuecke = re.split(r"(?=^  \{\n    name: 'SO\d+ )", rest, flags=re.M); stuecke = [x for x in stuecke if x.strip()]
name = lambda x: re.search(r"name: '(SO\d+) ", x).group(1)
assert len(stuecke) == 11 and [name(x) for x in stuecke] == ['SO%d' % i for i in [1, 2, 3, 4, 5, 10, 6, 7, 8, 9, 11]], [name(x) for x in stuecke]
aus = """// _scan_sorte.js — „Sorte 1“ (v33.NEUO): Fälle SO1 bis SO11 für scan_check. Sie laufen IN der Seite; die Helfer __ka (Kartei) und __wolke (nachgebaute Cloud) stellt scan_check bereit.
exports.faelle = [
""" + ''.join(x for x in stuecke if not nur or name(x) in nur) + '];\n'
io.open(W + 'scripts/_scan_sorte.js', 'w', encoding='utf-8').write(aus)
P = W + 'scripts/scan_check.js'; c = io.open(P, encoding='utf-8').read(); Z = "FAELLE.push(...require('./_scan_weg.js').faelle);"
if '_scan_sorte.js' not in c:
    assert c.count(Z) == 1; i = c.index('\n', c.index(Z)) + 1; c = c[:i] + "  FAELLE.push(...require('./_scan_sorte.js').faelle);   // SO…: die Sorte hinter dem Artnamen (v33.NEUO)\n" + c[i:]; io.open(P, 'w', encoding='utf-8').write(c)
# S0b-2 (v33.172) verlangt für eine Sorte Zeichen für Zeichen die Karte der Art. „Essbar Ja“ heisst dort seit v33.NEUO „nur die Art geprüft“, sonst bleibt jedes Zeichen.
c = io.open(P, encoding='utf-8').read()
if 'const soll2 = (k, lat)' not in c:
    def e(x, y):
        global c
        assert c.count(x) == 1, (c.count(x), x[:120]); c = c.replace(x, y)
    e("      const gleich = (a, b) => a.plakette === b.plakette && a.fakten === b.fakten && String(a.zeilen.map((z) => z.t)) === String(b.zeilen.map((z) => z.t));\n",
      "      // v33.NEUO: Bei einer Sorte heisst „Essbar Ja“ der Art „nur die Art geprüft“, sonst bleibt jedes Zeichen.\n" +
      "      const soll2 = (k, lat) => /\\s['‘]|\\scv\\./.test(lat) ? k.fakten.replace(/✅\\s*Essbar\\s*Ja/, '❔Essbarnur die Art geprüft') : k.fakten;\n" +
      "      const gleich = (a, b, lat) => a.plakette === b.plakette && soll2(a, lat) === b.fakten && String(a.zeilen.map((z) => z.t)) === String(b.zeilen.map((z) => z.t));\n")
    e("        if (!gleich(a, s) || K.vorbehaltIrgend(s)) f.push(", "        if (!gleich(a, s, sorte) || K.vorbehaltIrgend(s)) f.push(")
    e("k = K.karte(\"Punica granatum 'Nana'\", 'Zwerg-Granatapfel'); if (!voll(k)) f.push(", "k = K.karte(\"Punica granatum 'Nana'\", 'Zwerg-Granatapfel'); if (!/Ungiftig/.test(k.plakette) || /✅\\s*Essbar\\s*Ja/.test(k.fakten) || !/nur die Art geprüft/.test(k.fakten)) f.push(")
    io.open(P, 'w', encoding='utf-8').write(c)
O = W + 'scripts/sicherheit/92_onclick.js'; c = io.open(O, encoding='utf-8').read()
if "'so.sorte'" not in c:
    a = "  '_ank': 'Mitteilungs-Router: auf [A-Za-z0-9_#-] gefiltert, escHtml an der Senke',\n"; assert c.count(a) == 1
    c = c.replace(a, a + "  'so.sorte': 'lateinischer Name einer gelernten Art ohne Artnamen („Hosta \\'Blue Angel\\'“, _gsBelegAusScan), kein Handler; an jeder Senke escapt wie der Name selbst',\n"); io.open(O, 'w', encoding='utf-8').write(c)
print('Fälle ok', len(nur or stuecke))
