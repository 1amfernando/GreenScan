# nummer_at.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu „Von innen, in 3D“ auf der Infokarte, Platzhalter v33.NEUA
import io, sys, re, subprocess
wt, alt, neu = sys.argv[1], sys.argv[2], sys.argv[3]; datum = sys.argv[4] if len(sys.argv) > 4 else __import__('os').environ['DATUM']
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
      headline: 'Von der Karte ins Innere',
      summary: 'Auf der Infokarte vieler Arten führt jetzt ein Knopf in die 3D-Ansicht: beim Steinpilz in einen Pilz mit Röhren, bei der Birke in einen Baum, beim Löwenzahn in ein Blatt. Darunter steht, was gezeigt wird. Zurück geht es zur selben Karte.',
      user_summary: 'Pflanzen, Bäume und Pilze von innen ansehen, direkt von ihrer Karte aus.',
      user_items: [
        {emoji:'🍄', bold:'Pilze:', text:' Hut, Sporen und Myzel, mit Lamellen, Röhren, Leisten oder Stacheln wie bei der Gattung.'},
        {emoji:'🌳', bold:'Bäume:', text:' Krone, Rinde, Holz und Wurzel.'},
        {emoji:'🌿', bold:'Kräuter und Sträucher:', text:' Wie ein Blatt aus Licht und Wasser Zucker macht.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUA'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUA'); schreib(p, t.replace('v33.NEUA', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
