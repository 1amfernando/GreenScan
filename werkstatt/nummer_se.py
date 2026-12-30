# nummer_se.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zum Senioren-Modus, Platzhalter v33.NEUT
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
      headline: 'Der Senioren-Modus macht die Schrift jetzt wirklich grösser',
      summary: 'In den Einstellungen verspricht der Senioren-Modus grössere Schrift und grössere Tasten. Die Schrift blieb bisher aber fast überall gleich, und manche Tasten wurden nur höher. Jetzt wächst fast jeder Text, kleiner am meisten. Runde Tasten bleiben rund, und lange Artnamen brechen um, statt abgeschnitten zu werden. Ohne den Modus ändert sich nichts. Du findest ihn unter Einstellungen.',
      user_summary: 'Mit dem Senioren-Modus ist die Schrift jetzt in der ganzen App grösser.',
      user_items: [
        {emoji:'🔎', bold:'Grössere Schrift:', text:' in der ganzen App, auch auf der Karte einer Art und im 3D-Atelier. Kleiner Text wächst am meisten.'},
        {emoji:'👆', bold:'Grössere Tasten:', text:' auch in die Breite, damit man sie gut trifft.'},
        {emoji:'⚙️', bold:'So geht es:', text:' Einstellungen öffnen und „Senioren-Modus“ einschalten.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUT'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUT'); schreib(p, t.replace('v33.NEUT', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
