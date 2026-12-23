#!/usr/bin/env python3
# bau.py — kopiert, was die App braucht, nach dist/. Nur Standardbibliothek.
#   python3 scripts/bau.py
# Die Quelle bleibt ohne Build lauffaehig; dist/ ist nur die Auslieferung (netlify.toml, Cloudflare
# Pages: Build command „python3 scripts/bau.py", Output „dist"). Gebaut wird in dist.neu/, dann
# getauscht: ein Abbruch hinterlaesst kein halbes dist/. Fehlt ein Eintrag: Exit 2.
# Pruefstand: scripts/auslieferung_check.js.
import os, shutil, sys

DATEIEN = [
    'index.html', 'install.html', 'offline.html', 'privacy.html', '404.html',
    'manifest.json', 'sw.js', 'robots.txt', 'sitemap.xml', '_headers', '_redirects',
    'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png',
]
ORDNER = ['assets', 'data', 'icons', '.well-known']
# Intern, obwohl es in einem ausgelieferten Ordner liegt: *.md und diese Dateien.
AUSGENOMMEN = ['assets/icons/preview.html']

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


def main():
    fehlt = [d for d in DATEIEN if not os.path.isfile(os.path.join(WURZEL, d))]
    fehlt += [o + '/' for o in ORDNER if not os.path.isdir(os.path.join(WURZEL, o))]
    if fehlt:
        print('bau.py: Eintrag der Positivliste fehlt: ' + ', '.join(fehlt) + ' — dist/ bleibt, wie es war.', file=sys.stderr)
        return 2
    liste, weg = list(DATEIEN), []
    for ordner in ORDNER:
        for pfad, unter, namen in os.walk(os.path.join(WURZEL, ordner)):
            unter[:] = sorted(u for u in unter if not u.startswith('.'))
            for name in sorted(namen):
                if name.startswith('.'):  # .DS_Store und Co.
                    continue
                rel = os.path.relpath(os.path.join(pfad, name), WURZEL).replace(os.sep, '/')
                (weg if name.lower().endswith('.md') or rel in AUSGENOMMEN else liste).append(rel)
    dist, neu, alt = (os.path.join(WURZEL, n) for n in ('dist', 'dist.neu', 'dist.alt'))
    for rest in (neu, alt):
        shutil.rmtree(rest, ignore_errors=True)
    summe = 0
    try:
        for rel in liste:
            ziel = os.path.join(neu, rel)
            os.makedirs(os.path.dirname(ziel), exist_ok=True)
            shutil.copyfile(os.path.join(WURZEL, rel), ziel)
            summe += os.path.getsize(ziel)
        if os.path.exists(dist):
            os.rename(dist, alt)
        os.rename(neu, dist)
    finally:
        shutil.rmtree(neu, ignore_errors=True)
        shutil.rmtree(alt, ignore_errors=True)
    if weg:
        print('bau.py: intern, nicht ausgeliefert: ' + ', '.join(weg))
    print('bau.py: dist/ — %d Dateien, %d Bytes' % (len(liste), summe))
    return 0


if __name__ == '__main__':
    sys.exit(main())
