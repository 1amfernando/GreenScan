#!/usr/bin/env python3
# bau.py — kopiert, was die App braucht, nach dist/ und macht die Startseite schlank. Nur Standardbibliothek.
#   python3 scripts/bau.py
# Die Quelle bleibt ohne Build lauffaehig; dist/ ist nur die Auslieferung (netlify.toml, Cloudflare
# Pages: Build command „python3 scripts/bau.py", Output „dist"). Gebaut wird in dist.neu/, dann
# getauscht: ein Abbruch hinterlaesst kein halbes dist/. Fehlt ein Eintrag: Exit 2.
# dist/index.html ist die schlanke Fassung (scripts/schlank.py: ohne Kommentare und Einrueckung, gleiche Zeilen).
# Scheitert das, geht die Quelle unveraendert hinaus; der Bau scheitert daran nie. GS_BAU_ROH=1 laesst es aus.
# Pruefstand: scripts/auslieferung_check.js.
import os, shutil, sys, zlib

DATEIEN = [
    'index.html', 'install.html', 'offline.html', 'privacy.html', '404.html',
    'manifest.json', 'sw.js', 'robots.txt', 'sitemap.xml', '_headers', '_redirects',
    'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png',
]
ORDNER = ['assets', 'data', 'icons', '.well-known']
# Intern, obwohl es in einem ausgelieferten Ordner liegt: *.md und diese Dateien.
AUSGENOMMEN = ['assets/icons/preview.html']

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


def schlanke_startseite(ziel):
    """Ersetzt die Kopie `ziel` durch die schlanke Fassung und gibt die Zeilen fuer die Ausgabe zurueck."""
    quelle = os.path.join(WURZEL, 'index.html')
    if os.environ.get('GS_BAU_ROH') == '1':
        return ['bau.py: GS_BAU_ROH=1 — index.html unveraendert ausgeliefert']
    try:
        sys.dont_write_bytecode = True
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import schlank
        bericht = schlank.datei(quelle, ziel)
        mass, umbrueche = [], []
        for pfad in (quelle, ziel):
            with open(pfad, 'rb') as f:
                roh = f.read()
            mass.append((len(roh), len(zlib.compress(roh))))
            umbrueche.append(roh.count(b'\n'))
        if umbrueche[0] != umbrueche[1]:                       # leer oder abgeschnitten, ohne dass etwas gemeldet haette
            raise ValueError('%d statt %d Zeilen' % (umbrueche[1], umbrueche[0]))
        zeilen = ['bau.py: index.html Block Zeile %d (%s) unveraendert: %s' % (b['zeile'], b['art'], b['grund'])
                  for b in bericht if b['grund']]
        return zeilen + ['bau.py: index.html schlank — roh %d -> %d Bytes, gepackt (zlib) %d -> %d Bytes'
                         % (mass[0][0], mass[1][0], mass[0][1], mass[1][1])]
    except Exception as e:
        shutil.copyfile(quelle, ziel)
        return ['bau.py: schlank.py gescheitert (%s: %s) — index.html unveraendert ausgeliefert' % (type(e).__name__, ascii(str(e)))]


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
    try:
        for rel in liste:
            ziel = os.path.join(neu, rel)
            os.makedirs(os.path.dirname(ziel), exist_ok=True)
            shutil.copyfile(os.path.join(WURZEL, rel), ziel)
        zeilen = schlanke_startseite(os.path.join(neu, 'index.html'))
        summe = sum(os.path.getsize(os.path.join(neu, rel)) for rel in liste)
        if os.path.exists(dist):
            os.rename(dist, alt)
        os.rename(neu, dist)
    finally:
        shutil.rmtree(neu, ignore_errors=True)
        shutil.rmtree(alt, ignore_errors=True)
    if weg:
        print('bau.py: intern, nicht ausgeliefert: ' + ', '.join(weg))
    print('\n'.join(zeilen))
    print('bau.py: dist/ — %d Dateien, %d Bytes' % (len(liste), summe))
    return 0


if __name__ == '__main__':
    sys.exit(main())
