# nummer_su.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu Suche 14, Platzhalter v33.NEUB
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
      headline: 'Die Suche zeigt zuerst, was die App kennt',
      summary: 'Wer „enz“ tippte, sah fünfmal „Enzian“ mit dem Hinweis „nicht geprüft“ und keinen, über den die App etwas weiss. Bei „kami“, „veil“ und „nelk“ war es ebenso. Jetzt stehen die geprüften Arten vorn und die blossen Gattungsnamen dahinter. Gefunden wird dasselbe wie vorher, nur in einer besseren Reihenfolge, auch in „Pflanze hinzufügen“ und in der Menü-Suche. Giftige Arten rücken dabei nie hinter essbare, die schlechter zum Getippten passen.',
      user_summary: 'Schon nach drei Buchstaben steht die gemeinte Pflanze öfter ganz oben.',
      user_items: [
        {emoji:'🔎', bold:'Weniger tippen:', text:' Nach „enz“, „kami“ oder „veil“ stehen zuerst die Arten, zu denen du etwas nachlesen kannst.'},
        {emoji:'🌱', bold:'Auch beim Anlegen:', text:' Die Vorschläge in „Pflanze hinzufügen“ haben dieselbe Reihenfolge.'},
        {emoji:'☠️', bold:'Giftiges bleibt vorn:', text:' Passt eine giftige Art besser zum Getippten, steht sie weiter vor der essbaren.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUB'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUB'); schreib(p, t.replace('v33.NEUB', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
