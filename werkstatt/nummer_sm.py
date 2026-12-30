# nummer_sm.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu den schmalen Telefonen, Platzhalter v33.NEUW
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
      headline: 'Fenster passen jetzt auch auf schmale Telefone',
      summary: 'In mehreren Fenstern war rechts etwas abgeschnitten: im Ernte-Tracker das Feld „Käufer“, auf schmalen Telefonen auch „Gruppe“ und „Höhe“ beim Eingrenzen ohne Netz und der Knopf „Anlegen“ in deinen Sammlungen. Und lange Titel lagen unter der Schliess-Taste. Das passt jetzt alles.',
      user_summary: 'Felder, Knöpfe und Titel sind auch auf schmalen Telefonen ganz zu sehen.',
      user_items: [
        {emoji:'🧺', bold:'Ernte-Tracker:', text:' Preis und Käufer stehen auf dem Telefon untereinander.'},
        {emoji:'🧭', bold:'Ohne Netz eingrenzen:', text:' Gruppe und Höhe sind auf jedem Telefon zu sehen.'},
        {emoji:'📚', bold:'Meine Sammlungen:', text:' Der Knopf „Anlegen“ steht wieder ganz da.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUW'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUW'); schreib(p, t.replace('v33.NEUW', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
