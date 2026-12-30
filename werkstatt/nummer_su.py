# nummer_su.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu Suche 13, Platzhalter v33.NEUS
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
      headline: 'Die Suche versteht Alltagswörter und Schweizer Namen',
      summary: 'Wer „Rosen“ suchte, bekam zuerst den Rosenkohl, „Eiche“ zeigte das Eichenmoos, und „Zucchetti“, „Kabis“ oder „Baumnuss“ fanden gar nichts. Jetzt steht die gemeinte Pflanze oben, in der Einzahl, in der Mehrzahl und mit ihrem Schweizer Namen. Über der Liste steht dann zum Beispiel „gesucht als „Weisskohl““. Auch Mundart wie „Sunneblueme“ findet ihre Pflanze.',
      user_summary: 'Die Suche versteht jetzt Alltagswörter, die Mehrzahl und Schweizer Namen.',
      user_items: [
        {emoji:'🌹', bold:'Rosen, Bohnen, Eiche:', text:' zuerst die Pflanze selbst, erst danach Rosenkohl, Bohnenkraut und Eichenmoos.'},
        {emoji:'🌰', bold:'Zucchetti, Kabis, Baumnuss:', text:' Schweizer Wörter führen zur richtigen Art.'},
        {emoji:'🌻', bold:'Mundart:', text:' „Sunneblueme“ und „Fingerhuet“ finden ihre Pflanze auch so geschrieben.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUS'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUS'); schreib(p, t.replace('v33.NEUS', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
