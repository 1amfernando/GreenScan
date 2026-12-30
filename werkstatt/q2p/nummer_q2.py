# nummer_q2.py <arbeitsbaum> <alt> <neu> [datum] — Versionsmarker + Release-Eintrag zum Quiz-Paket 2, Platzhalter v33.NEUQ (neu) und v33.ALTQ (letzter alter Stand)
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
      headline: 'Quiz: eine Frage, eine richtige Antwort',
      summary: 'Das Quiz zählte Antworten als falsch, die stimmten: „Sommer“ bei einer Pflanze, die von April bis Juni blüht, oder „Garten“ bei einer, die im Garten wächst. Jetzt ist jede falsche Antwort bei dieser Art auch wirklich falsch, sonst fragt das Quiz etwas anderes. „Üben“ und Battle fragen neu auch nach Giftigkeit und Essbarkeit. Auf der Startseite steht die Tagesfrage sofort da und springt nicht mehr um, und deine richtigen Antworten zählen im Profil.',
      user_summary: 'Im Quiz ist eine falsche Antwort jetzt auch wirklich falsch.',
      user_items: [
        {emoji:'🎯', bold:'Fair:', text:' Eine Antwort, die auch stimmt, gilt nicht mehr als falsch.'},
        {emoji:'🧪', bold:'Üben und Battle:', text:' Neu mit Fragen zu Giftigkeit und Essbarkeit.'},
        {emoji:'🏠', bold:'Startseite:', text:' Die Tagesfrage steht sofort da und springt nicht mehr um.'},
        {emoji:'🏅', bold:'Profil:', text:' Richtige Antworten zählen jetzt für „Quiz korrekt“ und die Meilensteine.'},
      ]
  },
  {
    v: 'v33.%s',""" % (neu, datum, alt))
schreib('index.html', h)
s = lies('sw.js'); a = "const VERSION = 'gs-v33.%s';" % alt; assert s.count(a) == 1; schreib('sw.js', s.replace(a, "const VERSION = 'gs-v33.%s';" % neu))
st = lies('STATUS.md'); a = "- **Version:** `v33.%s` (Client; die Nummer ist der Platz in der Merge-Reihe) · SW-Cache `gs-v33.%s` ·" % (alt, alt); assert st.count(a) == 1
schreib('STATUS.md', st.replace(a, a.replace(alt, neu)))
n = 0
for x, y in (('v33.NEUQ', 'v33.' + neu), ('v33.ALTQ', 'v33.' + alt)):
    for p in subprocess.run(['git', '-C', wt, 'grep', '-l', x], text=True, capture_output=True).stdout.split():
        t = lies(p); n += t.count(x); schreib(p, t.replace(x, y))
print('ok, Platzhalter ersetzt:', n)
