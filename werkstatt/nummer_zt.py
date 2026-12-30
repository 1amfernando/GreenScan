# nummer_sm.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zu den Tasten-Namen, Platzhalter v33.NEUZ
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
      headline: 'Tasten heissen, was sie tun',
      summary: 'Wer sich den Bildschirm vorlesen lässt, hörte im Gartentagebuch „Schliessen“, und die Taste löschte den Eintrag. Jetzt heisst sie „Eintrag löschen“, und der Pfeil bei Lina heisst „Senden“. Dazu sind zwei Zeichen wieder zu sehen: das ✕ am Giess-Hinweis im Garten und das Herz auf den Rezeptkarten.',
      user_summary: 'Bildschirmleser lesen jetzt vor, was eine Taste wirklich tut.',
      user_items: [
        {emoji:'🔊', bold:'Vorlesen:', text:' „Eintrag löschen“ statt „Schliessen“, „Senden“ statt „Weiter“.'},
        {emoji:'💧', bold:'Garten:', text:' Das ✕ am Giess-Hinweis ist wieder zu sehen.'},
        {emoji:'❤️', bold:'Rezepte:', text:' Das Herz zum Merken hebt sich vom Bild ab.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for p in subprocess.run(['git', '-C', wt, 'grep', '-l', 'v33.NEUZ'], text=True, capture_output=True).stdout.split():
    t = lies(p); n += t.count('v33.NEUZ'); schreib(p, t.replace('v33.NEUZ', 'v33.' + neu))
print('ok, Platzhalter ersetzt:', n)
