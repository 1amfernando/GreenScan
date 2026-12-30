# zt_fall.py <worktree> — Wächter: contrast_check misst Zeichen-Tasten mit, a11y_check fragt, ob der Name zur Handlung passt (v33.NEUZ)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/scripts/'
def lies(p): return io.open(W+p,encoding='utf-8').read()
def ers(t,a,b,n=1):
    assert t.count(a)==n,(t.count(a),a[:110]); return t.replace(a,b)
t=lies('contrast_check.js')
t=ers(t,"""    if (t.length < 2) return;
    // Reine Emoji: die color-Eigenschaft sagt nichts ueber die Darstellung.
    if (!/[a-zA-Z0-9À-ɏ]/.test(t)) return;
""","""    // v33.NEUZ: ein ✕, › oder ♡ ist kein Emoji: es wird in `color` gezeichnet. Das ✕ im Garten-Hinweis war weiss auf fast weiss (1,09:1), und
    // kein Lauf hat es gemeldet. Fuer ein Zeichen, das eine Taste traegt, gilt 3:1 (WCAG 1.4.11). Ein durchsichtiger Haken ist ein leeres Kaestchen.
    const zeichen = /^[✕✖×‹›«»←→↑↓＋+−⋯…☰♡♥➤✓✔]$/.test(t) && !!el.closest('button,a,[role="button"],[onclick]') && !/, 0\\)$/.test(cs.color);
    if (t.length < 2 && !zeichen) return;
    // Reine Emoji: die color-Eigenschaft sagt nichts ueber die Darstellung.
    if (!zeichen && !/[a-zA-Z0-9À-ɏ]/.test(t)) return;
""")
t=ers(t,"""      fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) || 400,
      sel: el.tagName + (el.id""","""      fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) || 400, zeichen: zeichen,
      sel: el.tagName + (el.id""")
n=0
for v in ('s','sx','s2'):
    a="const gross = %s.fs >= 24 ||" % v; n+=t.count(a); t=t.replace(a,"const gross = %s.zeichen || %s.fs >= 24 ||" % (v,v))
assert n==4,n
io.open(W+'contrast_check.js','w',encoding='utf-8').write(t)
t=lies('a11y_check.js')
t=ers(t,"  // ── 3 · Bilder ohne Textalternative ","""  // ── 2b · Der Name passt nicht zur Handlung (v33.NEUZ) ────────────────
  // Der Auto-Labeler raet den Namen aus dem Zeichen: Das ✕, das im Tagebuch einen Eintrag LOESCHT, hiess „Schliessen", das ➤ zum Abschicken „Weiter",
  // und „⏰ 1 Tag verschieben" hiess „Erinnerung", obwohl ein Titel dastand. Ein falscher Name ist schlimmer als keiner: Ihm glaubt man.
  // Titel und Name duerfen sich im Wortlaut unterscheiden („Dark Mode" / „Dark Mode umschalten"), aber nicht in der Sache: kein gemeinsamer Wortstamm ist falsch.
  const worte = (s) => s.toLowerCase().match(/[a-zäöüß]{4,}/g) || [];
  document.querySelectorAll('button[aria-label], [role="button"][aria-label]').forEach((el) => {
    if (!sichtbar(el) || !nurZeichen((el.textContent || '').trim() || '✕')) return;
    const n = el.getAttribute('aria-label'), tut = el.getAttribute('onclick') || '', ti = (el.getAttribute('title') || '').trim();
    const loescht = /(^|[^.\\w])\\w*(Delete|Remove|Loesch|Entfern)\\w*\\s*\\(/.test(tut), sendet = /(^|[^.\\w])(\\w*Send|send\\w*|addComment)\\s*\\(/.test(tut);
    const falsch = (loescht && !/lösch|loesch|entfern|verwerf/i.test(n)) || (sendet && !/send|schick/i.test(n)) || (ti && !worte(n).some(a => worte(ti).some(b => b.indexOf(a.slice(0, 4)) >= 0)));
    if (falsch) funde.push({ art: 'name-passt-nicht', wo: pfad(el), was: '„' + n + '" → ' + (ti ? 'Titel „' + ti + '"' : tut.slice(0, 40)) });
  });

  // ── 3 · Bilder ohne Textalternative """)
t=ers(t,"→←↑↓»«‹›…]/g","→←↑↓➤»«‹›…]/g")   # der Senden-Pfeil ist auch nur ein Zeichen: ohne ihn sah die neue Regel ihn nicht
t=ers(t,"    'knopf-nur-zeichen':'Knöpfe, deren einziger Name ein Zeichen/Emoji ist',\n","    'knopf-nur-zeichen':'Knöpfe, deren einziger Name ein Zeichen/Emoji ist',\n    'name-passt-nicht': 'Knöpfe, deren Name nicht sagt, was sie tun',\n")
t=ers(t,"'bild-ohne-alt','knopf-nur-zeichen','nur-mit-maus',","'bild-ohne-alt','knopf-nur-zeichen','name-passt-nicht','nur-mit-maus',")
t=ers(t,"    ['foto-ansicht', () => {","""    // v33.NEUZ: die Fenster mit den Tasten, um die es bei „Name passt nicht" geht
    ['tagebuch', () => { openGartenTagebuch(); return !!document.querySelector('#detail-modal.open [onclick^="gsTbDelete"]'); }],
    ['glocke', () => { gsOpenNotifCenter(); return !!document.querySelector('.gs-nc-ghost'); }],
    ['lina', async () => { closeModal('gs-notif-center'); await gsOpenLina(); return !!document.querySelector('#gs-nl-modal.open [onclick^="gsLinaSend"]'); }],
    ['foto-ansicht', () => {""")
io.open(W+'a11y_check.js','w',encoding='utf-8').write(t); print('ok')
