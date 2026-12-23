#!/usr/bin/env python3
# Testserver ohne Node (v33.126): python3 scripts/testserver.py 8099 [Ordner]
#   http://localhost:8099/__start  legt die Testdaten aus scripts/_seed.js an und oeffnet die App angemeldet.
# Verhaelt sich wie Cloudflare Pages: saubere Adressen (/privacy.html → /privacy), _redirects, 404.html.
# connect-src 'self': keine Anfrage erreicht das echte Backend. Nur 127.0.0.1.
import functools, http.server, os, sys, urllib.parse as U
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8099
WURZEL = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..'))
START = b"""<!DOCTYPE html><meta charset="utf-8"><title>Testdaten</title><script>
fetch('/scripts/_seed.js').then(r=>r.text()).then(s=>{var m={};new Function('module',s)(m);m.exports();location.replace('/')});</script>"""
def regeln():
    try: zeilen = open(os.path.join(WURZEL, '_redirects'), encoding='utf-8').read().split('\n')
    except OSError: return []
    teile = [z.split('#')[0].split() for z in zeilen]
    return [(t[0], t[1], int(t[2].rstrip('!'))) for t in teile if len(t) >= 3]
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', "connect-src 'self'; frame-src 'none'")
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a): pass
    def um(self, code, ziel):
        self.send_response(code); self.send_header('Location', ziel); self.send_header('Content-Length', '0'); self.end_headers()
    def text(self, code, inhalt):
        self.send_response(code); self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(inhalt))); self.end_headers(); self.wfile.write(inhalt)
    def do_GET(self):
        u = U.urlsplit(self.path); p = U.unquote(u.path); q = '?' + u.query if u.query else ''
        ist = lambda x: os.path.isfile(WURZEL + os.path.normpath('/' + x))
        if p == '/__start': return self.text(200, START)
        for von, nach, code in regeln():
            if p == von or (von.endswith('/*') and p.startswith(von[:-1])):
                if code != 200: z = nach.replace(':splat', p[len(von) - 1:]); return self.um(code, z + ('' if '?' in z else q))
                if not (von == '/*' and ist(p)): p = nach.replace(':splat', p[len(von) - 1:])
                break
        if self.command == 'POST': self.rfile.read(int(self.headers.get('Content-Length') or 0)); return self.send_error(405)
        if p != '/' and p.endswith('/') and ist(p[:-1] + '.html'): return self.um(308, p[:-1] + q)
        if p.endswith('/index.html'): return self.um(308, p[:-10] + q)
        if p.endswith('.html') and ist(p): return self.um(308, p[:-5] + q)
        if p == '/': p = '/index.html'
        elif not ist(p) and ist(p + '.html'): p += '.html'
        if ist(p): self.path = U.quote(p); return super().do_GET()
        if ist('/404.html'): return self.text(404, open(WURZEL + '/404.html', 'rb').read())
        self.path = '/index.html'; return super().do_GET()
    do_POST = do_GET
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=WURZEL)).serve_forever()
