# at_fall.py <worktree> — hängt AT80–AT84 in scripts/atelier/app_faelle.js ein
import io, sys
W = sys.argv[1].rstrip('/') + '/'; P = W + 'scripts/atelier/app_faelle.js'; t = io.open(P, encoding='utf-8').read(); a = "  } finally { await srv.schliessen(); }\n"
if 'AT80' not in t:
    assert t.count(a) == 1; i = t.index(a); t = t[:i] + io.open('@@WERKSTATT@@/at/at_faelle.js', encoding='utf-8').read() + t[i:]; io.open(P, 'w', encoding='utf-8').write(t)
# das Kartenbild des Blatts: eine neue Datei im selben Ordner (keine bestehende geändert), darum neue Prüfsumme und ein Name mehr in der Liste
import shutil, hashlib, os, re
shutil.copy('@@WERKSTATT@@/at/karte-blatt.webp', W + 'assets/atelier/1/karte-blatt.webp')
A = W + 'scripts/atelier_check.js'; a = io.open(A, encoding='utf-8').read(); x = "'karte-pflanze.webp', 'karte-pilz.webp'].sort()"
if 'karte-blatt.webp' not in a: assert a.count(x) == 1; io.open(A, 'w', encoding='utf-8').write(a.replace(x, "'karte-blatt.webp', 'karte-pflanze.webp', 'karte-pilz.webp'].sort()"))
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]; D = W + 'assets/atelier/1/'; h = hashlib.sha256()
for n in sorted(os.listdir(D)):
    if not n.startswith('LICENSE'): h.update((n + ':' + sha(D + n) + '\n').encode())
R = W + 'scripts/robust_check.js'; r = io.open(R, encoding='utf-8').read(); z = re.search(r"\['assets/atelier/1/', '([0-9a-f]{16})'", r); r2 = r.replace(z.group(0), "['assets/atelier/1/', '%s'" % h.hexdigest()[:16]); io.open(R, 'w', encoding='utf-8').write(r2); print('Prüfsumme', z.group(1), '→', h.hexdigest()[:16])
print('Fälle', t.count("await f1('AT"))
