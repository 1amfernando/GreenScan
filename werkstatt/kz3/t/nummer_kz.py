# nummer_kz.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zum Kartei-Zuordnung, Platzhalter v33.NEUZ
import io, sys, re, subprocess
wt, alt, neu = sys.argv[1], sys.argv[2], sys.argv[3]; datum = sys.argv[4] if len(sys.argv) > 4 else __import__('os').environ.get('DATUM', '05.01.2027')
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
      headline: 'Jeder Fund behält seinen Namen',
      summary: 'Eine Gartenrose steht in deiner Kartei jetzt als Gartenrose da. Bisher trug die Karte den Namen einer Wildrose, weil beide auf Deutsch „Rose“ heissen. Arten, die unsere Liste noch nicht kennt, lernt die App jetzt auch dann, wenn eine andere Art gleich heisst.',
      user_summary: 'Karte, Bild und Verweis gehören jetzt immer zu deinem Fund.',
      user_items: [
        {emoji:'🌹', bold:'Kartei:', text:' Gartenrose, Nelke oder Lavandin stehen unter ihrem eigenen Namen, nicht unter dem einer anderen Art.'},
        {emoji:'📒', bold:'Neu gelernt:', text:' Solche Arten kommen in deine Artenliste, als „nicht geprüft“. Frühere sichere Scans kommen beim nächsten Start dazu.'},
        {emoji:'🥝', bold:'Andere Namen:', text:' Nennt die KI einen älteren lateinischen Namen, findet die App die Art trotzdem in der Liste.'},
        {emoji:'🌰', bold:'Formen:', text:' Bittermandel und Mandel, Zucchini und Zierkürbis haben je ihre eigene Karte.'},
        {emoji:'⚠️', bold:'Warnungen:', text:' Warnt unsere Liste unter diesem Namen, warnen deine Karte und die Seite der gelernten Art.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for x, y in (('v33.NEUZ', 'v33.' + neu),):
    for p in subprocess.run(['git', '-C', wt, 'grep', '-l', x], text=True, capture_output=True).stdout.split():
        t = lies(p); n += t.count(x); schreib(p, t.replace(x, y))
print('ok, Platzhalter ersetzt:', n)
