# nummer_ob.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zum Offline-Schild, Platzhalter v33.NEUO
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
      headline: 'Ohne Empfang sind alle Knöpfe wieder frei',
      summary: 'Ohne Netz erschien oben rechts ein Schild „Offline“. Es lag auf der Glocke und dem Menü, und in jedem Fenster auf dem Schliessen. Jetzt steht es in der Kopfleiste. Tippst du es an, sagt es dir, was auch ohne Netz geht und wie viele Einträge noch aufs Hochladen warten. In den Einstellungen stand ohne Empfang „Nicht eingeloggt“, auch wenn du angemeldet warst. Das stimmt jetzt auch.',
      user_summary: 'Das Schild „Offline“ steht in der Kopfleiste und verdeckt nichts mehr.',
      user_items: [
        {emoji:'📵', bold:'Offline-Schild:', text:' Es liegt nicht mehr auf Glocke, Menü und Schliessen.'},
        {emoji:'⏳', bold:'Antippen:', text:' Du siehst, was ohne Netz geht und was noch aufs Hochladen wartet.'},
        {emoji:'☁️', bold:'Einstellungen:', text:' Ohne Empfang steht dort „Offline“, nicht „Nicht eingeloggt“.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUO'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUO'); schreib(p, t.replace('v33.NEUO', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
