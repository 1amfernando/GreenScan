# nummer_bd.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu den Bändern der Startseite, Platzhalter v33.NEUD
import io, sys, re, subprocess
wt, alt, neu = sys.argv[1], sys.argv[2], sys.argv[3]; datum = sys.argv[4] if len(sys.argv) > 4 else __import__('os').environ.get('DATUM', '24.12.2026')
tag = ''.join(reversed(datum.split('.')))
def lies(p): return io.open(wt + '/' + p, encoding='utf-8').read()
def schreib(p, s): io.open(wt + '/' + p, 'w', encoding='utf-8', newline='').write(s)
h = lies('index.html')
m = re.findall(r'<meta name="app-version" content="33\.%s\.\d{8}">' % alt, h); assert len(m) == 1, m
h = h.replace(m[0], '<meta name="app-version" content="33.%s.%s">' % (neu, tag))
a = "var GS_VERSION = 'v33.%s';" % alt; assert h.count(a) == 1; h = h.replace(a, "var GS_VERSION = 'v33.%s';" % neu)
anker = "window.GS_RELEASES = [\n  {\n    v: 'v33.%s'," % alt; assert h.count(anker) == 1
h = h.replace(anker, "window.GS_RELEASES = [\n" + """  {
    v: 'v33.%s', date: '%s',
      headline: 'Hinweise verdecken den Scanner und Lina nicht mehr',
      summary: 'Auf dem iPhone kam nach einer halben Minute „App auf Home-Bildschirm“ und legte sich über die ganze App: im Scanner auf den Auslöser, bei Lina auf das Ende der Antwort. „Battle fortsetzen?“ und der Hinweis zum Probeabo taten dasselbe. Jetzt stehen diese Hinweise auf der Startseite, einer nach dem anderen. Und wer sich abmeldet, nimmt ein angefangenes Battle mit: Bis jetzt bot die App der nächsten Person am selben Gerät an, es fortzusetzen.',
      user_summary: 'Scanner und Lina bleiben frei, die Hinweise warten auf der Startseite.',
      user_items: [
        {emoji:'📷', bold:'Auslöser frei:', text:' Kein Hinweis liegt mehr über den Knöpfen im Scanner.'},
        {emoji:'🌿', bold:'Lina ganz lesen:', text:' Auch das Ende einer Antwort bleibt sichtbar.'},
        {emoji:'🏠', bold:'Einer nach dem anderen:', text:' App installieren, Battle fortsetzen und Probeabo stehen auf der Startseite, nie zwei übereinander.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUD'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUD'); schreib(p, t.replace('v33.NEUD', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
